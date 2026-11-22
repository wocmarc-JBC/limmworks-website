create table public.website_enquiry_keys (
  key_hash text primary key check (key_hash ~ '^[a-f0-9]{64}$'),
  company_id uuid not null references public.companies (id),
  active boolean not null default true,
  test_only boolean not null default false,
  test_request_id uuid
);

alter table public.website_enquiry_keys enable row level security;
revoke all on public.website_enquiry_keys from public, anon, authenticated;
grant select on public.website_enquiry_keys to service_role;

create function public.save_website_project_enquiry(
  p_key_hash text,
  p_request_id uuid,
  p_enquiry jsonb
) returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_key public.website_enquiry_keys%rowtype;
  v_receipt public.audit_logs%rowtype;
  v_lead_id uuid;
  v_existing boolean;
  v_test boolean;
  v_name text := trim(coalesce(p_enquiry->>'name', ''));
  v_phone text := coalesce(p_enquiry->>'phone', '');
  v_property text := coalesce(p_enquiry->>'propertyType', '');
  v_work text := trim(coalesce(p_enquiry->>'renovationType', ''));
  v_scope text := trim(coalesce(p_enquiry->>'scope', ''));
  v_budget text := trim(coalesce(p_enquiry->>'budget', ''));
  v_timeline text := trim(coalesce(p_enquiry->>'timeline', ''));
  v_address text := trim(coalesce(p_enquiry->>'address', ''));
  v_attribution jsonb := coalesce(p_enquiry->'attribution', '{}'::jsonb);
  v_contact_hash text;
  v_local_phone text;
  v_profile jsonb;
  v_lead_source text;
  v_note constant text := 'Website enquiry saved for an initial project review.';
begin
  select * into v_key
  from public.website_enquiry_keys
  where key_hash = p_key_hash and active;
  if not found then
    return jsonb_build_object('status', 'unauthorized');
  end if;

  if p_request_id is null or jsonb_typeof(p_enquiry) is distinct from 'object'
    or length(v_name) not between 1 and 80 or v_phone !~ '^[1-9][0-9]{7,14}$'
    or v_property not in ('Condo', 'HDB', 'Landed', 'Commercial', 'Other')
    or length(v_work) not between 1 and 80 or length(v_scope) not between 1 and 1000
    or length(v_budget) not between 1 and 60 or length(v_timeline) not between 1 and 120
    or length(v_address) > 150 or jsonb_typeof(v_attribution) <> 'object'
    or octet_length(v_attribution::text) > 2600 then
    return jsonb_build_object('status', 'invalid_enquiry');
  end if;

  v_test := v_key.test_only or (p_request_id is not distinct from v_key.test_request_id);
  v_contact_hash := encode(sha256(convert_to(v_key.company_id::text || ':' || v_phone, 'UTF8')), 'hex');
  v_local_phone := case when v_phone ~ '^65[3689][0-9]{7}$' then right(v_phone, 8) else v_phone end;

  -- Serialize the duplicate check and the per-company save limit.
  perform pg_advisory_xact_lock(hashtextextended('website-enquiry:' || v_key.company_id::text, 0));

  select * into v_receipt from public.audit_logs where id = p_request_id;
  if found then
    if v_receipt.company_id = v_key.company_id
      and v_receipt.action = 'website_project_enquiry_saved'
      and v_receipt.metadata->>'contactHash' = v_contact_hash
      and v_receipt.metadata->>'property' = v_property then
      return jsonb_build_object('status', 'duplicate', 'test', v_receipt.metadata->'test');
    end if;
    return jsonb_build_object('status', 'invalid_enquiry');
  end if;

  if not v_test and exists (
    select 1 from public.whatsapp_blocklist b
    where b.company_id = v_key.company_id and b.active
      and b.normalized_phone in (v_phone, '+' || v_phone, v_local_phone)
  ) then
    return jsonb_build_object('status', 'contact_unavailable');
  end if;

  if exists (
    select 1 from public.audit_logs a
    where a.company_id = v_key.company_id and a.action = 'website_project_enquiry_saved'
      and a.created_at >= now() - interval '1 minute'
    offset 29 limit 1
  ) then
    return jsonb_build_object('status', 'rate_limited');
  end if;

  v_profile := jsonb_strip_nulls(jsonb_build_object(
    'propertyType', v_property, 'renovationType', v_work, 'scopeOfWork', v_scope,
    'budgetExpectation', v_budget, 'timeline', v_timeline,
    'propertyAddress', nullif(v_address, ''), 'requestedContact', 'phone'
  ));
  v_lead_source := case
    when v_attribution ?| array['gclid', 'gbraid', 'wbraid']
      or (lower(v_attribution->>'utm_source') = 'google' and
        lower(v_attribution->>'utm_medium') in ('cpc', 'ppc', 'paid_search'))
      then 'Google Ads'
    else 'Website'
  end;

  if not v_test then
    select l.id into v_lead_id from public.leads l
    where l.company_id = v_key.company_id
      and l.phone in (v_phone, '+' || v_phone, v_local_phone)
      and l.archived_at is null and l.deleted_at is null and l.duplicate_of is null
      and l.is_spam is not true and l.is_test is not true and l.lead_eligible is true
      and l.business_line = 'RENOVATION'
      and l.status not in ('Won', 'Lost', 'Not Suitable')
      and (l.property_type = v_property or nullif(trim(l.property_type), '') is null)
      and (v_address = '' or nullif(trim(l.intake_profile->>'propertyAddress'), '') is null
        or lower(trim(l.intake_profile->>'propertyAddress')) = lower(v_address))
    order by l.updated_at desc nulls last, l.id
    limit 1 for update;
  end if;
  v_existing := v_lead_id is not null;

  if v_existing then
    update public.leads
    set property_type = coalesce(nullif(trim(property_type), ''), v_property),
        scope_summary = coalesce(nullif(trim(scope_summary), ''), v_scope),
        intake_profile = v_profile || intake_profile || jsonb_build_object(
          'lastWebsiteEnquiry', v_profile || jsonb_build_object(
            'submittedAt', now(), 'attribution', v_attribution
          )
        ),
        stage_notes = concat_ws(E'\n', nullif(stage_notes, ''), v_note),
        updated_at = now()
    where company_id = v_key.company_id and id = v_lead_id;
  else
    insert into public.leads (
      company_id, client_name, phone, source, division, property_type, service_type,
      scope_summary, intake_profile, lead_source, status, lead_category, lead_level,
      sales_stage, stage_notes, next_action, sales_next_action, business_line,
      pipeline_classification, desk_section, lead_eligible, conversation_intent,
      conversation_route, conversion_stage, is_test, bot_paused,
      attribution, attribution_source, attribution_captured_at
    ) values (
      v_key.company_id, v_name, v_phone, 'Website', 'LIMM Works', v_property, 'Renovation',
      v_scope, v_profile, v_lead_source, 'New Enquiry', 'Warm', 'Warm Lead',
      'New Lead', v_note, 'Contact the customer for their initial project review.',
      'Contact the customer for their initial project review.', 'RENOVATION', 'RENOVATION',
      case when v_test then 'review' else 'client' end, not v_test,
      'genuine_new_renovation_lead', 'sales_lead',
      case when v_test then 'EXCLUDED' else 'NEW' end, v_test, v_test,
      v_attribution, 'website_form', now()
    ) returning id into v_lead_id;
  end if;

  insert into public.audit_logs (
    id, company_id, actor, actor_type, actor_name, action, entity_type, entity_id, summary, metadata
  ) values (
    p_request_id, v_key.company_id, 'LIMM Works website', 'system', 'LIMM Works website',
    'website_project_enquiry_saved', 'lead', v_lead_id::text, v_note,
    jsonb_build_object('contactHash', v_contact_hash, 'property', v_property,
      'existingLead', v_existing, 'test', v_test, 'requestedChannel', 'phone', 'marketingOptIn', false)
  );
  return jsonb_build_object('status', case when v_existing then 'existing' else 'created' end, 'test', v_test);
end;
$$;

revoke all on function public.save_website_project_enquiry(text, uuid, jsonb) from public, anon, authenticated;
grant execute on function public.save_website_project_enquiry(text, uuid, jsonb) to service_role;

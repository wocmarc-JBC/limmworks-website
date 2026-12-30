-- Future website click references only. No historical attribution backfill.
-- Existing Google Ads CSV export remains unchanged; click capture is not a conversion.
begin;
alter table public.website_cta_attributions drop constraint website_cta_attributions_property_selection_check;
alter table public.website_cta_attributions add constraint website_cta_attributions_property_selection_check
  check(property_selection in ('HDB','Condo','Landed','Commercial','Unspecified'));

create or replace function public.capture_website_whatsapp_ref(
  p_key_hash text, p_token_hash text, p_attribution jsonb,
  p_page_path text, p_cta_id text, p_property_selection text
) returns text language plpgsql set search_path to '' as $$
declare
  v_company uuid;
  v_saved integer;
begin
  select company_id into v_company from public.website_enquiry_keys
    where key_hash=p_key_hash and active and not test_only;
  if not found then return 'unauthorized'; end if;
  if p_token_hash is null or p_token_hash !~ '^[a-f0-9]{64}$'
    or p_page_path is null or p_page_path !~ '^/[A-Za-z0-9/_-]{0,179}$'
    or p_cta_id is null or p_cta_id !~ '^[A-Za-z0-9_-]{1,80}$'
    or p_property_selection is null or p_property_selection not in ('HDB','Condo','Landed','Commercial','Unspecified')
    or jsonb_typeof(p_attribution) is distinct from 'object'
    or octet_length(p_attribution::text)>2600
    or not exists(select 1 from jsonb_each_text(p_attribution) a where a.key in ('gclid','gbraid','wbraid') and length(a.value) between 20 and 256 and a.value ~ '^[A-Za-z0-9_-]+$')
    or exists(select 1 from jsonb_each_text(p_attribution) a where a.key not in ('gclid','gbraid','wbraid','utm_source','utm_medium','utm_campaign','utm_content','utm_term','landing_path')
      or length(a.value)>256 or a.value ~ '[\r\n]' or (a.key in ('gclid','gbraid','wbraid') and (length(a.value) not between 20 and 256 or a.value !~ '^[A-Za-z0-9_-]+$'))
      or (a.key='landing_path' and a.value !~ '^/[A-Za-z0-9/_-]{0,179}$'))
    then return 'invalid'; end if;
  -- Bound storage impact on the live website. The visitor still reaches WhatsApp on refusal.
  perform pg_advisory_xact_lock(hashtextextended('website-wa:'||v_company::text,0));
  if exists(select 1 from public.website_cta_attributions where company_id=v_company and created_at>=now()-interval '1 minute' offset 119 limit 1)
    then return 'rate_limited'; end if;
  -- Expire only new unconsumed click references, never historical or matched enquiries.
  delete from public.website_cta_attributions where company_id=v_company and left(cta_id,6)='wa_v2_' and consumed_at is null and captured_at<now()-interval '7 days';
  insert into public.website_cta_attributions(company_id,token_hash,source_classification,page_path,cta_id,property_selection,attribution)
    values(v_company,p_token_hash,'Google Ads',p_page_path,'wa_v2_'||p_cta_id,p_property_selection,p_attribution)
    on conflict(company_id,token_hash) do nothing;
  get diagnostics v_saved=row_count;
  if v_saved=1 then return 'saved'; end if;
  return 'duplicate';
end $$;
revoke all on function public.capture_website_whatsapp_ref(text,text,jsonb,text,text,text) from public,anon,authenticated;
grant execute on function public.capture_website_whatsapp_ref(text,text,jsonb,text,text,text) to service_role;

-- Attach only a reference actually present on a persisted inbound provider
-- message. No click alone, old lead reassignment, customer reply or ad write.
create or replace function public.consume_website_whatsapp_ref(p_provider_message_id text,p_lead_id uuid)
returns text language plpgsql set search_path to '' as $$
declare
  v_message public.lead_messages%rowtype;
  v_lead public.leads%rowtype;
  v_capture public.website_cta_attributions%rowtype;
  v_ref text;
  v_hash text;
begin
  if p_provider_message_id is null or length(p_provider_message_id)<1 or p_lead_id is null then return 'not_present'; end if;
  select * into v_message from public.lead_messages
    where lead_id=p_lead_id and provider_message_id=p_provider_message_id and direction='inbound' and channel='whatsapp'
    order by created_at,id limit 1;
  if not found then return 'not_present'; end if;
  v_ref:=(regexp_match(v_message.body, '(^|[\r\n])Project reference: LIMM-WA-([a-f0-9]{32})[[:space:]]*$'))[2];
  if v_ref is null then return 'not_present'; end if;
  select * into v_lead from public.leads where id=p_lead_id and company_id=v_message.company_id for update;
  if not found or v_lead.is_test is true or v_lead.is_spam is true or v_lead.deleted_at is not null
    or v_lead.archived_at is not null or v_lead.duplicate_of is not null or v_lead.lead_eligible is not true
    or v_lead.conversation_intent is distinct from 'genuine_new_renovation_lead' then return 'ineligible'; end if;
  if coalesce(v_lead.attribution,'{}'::jsonb)<>'{}'::jsonb or nullif(trim(v_lead.attribution_source),'') is not null
    then return 'already_attributed'; end if;
  if exists(select 1 from public.lead_messages m where m.lead_id=p_lead_id and m.company_id=v_message.company_id
     and m.direction='inbound' and m.channel='whatsapp' and m.id<>v_message.id and m.created_at<=v_message.created_at)
    then return 'not_first_inbound'; end if;
  v_hash:=encode(sha256(convert_to(v_ref,'UTF8')),'hex');
  select * into v_capture from public.website_cta_attributions
    where company_id=v_message.company_id and token_hash=v_hash and source_classification='Google Ads' and left(cta_id,6)='wa_v2_'
      and consumed_at is null and captured_at <= v_message.created_at
      and captured_at >= v_message.created_at-interval '7 days'
    for update;
  if not found then return 'unknown_expired_or_consumed'; end if;
  -- No more than one acquisition per lead. Existing attribution is never overwritten.
  update public.leads set attribution=v_capture.attribution, attribution_source='Google Ads',
    attribution_captured_at=v_capture.captured_at
    where id=p_lead_id and company_id=v_message.company_id;
  update public.website_cta_attributions set consumed_at=now(),lead_id=p_lead_id
    where id=v_capture.id and company_id=v_message.company_id;
  return 'associated';
end $$;
revoke all on function public.consume_website_whatsapp_ref(text,uuid) from public,anon,authenticated;
grant execute on function public.consume_website_whatsapp_ref(text,uuid) to service_role;
commit;

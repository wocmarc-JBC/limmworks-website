-- Isolated asynchronous consumer. It never touches inbound job status or sends.
create or replace function public.consume_pending_website_whatsapp_refs()
returns integer language plpgsql
set search_path to ''
set lock_timeout to '100ms'
as $$
declare
  v_earliest timestamptz;
  v_candidate record;
  v_outcome text;
  v_associated integer := 0;
begin
  select min(captured_at) into v_earliest
  from public.website_cta_attributions
  where consumed_at is null and left(cta_id,6)='wa_v2_'
    and source_classification='Google Ads' and captured_at >= now()-interval '7 days';
  if v_earliest is null then return 0; end if;
  for v_candidate in
    select m.provider_message_id, l.id as lead_id
    from public.lead_messages m
    join public.leads l on l.id=m.lead_id and l.company_id=m.company_id
    join public.whatsapp_inbound_jobs j
      on j.provider_message_id=m.provider_message_id and j.company_id=m.company_id
      and j.status='completed' and j.completed_at >= m.created_at
      and j.result->>'leadId'=l.id::text
    join public.website_cta_attributions c
      on c.company_id=m.company_id
      and c.token_hash=encode(sha256(convert_to(
        (regexp_match(m.body, '(^|[\r\n])Project reference: LIMM-WA-([a-f0-9]{32})[[:space:]]*$'))[2],
        'UTF8')), 'hex')
      and c.source_classification='Google Ads' and left(c.cta_id,6)='wa_v2_'
      and c.consumed_at is null
      and c.captured_at>=now()-interval '7 days'
      and c.captured_at<=m.created_at
    where m.channel='whatsapp' and m.direction='inbound'
      and m.created_at>=v_earliest and m.provider_message_id is not null
      and l.is_test is not true and l.is_spam is not true
      and l.deleted_at is null and l.archived_at is null and l.duplicate_of is null
      and l.lead_eligible is true and l.conversation_intent='genuine_new_renovation_lead'
      and coalesce(l.attribution,'{}'::jsonb)='{}'::jsonb and nullif(trim(l.attribution_source),'') is null
      and not exists(select 1 from public.lead_messages older
        where older.company_id=m.company_id and older.lead_id=m.lead_id
          and older.channel='whatsapp' and older.direction='inbound'
          and older.id<>m.id and older.created_at<=m.created_at)
    order by m.created_at, m.id
    limit 10
    for update of l skip locked
  loop
    begin
      v_outcome := public.consume_website_whatsapp_ref(v_candidate.provider_message_id,v_candidate.lead_id);
      if v_outcome='associated' then v_associated := v_associated+1; end if;
    exception when others then
      raise warning 'website_wa_consumer_failed code %', SQLSTATE;
    end;
  end loop;
  return v_associated;
end;
$$;
revoke all on function public.consume_pending_website_whatsapp_refs() from public,anon,authenticated;
grant execute on function public.consume_pending_website_whatsapp_refs() to service_role;


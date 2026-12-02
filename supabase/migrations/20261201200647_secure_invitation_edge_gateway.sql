-- Move guest bearer-code operations behind an Edge Function that holds the secret key.
-- Admin invitation writes remain authenticated and use RLS as the signed-in admin.

revoke all on function public.resolve_invitation(text) from public, anon, authenticated;
revoke all on function public.submit_invitation_rsvp(text,text) from public, anon, authenticated;
revoke all on function public.add_invitation_guest(text,text,text) from public, anon, authenticated;
drop function public.resolve_invitation(text);
drop function public.submit_invitation_rsvp(text,text);
drop function public.add_invitation_guest(text,text,text);

create or replace function private.check_invitation_rate_limit(p_client_ip text)
returns void language plpgsql security definer
set search_path = pg_catalog, private, pg_temp
as $$
declare v_ip inet; v_attempts integer;
begin
  begin v_ip := coalesce(nullif(trim(p_client_ip), ''), '0.0.0.0')::inet;
  exception when others then v_ip := '0.0.0.0'::inet; end;
  delete from private.invitation_code_attempts where attempted_at < now() - interval '1 day';
  select count(*) into v_attempts from private.invitation_code_attempts
  where ip = v_ip and attempted_at > now() - interval '10 minutes';
  if v_attempts >= 20 then raise exception 'Demasiados intentos. Inténtalo nuevamente más tarde.'; end if;
  insert into private.invitation_code_attempts(ip) values (v_ip);
end;
$$;
revoke all on function private.check_invitation_rate_limit(text) from public, anon, authenticated;

create or replace function public.resolve_invitation(p_code text, p_client_ip text)
returns jsonb language plpgsql security definer
set search_path = public, private, pg_temp
as $$
declare v_group public.invitation_groups%rowtype; v_result jsonb;
begin
  perform private.check_invitation_rate_limit(p_client_ip);
  if p_code is null or length(trim(p_code)) < 6 or length(trim(p_code)) > 16 then return null; end if;
  select * into v_group from public.invitation_groups
  where upper(invitation_code) = upper(trim(p_code)) and status = 'active' limit 1;
  if not found then return null; end if;
  select jsonb_build_object(
    'id', v_group.id, 'code', v_group.invitation_code, 'name', v_group.display_name,
    'events', coalesce((select jsonb_agg(e.code order by e.starts_at) from public.group_event_rules r join public.events e on e.id=r.event_id where r.group_id=v_group.id), '[]'::jsonb),
    'max', coalesce((select jsonb_object_agg(e.code,r.max_people) from public.group_event_rules r join public.events e on e.id=r.event_id where r.group_id=v_group.id), '{}'::jsonb),
    'allow', coalesce((select jsonb_object_agg(e.code,r.allow_additional_people) from public.group_event_rules r join public.events e on e.id=r.event_id where r.group_id=v_group.id), '{}'::jsonb),
    'guests', coalesce((select jsonb_agg(jsonb_build_object(
      'id',g.id,'name',g.full_name,'kind',g.guest_type,
      'access',coalesce((select jsonb_agg(e.code order by e.starts_at) from public.guest_event_access a join public.events e on e.id=a.event_id where a.guest_id=g.id),'[]'::jsonb),
      'rsvp',coalesce((select jsonb_object_agg(e.code,rr.status) from public.rsvps rr join public.guest_event_access a on a.guest_id=rr.guest_id and a.event_id=rr.event_id join public.events e on e.id=a.event_id where rr.guest_id=g.id),'{}'::jsonb)
    ) order by g.created_at,g.full_name) from public.guests g where g.group_id=v_group.id and g.is_active=true),'[]'::jsonb)
  ) into v_result;
  return v_result;
end;
$$;
revoke all on function public.resolve_invitation(text,text) from public, anon, authenticated;
grant execute on function public.resolve_invitation(text,text) to service_role;

create or replace function public.submit_invitation_rsvp(p_code text,p_status text,p_client_ip text)
returns boolean language plpgsql security definer set search_path=public,private,pg_temp
as $$
declare v_group_id uuid;
begin
  perform private.check_invitation_rate_limit(p_client_ip);
  if p_status not in ('confirmed','declined') then raise exception 'Respuesta no válida.'; end if;
  select id into v_group_id from public.invitation_groups where upper(invitation_code)=upper(trim(p_code)) and status='active' limit 1;
  if v_group_id is null then return false; end if;
  update public.rsvps r set status=p_status,response_at=now(),updated_at=now()
  from public.guests g,public.guest_event_access a
  where g.group_id=v_group_id and g.is_active=true and a.guest_id=g.id and r.guest_id=a.guest_id and r.event_id=a.event_id;
  return true;
end;
$$;
revoke all on function public.submit_invitation_rsvp(text,text,text) from public, anon, authenticated;
grant execute on function public.submit_invitation_rsvp(text,text,text) to service_role;

create or replace function public.add_invitation_guest(p_code text,p_full_name text,p_event_code text,p_client_ip text)
returns jsonb language plpgsql security definer set search_path=public,private,pg_temp
as $$
declare v_group_id uuid; v_event_id uuid; v_rule public.group_event_rules%rowtype; v_current integer; v_guest_id uuid;
begin
  perform private.check_invitation_rate_limit(p_client_ip);
  if p_full_name is null or length(trim(p_full_name))<2 or length(trim(p_full_name))>160 then raise exception 'Ingresa un nombre válido.'; end if;
  select id into v_group_id from public.invitation_groups where upper(invitation_code)=upper(trim(p_code)) and status='active' limit 1;
  if v_group_id is null then raise exception 'Invitación no encontrada.'; end if;
  select id into v_event_id from public.events where code=p_event_code and is_active=true;
  if v_event_id is null then raise exception 'Evento no válido.'; end if;
  select * into v_rule from public.group_event_rules where group_id=v_group_id and event_id=v_event_id;
  if not found or not v_rule.allow_additional_people then raise exception 'No hay autorización para agregar integrantes en este evento.'; end if;
  select count(*) into v_current from public.guest_event_access a join public.guests g on g.id=a.guest_id
  where g.group_id=v_group_id and g.is_active=true and a.event_id=v_event_id;
  if v_current>=v_rule.max_people then raise exception 'No quedan cupos disponibles para este evento.'; end if;
  insert into public.guests(group_id,full_name,guest_type) values(v_group_id,trim(p_full_name),'child') returning id into v_guest_id;
  insert into public.guest_event_access(guest_id,event_id) values(v_guest_id,v_event_id);
  insert into public.rsvps(guest_id,event_id,status) values(v_guest_id,v_event_id,'pending');
  return jsonb_build_object('id',v_guest_id,'name',trim(p_full_name),'kind','child','access',jsonb_build_array(p_event_code),'rsvp',jsonb_build_object(p_event_code,'pending'));
end;
$$;
revoke all on function public.add_invitation_guest(text,text,text,text) from public, anon, authenticated;
grant execute on function public.add_invitation_guest(text,text,text,text) to service_role;

create or replace function public.is_wedding_admin()
returns boolean language sql stable security invoker set search_path=public,pg_temp
as $$
  select exists (select 1 from public.wedding_admins where user_id=(select auth.uid()) and role='admin');
$$;
revoke all on function public.is_wedding_admin() from public, anon;
grant execute on function public.is_wedding_admin() to authenticated;

create or replace function public.admin_save_invitation(
  p_group_id uuid,p_wedding_id uuid,p_invitation_code text,p_display_name text,
  p_contact_name text,p_contact_phone text,p_guests jsonb,p_events jsonb
)
returns uuid language plpgsql security invoker set search_path=public,pg_temp
as $$
declare v_group_id uuid; v_guest jsonb; v_event jsonb; v_guest_id uuid; v_event_id uuid; v_guest_ids uuid[]:=array[]::uuid[]; v_event_code text; v_status text;
begin
  if not public.is_wedding_admin() then raise exception 'No autorizado.'; end if;
  if p_display_name is null or length(trim(p_display_name))=0 then raise exception 'El nombre del grupo es obligatorio.'; end if;
  if jsonb_typeof(p_guests)<>'array' or jsonb_array_length(p_guests)=0 then raise exception 'Agrega al menos un invitado.'; end if;
  if jsonb_typeof(p_events)<>'array' or jsonb_array_length(p_events)=0 then raise exception 'Selecciona al menos un evento.'; end if;
  if p_group_id is null then
    insert into public.invitation_groups(wedding_id,invitation_code,display_name,contact_name,contact_phone)
    values(p_wedding_id,upper(trim(p_invitation_code)),trim(p_display_name),nullif(trim(p_contact_name),''),nullif(trim(p_contact_phone),'')) returning id into v_group_id;
  else
    update public.invitation_groups set invitation_code=upper(trim(p_invitation_code)),display_name=trim(p_display_name),contact_name=nullif(trim(p_contact_name),''),contact_phone=nullif(trim(p_contact_phone),'')
    where id=p_group_id returning id into v_group_id;
    if v_group_id is null then raise exception 'Invitación no encontrada.'; end if;
  end if;
  delete from public.group_event_rules where group_id=v_group_id;
  for v_event in select * from jsonb_array_elements(p_events) loop
    v_event_code:=v_event->>'code'; select id into v_event_id from public.events where code=v_event_code and is_active=true;
    if v_event_id is null then raise exception 'Evento no válido: %',v_event_code; end if;
    insert into public.group_event_rules(group_id,event_id,max_people,allow_additional_people)
    values(v_group_id,v_event_id,greatest(0,coalesce((v_event->>'max_people')::integer,0)),coalesce((v_event->>'allow_additional_people')::boolean,false));
  end loop;
  for v_guest in select * from jsonb_array_elements(p_guests) loop
    v_guest_id:=nullif(v_guest->>'id','')::uuid;
    if v_guest_id is not null then
      update public.guests set full_name=trim(v_guest->>'full_name'),guest_type=coalesce(nullif(v_guest->>'guest_type',''),'member'),is_active=true,updated_at=now()
      where id=v_guest_id and group_id=v_group_id;
      if not found then v_guest_id:=null; end if;
    end if;
    if v_guest_id is null then
      insert into public.guests(group_id,full_name,guest_type) values(v_group_id,trim(v_guest->>'full_name'),coalesce(nullif(v_guest->>'guest_type',''),'member')) returning id into v_guest_id;
    end if;
    v_guest_ids:=array_append(v_guest_ids,v_guest_id);
    delete from public.rsvps where guest_id=v_guest_id;
    delete from public.guest_event_access where guest_id=v_guest_id;
    for v_event_code in select jsonb_array_elements_text(coalesce(v_guest->'events','[]'::jsonb)) loop
      select id into v_event_id from public.events where code=v_event_code and is_active=true;
      if v_event_id is not null then
        insert into public.guest_event_access(guest_id,event_id) values(v_guest_id,v_event_id) on conflict do nothing;
        v_status:=coalesce(v_guest->'rsvp'->>v_event_code,'pending');
        if v_status not in ('pending','confirmed','declined') then v_status:='pending'; end if;
        insert into public.rsvps(guest_id,event_id,status,response_at) values(v_guest_id,v_event_id,v_status,case when v_status='pending' then null else now() end);
      end if;
    end loop;
  end loop;
  delete from public.guests where group_id=v_group_id and not(id=any(v_guest_ids));
  return v_group_id;
end;
$$;
revoke all on function public.admin_save_invitation(uuid,uuid,text,text,text,text,jsonb,jsonb) from public,anon;
grant execute on function public.admin_save_invitation(uuid,uuid,text,text,text,text,jsonb,jsonb) to authenticated;
notify pgrst,'reload schema';

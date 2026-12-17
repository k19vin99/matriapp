import { supabase } from './supabase';

export const WEDDING_ID = 'bb3c2dde-cde9-4217-b09a-29caf8d21ead';
export const PHOTO_BUCKET = 'wedding-photos';

function fail(result) {
  if (result.error) throw result.error;
  return result.data;
}


export async function loadPublicContent() {
  const [settingsResult, storyResult, updatesResult] = await Promise.all([
    supabase
      .from('wedding_settings')
      .select('key,value')
      .in('key', ['theme', 'dedications_enabled', 'photos', 'music']),

    supabase
      .from('wedding_story')
      .select('story_text,image_path')
      .eq('id', true)
      .maybeSingle(),

    supabase
      .from('wedding_updates')
      .select('*')
      .order('created_at', { ascending: false }),
  ]);

  const settings = fail(settingsResult) || [];
  const story = fail(storyResult);
  const updates = fail(updatesResult) || [];

  const settingsMap = Object.fromEntries(
    settings.map(row => [row.key, row.value])
  );

  return {
    settings: settingsMap,
    music: settingsMap.music || '',
    story: story || {
      story_text: '',
      image_path: null,
    },
    posts: updates.map(row => ({
      id: row.id,
      title: row.title,
      body: row.body,
      audience: row.audience,
      date: row.created_at,
      image: row.image_path || '',
    })),
  };
}


export async function loadAdminContent() {
  const [groupsR, guestsR, rulesR, accessR, rsvpsR, eventsR, tasksR, dedicationsR] = await Promise.all([
    supabase.from('invitation_groups').select('*').order('created_at', { ascending: true }),
    supabase.from('guests').select('*').eq('is_active', true),
    supabase.from('group_event_rules').select('*'),
    supabase.from('guest_event_access').select('*'),
    supabase.from('rsvps').select('*'),
    supabase.from('events').select('id,code,name,starts_at,venue,address').eq('is_active', true),
    supabase.from('wedding_tasks').select('*').order('created_at', { ascending: false }),
    supabase.from('wedding_dedications').select('*').order('created_at', { ascending: false }),
  ]);
  const groups = fail(groupsR) || [];
  const guests = fail(guestsR) || [];
  const rules = fail(rulesR) || [];
  const accesses = fail(accessR) || [];
  const rsvps = fail(rsvpsR) || [];
  const events = fail(eventsR) || [];
  const tasks = fail(tasksR) || [];
  const dedications = fail(dedicationsR) || [];
  const eventById = Object.fromEntries(events.map(event => [event.id, event.code]));
  const mappedGroups = groups.map(group => {
    const groupRules = rules.filter(rule => rule.group_id === group.id);
    const groupGuests = guests.filter(guest => guest.group_id === group.id).map(guest => {
      const guestAccess = accesses.filter(access => access.guest_id === guest.id);
      const guestRsvp = Object.fromEntries(guestAccess.map(access => {
        const response = rsvps.find(row => row.guest_id === guest.id && row.event_id === access.event_id);
        return [eventById[access.event_id], response?.status || 'pending'];
      }).filter(([code]) => code));
      return {
        id: guest.id, name: guest.full_name, kind: guest.guest_type,
        access: guestAccess.map(access => eventById[access.event_id]).filter(Boolean), rsvp: guestRsvp,
      };
    });
    const max = {}, allow = {};
    groupRules.forEach(rule => { const code = eventById[rule.event_id]; if (code) { max[code] = rule.max_people; allow[code] = rule.allow_additional_people; } });
    return {
      id: group.id, code: group.invitation_code, name: group.display_name,
      contact: group.contact_name || '', phone: group.contact_phone || '',
      events: groupRules.map(rule => eventById[rule.event_id]).filter(Boolean), max, allow, guests: groupGuests,
    };
  });
  return {
    groups: mappedGroups,
    tasks: tasks.map(task => ({ id: task.id, title: task.title, description: task.description || '', status: task.status, due: task.due_date || '' })),
    dedications: dedications.map(row => ({ id: row.id, name: row.guest_name, message: row.message, image: row.image_path || '', date: row.created_at })),
  };
}

async function invokeInvitationAccess(body) {
  const result = await supabase.functions.invoke('invitation-access', { body });
  if (result.error) {
    let message = result.error.message;
    try { const payload = await result.error.context?.json(); message = payload?.error || message; } catch {}
    throw new Error(message);
  }
  if (result.data?.error) throw new Error(result.data.error);
  return result.data?.data ?? null;
}

export async function resolveInvitation(code) {
  return invokeInvitationAccess({ action: 'resolve', code: code.trim().toUpperCase() });
}

export async function submitInvitationRsvp(code, status) {
  return invokeInvitationAccess({ action: 'rsvp', code: code.trim().toUpperCase(), status });
}

export async function addInvitationGuest(code, fullName, eventCode) {
  return invokeInvitationAccess({ action: 'add_guest', code: code.trim().toUpperCase(), full_name: fullName, event_code: eventCode });
}

export async function saveInvitation({ id, code, name, contact, phone, guests, eventRules }) {
  const result = await supabase.rpc('admin_save_invitation', {
    p_group_id: id || null,
    p_wedding_id: WEDDING_ID,
    p_invitation_code: code,
    p_display_name: name,
    p_contact_name: contact,
    p_contact_phone: phone,
    p_guests: guests,
    p_events: eventRules,
  });
  return fail(result);
}

export async function uploadPublicAsset(file, folder = 'site') {
  const extension = (file.name?.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '') || 'jpg';
  const path = `${folder}/${crypto.randomUUID()}.${extension}`;
  const result = await supabase.storage.from(PHOTO_BUCKET).upload(path, file, { contentType: file.type || 'image/jpeg', upsert: false });
  fail(result);
  return supabase.storage.from(PHOTO_BUCKET).getPublicUrl(path).data.publicUrl;
}

export async function uploadWeddingMusic(file) {
  // Algunos navegadores etiquetan archivos .mpeg de audio como video/mpeg.
  // Reempaquetamos los bytes como Blob audio/mpeg para enviar el MIME correcto.
  const audioBlob = new Blob([file], { type: 'audio/mpeg' });
  const path = 'music/wedding.mp3';
  const result = await supabase.storage.from(PHOTO_BUCKET).upload(path, audioBlob, {
    contentType: 'audio/mpeg',
    upsert: true,
  });
  fail(result);
  const publicUrl = supabase.storage.from(PHOTO_BUCKET).getPublicUrl(path).data.publicUrl;
  return `${publicUrl}?v=${Date.now()}`;
}

export async function uploadDedicationDataUrl(dataUrl) {
  const blob = await (await fetch(dataUrl)).blob();
  const path = `dedications/${crypto.randomUUID()}.jpg`;
  const result = await supabase.storage.from(PHOTO_BUCKET).upload(path, blob, { contentType: 'image/jpeg', upsert: false });
  fail(result);
  return supabase.storage.from(PHOTO_BUCKET).getPublicUrl(path).data.publicUrl;
}

export async function saveSetting(key, value, userId = null) {
  return fail(await supabase.from('wedding_settings').upsert({ key, value, updated_at: new Date().toISOString(), updated_by: userId }, { onConflict: 'key' }));
}

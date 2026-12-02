const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Content-Type': 'application/json',
};

const supabaseUrl = Deno.env.get('SUPABASE_URL');
const legacyServiceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
let secretKey: string | undefined;
try {
  const secretKeys = Deno.env.get('SUPABASE_SECRET_KEYS');
  if (secretKeys) secretKey = JSON.parse(secretKeys).default;
} catch {
  // Fall back to the legacy service_role key when the new secret-key map is absent.
}
const backendKey = secretKey || legacyServiceRoleKey;

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: corsHeaders });
}

async function callRpc(name: string, args: Record<string, unknown>) {
  if (!supabaseUrl || !backendKey) throw new Error('La función de invitaciones no tiene configurada su clave privada.');
  const headers: Record<string, string> = {
    apikey: backendKey,
    'Content-Type': 'application/json',
  };
  // Legacy service_role keys are JWTs and also need Authorization. New sb_secret keys
  // must be sent only as apikey headers.
  if (legacyServiceRoleKey && backendKey === legacyServiceRoleKey) {
    headers.Authorization = `Bearer ${legacyServiceRoleKey}`;
  }
  const response = await fetch(`${supabaseUrl}/rest/v1/rpc/${name}`, {
    method: 'POST',
    headers,
    body: JSON.stringify(args),
  });
  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    const message = payload?.message || payload?.details || 'No se pudo procesar la invitación.';
    throw new Error(message);
  }
  return payload;
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return json({ error: 'Método no permitido.' }, 405);

  try {
    const body = await req.json();
    const action = String(body?.action || '');
    const code = String(body?.code || '').trim().toUpperCase();
    if (!code || code.length < 6 || code.length > 16) return json({ error: 'Código de invitación no válido.' }, 400);

    const forwarded = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim();
    const clientIp = forwarded || req.headers.get('cf-connecting-ip') || '0.0.0.0';

    if (action === 'resolve') {
      const data = await callRpc('resolve_invitation', { p_code: code, p_client_ip: clientIp });
      return json({ data });
    }
    if (action === 'rsvp') {
      const status = String(body?.status || '');
      if (!['confirmed', 'declined'].includes(status)) return json({ error: 'Respuesta no válida.' }, 400);
      const data = await callRpc('submit_invitation_rsvp', { p_code: code, p_status: status, p_client_ip: clientIp });
      return json({ data });
    }
    if (action === 'add_guest') {
      const fullName = String(body?.full_name || '').trim();
      const eventCode = String(body?.event_code || '');
      if (fullName.length < 2 || fullName.length > 160) return json({ error: 'Ingresa un nombre válido.' }, 400);
      if (!['civil', 'parcela'].includes(eventCode)) return json({ error: 'Evento no válido.' }, 400);
      const data = await callRpc('add_invitation_guest', { p_code: code, p_full_name: fullName, p_event_code: eventCode, p_client_ip: clientIp });
      return json({ data });
    }
    return json({ error: 'Acción no reconocida.' }, 400);
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : 'Error al procesar la solicitud.' }, 400);
  }
});

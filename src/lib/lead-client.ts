/** Browser side of lead capture: builds the request and turns any failure into a plain message. */

export interface LeadPayload {
  email: string;
  reportId: string;
  intent: 'save_report' | 'price_alert';
  company?: string;
  role?: string;
  spendBand?: string;
  wantsCall?: boolean;
  website?: string;
}

export async function postLead(payload: LeadPayload, fetchImpl: typeof fetch = fetch): Promise<{ ok: boolean; message: string }> {
  // Optional fields that were left blank are not sent at all.
  const body: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(payload)) {
    if (typeof v === 'string' && v.trim() === '' && k !== 'website') continue;
    if (v !== undefined) body[k] = typeof v === 'string' ? v.trim() : v;
  }
  try {
    const res = await fetchImpl('/api/lead', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
    const data = (await res.json().catch(() => null)) as { ok?: boolean; message?: string } | null;
    if (res.ok && data?.ok) return { ok: true, message: data.message ?? 'Saved.' };
    return { ok: false, message: data?.message ?? 'Something went wrong. Please try again.' };
  } catch {
    return { ok: false, message: 'We could not reach the server. Please try again.' };
  }
}

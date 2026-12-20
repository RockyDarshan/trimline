import { getSql } from './db';
import type { StoredLead } from './lead-service';

export async function saveLeadRow(lead: StoredLead): Promise<'created' | 'duplicate'> {
  const sql = getSql();
  const rows = (await sql`
    insert into leads (email, company, role, spend_band, report_id, intent, wants_call)
    values (${lead.email}, ${lead.company ?? null}, ${lead.role ?? null}, ${lead.spendBand ?? null}, ${lead.reportId}, ${lead.intent}, ${lead.wantsCall})
    on conflict (email, report_id, intent) do update set
      wants_call = leads.wants_call or excluded.wants_call,
      company    = coalesce(excluded.company, leads.company),
      role       = coalesce(excluded.role, leads.role),
      spend_band = coalesce(excluded.spend_band, leads.spend_band)
    returning (xmax = 0) as inserted`) as Array<{ inserted: boolean }>;
  return rows[0]?.inserted ? 'created' : 'duplicate';
}

import { nanoid } from 'nanoid';
import { workloadSchema } from './schemas';
import { getSql } from './db';
import type { StoredReport } from '@/types/report';

/** Reports are stored as one JSON document per id. The id is the only thing that makes a report findable. */

const ID_PATTERN = /^[A-Za-z0-9_-]{10}$/;

export function newReportId(): string {
  return nanoid(10);
}

export function isValidReportId(id: string): boolean {
  return ID_PATTERN.test(id);
}

export async function saveReportRow(stored: StoredReport): Promise<void> {
  const sql = getSql();
  const json = JSON.stringify(stored);
  await sql`insert into reports (id, data) values (${stored.report.id}, ${json}::jsonb)`;
}

export async function loadReport(id: string): Promise<StoredReport | null> {
  if (!isValidReportId(id)) return null;
  const sql = getSql();
  const rows = (await sql`select data from reports where id = ${id}`) as Array<{ data: unknown }>;
  const data = rows[0]?.data as StoredReport | undefined;
  if (!data?.report || !workloadSchema.safeParse({ lines: data.lines }).success) return null;
  return data;
}

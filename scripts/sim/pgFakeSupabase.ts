import { spawnSync } from 'node:child_process';

/**
 * Test double for the slice of supabase-js the sync transport uses (from/select/eq/order/range/upsert).
 * Every call is executed as role "authenticated" with a JWT subject, so RLS is enforced by real Postgres.
 * Test-only: never import from application code.
 */
export interface PgTarget {
  host: string;
  port: string;
  user: string;
  db: string;
}

const lit = (v: unknown) => `'${String(v).replace(/'/g, "''")}'`;
const ident = (v: string) => {
  if (!/^[a-z_][a-z0-9_]*$/i.test(v)) throw new Error(`bad identifier ${v}`);
  return v;
};

export function psql(target: PgTarget, sql: string): string {
  const r = spawnSync(
    'psql',
    ['-h', target.host, '-p', target.port, '-U', target.user, '-d', target.db, '-qtAX', '-v', 'ON_ERROR_STOP=1'],
    { input: sql, encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 }
  );
  if (r.status !== 0) throw new Error(`psql: ${(r.stderr || '').trim().split('\n')[0] || 'failed'}`);
  return r.stdout;
}

export class PgFakeSupabase {
  public calls = 0;
  /** Number of upcoming calls that fail like a dropped connection. */
  public failNext = 0;
  constructor(private target: PgTarget, private sub: string) {}

  private exec(stmt: string): string {
    this.calls++;
    if (this.failNext > 0) {
      this.failNext--;
      throw new TypeError('fetch failed');
    }
    return psql(
      this.target,
      `begin;\nset local role authenticated;\n\\o /dev/null\nselect set_config('request.jwt.claim.sub', ${lit(this.sub)}, true);\n\\o\n${stmt};\ncommit;\n`
    );
  }

  from(table: string) {
    const t = ident(table);
    const state = { eq: [] as Array<[string, unknown]>, order: [] as Array<[string, boolean]>, range: null as null | [number, number] };
    const q: any = {
      select: () => q,
      eq: (c: string, v: unknown) => (state.eq.push([ident(c), v]), q),
      order: (c: string, o?: { ascending?: boolean }) => (state.order.push([ident(c), o?.ascending !== false]), q),
      range: (a: number, b: number) => ((state.range = [a, b]), q),
      then: (resolve: any, reject: any) => {
        try {
          const where = state.eq.length ? ' where ' + state.eq.map(([c, v]) => `${c} = ${lit(v)}`).join(' and ') : '';
          const ord = state.order.length ? ' order by ' + state.order.map(([c, asc]) => `${c} ${asc ? 'asc' : 'desc'}`).join(', ') : '';
          const [a, b] = state.range ?? [0, 999];
          const lim = ` limit ${Math.min(b - a + 1, 1000)} offset ${a}`; // emulate the API's 1000-row cap
          const out = this.exec(`select coalesce(json_agg(x), '[]'::json) from (select * from public.${t}${where}${ord}${lim}) x`).trim();
          resolve({ data: JSON.parse(out || '[]'), error: null });
        } catch (e: any) {
          if (e instanceof TypeError) reject(e);
          else resolve({ data: null, error: { message: e.message } });
        }
      },
      upsert: async (rows: any[], opts: { onConflict: string; ignoreDuplicates?: boolean }) => {
        try {
          if (!rows.length) return { error: null };
          const cols = Object.keys(rows[0]).map(ident);
          const conflict = opts.onConflict.split(',').map((c) => ident(c.trim()));
          const sets = cols.filter((c) => !conflict.includes(c)).map((c) => `${c} = excluded.${c}`);
          const action = opts.ignoreDuplicates ? 'do nothing' : `do update set ${sets.join(', ')}`;
          const json = JSON.stringify(rows);
          this.exec(
            `insert into public.${t} (${cols.join(',')}) select ${cols.join(',')} from json_populate_recordset(null::public.${t}, $q$${json}$q$::json) ` +
              `on conflict (${conflict.join(',')}) ${action}`
          );
          return { error: null };
        } catch (e: any) {
          if (e instanceof TypeError) throw e;
          return { error: { message: e.message } };
        }
      }
    };
    return q;
  }
}

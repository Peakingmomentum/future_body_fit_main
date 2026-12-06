// In-browser stand-in for the Supabase client used by the public demo.
// Reads and writes go to an in-memory copy of the sample data (reset on reload).
// Nothing leaves the browser: no database, storage, auth or edge-function calls.
import { createSeed, demoOrg, demoExercises, curatedWorkouts, toGeneratedWorkout } from './demoData';
import { DEMO_USER_ID, DEMO_EMAIL, demoImage } from './config';

type Row = Record<string, any>;
type Filter = (r: Row) => boolean;

const db: Record<string, Row[]> = createSeed();
const table = (name: string) => (db[name] ??= []);
const uid = () =>
  (typeof crypto !== 'undefined' && 'randomUUID' in crypto)
    ? crypto.randomUUID()
    : `id-${Date.now()}-${Math.random().toString(16).slice(2)}`;
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const clone = <T,>(v: T): T => (v === undefined ? v : JSON.parse(JSON.stringify(v)));

const likeToRegex = (pattern: string, flags: string) =>
  new RegExp('^' + String(pattern).replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/%/g, '.*').replace(/_/g, '.') + '$', flags);

class Query implements PromiseLike<any> {
  private filters: Filter[] = [];
  private orders: { col: string; asc: boolean }[] = [];
  private lim: number | null = null;
  private rangeFrom: number | null = null;
  private rangeTo: number | null = null;
  private mode: 'select' | 'insert' | 'update' | 'upsert' | 'delete' = 'select';
  private payload: any = null;
  private conflict = 'id';
  private singleMode: 'one' | 'maybe' | null = null;
  private head = false;
  private wantCount = false;
  private returning = false;

  constructor(private name: string) {}

  select(_cols?: string, opts?: { count?: string; head?: boolean }) {
    if (this.mode !== 'select') this.returning = true;
    if (opts?.count) this.wantCount = true;
    if (opts?.head) this.head = true;
    return this;
  }
  insert(rows: Row | Row[]) { this.mode = 'insert'; this.payload = rows; return this; }
  update(values: Row) { this.mode = 'update'; this.payload = values; return this; }
  upsert(rows: Row | Row[], opts?: { onConflict?: string }) {
    this.mode = 'upsert'; this.payload = rows; if (opts?.onConflict) this.conflict = opts.onConflict; return this;
  }
  delete() { this.mode = 'delete'; return this; }

  eq(c: string, v: any) { this.filters.push((r) => r[c] === v || (r[c] != null && v != null && String(r[c]) === String(v))); return this; }
  neq(c: string, v: any) { this.filters.push((r) => r[c] !== v); return this; }
  gt(c: string, v: any) { this.filters.push((r) => r[c] > v); return this; }
  gte(c: string, v: any) { this.filters.push((r) => r[c] >= v); return this; }
  lt(c: string, v: any) { this.filters.push((r) => r[c] < v); return this; }
  lte(c: string, v: any) { this.filters.push((r) => r[c] <= v); return this; }
  in(c: string, vals: any[]) { this.filters.push((r) => vals.includes(r[c])); return this; }
  is(c: string, v: any) { this.filters.push((r) => (v === null ? r[c] == null : r[c] === v)); return this; }
  like(c: string, p: string) { const re = likeToRegex(p, ''); this.filters.push((r) => re.test(String(r[c] ?? ''))); return this; }
  ilike(c: string, p: string) { const re = likeToRegex(p, 'i'); this.filters.push((r) => re.test(String(r[c] ?? ''))); return this; }
  match(obj: Row) { Object.entries(obj).forEach(([k, v]) => this.eq(k, v)); return this; }
  contains(c: string, v: any) {
    this.filters.push((r) => Array.isArray(r[c]) && (Array.isArray(v) ? v : [v]).every((x) => r[c].includes(x)));
    return this;
  }
  not() { return this; }
  or() { return this; }
  filter() { return this; }
  textSearch() { return this; }
  order(col: string, opts?: { ascending?: boolean }) { this.orders.push({ col, asc: opts?.ascending !== false }); return this; }
  limit(n: number) { this.lim = n; return this; }
  range(from: number, to: number) { this.rangeFrom = from; this.rangeTo = to; return this; }
  single() { this.singleMode = 'one'; return this; }
  maybeSingle() { this.singleMode = 'maybe'; return this; }
  abortSignal() { return this; }
  throwOnError() { return this; }

  private matches(r: Row) { return this.filters.every((f) => f(r)); }

  private run(): { data: any; error: any; count?: number | null; status: number } {
    const rows = table(this.name);
    let result: Row[] = [];

    if (this.mode === 'insert' || this.mode === 'upsert') {
      const incoming = (Array.isArray(this.payload) ? this.payload : [this.payload]).map(clone);
      const keys = this.conflict.split(',').map((k) => k.trim());
      for (const item of incoming) {
        const existing = this.mode === 'upsert'
          ? rows.find((r) => keys.every((k) => item[k] !== undefined && String(r[k]) === String(item[k])))
          : undefined;
        if (existing) {
          Object.assign(existing, item, { updated_at: new Date().toISOString() });
          result.push(existing);
        } else {
          const row = { id: uid(), created_at: new Date().toISOString(), ...item };
          rows.push(row);
          result.push(row);
        }
      }
    } else if (this.mode === 'update') {
      result = rows.filter((r) => this.matches(r));
      result.forEach((r) => Object.assign(r, clone(this.payload), { updated_at: new Date().toISOString() }));
    } else if (this.mode === 'delete') {
      result = rows.filter((r) => this.matches(r));
      db[this.name] = rows.filter((r) => !this.matches(r));
    } else {
      result = rows.filter((r) => this.matches(r));
      for (const o of [...this.orders].reverse()) {
        result = [...result].sort((a, b) => {
          const x = a[o.col], y = b[o.col];
          if (x === y) return 0;
          if (x == null) return 1;
          if (y == null) return -1;
          return (x > y ? 1 : -1) * (o.asc ? 1 : -1);
        });
      }
      if (this.rangeFrom != null) result = result.slice(this.rangeFrom, (this.rangeTo ?? result.length) + 1);
      if (this.lim != null) result = result.slice(0, this.lim);
    }

    const count = this.wantCount ? result.length : null;
    if (this.head) return { data: null, error: null, count, status: 200 };
    if (this.mode !== 'select' && !this.returning && !this.singleMode) return { data: null, error: null, count, status: 201 };

    const data = clone(result);
    if (this.singleMode === 'one') {
      if (data.length !== 1 && !(this.mode !== 'select' && data.length > 0)) {
        return { data: null, error: { message: 'No rows found (demo)', code: 'PGRST116' }, count, status: 406 };
      }
      return { data: data[0], error: null, count, status: 200 };
    }
    if (this.singleMode === 'maybe') return { data: data[0] ?? null, error: null, count, status: 200 };
    return { data, error: null, count, status: 200 };
  }

  then<T1 = any, T2 = never>(onFulfilled?: ((v: any) => T1 | PromiseLike<T1>) | null, onRejected?: ((e: any) => T2 | PromiseLike<T2>) | null) {
    return wait(60).then(() => this.run()).then(onFulfilled, onRejected);
  }
}

// ---------- auth ----------
const demoUser = {
  id: DEMO_USER_ID,
  email: DEMO_EMAIL,
  aud: 'authenticated',
  role: 'authenticated',
  app_metadata: { provider: 'demo' },
  user_metadata: { full_name: 'Jordan Sample' },
  created_at: new Date().toISOString(),
};
const demoSession = {
  access_token: 'demo',
  refresh_token: 'demo',
  token_type: 'bearer',
  expires_in: 3600,
  expires_at: Math.floor(Date.now() / 1000) + 3600,
  user: demoUser,
};

const auth = {
  getSession: async () => ({ data: { session: demoSession }, error: null }),
  getUser: async () => ({ data: { user: demoUser }, error: null }),
  onAuthStateChange: (cb: (event: string, session: any) => void) => {
    setTimeout(() => cb('SIGNED_IN', demoSession), 0);
    return { data: { subscription: { unsubscribe: () => {} } } };
  },
  signInWithPassword: async () => ({ data: { user: demoUser, session: demoSession }, error: null }),
  signUp: async () => ({ data: { user: demoUser, session: demoSession }, error: null }),
  signInWithOAuth: async () => ({ data: {}, error: null }),
  signInWithOtp: async () => ({ data: {}, error: null }),
  setSession: async () => ({ data: { session: demoSession, user: demoUser }, error: null }),
  refreshSession: async () => ({ data: { session: demoSession, user: demoUser }, error: null }),
  resetPasswordForEmail: async () => ({ data: {}, error: null }),
  updateUser: async () => ({ data: { user: demoUser }, error: null }),
  // Demo visitors stay signed in as the sample member.
  signOut: async () => ({ error: null }),
};

// ---------- storage: uploads stay in this browser tab only ----------
const localFiles = new Map<string, string>();
const storage = {
  from: (bucket: string) => ({
    upload: async (path: string, file: Blob) => {
      try { localFiles.set(`${bucket}/${path}`, URL.createObjectURL(file)); } catch { /* ignore */ }
      return { data: { path }, error: null };
    },
    getPublicUrl: (path: string) => ({
      data: { publicUrl: localFiles.get(`${bucket}/${path}`) ?? demoImage('day1') },
    }),
    remove: async () => ({ data: [], error: null }),
    list: async () => ({ data: [], error: null }),
    createSignedUrl: async (path: string) => ({ data: { signedUrl: localFiles.get(`${bucket}/${path}`) ?? demoImage('day1') }, error: null }),
  }),
};

// ---------- canned "AI" / edge-function answers ----------
const FOCUS_TYPES: Record<string, string[]> = {
  full_body: ['Full Body'], upper_body: ['Upper Body'], lower_body: ['Lower Body'], core: ['Core & Abs'],
  cardio: ['Conditioning & Cardio'], conditioning: ['Conditioning & Cardio'], speed_agility: ['Speed & Agility'], mobility: ['Mobility'],
};
let workoutPick = 0;

async function invoke(name: string, opts?: { body?: any }) {
  const body = opts?.body ?? {};
  await wait(name.startsWith('generate') ? 1400 : 500);
  switch (name) {
    case 'generate-workout': {
      const types = FOCUS_TYPES[body.focusArea] ?? ['Full Body'];
      const pool = curatedWorkouts.filter((w) => types.includes(w.type));
      const list = pool.length ? pool : curatedWorkouts;
      const w = list[workoutPick++ % list.length];
      return { data: { workout: toGeneratedWorkout(w), demo: true }, error: null };
    }
    case 'swap-exercise': {
      const current: string[] = body.currentExercises ?? [];
      const options = demoExercises.filter((e) => !current.includes(e.name));
      const e = options[Math.floor(Math.random() * options.length)] ?? demoExercises[0];
      return {
        data: { exercise: { name: e.name, sets: 3, reps: '10-12', rest: '60s', description: e.description, targetMuscles: e.target_muscles, tips: e.description ? [e.description] : [] } },
        error: null,
      };
    }
    case 'generate-clone-transformation':
    case 'generate-transformation':
      return { data: { image: demoImage('week12'), faceSwapApplied: false, demo: true }, error: null };
    case 'generate-pace-milestone': {
      const wk = Number(body.weekNumber) || 8;
      const known = [2, 4, 6, 8, 10, 12];
      const nearest = known.reduce((a, b) => (Math.abs(b - wk) < Math.abs(a - wk) ? b : a), 8);
      return { data: { imageUrl: demoImage(`week${nearest}`), demo: true }, error: null };
    }
    case 'create-checkout':
      return { data: { demo: true, message: 'Demo — no payment was taken.' }, error: null };
    default:
      return { data: { demo: true, message: 'Demo — nothing was changed.' }, error: null };
  }
}

const rpc = async (fn: string, _args?: any) => {
  await wait(40);
  if (fn === 'get_org_branding') return { data: [clone(table('organizations')[0] ?? demoOrg)], error: null };
  return { data: null, error: null };
};

const channel = () => {
  const ch: any = { on: () => ch, subscribe: () => ch, unsubscribe: async () => 'ok' };
  return ch;
};

export const mockSupabase = {
  from: (name: string) => new Query(name),
  rpc,
  auth,
  storage,
  functions: { invoke },
  channel,
  removeChannel: async () => 'ok',
  removeAllChannels: async () => [],
};

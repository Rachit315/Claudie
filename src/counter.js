import { useCallback, useEffect, useRef, useState } from 'react';

/*
 * Global "stickers copied" counter.
 *
 * Backend: one Postgres row behind two Supabase RPCs (supabase/migrations/).
 * The browser never touches the table; it calls add_copies(n, batch), which
 * increments atomically and is idempotent per batch id.
 *
 * Exactly-once, end to end:
 *  - copies accumulate in `pending` (localStorage, shared by every tab)
 *  - a flush moves up to 50 of them into a *batch* with a fresh UUID, stored
 *    before it's sent; the batch is cleared only once the server confirms it
 *  - a retry, a resend after the tab closed mid-request, or a second tab all
 *    reuse that same id, and the server counts each id once
 *  - flushes are serialized across tabs with the Web Locks API
 *
 * Feel: your own copy shows instantly (optimistic), the number never goes
 * backwards, and other visitors' copies arrive every 20s / on tab focus.
 * With no Supabase env vars it falls back to a per-browser count.
 */

const URL = import.meta.env.VITE_SUPABASE_URL;
const KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;
export const COUNTER_IS_GLOBAL = Boolean(URL && KEY);

const PENDING_KEY = 'claudie.pendingCopies'; // copies not yet put in a batch
const BATCH_KEY = 'claudie.copyBatch'; // {id, n}: sent or about to be, not yet confirmed
const TOTAL_KEY = 'claudie.lastTotal'; // last confirmed global total (instant first paint)
const LOCAL_KEY = 'claudie.copies'; // fallback: per-browser count
const LOCK = 'claudie-copy-flush';
const MAX_BATCH = 50; // matches the server-side cap
const FLUSH_DELAY = 700;
const POLL_MS = 20000;

const readInt = (k) => {
  try {
    return Math.max(0, parseInt(localStorage.getItem(k), 10) || 0);
  } catch {
    return 0;
  }
};
const readBatch = () => {
  try {
    const b = JSON.parse(localStorage.getItem(BATCH_KEY));
    return b && typeof b.id === 'string' && b.n > 0 ? b : null;
  } catch {
    return null;
  }
};
const store = (k, v) => {
  try {
    if (v === null) localStorage.removeItem(k);
    else localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v));
  } catch {
    /* private mode: still works for this tab, just not durably */
  }
};
const uuid = () =>
  crypto.randomUUID?.() ??
  '10000000-1000-4000-8000-100000000000'.replace(/[018]/g, (c) => (c ^ (crypto.getRandomValues(new Uint8Array(1))[0] & (15 >> (c / 4)))).toString(16));

// Serialize flushes across tabs. Without Web Locks (very old browsers) the
// server-side batch ids still prevent double counting.
const withLock = (fn) => (navigator.locks?.request ? navigator.locks.request(LOCK, fn) : fn());

async function rpc(name, body, { keepalive = false } = {}) {
  const res = await fetch(`${URL}/rest/v1/rpc/${name}`, {
    method: 'POST',
    keepalive,
    headers: { apikey: KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify(body ?? {}),
  });
  if (!res.ok) throw new Error(`${name} failed: ${res.status}`);
  const value = Number(await res.json());
  if (!Number.isFinite(value)) throw new Error(`${name}: bad response`);
  return value;
}

/** @returns {{ count: number|null, record: () => void }} count is null until known */
export function useCopyCounter() {
  const [server, setServer] = useState(() => (COUNTER_IS_GLOBAL ? readInt(TOTAL_KEY) || null : readInt(LOCAL_KEY)));
  // copies this browser has made that the server hasn't confirmed yet
  const [unconfirmed, setUnconfirmed] = useState(() => (COUNTER_IS_GLOBAL ? readInt(PENDING_KEY) + (readBatch()?.n || 0) : 0));
  const shown = useRef(0);
  const timer = useRef();
  const backoff = useRef(1000);

  const sync = useCallback(() => setUnconfirmed(readInt(PENDING_KEY) + (readBatch()?.n || 0)), []);

  // the first answer from the server on each page load is the truth (it beats a
  // stale cached total); after that the number only ever moves forward
  const authoritative = useRef(false);
  const acceptTotal = useCallback((t, { fresh = false } = {}) => {
    setServer((prev) => {
      const next = fresh && !authoritative.current ? t : Math.max(prev ?? 0, t);
      if (fresh) authoritative.current = true;
      store(TOTAL_KEY, String(next));
      return next;
    });
  }, []);

  const schedule = useCallback((ms) => {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => flushRef.current(), ms);
  }, []);

  const flush = useCallback(
    ({ keepalive = false } = {}) =>
      withLock(async () => {
        let batch = readBatch();
        if (!batch) {
          const n = Math.min(readInt(PENDING_KEY), MAX_BATCH);
          if (n <= 0) return;
          batch = { id: uuid(), n };
          // persist the batch *before* sending, so a crash can only resend it
          store(BATCH_KEY, batch);
          store(PENDING_KEY, String(readInt(PENDING_KEY) - n));
        }
        try {
          const total = await rpc('add_copies', { n: batch.n, batch: batch.id }, { keepalive });
          store(BATCH_KEY, null); // confirmed: this batch is counted exactly once
          acceptTotal(total);
          backoff.current = 1000;
          sync();
          if (readInt(PENDING_KEY) > 0) schedule(FLUSH_DELAY); // more arrived meanwhile
        } catch {
          backoff.current = Math.min(backoff.current * 2, 60000);
          schedule(backoff.current); // retry later with the same batch id
        }
      }),
    [acceptTotal, schedule, sync]
  );
  const flushRef = useRef(flush);
  flushRef.current = flush;

  useEffect(() => {
    if (!COUNTER_IS_GLOBAL) return undefined;
    let alive = true;
    const refresh = () =>
      rpc('get_copy_count')
        .then((t) => alive && acceptTotal(t, { fresh: true }))
        .catch(() => {});
    refresh();
    // anything left over from a previous visit (or a closed tab) goes out now
    if (readBatch() || readInt(PENDING_KEY)) schedule(300);

    const poll = setInterval(() => document.visibilityState === 'visible' && refresh(), POLL_MS);
    const onVisibility = () => {
      if (document.visibilityState === 'visible') refresh();
      else flush({ keepalive: true }); // leaving: send now; `keepalive` survives the tab closing
    };
    const onHide = () => flush({ keepalive: true });
    const onStorage = (e) => {
      if (e.key === PENDING_KEY || e.key === BATCH_KEY) sync();
      if (e.key === TOTAL_KEY && e.newValue) acceptTotal(parseInt(e.newValue, 10) || 0);
    };
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pagehide', onHide);
    window.addEventListener('storage', onStorage);
    return () => {
      alive = false;
      clearInterval(poll);
      clearTimeout(timer.current);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pagehide', onHide);
      window.removeEventListener('storage', onStorage);
    };
  }, [acceptTotal, flush, schedule, sync]);

  const record = useCallback(() => {
    if (!COUNTER_IS_GLOBAL) {
      setServer((n) => {
        const next = (n ?? 0) + 1;
        store(LOCAL_KEY, String(next));
        return next;
      });
      return;
    }
    store(PENDING_KEY, String(readInt(PENDING_KEY) + 1));
    sync();
    schedule(FLUSH_DELAY); // batch rapid copies into one request
  }, [schedule, sync]);

  // what the visitor sees: confirmed total + their own unconfirmed copies
  let count = server === null ? null : server + unconfirmed;
  if (count !== null && authoritative.current) {
    count = Math.max(count, shown.current);
    shown.current = count;
  }
  return { count, record };
}

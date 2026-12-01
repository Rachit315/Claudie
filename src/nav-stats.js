import { useEffect, useState } from 'react';
import { SITE } from './config.js';

/*
 * Data for the two nav badges.
 *
 *  useVisitorCount() – unique visitors, counted once per browser. Each browser
 *    keeps a random id; register_visit(id) (Supabase, see supabase/migrations/)
 *    counts an id only the first time it's seen, so reloads, new tabs and repeat
 *    visits never inflate the number. Refreshes every minute while visible.
 *
 *  useGitHubStars() – the repo's star count from GitHub's public API, cached
 *    for 10 minutes so visitors never get near the 60-requests/hour limit.
 *
 * Both start from the last value this browser saw (instant first paint, no
 * layout jump) and return null when unknown, so the UI can hold its space.
 */

const SB_URL = import.meta.env.VITE_SUPABASE_URL;
const SB_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;
export const VISITORS_ENABLED = Boolean(SB_URL && SB_KEY);

const VISITOR_ID_KEY = 'claudie.visitorId';
const VISITORS_KEY = 'claudie.visitors';
const STARS_KEY = 'claudie.stars';
const VISITOR_POLL_MS = 60_000;
const STARS_TTL_MS = 10 * 60_000;

const read = (k) => {
  try {
    return localStorage.getItem(k);
  } catch {
    return null;
  }
};
const write = (k, v) => {
  try {
    localStorage.setItem(k, v);
  } catch {
    /* private mode: works for this page, just not remembered */
  }
};
const uuid = () =>
  crypto.randomUUID?.() ??
  '10000000-1000-4000-8000-100000000000'.replace(/[018]/g, (c) => (c ^ (crypto.getRandomValues(new Uint8Array(1))[0] & (15 >> (c / 4)))).toString(16));

function visitorId() {
  let id = read(VISITOR_ID_KEY);
  if (!/^[0-9a-f-]{36}$/i.test(id || '')) {
    id = uuid();
    write(VISITOR_ID_KEY, id);
  }
  return id;
}

async function rpc(name, body) {
  const res = await fetch(`${SB_URL}/rest/v1/rpc/${name}`, {
    method: 'POST',
    headers: { apikey: SB_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify(body ?? {}),
  });
  if (!res.ok) throw new Error(`${name}: ${res.status}`);
  const n = Number(await res.json());
  if (!Number.isFinite(n)) throw new Error(`${name}: bad response`);
  return n;
}

/** @returns {number|null} */
export function useVisitorCount() {
  const [count, setCount] = useState(() => {
    const cached = parseInt(read(VISITORS_KEY), 10);
    return VISITORS_ENABLED && cached > 0 ? cached : null;
  });

  useEffect(() => {
    if (!VISITORS_ENABLED) return undefined;
    let alive = true;
    const accept = (n) => {
      if (!alive) return;
      setCount(n);
      write(VISITORS_KEY, String(n));
    };
    // registering is idempotent, so it doubles as the first read. Local
    // development only reads the count, so working on the site never inflates it.
    const local = /^(localhost|127\.0\.0\.1|\[::1\])$|\.localhost$/.test(location.hostname);
    (local ? rpc('get_visitor_count') : rpc('register_visit', { visitor: visitorId() })).then(accept).catch(() => {});

    const refresh = () => document.visibilityState === 'visible' && rpc('get_visitor_count').then(accept).catch(() => {});
    const poll = setInterval(refresh, VISITOR_POLL_MS);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      alive = false;
      clearInterval(poll);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, []);

  return count;
}

/** owner/repo from SITE.github, or null if it isn't a github.com repo link */
export const GITHUB_REPO = (() => {
  try {
    const u = new URL(SITE.github);
    const [owner, repo] = u.pathname.split('/').filter(Boolean);
    return u.hostname === 'github.com' && owner && repo ? { owner, repo: repo.replace(/\.git$/, ''), url: `https://github.com/${owner}/${repo}` } : null;
  } catch {
    return null;
  }
})();

/** @returns {number|null} */
export function useGitHubStars() {
  const [stars, setStars] = useState(() => {
    try {
      const c = JSON.parse(read(STARS_KEY));
      return Number.isFinite(c?.n) ? c.n : null;
    } catch {
      return null;
    }
  });

  useEffect(() => {
    if (!GITHUB_REPO) return undefined;
    try {
      const c = JSON.parse(read(STARS_KEY));
      if (Number.isFinite(c?.n) && Date.now() - c.t < STARS_TTL_MS) return undefined; // fresh enough
    } catch {
      /* no cache */
    }
    const ac = new AbortController();
    fetch(`https://api.github.com/repos/${GITHUB_REPO.owner}/${GITHUB_REPO.repo}`, {
      headers: { Accept: 'application/vnd.github+json' },
      signal: ac.signal,
    })
      .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      .then((d) => {
        const n = Number(d.stargazers_count);
        if (!Number.isFinite(n)) return;
        setStars(n);
        write(STARS_KEY, JSON.stringify({ n, t: Date.now() }));
      })
      .catch(() => {}); // rate-limited or offline: keep the cached number (or hide it)
    return () => ac.abort();
  }, []);

  return stars;
}

/** 1,234 → "1.2k", like GitHub's own button */
export const compact = (n) => (n < 1000 ? String(n) : `${(n / 1000).toFixed(n < 10_000 ? 1 : 0).replace(/\.0$/, '')}k`);

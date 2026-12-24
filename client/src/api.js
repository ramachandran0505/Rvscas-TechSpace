import { useEffect, useState, useCallback } from 'react';

const TOKEN_KEY = import.meta.env.BASE_URL === '/' ? 'ds_token' : 'rvscas2k25_token';
const BASE = (import.meta.env.VITE_API_URL || import.meta.env.API_URL || 'http://localhost:5001/api').replace(/\/$/, '');

export const getToken = () => {
  try { return localStorage.getItem(TOKEN_KEY); } catch { return null; }
};

export const setToken = (t) => {
  try {
    if (t) localStorage.setItem(TOKEN_KEY, t);
    else localStorage.removeItem(TOKEN_KEY);
  } catch { /* storage unavailable */ }
};

const inflight = new Map();

function abortErr() {
  return typeof DOMException !== 'undefined'
    ? new DOMException('The operation was aborted.', 'AbortError')
    : Object.assign(new Error('Aborted'), { name: 'AbortError' });
}

export async function api(path, { method = 'GET', body, auth = false, signal, cache } = {}) {
  const mode = cache || (auth ? 'no-store' : 'default');
  if (signal?.aborted) throw abortErr();

  // Yield a microtask for abortable reads so React StrictMode unmount cancels cleanly before socket dispatch.
  if (method === 'GET' && signal) {
    await Promise.resolve();
    if (signal.aborted) throw abortErr();
  }

  const canDedupe = method === 'GET' && body === undefined && !auth && mode !== 'no-store';
  const key = canDedupe ? `${BASE}${path}` : '';

  const runFetch = async (fetchSignal) => {
    const headers = {};
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    if (auth) {
      const token = getToken();
      if (token) headers.Authorization = `Bearer ${token}`;
    }
    let res;
    try {
      res = await fetch(BASE + path, {
        method,
        headers,
        body: body !== undefined ? JSON.stringify(body) : undefined,
        signal: fetchSignal,
        cache: mode,
      });
    } catch (err) {
      if (err?.name === 'AbortError') throw err;
      throw new Error('Cannot reach the server. If it was idle, wait about 30 seconds and try again.');
    }
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      if (res.status === 401 && auth) {
        setToken(null);
        window.dispatchEvent(new CustomEvent('ds-logout', { detail: { expired: true } }));
      }
      throw new Error(data.message || `Request failed (${res.status})`);
    }
    return data;
  };

  if (!canDedupe) return runFetch(signal);

  let entry = inflight.get(key);
  if (!entry) {
    const ctrl = new AbortController();
    entry = { subs: 0, ctrl, promise: null };
    entry.promise = runFetch(ctrl.signal).finally(() => inflight.delete(key));
    inflight.set(key, entry);
  }
  entry.subs += 1;

  return new Promise((resolve, reject) => {
    const onAbort = () => {
      entry.subs -= 1;
      if (entry.subs <= 0) entry.ctrl.abort();
      reject(abortErr());
    };
    signal?.addEventListener('abort', onAbort, { once: true });
    entry.promise.then(
      (val) => { signal?.removeEventListener('abort', onAbort); resolve(val); },
      (err) => { signal?.removeEventListener('abort', onAbort); reject(err); }
    );
  });
}

export function useFetch(path, auth = false, { skip = false } = {}) {
  const [state, setState] = useState({ data: null, loading: !skip, error: null });
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (skip || !path) {
      setState({ data: null, loading: false, error: null });
      return undefined;
    }
    const ctrl = new AbortController();
    let live = true;
    setState((s) => ({ ...s, loading: true, error: null }));
    api(path, { auth, signal: ctrl.signal, cache: tick > 0 || auth ? 'no-store' : 'default' })
      .then((data) => {
        if (live) setState({ data, loading: false, error: null });
      })
      .catch((error) => {
        if (live && error?.name !== 'AbortError') {
          setState({ data: null, loading: false, error: error.message });
        }
      });
    return () => {
      live = false;
      ctrl.abort();
    };
  }, [path, auth, skip, tick]);

  const reload = useCallback(() => setTick((t) => t + 1), []);
  return { ...state, reload };
}

export const fmtDate = (d, opts = { day: 'numeric', month: 'short', year: 'numeric' }) =>
  d ? new Date(d).toLocaleDateString('en-IN', opts) : '';

import { useEffect, useState, useCallback } from 'react';

const BASE = (import.meta.env.VITE_API_URL || import.meta.env.API_URL || 'http://localhost:5001/api').replace(/\/$/, '');

export const getToken = () => {
  try { return localStorage.getItem('ds_token'); } catch { return null; }
};

export const setToken = (t) => {
  try {
    if (t) localStorage.setItem('ds_token', t);
    else localStorage.removeItem('ds_token');
  } catch { /* storage unavailable */ }
};

export async function api(path, { method = 'GET', body, auth = false, signal, cache } = {}) {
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
      signal,
      cache: cache || (auth ? 'no-store' : 'default'),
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

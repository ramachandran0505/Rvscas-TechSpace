import { useEffect } from 'react';

const SITE = 'RVSCAS Tech Space';
const DEFAULT_DESC = 'Innovation portal of the Department of MCA, RVS College of Arts and Science, Sulur, Coimbatore.';

function setMeta(attr, key, val) {
  let el = document.head.querySelector(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', val);
}

export function Seo({ title, description = DEFAULT_DESC, path = '/', jsonLd, noindex = false }) {
  useEffect(() => {
    const fullTitle = title ? `${title} | ${SITE}` : `${SITE} — Department of MCA Innovation Portal`;
    document.title = fullTitle;
    const url = `${window.location.origin}${import.meta.env.BASE_URL.slice(0, -1)}${path}`;
    setMeta('name', 'description', description);
    setMeta('property', 'og:title', fullTitle);
    setMeta('property', 'og:description', description);
    setMeta('property', 'og:url', url);
    setMeta('property', 'og:image', `${window.location.origin}${import.meta.env.BASE_URL.slice(0, -1)}/hero-globe.webp`);
    setMeta('name', 'twitter:title', fullTitle);
    setMeta('name', 'twitter:description', description);
    setMeta('name', 'twitter:image', `${window.location.origin}${import.meta.env.BASE_URL.slice(0, -1)}/hero-globe.webp`);

    let canon = document.head.querySelector('link[rel="canonical"]');
    if (!canon) {
      canon = document.createElement('link');
      canon.setAttribute('rel', 'canonical');
      document.head.appendChild(canon);
    }
    canon.setAttribute('href', url);

    const scriptId = 'ds-jsonld';
    const prev = document.getElementById(scriptId);
    if (prev) prev.remove();
    if (jsonLd) {
      const s = document.createElement('script');
      s.id = scriptId;
      s.type = 'application/ld+json';
      s.textContent = JSON.stringify(jsonLd);
      document.head.appendChild(s);
    }
    let robots = document.head.querySelector('meta[name="robots"]');
    if (noindex) {
      if (!robots) {
        robots = document.createElement('meta');
        robots.setAttribute('name', 'robots');
        document.head.appendChild(robots);
      }
      robots.setAttribute('content', 'noindex, nofollow');
    } else if (robots) {
      robots.remove();
    }
    return () => {
      const el = document.getElementById(scriptId);
      if (el) el.remove();
      if (noindex) {
        document.head.querySelector('meta[name="robots"]')?.remove();
      }
    };
  }, [title, description, path, jsonLd, noindex]);

  return null;
}

// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

/** Exécute le Service Worker réel (gabarit) dans un bac à sable avec Cache Storage simulé. */
const BASE = 'https://joebar95.github.io/optimist-monday/';
const template = readFileSync('sw/sw-template.js', 'utf8');

class MemCache {
  store = new Map<string, { body: string; status: number }>();
  key(r: unknown) { const u = typeof r === 'string' ? r : (r as { url: string }).url; const url = new URL(u, BASE); url.search = ''; return url.href; }
  async addAll(reqs: { url: string }[]) { for (const r of reqs) { const res = await sandbox.fetch(r); this.store.set(this.key(r), { body: await res.text(), status: res.status }); } }
  async put(r: unknown, res: Response) { this.store.set(this.key(r), { body: await res.text(), status: res.status }); }
  async match(r: unknown) { const e = this.store.get(this.key(r)); return e ? new Response(e.body, { status: e.status }) : undefined; }
}
const caches = {
  all: new Map<string, MemCache>(),
  async open(n: string) { if (!this.all.has(n)) this.all.set(n, new MemCache()); return this.all.get(n)!; },
  async keys() { return [...this.all.keys()]; },
  async delete(n: string) { return this.all.delete(n); },
};
let online = true;
const listeners: Record<string, ((e: unknown) => void)[]> = {};
let skipped = false;
const sandbox: Record<string, unknown> & { fetch: (r: unknown) => Promise<Response> } = {
  fetch: async (r: unknown) => {
    if (!online) throw new TypeError('Network error');
    const url = typeof r === 'string' ? r : (r as { url: string }).url;
    return new Response(`contenu:${new URL(url, BASE).pathname}`, { status: 200 });
  },
};

function load(version: string, urls: string[]) {
  for (const k of Object.keys(listeners)) delete listeners[k];
  const code = template.replace('__SW_VERSION__', version).replace('"__PRECACHE_URLS__"', JSON.stringify(urls));
  const self = {
    location: new URL(`${BASE}sw.js`),
    addEventListener: (t: string, f: (e: unknown) => void) => { (listeners[t] ??= []).push(f); },
    skipWaiting: () => { skipped = true; },
    clients: { claim: async () => {} },
  };
  Object.assign(sandbox, {
    self, caches, URL, Response, Promise, console,
    Request: class { url: string; method = 'GET'; mode = 'cors'; constructor(u: string) { this.url = new URL(u, BASE).href; } },
  });
  vm.runInNewContext(code, { ...sandbox }); // contexte neuf, comme un nouveau Service Worker
}

async function dispatch(type: string, extra: Record<string, unknown> = {}) {
  let waited: Promise<unknown> | undefined; let responded: Promise<Response> | undefined;
  const event = { ...extra, waitUntil: (p: Promise<unknown>) => { waited = p; }, respondWith: (p: Promise<Response>) => { responded = p; } };
  for (const l of listeners[type] ?? []) l(event);
  if (waited) await waited;
  return responded ? await responded : undefined;
}

const req = (path: string, mode = 'no-cors') => ({ method: 'GET', mode, url: new URL(path, BASE).href });
const URLS = ['./', './index.html', './assets/index-abc.js', './assets/index-abc.css', './icons/icon-192.png', './manifest.webmanifest'];

describe('Fonctionnement hors ligne (Service Worker)', () => {
  it("pré-cache toute l'application à l'installation", async () => {
    load('1.0.0-a', URLS);
    await dispatch('install');
    await dispatch('activate');
    const cache = await caches.open('optimist-monday-1.0.0-a');
    expect(cache.store.size).toBe(URLS.length);
  });

  it('sert interface, JS, CSS et icônes sans réseau', async () => {
    online = false;
    const nav = await dispatch('fetch', { request: req(`${BASE}#/idees`, 'navigate') });
    expect(await nav!.text()).toBe('contenu:/optimist-monday/index.html');
    const deep = await dispatch('fetch', { request: req(`${BASE}idees`, 'navigate') });
    expect(deep!.status).toBe(200);
    for (const p of ['assets/index-abc.js', 'assets/index-abc.css', 'icons/icon-192.png', 'assets/index-abc.js?v=2']) {
      const r = await dispatch('fetch', { request: req(p) });
      expect(r!.status).toBe(200);
    }
    const missing = await dispatch('fetch', { request: req('assets/inconnu.js') });
    expect(missing!.status).toBe(504);
    online = true;
  });

  it("ignore les requêtes externes et non-GET (aucune interception)", async () => {
    expect(await dispatch('fetch', { request: { method: 'POST', mode: 'cors', url: `${BASE}x` } })).toBeUndefined();
    expect(await dispatch('fetch', { request: { method: 'GET', mode: 'cors', url: 'https://example.com/a.js' } })).toBeUndefined();
  });

  it("mise à jour : attend l'accord de l'utilisateur, puis supprime uniquement l'ancien cache applicatif", async () => {
    caches.all.set('autre-cache', new MemCache());
    load('1.0.1-b', URLS);
    skipped = false;
    await dispatch('install');
    expect(skipped).toBe(false); // pas d'activation forcée
    await dispatch('message', { data: { type: 'SKIP_WAITING' } });
    expect(skipped).toBe(true);
    await dispatch('activate');
    const keys = await caches.keys();
    expect(keys).toContain('optimist-monday-1.0.1-b');
    expect(keys).not.toContain('optimist-monday-1.0.0-a');
    expect(keys).toContain('autre-cache');
  });

  it("ne touche jamais aux données utilisateur (IndexedDB)", () => {
    expect(template).not.toMatch(/indexedDB|deleteDatabase|localStorage/);
  });
});

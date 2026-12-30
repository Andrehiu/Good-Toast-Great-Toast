import { runInNewContext } from 'node:vm';
import { expect, test } from 'vitest';
import { serviceWorker } from '../../scripts/service-worker';

// Runs the generated worker against a small stand-in for the browser: a server, the browser's own HTTP cache, and CacheStorage.
const HOME = 'https://games.test/toast/';
const url = (u: string): string => new URL(u, HOME).href;

function browser(server: Map<string, string>, httpCache = new Map<string, string>()) {
  const stores = new Map<string, Map<string, string>>();
  class Req {
    url: string;
    cache: string;
    method = 'GET';
    constructor(u: string, init: { cache?: string } = {}) {
      this.url = url(u);
      this.cache = init.cache ?? 'default';
    }
  }
  const load = (r: string | Req): string => {
    const req = typeof r === 'string' ? new Req(r) : r;
    const held = httpCache.get(req.url);
    if (held !== undefined && req.cache === 'default') return held;
    const body = server.get(req.url);
    if (body === undefined) throw new Error('404 ' + req.url);
    return body;
  };
  const open = async (name: string) => {
    if (!stores.has(name)) stores.set(name, new Map());
    const s = stores.get(name)!;
    return {
      addAll: async (list: (string | Req)[]) => list.forEach((r) => s.set(typeof r === 'string' ? url(r) : r.url, load(r))),
      match: async (u: string) => s.get(url(u)),
      put: async (u: string, body: string) => void s.set(url(u), body),
    };
  };
  const caches = { open, keys: async () => [...stores.keys()], delete: async (k: string) => stores.delete(k) };
  async function install(script: string): Promise<void> {
    const on = new Map<string, (e: { waitUntil(p: Promise<unknown>): void }) => void>();
    const self = {
      addEventListener: (type: string, fn: never) => void on.set(type, fn),
      skipWaiting: async () => undefined,
      clients: { claim: async () => undefined },
      location: { origin: 'https://games.test' },
    };
    runInNewContext(script, { self, caches, Request: Req, URL });
    for (const type of ['install', 'activate']) {
      let done: Promise<unknown> = Promise.resolve();
      on.get(type)!({ waitUntil: (p) => void (done = p) });
      await done;
    }
  }
  return { stores, install };
}

const site = (v: string): Map<string, string> => new Map([
  [url('./'), `page ${v}`], [url('index.html'), `page ${v}`], [url(`assets/index-${v}.js`), `code ${v}`],
]);
const shell = (v: string): string[] => ['./', 'index.html', `assets/index-${v}.js`];

test('an update never stores an old page from the browser cache', async () => {
  const b = browser(site('two'), new Map([[url('./'), 'page one'], [url('index.html'), 'page one']]));
  await b.install(serviceWorker('two', shell('two'), []));
  expect(Object.fromEntries(b.stores.get('gtgt-two')!)).toEqual({
    [url('./')]: 'page two', [url('index.html')]: 'page two', [url('assets/index-two.js')]: 'code two',
  });
});

test('files with a hashed name still come from the browser cache, so a first visit does not download them twice', async () => {
  const server = site('two');
  server.delete(url('assets/index-two.js'));
  const b = browser(server, new Map([[url('assets/index-two.js'), 'code two']]));
  await b.install(serviceWorker('two', shell('two'), []));
  expect(b.stores.get('gtgt-two')!.get(url('assets/index-two.js'))).toBe('code two');
});

test('an update keeps unchanged art, drops old versions, and leaves other games alone', async () => {
  const b = browser(site('two'));
  b.stores.set('gtgt-one', new Map([[url('./'), 'page one'], [url('assets/kitchen-aaa.webp'), 'art'], [url('assets/gone-bbb.webp'), 'old art']]));
  b.stores.set('another-game', new Map([['x', 'y']]));
  await b.install(serviceWorker('two', shell('two'), ['assets/kitchen-aaa.webp', 'assets/never-asked-ccc.webp']));
  expect([...b.stores.keys()].sort()).toEqual(['another-game', 'gtgt-two']);
  const now = b.stores.get('gtgt-two')!;
  expect(now.get(url('assets/kitchen-aaa.webp'))).toBe('art');
  expect(now.has(url('assets/gone-bbb.webp'))).toBe(false);
  expect(now.get(url('./'))).toBe('page two');
});

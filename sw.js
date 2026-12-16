'use strict';

// Bump VERSION for changes to the app shell. Glossary edits refresh independently.
const VERSION = '4';
const prefix = 'bp-glossary-' + self.registration.scope + '-';
const cacheName = prefix + VERSION;
const assets = [
  './index.html', './styles.css', './app.js', './manifest.webmanifest',
  './icon-192.png', './icon-512.png',
  './apple-touch-icon.png'
];
const assetUrls = new Set(assets.map(path => new URL(path, self.registration.scope).href));
const shellUrl = new URL('./index.html', self.registration.scope).href;
const glossaryUrl = new URL('./glossary.json', self.registration.scope).href;

function validGlossary(data) {
  const text = value => typeof value === 'string' && value.trim().length > 0;
  if (data?.schemaVersion !== 1 || !Array.isArray(data.entries) || !data.entries.length ||
      !data.sources || typeof data.sources !== 'object' || Array.isArray(data.sources)) return false;
  const ids = new Set();
  for (const entry of data.entries) {
    if (!entry || ![entry.id, entry.term, entry.kind, entry.category, entry.definition].every(text) ||
        ids.has(entry.id) || !Array.isArray(entry.aliases) || !entry.aliases.every(text) ||
        !Array.isArray(entry.sources) || !entry.sources.length) return false;
    ids.add(entry.id);
    const note = entry.preference;
    if (note !== undefined && (!text(note?.text) || !Array.isArray(note.sources) ||
        !note.sources.length || !note.sources.every(key => text(key) &&
          data.sources[key]?.type === 'Community usage'))) return false;
    for (const key of [...entry.sources, ...(note?.sources || [])]) {
      const source = data.sources[key];
      if (!text(source?.title) || !text(source.type) || !text(source.url)) return false;
      try {
        if (new URL(source.url).protocol !== 'https:') return false;
      } catch {
        return false;
      }
    }
  }
  return true;
}

async function fetchGlossary(signal) {
  const response = await fetch(glossaryUrl, { cache: 'no-cache', signal });
  if (!response.ok || !validGlossary(await response.clone().json())) {
    throw new Error('Invalid glossary update');
  }
  return response;
}

async function readGlossary() {
  const cache = await caches.open(cacheName);
  const previous = await cache.match(glossaryUrl);
  const controller = new AbortController();
  const timeout = previous && setTimeout(() => controller.abort(), 3000);
  try {
    const fresh = await fetchGlossary(controller.signal);
    await cache.put(glossaryUrl, fresh.clone());
    return fresh;
  } catch (error) {
    if (previous) return previous;
    throw error;
  } finally {
    clearTimeout(timeout);
  }
}

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName);
    const glossary = await fetchGlossary();
    await cache.addAll(
      assets.map(path => new Request(new URL(path, self.registration.scope), { cache: 'reload' }))
    );
    await cache.put(glossaryUrl, glossary);
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const name of await caches.keys()) {
      if (name.startsWith(prefix) && name !== cacheName) await caches.delete(name);
    }
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.href === glossaryUrl) {
    event.respondWith(readGlossary());
    return;
  }
  const root = new URL(self.registration.scope);
  const navigation = request.mode === 'navigate' && url.origin === root.origin &&
    (url.pathname === root.pathname || url.pathname === new URL(shellUrl).pathname);
  if (!navigation && !assetUrls.has(url.href)) return;
  event.respondWith((async () => {
    const cache = await caches.open(cacheName);
    return await cache.match(navigation ? shellUrl : request) || fetch(request);
  })());
});

'use strict';

const get = id => document.getElementById(id);
const normalize = text => text.toLowerCase().normalize('NFKD').replace(/\p{M}/gu, '')
  .replace(/(\d+\.\d+)|[^\p{L}\p{N}]/gu, (_, decimal) => decimal || ' ')
  .replace(/\s+/g, ' ').trim();
const storageKey = 'bp-glossary.favorites.v1';
const pageSize = 48;
const dialog = get('detail');
const preference = make('div', '', 'context');
preference.hidden = true;
preference.append(make('h3', 'Forum preference'), make('p'));
get('definition').after(preference);
let catalog;
let index = [];
let category = '';
let view = 'browse';
let shown = pageSize;
let active;
let opener;
let storageAvailable = true;

function loadFavorites() {
  try {
    const stored = JSON.parse(localStorage.getItem(storageKey) || '[]');
    return new Set(Array.isArray(stored) ? stored.filter(id => typeof id === 'string') : []);
  } catch {
    return new Set();
  }
}

const favorites = loadFavorites();

function make(tag, text, className) {
  const element = document.createElement(tag);
  if (text) element.textContent = text;
  if (className) element.className = className;
  return element;
}

function favoriteState(button, entry, compact) {
  const saved = favorites.has(entry.id);
  button.setAttribute('aria-pressed', String(saved));
  button.setAttribute('aria-label', (saved ? 'Remove from favorites: ' : 'Add to favorites: ') + entry.term);
  button.textContent = compact ? (saved ? '★' : '☆') : (saved ? '★ Favorited' : '☆ Add to favorites');
}

function toggleFavorite(entry) {
  if (favorites.has(entry.id)) favorites.delete(entry.id);
  else favorites.add(entry.id);
  try {
    localStorage.setItem(storageKey, JSON.stringify([...favorites]));
  } catch {
    storageAvailable = false;
  }
  render();
  if (active) favoriteState(get('save'), active, false);
}

function matchingEntries() {
  const query = normalize(get('search').value);
  const words = query.split(' ');
  return index.flatMap(item => {
    if ((category && item.entry.category !== category) ||
        (view === 'favorites' && !favorites.has(item.entry.id))) return [];
    if (!query) return [{ item, rank: 0 }];
    if (item.names.includes(query)) return [{ item, rank: 0 }];
    if (item.names.some(name => name.startsWith(query))) return [{ item, rank: 1 }];
    if (words.every(word => item.search.includes(word))) return [{ item, rank: 2 }];
    return [];
  }).sort((a, b) => a.rank - b.rank).map(({ item }) => item.entry);
}

function render() {
  if (!catalog) return;
  const found = matchingEntries();
  const totalSaved = index.filter(({ entry }) => favorites.has(entry.id)).length;
  get('favorite-count').textContent = totalSaved || '';
  get('list-heading').textContent = view === 'favorites' ? 'Favorites' : (category || 'All terms');
  get('status').textContent = found.length + (found.length === 1 ? ' term' : ' terms');
  get('empty').hidden = found.length > 0;
  get('empty').textContent = view === 'favorites' && !totalSaved
    ? 'Tap a star beside any term to save it here.'
    : 'No matching terms. Try another search or category.';
  if (!storageAvailable) {
    get('status').textContent += ' · Favorites saved for this session';
  }
  get('more').hidden = found.length <= shown;

  const focusedId = document.activeElement?.dataset.favorite;
  const fragment = document.createDocumentFragment();
  for (const entry of found.slice(0, shown)) {
    const item = make('li');
    const link = make('a', '', 'term');
    link.href = '#term/' + encodeURIComponent(entry.id);
    link.append(make('strong', entry.term), make('small', entry.category + ' · ' + entry.kind));
    link.addEventListener('click', event => {
      if (!event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) opener = link;
    });
    const star = make('button', '', 'star');
    star.type = 'button';
    star.dataset.favorite = entry.id;
    favoriteState(star, entry, true);
    star.addEventListener('click', () => toggleFavorite(entry));
    item.append(link, star);
    fragment.append(item);
  }
  get('results').replaceChildren(fragment);
  if (focusedId) {
    const replacement = [...get('results').querySelectorAll('.star')]
      .find(button => button.dataset.favorite === focusedId);
    (replacement || get('favorites')).focus();
  }
}

function selectView(next) {
  view = next;
  category = '';
  shown = pageSize;
  get('search').value = '';
  get('browse').setAttribute('aria-pressed', String(view === 'browse'));
  get('favorites').setAttribute('aria-pressed', String(view === 'favorites'));
  selectCategory('');
}

function selectCategory(next) {
  category = next;
  shown = pageSize;
  for (const filter of get('categories').children) {
    filter.setAttribute('aria-pressed', String(filter.dataset.category === category));
  }
  render();
}

function syncDetail() {
  if (!catalog) return;
  const id = location.hash.startsWith('#term/') ? location.hash.slice(6) : '';
  const entry = catalog.entries.find(term => encodeURIComponent(term.id) === id);
  if (!entry) {
    if (dialog.open) dialog.close();
    return;
  }
  active = entry;
  get('term-category').textContent = entry.category + ' · ' + entry.kind;
  get('term-title').textContent = entry.term;
  get('aliases').textContent = entry.aliases.length ? 'Also called ' + entry.aliases.join(', ') : '';
  get('aliases').hidden = !entry.aliases.length;
  get('definition').textContent = entry.definition;
  preference.hidden = !entry.preference;
  preference.lastElementChild.textContent = entry.preference?.text || '';
  get('context').textContent = entry.context || '';
  get('context-block').hidden = !entry.context;
  favoriteState(get('save'), entry, false);
  const preferenceIds = entry.preference?.sources || [];
  const ids = [...new Set([...preferenceIds, ...entry.sources])].filter(id => catalog.sources[id]);
  get('community-note').hidden = !ids.some(id => catalog.sources[id].type === 'Community usage');
  get('sources').replaceChildren(...ids.map(id => {
    const source = catalog.sources[id];
    const item = make('li');
    const url = new URL(source.url);
    if (url.protocol !== 'https:') return item;
    const link = make('a', source.title);
    link.href = url.href;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    const label = preferenceIds.includes(id)
      ? (entry.sources.includes(id) ? 'Definition and forum preference' : 'Forum preference')
      : source.type;
    item.append(link, make('span', label, 'source-type'));
    return item;
  }));
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
}

function closeDetail() {
  history.replaceState(null, '', location.pathname + location.search);
  dialog.close();
}

get('close').addEventListener('click', closeDetail);
dialog.addEventListener('cancel', event => {
  event.preventDefault();
  closeDetail();
});
dialog.addEventListener('close', () => {
  active = undefined;
  if (opener?.isConnected) opener.focus();
  opener = undefined;
});
get('save').addEventListener('click', () => {
  if (active) toggleFavorite(active);
});
get('browse').addEventListener('click', () => selectView('browse'));
get('favorites').addEventListener('click', () => selectView('favorites'));
get('search').addEventListener('input', () => {
  shown = pageSize;
  render();
});
get('more').addEventListener('click', () => {
  const firstNew = shown;
  shown += pageSize;
  render();
  get('results').children[firstNew]?.querySelector('a')?.focus();
});
window.addEventListener('hashchange', syncDetail);

async function start() {
  try {
    const response = await fetch('./glossary.json');
    if (!response.ok) throw new Error('Glossary unavailable');
    catalog = await response.json();
    catalog.entries.sort((a, b) => normalize(a.term).localeCompare(normalize(b.term), 'en'));
    index = catalog.entries.map(entry => {
      const names = [entry.term, ...entry.aliases].map(normalize);
      return { entry, names, search: normalize([...names, entry.definition, entry.preference?.text].join(' ')) };
    });
    const categories = [...new Set(catalog.entries.map(entry => entry.category))].sort();
    for (const name of ['', ...categories]) {
      const filter = make('button', name || 'All categories');
      filter.type = 'button';
      filter.dataset.category = name;
      filter.addEventListener('click', () => selectCategory(name));
      get('categories').append(filter);
    }
    selectCategory('');
    syncDetail();
  } catch (error) {
    console.error(error);
    get('status').textContent = 'Glossary unavailable';
    get('empty').hidden = false;
    get('empty').textContent = 'Open the site over HTTPS or localhost and reload to load the glossary.';
  }

  if ('serviceWorker' in navigator) {
    try {
      await navigator.serviceWorker.register('./sw.js');
      await navigator.serviceWorker.ready;
      get('offline').textContent = 'Glossary available offline after this visit.';
    } catch {
      get('offline').textContent = 'Offline access could not be enabled.';
    }
  }
}

start();

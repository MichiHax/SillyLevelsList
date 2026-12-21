import { levels } from './levels.js';

const $ = selector => document.querySelector(selector);
const ranking = $('#levels');
const search = $('#query');
const order = $('#order');
const motion = $('#motion');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const visible = new Set();
let toastTimer;

function preference(key, value) {
  try {
    if (value === undefined) return localStorage.getItem('sill.' + key);
    localStorage.setItem('sill.' + key, value);
  } catch {
    // The controls also work when storage is disabled.
  }
}

function updateAppearance() {
  const classes = document.documentElement.classList;
  const label = classes.contains('light') ? 'Switch to dark mode' : 'Switch to light mode';
  $('#light').title = label;
  $('#light').setAttribute('aria-label', label);
  $('#christmas').setAttribute('aria-pressed', String(classes.contains('christmas')));
  $('meta[name="theme-color"]').content = getComputedStyle(document.documentElement).getPropertyValue('--background').trim();
}

for (const key of ['light', 'christmas']) {
  $('#' + key).addEventListener('click', () => {
    preference(key, String(document.documentElement.classList.toggle(key)));
    updateAppearance();
  });
}
updateAppearance();

function notify(message) {
  const toast = $('#toast');
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 2200);
}

async function copy(text, message) {
  try {
    await navigator.clipboard.writeText(text);
    notify(message);
    return true;
  } catch {
    window.prompt('Copy this value', text);
    return false;
  }
}

$('#share-list').addEventListener('click', async () => {
  const url = new URL('./', location.href).href;
  if (navigator.share && matchMedia('(pointer: coarse)').matches) {
    try {
      await navigator.share({ title: document.title, url });
      return;
    } catch (error) {
      if (error.name === 'AbortError') return;
    }
  }
  await copy(url, 'List link copied');
});

// Keep off-screen cards silent and idle. The poster stays visible if autoplay is blocked.
function syncVideo(video) {
  const play = visible.has(video) && !document.hidden && motion.getAttribute('aria-checked') === 'true';
  if (play) video.play().catch(() => {});
  else video.pause();
}

const observer = new IntersectionObserver(entries => {
  for (const { target, isIntersecting } of entries) {
    if (isIntersecting) visible.add(target);
    else visible.delete(target);
    syncVideo(target);
  }
});

function setMotion(value) {
  motion.setAttribute('aria-checked', value);
  visible.forEach(syncVideo);
}

setMotion(preference('motion') ?? String(!reducedMotion.matches && !navigator.connection?.saveData));
motion.addEventListener('click', () => {
  const enabled = String(motion.getAttribute('aria-checked') !== 'true');
  preference('motion', enabled);
  setMotion(enabled);
});
reducedMotion.addEventListener('change', () => {
  if (reducedMotion.matches) setMotion('false');
});
document.addEventListener('visibilitychange', () => visible.forEach(syncVideo));

function createCard(level, index) {
  const { name, id, tps, file, video } = level;
  const card = $('#card').content.firstElementChild.cloneNode(true);
  const watch = card.querySelector('.watch');
  const clip = card.querySelector('video');
  const button = card.querySelector('.id');
  const download = card.querySelector('.file');
  const rank = index + 1;
  card.value = rank;
  card.querySelector('.rank').textContent = '#' + rank;
  card.querySelector('h2').textContent = name;
  card.querySelector('.tps span').textContent = tps + ' TPS';
  watch.href = 'https://www.youtube.com/watch?v=' + video;
  watch.setAttribute('aria-label', '#' + rank + ' ' + name + ' — Watch video on YouTube (new tab)');
  clip.poster = 'assets/previews/' + video + '.webp';
  clip.src = 'assets/previews/' + video + '.mp4';
  clip.muted = true;
  observer.observe(clip);
  if (file) {
    button.remove();
    download.href = 'levels/' + file;
    download.querySelector('span').textContent = 'Download ' + file.slice(file.lastIndexOf('.'));
    download.setAttribute('aria-label', 'Download ' + file);
  } else {
    download.remove();
    button.querySelector('.number').textContent = id;
    button.setAttribute('aria-label', 'Copy ' + name + ' ID ' + id);
    button.title = 'Copy level ID';
    const icon = button.querySelector('use');
    let timer;
    button.addEventListener('click', async () => {
      if (await copy(id, 'Level ID ' + id + ' copied')) {
        icon.setAttribute('href', '#check');
        clearTimeout(timer);
        timer = setTimeout(() => icon.setAttribute('href', '#copy'), 1800);
      }
    });
  }
  return { card, rank, tps, keywords: [name, id, tps + ' TPS', file, '#' + rank].join(' ').toLowerCase() };
}

const cards = levels.map(createCard);
const sortBy = {
  hard: (a, b) => a.rank - b.rank,
  easy: (a, b) => b.rank - a.rank,
  fast: (a, b) => b.tps - a.tps || a.rank - b.rank,
  slow: (a, b) => a.tps - b.tps || a.rank - b.rank,
};

function filter() {
  const query = search.value.toLowerCase().trim();
  let count = 0;
  for (const {card, keywords} of cards) {
    card.hidden = !keywords.includes(query);
    if (!card.hidden) count++;
  }
  $('#results').textContent = count + ' of ' + levels.length + ' levels';
  $('#empty').hidden = count !== 0;
}

function sort() {
  $('#order-name').textContent = order.selectedOptions[0].textContent;
  ranking.replaceChildren(...cards.sort(sortBy[order.value]).map(item => item.card));
  // Moving a media element can interrupt playback even if it stays in view.
  visible.forEach(syncVideo);
}

function view(layout) {
  for (const mode of ['grid', 'list']) {
    $('#' + mode).setAttribute('aria-pressed', String(mode === layout));
  }
  ranking.classList.toggle('compact', layout === 'list');
}

for (const mode of ['grid', 'list']) {
  $('#' + mode).addEventListener('click', () => {
    view(mode);
    preference('view', mode);
  });
}
search.addEventListener('input', filter);
order.addEventListener('change', sort);
$('#clear').addEventListener('click', () => {
  search.value = '';
  filter();
  search.focus();
});
document.addEventListener('keydown', event => {
  if (event.key === '/' && !event.altKey && !event.metaKey && !event.ctrlKey && event.target !== search) {
    event.preventDefault();
    search.focus();
  }
});

$('#count').textContent = levels.length;
view(preference('view') === 'list' ? 'list' : 'grid');
sort();
filter();

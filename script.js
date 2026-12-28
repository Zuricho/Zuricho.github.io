const root = document.documentElement;
const stack = document.querySelector('.stack');
const panels = [...stack.querySelectorAll('.pane')];
const links = [...document.querySelectorAll('nav a')];
const counter = document.querySelector('.current');
const announcement = document.querySelector('.announcement');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const themeSwitch = document.querySelector('.theme');
const themeColor = document.querySelector('meta[name="theme-color"]');

function theme(dark) {
  root.dataset.theme = dark ? 'dark' : 'light';
  themeSwitch.setAttribute('aria-checked', String(dark));
  themeColor.content = dark ? '#161718' : '#ebe8e1';
}
theme(root.dataset.theme === 'dark');
themeSwitch.addEventListener('click', () => {
  theme(root.dataset.theme !== 'dark');
  try { localStorage.setItem('folio-theme', root.dataset.theme); } catch {}
});

const descriptions = [
  'I study the evolution of genes, the proteins they encode and the metabolic pathways they shape.',
  'I study how a protein’s sequence and structure relate to its function, with a focus on enzymes.',
  'I use deep learning to study the different shapes a protein can adopt as it moves.'
];
const projects = [...document.querySelectorAll('.project')];
const collection = document.querySelector('.collection');
const detail = document.querySelector('.detail');
const back = detail.querySelector('.back');

function showArea(element) {
  element.hidden = false;
  if (!reducedMotion.matches) {
    element.animate([{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }],
      { duration: 240, easing: 'ease-out' });
  }
}
projects.forEach((button, i) => {
  button.addEventListener('click', () => {
    button.setAttribute('aria-expanded', 'true');
    detail.querySelector('img').src = button.querySelector('img').src;
    detail.querySelector('h2').textContent = button.querySelector('span').textContent.trim();
    detail.querySelector('.category').textContent = button.querySelector('small').textContent;
    detail.querySelector('.description').textContent = descriptions[i];
    collection.hidden = true;
    showArea(detail);
    back.focus({ preventScroll: true });
  });
});

function closeArea(restoreFocus = true) {
  if (detail.hidden) return;
  const opener = projects.find(button => button.getAttribute('aria-expanded') === 'true');
  opener.setAttribute('aria-expanded', 'false');
  detail.hidden = true;
  if (restoreFocus) {
    showArea(collection);
    opener.focus({ preventScroll: true });
  } else {
    collection.hidden = false;
  }
}
back.addEventListener('click', () => closeArea());

const copy = document.querySelector('.copy');
const copyStatus = copy.querySelector('span');
let feedbackTimer;
copy.addEventListener('click', async () => {
  const mail = document.querySelector('.mail');
  let copied = false;
  try {
    await navigator.clipboard.writeText(mail.textContent.trim());
    copied = true;
  } catch {
    const range = document.createRange();
    range.selectNodeContents(mail);
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    try { copied = document.execCommand('copy'); } catch {}
    if (copied) selection.removeAllRanges();
  }
  copyStatus.textContent = copied ? 'Email copied' : 'Email selected';
  announcement.textContent = copyStatus.textContent;
  clearTimeout(feedbackTimer);
  feedbackTimer = setTimeout(() => { copyStatus.textContent = 'Copy email'; }, 2200);
});

// The front, two visible sheets and one spare trade places on every gesture.
const wrap = value => (value + panels.length) % panels.length;
const sceneFor = hash => panels.findIndex(panel => '#' + panel.id === hash);
let current = Math.max(0, sceneFor(location.hash));
function selectScene(index) {
  current = index;
  panels.forEach((panel, i) => {
    panel.inert = i !== current;
    if (i === current) links[i].setAttribute('aria-current', 'page');
    else links[i].removeAttribute('aria-current');
  });
  root.style.setProperty('--index', current);
  counter.textContent = String(current + 1).padStart(2, '0');
}
let stackOrder;
function settle(order) {
  stackOrder = order;
  stack.dataset.scene = order[0].id;
  order.forEach((panel, level) => { panel.dataset.level = level; });
}
selectScene(current);
settle([...panels.slice(current), ...panels.slice(0, current)]);

let motion = [];
let turn = null;
let pending = null;

function finishTurn() {
  if (!turn) return;
  if (current === turn.from) settle(turn.order);
  motion[0].onfinish = null;
  motion.forEach(animation => animation.cancel());
  motion = [];
  turn = null;
  if (pending) {
    const { index, direction, historyMode } = pending;
    pending = null;
    turnTo(index, direction, historyMode);
  }
}

function animateTurn([next, lower, base, old], direction) {
  // The two slanted sheets swap sides every other scene. When jumping two
  // scenes, pull the farther one forward so neither rim jumps across the stack.
  const mirrored = turn.to % 2 !== turn.from % 2;
  const pose = level => getComputedStyle(turn.order[level]).transform;
  const entryPose = pose(mirrored ? 1 : 2);
  const retainedPose = pose(mirrored ? 2 : 1);
  settle([next, lower, base, old]);

  // Put every track on the same clock so a change of direction retraces the
  // exact positions, including the overlap between the two printed faces.
  const sign = direction > 0 ? -1 : 1;
  const glide = 'cubic-bezier(.32, .06, .3, 1)';
  const play = (element, frames) => element.animate(frames, { duration: 480, fill: 'both' });
  const fade = (element, start, end, opacity) => play(element, [
    { opacity: 1 - opacity },
    { opacity: 1 - opacity, offset: start, easing: 'cubic-bezier(.38, 0, .42, 1)' },
    { opacity, offset: end },
    { opacity }
  ]);

  motion = [
    play(old, [
      { transform: 'none', easing: glide },
      { transform: `translate(2%, ${sign * 30}%) rotate(${-sign * 3}deg) scale(1.024)` }
    ]),
    fade(old, 0, .79, 0),
    fade(old.querySelector('.print'), 0, .56, 0),
    play(next, [{ transform: entryPose, easing: 'cubic-bezier(.26, .08, .28, 1)' }, {}]),
    play(next.querySelector('.bevel'), [{ opacity: 0, easing: glide }, {}]),
    fade(next.querySelector('.print'), .1, .76, 1),
    play(lower, [{ transform: retainedPose, easing: glide }, {}]),
    fade((mirrored ? lower : next).querySelector('.reflection'), 0, .68, 0),
    play(base, [{ transform: 'none', opacity: 0, easing: glide }, {}])
  ];
  // Let the lettering clear a little before the sculpture.
  const outgoing = old.querySelector('.bio');
  const incoming = next.querySelector('.bio');
  if (outgoing) motion.push(fade(outgoing, .09, .36, 0));
  if (incoming) motion.push(fade(incoming, .17, .41, 1));
  motion[0].onfinish = finishTurn;
}

reducedMotion.addEventListener('change', () => {
  if (reducedMotion.matches) {
    finishTurn();
    if (camera.length) finishZoom();
  }
});

function turnTo(index, direction, historyMode = 'replace') {
  if (index < 0) return;
  // A turn can be interrupted in either direction. Queue only a third scene.
  pending = null;
  if (index === current) return;
  if (turn && index !== turn.from && index !== turn.to) {
    pending = { index, direction, historyMode };
    return;
  }

  const from = current;
  const old = panels[current];
  const next = panels[index];
  const movingFocus = old.contains(document.activeElement);
  if (turn) {
    selectScene(index);
    const { progress } = motion[0].effect.getComputedTiming();
    if (progress === (index === turn.from ? 0 : 1)) finishTurn();
    else motion.forEach(animation => animation.reverse());
  } else {
    const [lower, base] = panels.filter(panel => panel !== old && panel !== next);
    const destination = [next, lower, base, old];
    if (index === 1) closeArea(false);
    if (reducedMotion.matches) settle(destination);
    else {
      turn = { from, to: index, order: stackOrder };
      animateTurn(destination, direction);
    }
    selectScene(index);
  }
  if (movingFocus) links[current].focus({ preventScroll: true });
  if (historyMode) {
    const hash = '#' + next.id;
    if (historyMode === 'push') history.pushState(null, '', hash);
    else history.replaceState(null, '', hash);
  }
  announcement.textContent = next.getAttribute('aria-label') + ', ' + (index + 1) + ' of ' + panels.length;
}
function step(direction) {
  turnTo(wrap((pending?.index ?? current) + direction), direction);
}
document.querySelectorAll('a[href^="#"]').forEach(link => {
  link.addEventListener('click', event => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (reading) {
      if (link.classList.contains('jump-papers')) {
        history.replaceState(history.state, '', link.hash);
        jumpToSection('full-paper-list', true);
      } else leaveReader();
      return;
    }
    if (link.hash.startsWith('#/')) {
      readerOpener = link;
      history.pushState({ fromScene: current }, '', link.hash);
      followHash();
      return;
    }
    const index = sceneFor(link.hash);
    if (index === 1 && current === 1) closeArea();
    turnTo(index, Math.sign(index - current), 'push');
  });
});
document.querySelector('.next').addEventListener('click', () => step(1));
document.querySelector('.prev').addEventListener('click', () => step(-1));
document.querySelector('.explore').addEventListener('click', () => step(1));

window.addEventListener('keydown', event => {
  if (event.metaKey || event.ctrlKey || event.altKey || event.repeat) return;
  if (reading) {
    if (event.key === 'Escape' && search.value && event.target === search) {
      event.preventDefault();
      search.value = '';
      filterPapers();
      return;
    }
    if (event.key === 'Escape') {
      event.preventDefault();
      leaveReader();
    }
    return;
  }
  if (camera.length) return;
  switch (event.key) {
    case 'ArrowRight': case 'ArrowDown': case 'PageDown': step(1); break;
    case 'ArrowLeft': case 'ArrowUp': case 'PageUp': step(-1); break;
    case 'Home': turnTo(0, -1); break;
    case 'End': turnTo(panels.length - 1, 1); break;
    case 'Escape': if (current === 1) closeArea(); break;
    case ' ':
      if (event.target.closest('button, a')) return;
      step(event.shiftKey ? -1 : 1);
      break;
    default: return;
  }
  event.preventDefault();
});

// A trackpad can start a fresh flick before the previous momentum has stopped.
// Ignore the decaying tail, but accept a deliberate reversal as soon as it builds.
let distance = 0;
let lastWheel = -Infinity;
let lastStep = -Infinity;
let lastMagnitude = 0;
let wheelDirection = 0;
window.addEventListener('wheel', event => {
  if (reading || event.ctrlKey || event.metaKey) return;
  event.preventDefault();
  if (camera.length) return;
  const now = performance.now();
  const unit = event.deltaMode === 0 ? 1 : event.deltaMode === 1 ? 16 : innerHeight;
  const delta = unit * (Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY);
  if (delta === 0) return;
  const magnitude = Math.abs(delta);
  const renewed = now - lastStep > 210 && lastMagnitude < 12 &&
    magnitude >= 14 && magnitude > lastMagnitude * 2;
  if (now - lastWheel > 145 || renewed) {
    distance = 0;
    wheelDirection = 0;
  }
  lastWheel = now;
  lastMagnitude = magnitude;
  if (Math.sign(delta) !== Math.sign(distance)) distance = 0;
  distance += delta;
  if (Math.abs(distance) < 16 || Math.sign(delta) === wheelDirection) return;
  lastStep = now;
  wheelDirection = Math.sign(delta);
  step(wheelDirection);
}, { passive: false });

let touch;
window.addEventListener('touchstart', event => {
  touch = !reading && !camera.length && event.touches.length === 1 ? event.touches[0] : null;
}, { passive: true });
function swipe(point) {
  if (!touch || !point) return;
  const dx = touch.clientX - point.clientX;
  const dy = touch.clientY - point.clientY;
  const delta = Math.abs(dx) > Math.abs(dy) ? dx : dy;
  if (Math.abs(delta) < 36) return;
  touch = null;
  step(Math.sign(delta));
}
window.addEventListener('touchmove', event => {
  if (event.touches.length === 1) swipe(event.touches[0]);
}, { passive: true });
window.addEventListener('touchend', event => {
  if (!event.touches.length) swipe(event.changedTouches[0]);
  touch = null;
}, { passive: true });
window.addEventListener('touchcancel', () => { touch = null; });

function light(x, y) {
  stack.style.setProperty('--light-x', (28 + x * 26) + '%');
  stack.style.setProperty('--light-y', (-34 + y * 24) + '%');
  stack.style.setProperty('--dx', (x * 5) + 'px');
  stack.style.setProperty('--dy', (y * 5) + 'px');
}
window.addEventListener('pointermove', event => {
  if (reading || camera.length || reducedMotion.matches || event.pointerType !== 'mouse') return;
  light(2 * event.clientX / innerWidth - 1, 2 * event.clientY / innerHeight - 1);
});
document.documentElement.addEventListener('pointerleave', () => light(0, 0));

// The reader and the deck share the table, theme and browser history.
const reader = document.querySelector('.reader');
const sheet = reader.querySelector('.sheet');
const stage = document.querySelector('.stage');
const masthead = document.querySelector('.masthead');
const controls = document.querySelector('.controls');
const readerTitle = reader.querySelector('#reader-title');
const articleArt = reader.querySelector('.article-art');
const homeTitle = document.title;
const search = reader.querySelector('input[type="search"]');
const results = reader.querySelector('.results');
const paperList = reader.querySelector('.paper-list');
const paperCard = document.getElementById('paper-card');
const topic = document.getElementById('paper-topic');
const kind = document.getElementById('paper-kind');
const year = document.getElementById('paper-year');
const clear = reader.querySelector('.reset-filters');
let papers = [];
let reading = false;
let camera = [];
let readerOpener;

function filterPapers() {
  const terms = search.value.trim().toLowerCase().split(/\s+/);
  let matches = 0;
  for (const paper of papers) {
    const visible = (!year.value || year.value === paper.year)
      && (!kind.value || kind.value === paper.kind)
      && (!topic.value || paper.topics.includes(topic.value))
      && terms.every(term => paper.keywords.includes(term));
    paper.card.hidden = !visible;
    if (visible) {
      matches++;
      for (const tag of paper.card.querySelectorAll('.tag')) {
        tag.setAttribute('aria-pressed', String(tag.textContent === (tag.dataset.filter === 'kind' ? kind.value : topic.value)));
      }
    }
  }
  const active = Boolean(search.value.trim() || topic.value || kind.value || year.value);
  results.parentElement.hidden = !active;
  results.textContent = matches ? matches + ' of ' + papers.length + ' papers' : 'No matching papers';
  for (const select of [topic, kind, year]) {
    select.parentElement.classList.toggle('active', Boolean(select.value));
  }
  if (reading) readingProgress();
}

function clearFilters() {
  search.value = topic.value = kind.value = year.value = '';
  filterPapers();
}

search.addEventListener('input', filterPapers);
for (const select of [topic, kind, year]) select.addEventListener('change', filterPapers);
clear.addEventListener('click', () => {
  clearFilters();
  search.focus({ preventScroll: true });
});

const colors = {
  'Protein design': 'rose', 'Antibodies': 'rose', 'Machine learning': 'blue',
  'Structure': 'teal', 'Evolution': 'teal', 'Genomics': 'teal',
  'Dynamics': 'violet', 'Biophysics': 'violet', 'Function': 'amber', 'Enzymes': 'amber'
};
function tag(value, filter) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'tag';
  button.dataset.filter = filter === kind ? 'kind' : 'topic';
  button.dataset.color = colors[value] || 'gray';
  button.textContent = value;
  button.setAttribute('aria-label', 'Filter by ' + value);
  button.addEventListener('click', () => {
    filter.value = filter.value === value ? '' : value;
    filterPapers();
    const top = reader.querySelector('.paper-tools').getBoundingClientRect().top;
    if (top < masthead.getBoundingClientRect().bottom + 20) jumpToSection('full-paper-list');
    filter.focus({ preventScroll: true });
  });
  return button;
}

// Parse just the numbered citations and the optional Scholar annotations.
// Links and labels from Markdown are assigned as data, never injected as HTML.
function parseBibliography(markdown) {
  const list = markdown.split(/^## Full Paper List\s*$/im)[1];
  if (!list) return [];
  const rows = list.split('\n').filter(line => /^\d+\.\s/.test(line));
  const entries = [];
  for (const row of rows) {
    const [body, annotation = ''] = row.split('<!--');
    const parts = body.trim().match(/^\d+\.\s+(.*?)\[(.+)\]\((https?:\/\/[^\s)]+)\)(.*)$/);
    if (!parts) return [];
    const [, authors, title, url, source] = parts;
    const [, kind, topics, alternate] = annotation.replace('-->', '').split('|').map(t => t.trim());
    const date = source.match(/\((\d{4})\)\.?$/);
    const venue = source.slice(0, date?.index).replace(/\*/g, '').trim() || new URL(url).hostname;
    entries.push({
      title, url, authors: authors.trim(), venue, year: date?.[1] || '',
      kind: kind || 'Paper', topics: (topics || '').split(',').map(t => t.trim()).filter(Boolean),
      alternate: /^https?:\/\//.test(alternate) ? alternate : ''
    });
  }
  return entries;
}

function renderCard(paper) {
  const el = paperCard.content.firstElementChild.cloneNode(true);
  const link = el.querySelector('.paper-title');
  link.href = paper.url;
  link.textContent = paper.title;
  el.querySelector('.venue').textContent = paper.venue;
  const yearLabel = el.querySelector('.year');
  yearLabel.title = 'Year on Google Scholar';
  yearLabel.textContent = /\b(19|20)\d{2}\b/.test(paper.venue) && paper.year && !paper.venue.includes(paper.year)
    ? 'Scholar ' + paper.year : paper.year;
  const authors = el.querySelector('.authors');
  for (const part of paper.authors.split(/(\bB Zhong\b|\bBozitao Zhong\b)/gi)) {
    if (/^(B|Bozitao) Zhong$/i.test(part)) {
      const author = document.createElement('strong');
      author.textContent = 'B Zhong';
      authors.append(author);
    } else authors.append(part);
  }
  const tags = el.querySelector('.paper-tags');
  tags.append(tag(paper.kind, kind), ...paper.topics.map(t => tag(t, topic)));
  if (paper.alternate) {
    const previous = document.createElement('a');
    previous.href = paper.alternate;
    previous.target = '_blank';
    previous.rel = 'noopener noreferrer';
    previous.textContent = 'Preprint ↗';
    tags.append(previous);
  }
  paper.card = el;
  paper.keywords = [paper.title, paper.venue, paper.authors, paper.year, paper.kind, ...paper.topics].join(' ').toLowerCase();
  return el;
}

function setChoices(select, choices) {
  const previous = select.value;
  select.replaceChildren(select.firstElementChild);
  for (const value of choices) {
    if (value) select.add(new Option(value, value));
  }
  if (choices.includes(previous)) select.value = previous;
}

function displayPapers(markdown) {
  const records = parseBibliography(markdown);
  if (!records.length) return;
  papers = records;
  setChoices(topic, [...new Set(papers.flatMap(p => p.topics))].sort());
  setChoices(year, [...new Set(papers.map(p => p.year))].sort().reverse());
  setChoices(kind, [...new Set(papers.map(p => p.kind))].sort());
  paperList.replaceChildren(...papers.map(renderCard));
  document.querySelectorAll('[data-count]').forEach(el => { el.textContent = papers.length; });
  filterPapers();
}

// Render synchronously so the glass expands to the correct size, also on file://.
// A more recent manual Markdown edit can override the offline copy on Pages.
const syncDate = new Date(publicationSnapshot.updated + 'T12:00:00Z');
reader.querySelector('.sync-date').textContent = 'Updated ' + syncDate.toLocaleDateString('en-US', {
  month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC'
});
displayPapers(publicationSnapshot.markdown);
if (location.protocol !== 'file:') {
  fetch('research.md').then(response => response.ok ? response.text() : '').then(text => {
    if (text && text !== publicationSnapshot.markdown) displayPapers(text);
  }).catch(() => { /* Keep the local snapshot when offline. */ });
}

function readingProgress() {
  const range = reader.scrollHeight - reader.clientHeight;
  const progress = Math.max(0, Math.min(1, reader.scrollTop / range || 0));
  masthead.style.setProperty('--progress', progress);
  masthead.classList.toggle('scrolled', reader.scrollTop > 32);
}
reader.addEventListener('scroll', readingProgress, { passive: true });
reader.querySelector('.to-top').addEventListener('click', () => {
  history.replaceState(history.state, '', location.hash.split('?')[0]);
  reader.scrollTo({ top: 0, behavior: reducedMotion.matches ? 'instant' : 'smooth' });
  reader.focus({ preventScroll: true });
});

function finishZoom() {
  for (const animation of camera) animation.cancel();
  camera = [];
  root.classList.remove('zooming', 'transfer-art');
  sheet.style.removeProperty('top');
  sheet.style.removeProperty('height');
  sheet.style.removeProperty('--sheet-height');
  sheet.style.removeProperty('--sheet-offset');
  reader.hidden = !reading;
  if (reading) readingProgress();
  else {
    const fallback = panels[current].querySelector('.read-link, a, button');
    const target = panels[current].contains(readerOpener) ? readerOpener : fallback;
    target?.focus({ preventScroll: true });
  }
}

// Move the visible part of the sheet, even when closing halfway down a long page.
// All tracks have the same duration so an early Back can reverse them in place.
function zoom() {
  root.classList.add('zooming');
  const card = stack.getBoundingClientRect();
  const page = sheet.getBoundingClientRect();
  const front = panels[current];
  const start = front.querySelector('.sculpture img')?.getBoundingClientRect();
  const end = articleArt.getBoundingClientRect();
  const viewport = reader.clientHeight;
  const top = Math.max(page.top, -120);
  const height = Math.min(page.bottom, viewport + 120) - top;
  sheet.style.top = (top - page.top) + 'px';
  sheet.style.height = height + 'px';
  sheet.style.setProperty('--sheet-height', page.height + 'px');
  sheet.style.setProperty('--sheet-offset', (page.top - top) + 'px');

  // Keep the two rims on the same path as the short glass becomes the long one.
  const sy = height / card.height;
  const sx = page.width / card.width;
  const dy = top - card.top;
  const fromCard = `translateY(${-dy}px) scale(${1 / sx}, ${1 / sy})`;
  const toPage = `translateY(${dy}px) scale(${sx}, ${sy})`;

  const play = (element, frames) => element.animate(frames, {
    duration: 560, easing: 'cubic-bezier(.36,0,.16,1)', fill: 'both',
    direction: reading ? 'normal' : 'reverse'
  });
  const fade = [{ opacity: 1 }, { opacity: 0, offset: .34 }, { opacity: 0 }];
  const reveal = (el, offset) => play(el, [
    { opacity: 0, transform: 'translateY(18px)' },
    { opacity: 0, offset },
    { opacity: 1, transform: 'none' }
  ]);
  camera = [
    play(document.querySelector('.tabletop'), [{ transform: 'scale(1)' }, { transform: 'scale(1.15)' }]),
    ...[controls, masthead.querySelector('.logo'), masthead.querySelector('nav')].map(el => play(el, fade)),
    play(masthead.querySelector('.reader-back'), [{ opacity: 0 }, { opacity: 0, offset: .4 }, { opacity: 1 }]),
    ...panels.filter(el => ['1', '2'].includes(el.dataset.level)).map(el => play(el, [
      { scale: '1', opacity: 1 }, { opacity: 0, offset: .45 }, { scale: '1.15', opacity: 0 }
    ])),
    play(front, [
      { transform: 'none', opacity: 1 },
      { opacity: 0, offset: .48 },
      { transform: toPage, opacity: 0 }
    ]),
    play(front.querySelector('.print'), [
      { transform: 'none', opacity: 1 },
      { transform: `scaleY(${(1 + (sx - 1) * .3) / (1 + (sy - 1) * .3)})`, opacity: 0, offset: .3 },
      { opacity: 0 }
    ]),
    play(sheet, [
      { transform: fromCard, opacity: 0 },
      { opacity: 1, offset: .48 },
      { transform: 'none', opacity: 1 }
    ]),
    reveal(reader.querySelector('.article-intro'), .34),
    ...[...reader.querySelectorAll('.article-rule, .passage, .papers, .article-end')].map(el => reveal(el, .62))
  ];

  if (start && reader.scrollTop < 90 && end.width) {
    root.classList.add('transfer-art');
    const x = start.left - end.left;
    const y = start.top - end.top;
    const match = `translate(${x}px, ${y}px) scale(${start.width / end.width})`;
    camera.push(play(articleArt, [{ transform: match }, { transform: 'none' }]));
  } else {
    camera.push(play(articleArt, [{ opacity: 0 }, { opacity: 1 }]));
  }
  camera[0].onfinish = finishZoom;
}

function showReader(open, animate = true) {
  if (reading === open) return;
  pending = null;
  finishTurn();
  touch = null;
  distance = 0;
  wheelDirection = 0;
  reading = open;
  root.classList.toggle('reading', reading);
  document.title = reading ? readerTitle.textContent + ' — Bozitao Zhong' : homeTitle;
  stage.inert = controls.inert = reading;
  reader.inert = !reading;
  if (reading) {
    reader.hidden = false;
    if (!camera.length) reader.scrollTop = 0;
    reader.focus({ preventScroll: true });
  }

  if (reducedMotion.matches || !animate) finishZoom();
  else if (camera.length) camera.forEach(animation => animation.reverse());
  else zoom();
}

function leaveReader() {
  if (Number.isInteger(history.state?.fromScene)) history.back();
  else history.replaceState(null, '', '#' + panels[current].id);
  showReader(false);
}

function jumpToSection(id, smooth = false) {
  const target = document.getElementById(id);
  if (!reading || !target || !reader.contains(target)) return;
  const top = target.getBoundingClientRect().top + reader.scrollTop - masthead.getBoundingClientRect().bottom - 40;
  reader.scrollTo({ top, behavior: smooth && !reducedMotion.matches ? 'smooth' : 'instant' });
  target.tabIndex = -1;
  target.focus({ preventScroll: true });
}

// The original Docsify research links still open the full reading view.
// Non-slash hashes identify the four cards on the table.
function followHash(animate = true) {
  const [route, query] = location.hash.split('?');
  const research = /^#\/research(?:\.md)?\/?$/.test(route);
  const publications = route === '#/publications';
  if (research || publications) {
    const source = history.state?.fromScene ?? (publications ? 2 : 0);
    if (current !== source) {
      pending = null;
      finishTurn();
      selectScene(source);
      settle([...panels.slice(source), ...panels.slice(0, source)]);
    }
    reader.classList.toggle('papers-only', publications);
    readerTitle.textContent = publications ? 'Publications' : 'Research';
    articleArt.src = publications ? 'assets/books.webp' : 'assets/protein.webp';
    articleArt.alt = publications ? '' : 'Trp-cage miniprotein, PDB 1L2Y';
    for (const link of document.querySelectorAll('.reader-back, .article-end a')) {
      link.hash = panels[current].id;
    }
    clearFilters();
    const section = new URLSearchParams(query).get('id');
    showReader(true, animate && !section);
    if (section) {
      jumpToSection(section);
      document.fonts.ready.then(() => {
        if (location.hash === route + '?' + query) jumpToSection(section);
      });
    } else if (!camera.length) reader.scrollTop = 0;
    document.title = readerTitle.textContent + ' — Bozitao Zhong';
    readingProgress();
  } else {
    const index = Math.max(0, sceneFor(location.hash));
    showReader(false, animate && index === current);
    turnTo(index, Math.sign(index - current), null);
  }
}
window.addEventListener('hashchange', () => followHash());
window.addEventListener('resize', () => {
  if (camera.length) finishZoom();
  if (reading) readingProgress();
});
followHash(false);

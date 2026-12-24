const list = document.querySelector('#friends-list');
const refresh = document.querySelector('#refresh');
const refreshStatus = document.querySelector('#refresh-status');
const dialog = document.querySelector('#photo-dialog');
const dialogImage = document.querySelector('#dialog-image');
const dialogCaption = document.querySelector('#dialog-caption');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
let supabase;
let loading = false;
let lastPhotoButton;

const addedPhotos = [
  'WhatsApp Image 2026-12-24 at 09.21.48.jpeg',
  'WhatsApp Image 2026-12-24 at 09.33.10.jpeg',
  'WhatsApp Image 2026-12-24 at 09.34.17.jpeg',
  'WhatsApp Image 2026-12-24 at 09.34.58.jpeg',
  'WhatsApp Image 2026-12-24 at 09.35.20.jpeg',
  'WhatsApp Image 2026-12-24 at 09.38.20.jpeg',
  'WhatsApp Image 2026-12-24 at 09.40.36.jpeg',
  'WhatsApp Image 2026-12-24 at 09.41.50.jpeg',
  'WhatsApp Image 2026-12-24 at 09.42.11.jpeg',
  'WhatsApp Image 2026-12-24 at 09.42.58.jpeg',
  'WhatsApp Image 2026-12-24 at 09.43.00.jpeg',
  'WhatsApp Image 2026-12-24 at 10.01.22.jpeg',
  'WhatsApp Image 2026-12-24 at 10.01.23.jpeg'
];

function loadAddedPhotos() {
  const grid = document.querySelector('#joy-grid');
  if (!grid) return;
  grid.replaceChildren();
  const chapters = [
    { title: 'BIG BEAR', note: '2025 · one for the trip', offset: 0 },
    { title: 'UCLA', note: 'little afternoons together', offset: 5 },
    { title: 'BERKELEY', note: 'save this feeling', offset: 9 }
  ];
  chapters.forEach((chapter, chapterIndex) => {
    const panel = el('article', 'scrapbook-chapter');
    panel.style.setProperty('--chapter', chapterIndex);
    const title = el('h3', 'scrapbook-title');
    [...chapter.title].forEach((letter, i) => {
      const span = el('span', `title-letter title-letter-${i % 5}`, letter === ' ' ? '\u00a0' : letter);
      title.append(span);
    });
    panel.append(title);
    panel.append(el('p', 'scrapbook-note', chapter.note));

    const count = chapterIndex === 2 ? 4 : 5;
    addedPhotos.slice(chapter.offset, chapter.offset + count).forEach((file, photoIndex) => {
      const photo = el('figure', `scrapbook-photo scrapbook-photo-${photoIndex % 5}`);
      const button = el('button', 'scrapbook-photo-button');
      const image = document.createElement('img');
      image.src = `./amulya-gallery/${encodeURI(file)}`;
      image.alt = `A moment to cherish of Amulya, photograph ${chapter.offset + photoIndex + 1}`;
      image.loading = 'lazy';
      button.append(image);
      button.addEventListener('click', () => openPhotoDialog(image.src, 'A moment to cherish.'));
      photo.append(button);
      panel.append(photo);
    });
    grid.append(panel);
  });

  const prev = document.querySelector('.chapter-prev');
  const next = document.querySelector('.chapter-next');
  prev.addEventListener('click', () => grid.scrollBy({ left: -grid.clientWidth * .86, behavior: 'smooth' }));
  next.addEventListener('click', () => grid.scrollBy({ left: grid.clientWidth * .86, behavior: 'smooth' }));
}

function openPhotoDialog(src, caption) {
  lastPhotoButton = document.activeElement;
  dialogImage.src = src;
  dialogImage.alt = 'A moment to cherish';
  dialogCaption.textContent = caption;
  dialog.showModal();
  document.querySelector('.dialog-close').focus();
}

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

// Keep the existing public Supabase connection and storage bucket unchanged.
async function client() {
  if (!supabase) {
    const { createClient } = await import('https://esm.sh/@supabase/supabase-js@2');
    supabase = createClient(
      'https://nuqstnrhtkbpgplwooej.supabase.co',
      'sb_publishable_C3uXDd5HmsQfMJRKceDdvg_Lstah_6I'
    );
  }
  return supabase;
}

function sharedDate(value) {
  if (!value || typeof value !== 'string') return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'long', year: 'numeric' }).format(date);
}

function photoCard(api, path, name, index) {
  const figure = el('figure', 'photo-card');
  const button = el('button', 'photo-button');
  button.type = 'button';
  button.setAttribute('aria-label', `Open photo ${index + 1} shared by ${name}`);
  const image = document.createElement('img');
  const { data: publicPhoto } = api.storage.from('scrapbook').getPublicUrl(path);
  image.src = publicPhoto.publicUrl;
  image.alt = `Photo ${index + 1} shared by ${name}`;
  image.loading = 'lazy';
  image.addEventListener('error', () => {
    button.replaceWith(el('div', 'photo-unavailable', 'This photo is unavailable right now.'));
  }, { once: true });
  button.append(image);
  button.addEventListener('click', () => {
    lastPhotoButton = button;
    dialogImage.src = image.src;
    dialogImage.alt = image.alt;
    dialogCaption.textContent = `A photo shared by ${name}`;
    dialog.showModal();
    document.querySelector('.dialog-close').focus();
  });
  figure.append(button, el('figcaption', '', `A moment from ${name} ♡`));
  return figure;
}

function friendCard(api, entry, index) {
  const name = typeof entry.name === 'string' && entry.name.trim() ? entry.name.trim() : 'A friend';
  const card = el('article', 'friend-card');
  const top = el('div', 'card-top');
  const heading = el('div');
  heading.append(el('p', 'eyebrow', `A PAGE FROM YOUR PEOPLE / ${String(index + 1).padStart(2, '0')}`));
  heading.append(el('h3', 'friend-name', name));
  if (entry.relationship) heading.append(el('p', 'relation', entry.relationship));
  top.append(heading);
  const date = sharedDate(entry.created_at);
  if (date) top.append(el('p', 'shared-date', `Shared ${date}`));

  const content = el('div', 'friend-content');
  const copy = el('div', 'friend-copy');
  if (entry.memory) copy.append(el('span', 'eyebrow card-label', 'A memory to keep'), el('p', 'friend-memory', entry.memory));
  if (entry.wish) copy.append(el('span', 'eyebrow card-label', 'A birthday wish'), el('p', 'friend-wish', entry.wish));
  if (entry.signature) copy.append(el('p', 'card-signature', entry.signature));
  content.append(copy);
  const photos = Array.isArray(entry.photos) ? entry.photos.filter(path => typeof path === 'string' && path.length > 0) : [];
  if (photos.length) {
    const gallery = el('div', 'friend-photo-gallery');
    photos.forEach((path, photoIndex) => gallery.append(photoCard(api, path, name, photoIndex)));
    content.append(gallery);
  } else {
    content.classList.add('no-photos');
  }
  card.append(top, content);
  return card;
}

async function loadFriends(isRefresh = false) {
  if (loading) return;
  loading = true;
  refresh.disabled = true;
  refreshStatus.textContent = isRefresh ? 'Looking for new notes…' : '';
  try {
    const api = await client();
    const { data, error } = await api
      .from('submissions')
      .select('id,name,relationship,memory,wish,signature,photos,created_at')
      .order('created_at', { ascending: true });
    if (error || !Array.isArray(data)) throw new Error('Unable to load the notes');
    // Every row gets its own page, including repeat names. No memory or photo is merged away.
    const cards = data.map((entry, index) => friendCard(api, entry, index));
    list.replaceChildren(...(cards.length ? cards : [el('p', 'loading-love', 'No love notes have been shared here yet.')]));
    refreshStatus.textContent = isRefresh ? 'The love notes are up to date.' : '';
  } catch {
    if (!list.querySelector('.friend-card')) list.replaceChildren(el('p', 'loading-love', 'The love notes could not be loaded just now. Please try again.'));
    refreshStatus.textContent = 'Could not refresh the love notes. Please try again.';
  } finally {
    loading = false;
    refresh.disabled = false;
  }
}
refresh.addEventListener('click', () => loadFriends(true));

document.querySelector('.dialog-close').addEventListener('click', () => dialog.close());
dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
dialog.addEventListener('close', () => {
  dialogImage.removeAttribute('src');
  if (lastPhotoButton?.isConnected) lastPhotoButton.focus();
});

const cake = document.querySelector('#cake');
cake.addEventListener('click', () => {
  if (cake.classList.contains('blown')) return;
  cake.classList.add('blown');
  cake.setAttribute('aria-pressed', 'true');
  cake.setAttribute('aria-label', 'Birthday candles blown out');
  document.querySelector('#cake-status').textContent = 'A wish made with love. Happy birthday, Amulya!';
  if (!reducedMotion.matches) {
    const layer = document.querySelector('#confetti');
    for (let i = 0; i < 28; i++) {
      const piece = el('span');
      piece.style.setProperty('--x', `${4 + (i * 37) % 92}%`);
      piece.style.setProperty('--c', ['#f5a079', '#f8e4bc', '#e6aaa5', '#cdbbdd'][i % 4]);
      piece.style.setProperty('--d', `${(i % 6) * .07}s`);
      layer.append(piece);
    }
    setTimeout(() => layer.replaceChildren(), 4000);
  }
});

loadAddedPhotos();
loadFriends();

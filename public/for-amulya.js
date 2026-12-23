import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const supabase = createClient(
  'https://nuqstnrhtkbpgplwooej.supabase.co',
  'sb_publishable_C3uXDd5HmsQfMJRKceDdvg_Lstah_6I'
);

const openButton = document.querySelector('#open-gift');
openButton.addEventListener('click', () => {
  document.querySelector('#letter').scrollIntoView({ behavior: 'smooth' });
  openButton.classList.add('opened');
});

const list = document.querySelector('#friends-list');

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

async function loadFriends() {
  const { data, error } = await supabase
    .from('submissions')
    .select('id,name,relationship,memory,wish,signature,photos')
    .order('created_at', { ascending: true });

  if (error) {
    list.innerHTML = '<p class="loading-love">The love notes are taking a tiny nap. Please refresh in a moment.</p>';
    return;
  }

  list.replaceChildren();
  const merged = [];
  data.forEach(entry => {
    const nameKey = (entry.name || '').trim().toLowerCase();
    const duplicateKey = nameKey.startsWith('aldrin') ? 'aldrin' : nameKey;
    const existing = merged.find(item => item.mergeKey === duplicateKey);
    if (existing) {
      existing.photos = [...(existing.photos || []), ...(entry.photos || [])];
      existing.memory = existing.memory || entry.memory;
      existing.wish = existing.wish || entry.wish;
      existing.signature = existing.signature || entry.signature;
      existing.relationship = existing.relationship || entry.relationship;
      return;
    }
    merged.push({
      mergeKey: duplicateKey,
      ...entry,
      photos: [...(entry.photos || [])]
    });
  });

  merged.forEach((entry, index) => {
    const card = el('article', 'friend-card');
    const photo = el('div', 'friend-photo');

    if (entry.photos?.length) {
      photo.classList.add('friend-photo-gallery');
      entry.photos.forEach((path, photoIndex) => {
        const image = document.createElement('img');
        const { data: publicPhoto } = supabase.storage.from('scrapbook').getPublicUrl(path);
        image.src = publicPhoto.publicUrl;
        image.alt = `Photo ${photoIndex + 1} shared by ${entry.name || 'a friend'}`;
        image.loading = 'lazy';
        photo.append(image);
      });
    } else {
      const fallback = el('div', 'photo-fallback', ['♡', '✿', '✦'][index % 3]);
      photo.append(fallback);
    }

    const copy = el('div', 'friend-card-copy');
    copy.append(el('h3', '', entry.name || 'A friend'));
    if (entry.relationship) copy.append(el('p', 'relation', entry.relationship));
    if (entry.wish) copy.append(el('p', 'wish', entry.wish));
    if (entry.memory) {
      copy.append(el('p', 'memory-title', 'A memory they brought'));
      copy.append(el('p', 'memory', entry.memory));
    }
    if (entry.signature) copy.append(el('p', 'signature', entry.signature));

    card.append(photo, copy);
    list.append(card);
  });

  const observer = new IntersectionObserver(entriesObserved => {
    entriesObserved.forEach(observed => {
      if (observed.isIntersecting) observed.target.classList.add('visible');
    });
  }, { threshold: 0.18 });
  document.querySelectorAll('.friend-card').forEach(card => observer.observe(card));
}

loadFriends();

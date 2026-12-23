import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const SUPABASE_URL = 'https://nuqstnrhtkbpgplwooej.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_C3uXDd5HmsQfMJRKceDdvg_Lstah_6I';
const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

const form = document.querySelector('#memory-form');
const photos = document.querySelector('#photos');
const fileList = document.querySelector('#file-list');
const status = document.querySelector('#status');
const submit = document.querySelector('#submit');
const success = document.querySelector('#success');
const memoryLaneList = document.querySelector('#memory-lane-list');
const memoryLaneStatus = document.querySelector('#memory-lane-status');

async function loadMemoryLane() {
  const { data: entries, error } = await supabase
    .from('submissions')
    .select('id,name,relationship,memory,wish,signature,photos,created_at')
    .order('created_at', { ascending: true });

  if (error) {
    memoryLaneStatus.textContent = 'The live memory lane is still getting ready.';
    return;
  }

  memoryLaneList.replaceChildren();
  memoryLaneStatus.textContent = entries.length
    ? `${entries.length} ${entries.length === 1 ? 'friend has' : 'friends have'} added a little love`
    : 'No wishes yet — yours could be the first.';

  entries.forEach((entry, index) => {
    const article = document.createElement('article');
    article.className = `memory-stop memory-stop-${(index % 3) + 1}`;

    const number = document.createElement('p');
    number.className = 'memory-stop-number';
    number.textContent = String(index + 1).padStart(2, '0');

    const copy = document.createElement('div');
    copy.className = 'memory-stop-copy';
    const name = document.createElement('h3');
    name.textContent = entry.name || 'A friend';
    copy.append(name);

    if (entry.relationship) {
      const relationship = document.createElement('p');
      relationship.className = 'memory-stop-meta';
      relationship.textContent = entry.relationship;
      copy.append(relationship);
    }

    for (const [label, value] of [['A favorite memory', entry.memory], ['Birthday wish', entry.wish]]) {
      if (value) {
        const block = document.createElement('blockquote');
        block.textContent = value;
        block.setAttribute('aria-label', label);
        copy.append(block);
      }
    }

    if (entry.signature) {
      const signature = document.createElement('p');
      signature.className = 'memory-stop-signature';
      signature.textContent = entry.signature;
      copy.append(signature);
    }
    article.append(number, copy);

    if (entry.photos?.length) {
      const gallery = document.createElement('div');
      gallery.className = 'memory-stop-photos';
      entry.photos.forEach((path, photoIndex) => {
        const { data } = supabase.storage.from('scrapbook').getPublicUrl(path);
        const image = document.createElement('img');
        image.src = data.publicUrl;
        image.alt = `Photo ${photoIndex + 1} shared by ${entry.name || 'a friend'}`;
        image.loading = 'lazy';
        gallery.append(image);
      });
      article.append(gallery);
    }
    memoryLaneList.append(article);
  });
}

loadMemoryLane();

photos.addEventListener('change', () => {
  const files = [...photos.files];
  fileList.textContent = files.length ? files.map(file => file.name).join(' · ') : 'Your favorite little moments go here.';
  photos.setCustomValidity(files.length > 5 ? 'Please choose no more than 5 photos.' : files.some(file => file.size > 5 * 1024 * 1024) ? 'Each photo must be 5 MB or smaller.' : '');
});

form.addEventListener('submit', async event => {
  event.preventDefault();
  if (!form.reportValidity()) return;
  if (!form.memory.value.trim() && !form.wish.value.trim() && !photos.files.length) {
    status.textContent = 'Please add a memory, a wish, or at least one photo.';
    return;
  }

  submit.disabled = true;
  status.className = 'status busy';
  status.textContent = 'Tucking your memories safely into the book...';
  const folder = crypto.randomUUID();
  const uploadedPaths = [];

  try {
    for (const [index, file] of [...photos.files].entries()) {
      const safeName = file.name.replace(/[^a-z0-9.-]/gi, '-').toLowerCase();
      const path = `${folder}/${index}-${safeName}`;
      const { error } = await supabase.storage.from('scrapbook').upload(path, file, {
        cacheControl: '3600',
        upsert: false,
        contentType: file.type
      });
      if (error) throw error;
      uploadedPaths.push(path);
    }

    const { error } = await supabase.from('submissions').insert({
      name: form.name.value.trim(),
      relationship: form.relationship.value.trim() || null,
      memory: form.memory.value.trim() || null,
      wish: form.wish.value.trim() || null,
      signature: form.signature.value.trim() || null,
      photos: uploadedPaths,
      consent: form.consent.checked
    });
    if (error) throw error;

    form.hidden = true;
    success.hidden = false;
    await loadMemoryLane();
    success.scrollIntoView({ behavior: 'smooth', block: 'center' });
  } catch (error) {
    if (uploadedPaths.length) await supabase.storage.from('scrapbook').remove(uploadedPaths);
    status.className = 'status';
    status.textContent = error.message || 'Could not send. Check your connection and try again.';
  } finally {
    submit.disabled = false;
  }
});

document.querySelector('#another').addEventListener('click', () => {
  form.reset();
  photos.setCustomValidity('');
  fileList.textContent = 'Your favorite little moments go here.';
  status.textContent = '';
  success.hidden = true;
  form.hidden = false;
  document.querySelector('#name').focus();
});

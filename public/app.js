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

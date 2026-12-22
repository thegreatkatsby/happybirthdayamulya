'use strict';
const form = document.querySelector('#memory-form');
const photos = document.querySelector('#photos');
const fileList = document.querySelector('#file-list');
const status = document.querySelector('#status');
const submit = document.querySelector('#submit');
const success = document.querySelector('#success');
photos.addEventListener('change', () => {
  const files = [...photos.files];
  fileList.textContent = files.length ? files.map(f => f.name).join(' · ') : 'Your favorite little moments go here.';
  photos.setCustomValidity(files.length > 5 ? 'Please choose no more than 5 photos.' : files.some(f => f.size > 5 * 1024 * 1024) ? 'Each photo must be 5 MB or smaller.' : '');
});
form.addEventListener('submit', async event => {
  event.preventDefault();
  if (!form.reportValidity()) return;
  if (!form.memory.value.trim() && !form.wish.value.trim() && !photos.files.length) { status.textContent = 'Please add a memory, a wish, or at least one photo.'; return; }
  submit.disabled = true; status.className = 'status busy'; status.textContent = 'Tucking your memories safely into the book...';
  try {
    const response = await fetch('/api/submissions', {method: 'POST', body: new FormData(form)});
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || 'Something went wrong. Please try again.');
    form.hidden = true; success.hidden = false; success.scrollIntoView({behavior:'smooth', block:'center'});
  } catch (error) { status.className = 'status'; status.textContent = error.message || 'Could not send. Check your connection and try again.'; }
  finally { submit.disabled = false; }
});
document.querySelector('#another').addEventListener('click', () => { form.reset(); photos.setCustomValidity(''); fileList.textContent = 'Your favorite little moments go here.'; status.textContent = ''; success.hidden = true; form.hidden = false; document.querySelector('#name').focus(); });

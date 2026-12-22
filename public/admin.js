import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const SUPABASE_URL = 'https://nuqstnrhtkbpgplwooej.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_C3uXDd5HmsQfMJRKceDdvg_Lstah_6I';
const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

const login = document.querySelector('#login');
const loginStatus = document.querySelector('#login-status');
const collection = document.querySelector('#collection');

async function loadEntries() {
  const loading = document.querySelector('#loading');
  const container = document.querySelector('#entries');
  container.replaceChildren();

  const { data: entries, error } = await supabase
    .from('submissions')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    loading.textContent = 'The contributions could not be loaded.';
    return;
  }

  loading.textContent = entries.length ? `${entries.length} ${entries.length === 1 ? 'contribution' : 'contributions'}` : 'No contributions yet.';

  for (const item of entries) {
    const article = document.createElement('article');
    article.className = 'entry';
    const title = document.createElement('h2');
    title.textContent = item.name;
    article.append(title);
    const meta = document.createElement('p');
    meta.className = 'meta';
    meta.textContent = [item.relationship, item.created_at ? new Date(item.created_at).toLocaleString() : ''].filter(Boolean).join(' · ');
    article.append(meta);

    for (const [label, key] of [['A favorite memory', 'memory'], ['A birthday wish', 'wish'], ['Signed', 'signature']]) {
      if (item[key]) {
        const heading = document.createElement('p');
        heading.className = 'label';
        heading.textContent = label;
        const body = document.createElement('p');
        body.textContent = item[key];
        article.append(heading, body);
      }
    }

    if (item.photos?.length) {
      const heading = document.createElement('p');
      heading.className = 'label';
      heading.textContent = 'Photos';
      article.append(heading);
      const gallery = document.createElement('div');
      gallery.className = 'gallery';
      for (const [index, path] of item.photos.entries()) {
        const { data } = await supabase.storage.from('scrapbook').createSignedUrl(path, 3600);
        if (!data?.signedUrl) continue;
        const link = document.createElement('a');
        link.href = data.signedUrl;
        link.target = '_blank';
        link.rel = 'noopener';
        const image = document.createElement('img');
        image.src = data.signedUrl;
        image.alt = `Photo ${index + 1} shared by ${item.name}`;
        link.append(image);
        gallery.append(link);
      }
      article.append(gallery);
    }
    container.append(article);
  }
}

async function showForSession(session) {
  if (session) {
    login.hidden = true;
    collection.hidden = false;
    await loadEntries();
  } else {
    login.hidden = false;
    collection.hidden = true;
  }
}

login.addEventListener('submit', async event => {
  event.preventDefault();
  loginStatus.textContent = 'Signing in...';
  const { error } = await supabase.auth.signInWithPassword({
    email: document.querySelector('#email').value,
    password: document.querySelector('#password').value
  });
  if (error) loginStatus.textContent = error.message;
});

document.querySelector('#sign-out').addEventListener('click', async () => {
  await supabase.auth.signOut();
});

supabase.auth.onAuthStateChange((_event, session) => showForSession(session));
const { data: { session } } = await supabase.auth.getSession();
await showForSession(session);

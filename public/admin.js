'use strict';
(async () => {
 const loading=document.querySelector('#loading'), container=document.querySelector('#entries');
 try {
  const response=await fetch('/admin/entries'); if(!response.ok) throw new Error();
  const entries=await response.json(); loading.textContent=entries.length ? `${entries.length} ${entries.length===1?'contribution':'contributions'}` : 'No contributions yet. When someone sends a page, it will appear here.';
  for (const item of entries) {
   const article=document.createElement('article'); article.className='entry';
   const title=document.createElement('h2'); title.textContent=item.name; article.append(title);
   const meta=document.createElement('p'); meta.className='meta'; meta.textContent=[item.relationship, new Date(item.createdAt).toLocaleString()].filter(Boolean).join(' · '); article.append(meta);
   for(const [label,key] of [['A favorite memory','memory'],['A birthday wish','wish'],['Signed','signature']]) if(item[key]) {const heading=document.createElement('p');heading.className='label';heading.textContent=label;const body=document.createElement('p');body.textContent=item[key];article.append(heading,body);}
   if(item.photos.length) {const heading=document.createElement('p');heading.className='label';heading.textContent='Photos · tap to open';article.append(heading);const gallery=document.createElement('div');gallery.className='gallery';for(const [i,photo] of item.photos.entries()){const a=document.createElement('a');a.href='/admin/image/'+encodeURIComponent(photo);a.target='_blank';a.rel='noopener';const img=document.createElement('img');img.src=a.href;img.alt=`Photo ${i+1} shared by ${item.name}`;a.append(img);gallery.append(a);}article.append(gallery);}
   container.append(article);
  }
 } catch {loading.textContent='The contributions could not be loaded. Please try again.';}
})();

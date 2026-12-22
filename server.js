'use strict';
const express = require('express');
const multer = require('multer');
const sharp = require('sharp');
const fs = require('node:fs/promises');
const path = require('node:path');
const crypto = require('node:crypto');

function makeApp({dataDir, adminPassword}) {
  if (!adminPassword || adminPassword.length < 16) throw new Error('Set ADMIN_PASSWORD to a unique password of at least 16 characters.');
  const app = express();
  const entriesDir = path.join(dataDir, 'entries');
  const imagesDir = path.join(dataDir, 'images');
  const upload = multer({storage:multer.memoryStorage(), limits:{fileSize:5 * 1024 * 1024, files:5, fields:6, fieldSize:12 * 1024, parts:11}});
  const attempts = new Map();
  // A small in-process limit, not a substitute for a host's abuse protection.
  function limit(max, windowMs) { return (req,res,next) => {
    const key = req.ip + ':' + (req.path.startsWith('/admin') ? 'admin' : 'submit');
    const now = Date.now(); let entry = attempts.get(key);
    if (!entry || entry.until <= now) entry = {count:0, until:now + windowMs};
    entry.count++; attempts.set(key, entry);
    if (attempts.size > 10000) for (const [k,v] of attempts) if (v.until < now) attempts.delete(k);
    if (entry.count > max) return res.status(429).send('Too many attempts. Please try again later.');
    next();
  }; }
  const submitLimit = limit(15, 15 * 60 * 1000), adminLimit = limit(100, 15 * 60 * 1000);
  app.disable('x-powered-by');
  app.use((req,res,next) => {
    res.set({'X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY','Referrer-Policy':'no-referrer','Content-Security-Policy':"default-src 'self'; img-src 'self' data:; style-src 'self'; script-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'"});
    next();
  });
  function requireAdmin(req,res,next) {
    const auth = req.get('authorization') || '';
    let supplied = '';
    if (auth.startsWith('Basic ')) { try { const decoded = Buffer.from(auth.slice(6),'base64').toString('utf8'); supplied = decoded.slice(decoded.indexOf(':') + 1); } catch {} }
    const left = crypto.createHash('sha256').update(supplied).digest(), right = crypto.createHash('sha256').update(adminPassword).digest();
    if (!auth.startsWith('Basic ') || !crypto.timingSafeEqual(left,right)) { res.set('WWW-Authenticate','Basic realm="Scrapbook organizer", charset="UTF-8"'); return res.status(401).send('Organizer access required.'); }
    res.set('Cache-Control','no-store'); next();
  }
  app.get('/admin', adminLimit, requireAdmin, (req,res) => res.sendFile(path.join(__dirname,'admin.html')));
  app.get('/admin/entries', adminLimit, requireAdmin, async (req,res,next) => {
    try { await fs.mkdir(entriesDir,{recursive:true}); const names = (await fs.readdir(entriesDir)).filter(n=>/^[a-f0-9-]{36}\.json$/.test(n)); const entries = await Promise.all(names.map(n=>fs.readFile(path.join(entriesDir,n),'utf8').then(JSON.parse))); entries.sort((a,b)=>b.createdAt.localeCompare(a.createdAt)); res.json(entries); } catch(e){ next(e); }
  });
  app.get('/admin/image/:id', adminLimit, requireAdmin, (req,res,next) => {
    if (!/^[a-f0-9-]{36}\.jpg$/.test(req.params.id)) return res.sendStatus(404);
    res.type('jpeg').sendFile(path.join(imagesDir, req.params.id), err => {if(err && !res.headersSent) next(err);});
  });
  app.post('/api/submissions', submitLimit, (req,res,next) => {
    const origin = req.get('origin');
    if (req.get('sec-fetch-site') === 'cross-site' || (origin && origin !== `${req.protocol}://${req.get('host')}` && !(req.get('x-forwarded-proto') === 'https' && origin === `https://${req.get('host')}`))) return res.status(403).json({error:'Please submit from this website.'});
    upload.array('photos',5)(req,res, err => { if (err) return res.status(400).json({error:'Please choose up to 5 images, each no larger than 5 MB.'}); next(); });
  }, async (req,res) => {
    const val = (key,max) => typeof req.body[key] === 'string' ? req.body[key].trim().slice(0,max) : '';
    const name=val('name',80), relationship=val('relationship',100), memory=val('memory',3000), wish=val('wish',2000), signature=val('signature',100);
    if (!name || val('consent',10) !== 'yes' || (!memory && !wish && !req.files.length)) return res.status(400).json({error:'Add your name, a memory, wish or photo, and permission to share.'});
    if (req.files.some(f=>!['image/jpeg','image/png','image/webp'].includes(f.mimetype))) return res.status(400).json({error:'Please upload JPG, PNG or WebP images only.'});
    const id=crypto.randomUUID(); const imageNames=[];
    try {
      await Promise.all([fs.mkdir(entriesDir,{recursive:true}),fs.mkdir(imagesDir,{recursive:true})]);
      for (const file of req.files) {
        const imageName=crypto.randomUUID()+'.jpg';
        // Decode the actual file, limit decompression size, orient it and strip metadata.
        const image=sharp(file.buffer,{limitInputPixels:40000000,failOn:'error'});
        const meta=await image.metadata();
        if (!['jpeg','png','webp'].includes(meta.format) || (meta.pages && meta.pages > 1)) throw new Error('invalid image');
        const buffer=await image.rotate().resize({width:3000,height:3000,fit:'inside',withoutEnlargement:true}).jpeg({quality:87}).toBuffer();
        await fs.writeFile(path.join(imagesDir,imageName),buffer,{flag:'wx'}); imageNames.push(imageName);
      }
      const entry={id,createdAt:new Date().toISOString(),name,relationship,memory,wish,signature,photos:imageNames,consent:true};
      await fs.writeFile(path.join(entriesDir,id+'.json'),JSON.stringify(entry,null,2),{flag:'wx'});
      return res.status(201).json({ok:true});
    } catch(e) {
      await Promise.all(imageNames.map(n=>fs.unlink(path.join(imagesDir,n)).catch(()=>{})));
      console.error('Could not save a submission:', e.message);
      return res.status(400).json({error:'Could not save those photos or the submission. Check the files and try again.'});
    }
  });
  app.use(express.static(path.join(__dirname,'public'),{index:'index.html', dotfiles:'deny'}));
  app.use((err,req,res,next) => {console.error('Request error:',err.message); if (!res.headersSent) res.status(500).send('Something went wrong.'); else next(err);});
  return app;
}
if (require.main === module) {
  const port=Number(process.env.PORT || 3000), dataDir=path.resolve(process.env.DATA_DIR || path.join(__dirname,'data'));
  try {makeApp({dataDir,adminPassword:process.env.ADMIN_PASSWORD}).listen(port,()=>console.log(`The Her Edition is running on port ${port}.`));}
  catch(error) {console.error(error.message); process.exit(1);}
}
module.exports={makeApp};

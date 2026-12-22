/* Aplikace jde otevřít i bez internetu. Nejdřív zkusí novou verzi ze sítě, jinak použije uloženou. */
const CACHE='jidelnicek-9bddf6c779';
const ZAKLAD=['./','manifest.webmanifest','ikona.svg','ikona-180.png','ikona-192.png','ikona-512.png','mesice.json'];
const cerstve=r=>fetch(r,{cache:'no-cache'});
async function ulozMesice(c){
  const s=await (await c.match('mesice.json'))?.json()||[];
  await Promise.all(s.map(async m=>{const u=`mesice/${m.id}.json`;if(!await c.match(u)){const r=await cerstve(u);if(r.ok)await c.put(u,r)}}));
}
addEventListener('install',e=>e.waitUntil((async()=>{
  const c=await caches.open(CACHE);
  await c.addAll(ZAKLAD.map(u=>new Request(u,{cache:'no-cache'})));
  await ulozMesice(c);skipWaiting()})()));
addEventListener('activate',e=>e.waitUntil((async()=>{
  for(const k of await caches.keys())if(k.startsWith('jidelnicek-')&&k!=CACHE)await caches.delete(k);
  await clients.claim()})()));
addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(e.request.method!='GET'||!u.href.startsWith(registration.scope))return;
  const klic=e.request.mode=='navigate'?'./':u.pathname;
  const sit=(async()=>{const r=await cerstve(e.request.mode=='navigate'?u.href:e.request);
    if(r.ok){const c=await caches.open(CACHE);await c.put(klic,r.clone());if(u.pathname.endsWith('/mesice.json'))await ulozMesice(c).catch(()=>{})}
    return r})();
  e.waitUntil(sit.catch(()=>{}));
  e.respondWith((async()=>{
    const ulozene=()=>caches.open(CACHE).then(c=>c.match(klic));
    const pozde=new Promise(v=>setTimeout(async()=>{const o=await ulozene();if(o)v(o)},2500));
    try{const r=await Promise.race([sit,pozde]);return r.ok?r:(await ulozene())||r}
    catch{return (await ulozene())||Response.error()}})());
});

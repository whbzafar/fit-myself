// One atomic cache per release. A waiting worker activates after all old tabs close.
const prefix='fit-raho:'+self.registration.scope+':'
const version='26.0'
const cacheName=prefix+version
const files=['index.html','pieces.jpg','manifest.webmanifest','icon-180.png','icon-192.png','icon-512.png','icon-maskable.png',
  ...['style.css','occasions.js','adaptive.js','planner.js','profile.js','photo.js','digitize.js','coach.js','forecast.js','trip.js','groom.js','care.js','insights.js','languages.js','global.js','dna.js','shopping.js','studio.js','fitting.js','journey.js','briefing.js','dashboard.js','colour.js','app.js','mobile.js'].map(file=>file+'?v=26')]
const urls=files.map(file=>new URL(file,self.registration.scope).href)
self.addEventListener('install',event=>event.waitUntil((async()=>{
  const cache=await caches.open(cacheName)
  await cache.addAll(urls.map(url=>new Request(url,{cache:'reload'})))
})()))
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  const keys=await caches.keys()
  await Promise.all(keys.filter(k=>k.startsWith(prefix)&&k!==cacheName).map(k=>caches.delete(k)))
  await self.clients.claim()
})()))
self.addEventListener('fetch',event=>{
  const request=event.request
  if(request.method!=='GET')return
  const url=new URL(request.url)
  const page=request.mode==='navigate'&&[self.registration.scope,urls[0]].includes(url.origin+url.pathname)
  if(!page&&!urls.includes(request.url))return
  event.respondWith((async()=>{
    const cache=await caches.open(cacheName)
    return await cache.match(page?urls[0]:request.url)||fetch(request)
  })())
})

const version='bitnua-v21';
self.addEventListener('install',e=>e.waitUntil(caches.open(version).then(c=>c.addAll(['./','./index.html','./app.webmanifest','./calendar.js','./profiles.js','./navigation.js','./steps.js','./game.js','./v2.js','./v2.css','./v21.css','./v21.js','./map-valley.webp','./map-forest.webp','./map-lake.webp','./map-clouds.webp','./map-mountains.webp','./map-castle.webp','./brand-192.png','./brand-512.png'])).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('bitnua-')&&k!==version).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin||u.pathname.startsWith('/.'))return;e.respondWith(fetch(e.request).catch(async()=>await caches.match(e.request)||(e.request.mode==='navigate'?await caches.match('./'):Response.error())))});

self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil(clients.matchAll({type:'window',includeUncontrolled:true}).then(list=>list.length?list[0].focus():clients.openWindow('./')))});

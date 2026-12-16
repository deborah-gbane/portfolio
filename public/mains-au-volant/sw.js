/* Cache du jeu : modèles, textures, suivi des mains et scripts numérotés restent sur l'appareil.
   publier.sh remplace VERSION par l'empreinte des fichiers : s'ils changent, l'ancien cache est jeté. La page elle-même vient toujours du réseau. */
const CACHE = 'mains-au-volant-1f998aef'
self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', (e) => e.waitUntil(caches.keys()
  .then((noms) => Promise.all(noms.filter((n) => n.startsWith('mains-au-volant-') && n !== CACHE).map((n) => caches.delete(n))))
  .then(() => self.clients.claim())))
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url)
  if (e.request.method !== 'GET' || u.origin !== location.origin || !(/\/(realiste|vendor)\//.test(u.pathname) || u.searchParams.has('v'))) return
  e.respondWith(caches.open(CACHE).then(async (c) => {
    const garde = await c.match(e.request); if (garde) return garde
    const r = await fetch(e.request, { cache: 'no-cache' }) // jamais une vieille copie du navigateur
    if (r.status === 200) e.waitUntil(c.put(e.request, r.clone()).catch(() => {})) // plus de place : on joue quand même
    return r
  }))
})

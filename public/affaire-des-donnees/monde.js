// Les lieux en 3D : le détective marche (clavier, ou en touchant le sol), s'approche et parle.
import * as THREE from 'three'
import { GLTFLoader } from './vendor/GLTFLoader.js'
import { clone } from './vendor/SkeletonUtils.js'
import { LIEUX } from './lieux.js'
import { rue } from './rue.js'

const CORPS = { moi: 'Male_Adult_18', kacou: 'Police_Male_01', mariam: 'Business_Female_01', ines: 'Female_Party_02', serge: 'Male_Adult_12', herve: 'Male_Adult_04', issa: 'Construction_Male_03', grace: 'Female_Adult_03', awa: 'Female_Party_02', fuyard: 'Male_Adult_12', patron: 'Male_Adult_04' }, HABITS = { awa: '#eab088', fuyard: '#c46a55', patron: '#8f9bb5' }
const PORTEUR = (nom) => (nom.includes('Female') ? 'Female_Adult_03' : 'Male_Adult_12') // ces deux fichiers contiennent les mouvements
const gl = new GLTFLoader(), tl = new THREE.TextureLoader(), fichiers = {}
const charger = (nom) => (fichiers[nom] ??= gl.loadAsync(`persos/${nom}.glb`).then(async (g) => {
  const habits = []
  g.scene.traverse((o) => {
    if (!o.isMesh) return
    const n = o.material.name, ajour = n.endsWith('opacity'), map = tl.load(`persos/${n}.webp`, undefined, undefined, () => {}); map.colorSpace = THREE.SRGBColorSpace; map.flipY = false; map.anisotropy = 4
    o.material = new THREE.MeshStandardMaterial({ name: n, map, roughness: n.endsWith('head') ? 0.55 : 0.82, ...(ajour ? { alphaTest: 0.4, side: THREE.DoubleSide } : {}) })
    habits.push(map)
  })
  for (const a of g.animations) a.tracks = a.tracks.filter((t) => t.name.startsWith('Bip01') && !/Jaw|Lip|Mouth|Blink|Eye|Cheek|Tongue/i.test(t.name)) // le visage est animé par la voix
  return g
}).catch((e) => { delete fichiers[nom]; throw e }))
/** Télécharge d'avance les personnages d'un lieu. */
export const preparer = (ids) => Promise.all([...new Set(['moi', ...ids].flatMap((i) => [CORPS[i], PORTEUR(CORPS[i])]))].map(charger))

/** teinte : couleur des habits d'un passant (les personnages de l'histoire gardent les leurs). */
async function personnage(id, teinte = HABITS[id], plus = []) {
  const nom = CORPS[id], [g, p] = await Promise.all([charger(nom), charger(PORTEUR(nom))]), corps = clone(g.scene), groupe = new THREE.Group(), os = {}; corps.rotation.y = Math.PI; groupe.add(corps)
  corps.traverse((o) => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; o.frustumCulled = false; if (teinte && /body/.test(o.material.name)) { o.material = o.material.clone(); o.material.color.set(teinte) } } if (o.isBone) os[o.name.replace(/^Bip01_?/, '')] = o })
  const mixer = new THREE.AnimationMixer(corps), actions = {}; let courant = ''
  const anime = (etat, vitesse = 1) => { const a = (actions[etat] ??= mixer.clipAction([...p.animations, ...plus].find((x) => x.name === etat))); a.timeScale = vitesse; if (courant === etat) return; a.reset().play(); if (courant) actions[courant].crossFadeTo(a, 0.25); courant = etat }
  anime('attente'); mixer.update(Math.random() * 8)
  const machoire = os.MJaw, j0 = machoire?.rotation.z, paupieres = [os.LEyeBlinkTop, os.REyeBlinkTop].filter(Boolean), p0 = paupieres.map((o) => o.position.x); let ouverture = 0, cible = 0, cligne = 2 + Math.random() * 3
  return { id, g: groupe, anime, tete: os.Head, cap: 0, parle(n) { cible = [0, 0.06, 0.13, 0][n] }, maj(dt) {
    mixer.update(dt); ouverture += (cible - ouverture) * Math.min(1, dt * 22); if (machoire) machoire.rotation.z = j0 + ouverture
    cligne -= dt; if (cligne < -0.13) cligne = 2 + Math.random() * 3.5; paupieres.forEach((o, k) => { o.position.x = p0[k] - (cligne < 0 ? 0.0125 : 0) })
  } }
}

const petit = matchMedia('(max-width: 600px)').matches, angle = (a) => Math.atan2(Math.sin(a), Math.cos(a)), V = (x, y, z) => new THREE.Vector3(x, y, z), RAYON = 0.27
export function creerMonde(cadre, { surProche, surAction }) {
  const r = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }); cadre.append(r.domElement)
  r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.05; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap
  let densite = Math.min(devicePixelRatio, 1.75); r.setPixelRatio(densite)
  const cam = new THREE.PerspectiveCamera(42, 1, 0.1, 120), pm = new THREE.PMREMGenerator(r), studio = new THREE.Scene(); studio.background = new THREE.Color('#2b3532')
  for (const [c, x, y, z, w] of [['#fff4dd', 0, 6, 0, 7], ['#bfe0dc', -7, 2, 2, 4], ['#ffcf9a', 7, 2, -2, 3]]) { const o = new THREE.Mesh(new THREE.BoxGeometry(w, 0.3 + Math.abs(x) / 3, w), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(3) })); o.position.set(x, y, z); studio.add(o) }
  const reflets = pm.fromScene(studio, 0.03).texture
  const fleche = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.32, 4).rotateX(Math.PI), new THREE.MeshBasicMaterial({ color: '#ff5a48' })); fleche.visible = false
  let cible = null, objet = null, scene = null, lieu = null, moi = null, gens = [], passants = [], points = [], proche = null, gros = null, but = null, vers = null, route = [], visage = null, actif = false, dernier = 0, lent = 0, numero = 0, pas = 0
  const touches = new Set(), regard = V(), pos = V(), anneaux = {}
  const taille = () => { const w = cadre.clientWidth, h = cadre.clientHeight; if (!w || !h) return; r.setSize(w, h); cam.aspect = w / h; cam.fov = Math.min(66, Math.max(42, 2 * Math.atan(Math.tan(0.36) / cam.aspect) * 180 / Math.PI)); cam.updateProjectionMatrix() }
  new ResizeObserver(taille).observe(cadre)

  const TOUCHES = { KeyW: [0, -1], ArrowUp: [0, -1], KeyS: [0, 1], ArrowDown: [0, 1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0] } // codes de position : ZQSD sur un clavier français
  addEventListener('keydown', (e) => { if (!actif || gros || /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return; if (TOUCHES[e.code]) { touches.add(e.code); but = vers = null; e.preventDefault() } if (e.code === 'KeyE' && proche && !e.repeat) surAction(proche) })
  addEventListener('keyup', (e) => touches.delete(e.code)); addEventListener('blur', () => touches.clear())
  // toucher : on marche vers le point ; toucher une personne : on va jusqu'à elle
  const rayon = new THREE.Raycaster(), sol = new THREE.Plane(V(0, 1, 0), 0)
  const viser = (e, debut) => {
    const b = r.domElement.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top; vers = debut ? null : vers
    if (debut) { let dm = 70; for (const p of points) { const s = V(p.x, p.ordi ? 0.9 : 1.1, p.z).project(cam), d = Math.hypot((s.x + 1) / 2 * b.width - x, ((1 - s.y) / 2 * b.height - y) * 0.6); if (d < dm) { dm = d; vers = p } } }
    if (vers) { route = chemin(vers, true); but = null; return } rayon.setFromCamera(new THREE.Vector2(x / b.width * 2 - 1, 1 - y / b.height * 2), cam); but = rayon.ray.intersectPlane(sol, V()); if (but) { but.x = Math.max(-lieu.large / 2, Math.min(lieu.large / 2, but.x)); but.z = Math.max(lieu.zmin ?? -3.7, Math.min(lieu.zmax ?? 2.7, but.z)); route = chemin(but) }
  }
  let appui = false
  r.domElement.addEventListener('pointerdown', (e) => { if (!actif || gros) return; appui = true; r.domElement.setPointerCapture(e.pointerId); viser(e, true) })
  r.domElement.addEventListener('pointermove', (e) => { if (appui && actif && !gros) viser(e, false) })
  for (const n of ['pointerup', 'pointercancel']) r.domElement.addEventListener(n, () => { appui = false })

  // m : marge en plus, pour que les chemins calculés passent toujours un peu plus loin que la limite
  const libre = (x, z, m = 0) => Math.abs(x) < lieu.large / 2 - 0.35 && z > (lieu.zmin ?? -3.7) && z < (lieu.zmax ?? 2.7) && !lieu.murs.some(([a, b, c, d]) => x > a - (RAYON + m) && x < b + (RAYON + m) && z > c - (RAYON + m) && z < d + (RAYON + m)) && !gens.some((p) => Math.hypot(p.g.position.x - x, p.g.position.z - z) < 0.46 + m)
  /** Chemin vers la cible en contournant les meubles : parcours en largeur sur une grille, puis lignes droites. */
  function chemin(cible, pres) {
    const C = 0.2, P = moi.g.position, cle = (i, j) => i * 1000 + j, dep = [0, 0], vu = new Map([[cle(0, 0), null]]), file = [dep]; let bon = dep, dm = Infinity
    const en = ([i, j]) => ({ x: P.x + i * C, z: P.z + j * C }), ligne = (a, b) => { const n = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 0.08); for (let k = 1; k <= n; k++) if (!libre(a.x + (b.x - a.x) * k / n, a.z + (b.z - a.z) * k / n, 0.04)) return false; return true }
    for (let q = 0; q < file.length; q++) {
      const c = file[q], p = en(c), d = Math.hypot(p.x - cible.x, p.z - cible.z); if (d < dm - 1e-6) { dm = d; bon = c } if (pres ? d < 1.05 : d < C * 0.72) break
      for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const s = [c[0] + a, c[1] + b], k = cle(...s), e = en(s); if (!vu.has(k) && libre(e.x, e.z, 0.04) && (!a || !b || (libre(e.x, p.z, 0.04) && libre(p.x, e.z, 0.04)))) { vu.set(k, c); file.push(s) } }
    }
    const pts = []; for (let c = bon; c; c = vu.get(cle(...c))) pts.unshift(en(c))
    const droit = []; let i = 0; while (i < pts.length - 1) { let j = pts.length - 1; while (j > i + 1 && !ligne(pts[i], pts[j])) j--; droit.push(pts[j]); i = j } return droit
  }
  function marcher(dt) {
    let dx = 0, dz = 0; for (const t of touches) { dx += TOUCHES[t][0]; dz += TOUCHES[t][1] }
    const P = moi.g.position, cible = vers ?? but
    if (!dx && !dz && cible) {
      while (route.length && Math.hypot(route[0].x - P.x, route[0].z - P.z) < 0.06) route.shift()
      if (route.length) { dx = route[0].x - P.x; dz = route[0].z - P.z } else { const v = vers; but = vers = null; if (v && Math.hypot(v.x - P.x, v.z - P.z) < 1.65) surAction(v) }
    }
    const n = Math.hypot(dx, dz); if (!n) return moi.anime('attente')
    const allure = lieu.vitesse ?? 2.35, v = touches.size ? allure * dt : Math.min(n, allure * dt), x = P.x + dx / n * v, z = P.z + dz / n * v, x0 = P.x, z0 = P.z
    if (libre(x, z)) P.set(x, 0, z); else if (Math.abs(dx / n) > 0.05 && libre(P.x + Math.sign(dx) * v * 0.8, P.z)) P.x += Math.sign(dx) * v * 0.8; else if (Math.abs(dz / n) > 0.05 && libre(P.x, P.z + Math.sign(dz) * v * 0.8)) P.z += Math.sign(dz) * v * 0.8
    const fait = Math.hypot(P.x - x0, P.z - z0); if (fait < v * 0.1 && cible && !touches.size) { but = vers = null; return moi.anime('attente') } // bloqué par un meuble
    moi.cap += angle(Math.atan2(dx, dz) - moi.cap) * Math.min(1, dt * 11); moi.g.rotation.y = moi.cap; moi.anime('marche', allure * 0.66)
    if ((pas += fait) > 0.82) { pas = 0; bruitDePas() }
  }
  addEventListener('pointerdown', () => { try { audio ??= new AudioContext(); if (audio.state !== 'running') audio.resume().catch(() => {}) } catch { /* pas de son */ } })
  let audio = null, muet = () => false
  function bruitDePas() { if (muet()) return; try { audio ??= new AudioContext(); const t = audio.currentTime, b = audio.createBuffer(1, 2200, audio.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / 260); const s = audio.createBufferSource(), f = audio.createBiquadFilter(), g = audio.createGain(); s.buffer = b; f.type = 'lowpass'; f.frequency.value = 420 + Math.random() * 160; g.gain.value = 0.16; s.connect(f).connect(g).connect(audio.destination); s.start(t) } catch { /* pas de son : le jeu continue */ } }

  function cadrer(dt, net) {
    const P = moi.g.position, k = net ? 1 : 1 - Math.exp(-dt * (gros ? 5 : 4))
    if (gros) { const T = gros.tete.getWorldPosition(V()), c = gros.cap + 0.34, etroit = cam.aspect < 0.8, d = etroit ? 1.5 : 1.28; pos.set(T.x + Math.sin(c) * d, T.y + 0.02, T.z + Math.cos(c) * d); regard.lerp(V(T.x + (etroit ? 0 : Math.cos(c) * 0.16), T.y - (etroit ? 0.28 : 0.15), T.z - (etroit ? 0 : Math.sin(c) * 0.16)), k); visage.position.set(T.x + Math.sin(c + 0.5) * 1.3, T.y + 0.45, T.z + Math.cos(c + 0.5) * 1.3) } else { const m = Math.max(0, lieu.large / 2 - 3), x = Math.max(-m, Math.min(m, P.x)); const { y, d, regard: h, cote = 0 } = lieu.camera ?? { y: 2.45, d: 5.1, regard: 1.05 }; pos.set(x - cote, y, P.z + d); regard.lerp(V(x + cote * 0.22, h, P.z - 1), k) }
    cam.position.lerp(pos, k); cam.lookAt(regard); visage.intensity += ((gros ? 2.6 : 0) - visage.intensity) * k; moi.g.visible = !gros
  }
  function image(ms) {
    if (!actif) return
    const dt = Math.min(0.05, (ms - dernier) / 1000 || 0.016); if (dernier && ms - dernier > 34 && ms - dernier < 400) lent++; else lent = Math.max(0, lent - 0.5); dernier = ms
    if (lent > 50 && densite > 0.8) { densite = Math.max(0.8, densite * 0.8); lent = 0; r.setPixelRatio(densite); taille() } // appareil modeste : image moins fine, mais fluide
    if (!gros) marcher(dt)
    for (const p of gens) { const v = p === gros || Math.hypot(p.g.position.x - moi.g.position.x, p.g.position.z - moi.g.position.z) < 1.9, c = v ? Math.atan2(moi.g.position.x - p.g.position.x, moi.g.position.z - p.g.position.z) : p.cap0; p.cap += angle(c - p.cap) * Math.min(1, dt * 5); p.g.rotation.y = p.cap; p.maj(dt) } moi.maj(dt); lieu.anime?.(dt, moi.g.position)
    for (const p of passants) { const gene = Math.hypot(p.g.position.x + p.sens * 0.5 - moi.g.position.x, p.g.position.z - moi.g.position.z) < 0.85; p.anime(gene ? 'attente' : 'marche', gene ? 1 : 0.85); if (!gene) p.g.position.x += p.sens * 1.28 * dt; if (Math.abs(p.g.position.x) > lieu.large / 2 + 3) p.sens *= -1; p.g.rotation.y += angle(p.sens * Math.PI / 2 - p.g.rotation.y) * Math.min(1, dt * 5); p.g.visible = !gros || Math.hypot(p.g.position.x - gros.g.position.x, p.g.position.z - gros.g.position.z) > 1.8; p.maj(dt) }
    let pres = null, dm = 1.65; for (const p of points) { const d = Math.hypot(p.x - moi.g.position.x, p.z - moi.g.position.z); if (d < dm) { dm = d; pres = p } const a = anneaux[p.id]; a.visible = !gros; a.material.opacity = 0.5 + Math.sin(ms / 300) * 0.25 }
    if (pres !== proche) { proche = pres; surProche(gros ? null : proche) }
    fleche.visible = !!cible && !gros; if (fleche.visible) { fleche.position.set(cible.x, cible.y + Math.abs(Math.sin(ms / 320)) * 0.16, cible.z); fleche.rotation.y = ms / 700 }
    cadrer(dt); r.render(scene, cam)
  }
  return {
    reglerMuet(f) { muet = f },
    /** dehors : { porte, de, heure } quand on arrive dans la rue, avec une seule porte ouverte. */
    async entrer(nom, ids, dehors = {}) {
      const n = ++numero, dansRue = nom === 'rue'; actif = false; r.setAnimationLoop(null); await document.fonts?.load('800 40px Sofia').catch(() => {}); const tous = await Promise.all(['moi', ...ids].map((i) => personnage(i))), neuve = new THREE.Scene(), prochain = await (dansRue ? rue(neuve, dehors) : LIEUX[nom](neuve)); if (n !== numero) { prochain.finir?.(); return false }
      lieu?.finir?.()
      scene?.traverse((o) => { if (o.isMesh && !o.isSkinnedMesh && o !== fleche) { o.geometry.dispose(); for (const m of [o.material].flat()) { m.map?.dispose(); m.dispose() } } }) // les personnages partagent leurs fichiers : gardés
      scene = neuve; lieu = prochain; scene.environment = reflets; scene.environmentIntensity = 0.45; visage = new THREE.PointLight('#ffe2bd', 0, 4, 1.6); scene.add(visage)
      ;[moi, ...gens] = tous; gros = proche = but = vers = cible = null; touches.clear(); scene.add(moi.g); const dep = lieu.departs?.[dehors.de] ?? lieu.depart; moi.g.position.set(dep[0], 0, dep[1]); moi.cap = dansRue ? 0 : 2.6
      for (const p of gens) { const [x, z, c] = { ...lieu.gens, ...dehors.gens }[p.id]; p.g.position.set(x, 0, z); p.cap = p.cap0 = c; scene.add(p.g) }
      points = [...gens.map((p) => ({ id: p.id, x: p.g.position.x, z: p.g.position.z })), dansRue ? { id: 'porte', porte: dehors.porte, x: lieu.portes[dehors.porte][0], z: lieu.portes[dehors.porte][1] } : { id: 'ordi', ordi: true, x: lieu.ordi[0], z: lieu.ordi[1] }]
      if (dehors.objet) { const [x, z] = dehors.objet; points.push({ id: 'objet', objet: true, x, z }); objet = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.21), new THREE.MeshStandardMaterial({ color: '#f7f1dc', side: THREE.DoubleSide, emissive: '#f7f1dc', emissiveIntensity: 0.25 })); objet.rotation.set(-Math.PI / 2, 0, 0.5); objet.position.set(x, 0.03, z); scene.add(objet) }
      for (const k of Object.keys(anneaux)) delete anneaux[k]
      for (const p of points) { const a = (anneaux[p.id] = new THREE.Mesh(new THREE.RingGeometry(0.36, 0.43, 40), new THREE.MeshBasicMaterial({ color: '#ff5a48', transparent: true, depthWrite: false }))); a.rotation.x = -Math.PI / 2; a.position.set(p.x, 0.015, p.z); scene.add(a) }
      passants = []; if (dansRue) Promise.all([['ines', '#f0c27a', -9, 1, -1.35], ['issa', '#e4d3b4', 17, -1, -1.25], ['mariam', '#e0bfae', 4, -1, -1.9], ['grace', '#e6c3a0', -2, 1, -2.2]].filter(([i]) => !ids.some((j) => CORPS[j] === CORPS[i])).slice(0, petit ? 2 : 3).map(async ([i, c, x, sens, z]) => { const p = await personnage(i, c); if (n !== numero) return; p.sens = sens; p.g.position.set(x, 0, z); p.g.rotation.y = sens * Math.PI / 2; p.g.scale.setScalar(0.96 + Math.random() * 0.06); scene.add(p.g); passants.push(p) })).catch(() => {})
      taille(); moi.g.rotation.y = moi.cap; scene.updateMatrixWorld(true); cadrer(0, true); r.compile(scene, cam); dernier = 0; actif = true; r.setAnimationLoop(image); surProche(null); return true
    },
    /** Le détective marche tout seul jusqu'à une personne, l'ordinateur ou la porte. */
    allerVers(id) { const p = points.find((q) => q.id === id); if (!p || gros || !actif) return; touches.clear(); but = null; vers = p; route = chemin(p, true) },
    /** Couleur du cercle au sol : rouge = à voir, pâle = déjà vu, caché = pas encore utile. */
    marquer(id, etat) { const a = anneaux[id]; if (a) { a.material.color.set(etat === 'vu' ? '#9fc4b3' : '#ff5a48'); a.scale.setScalar(etat === 'attend' ? 0.001 : 1) } },
    /** La flèche qui flotte au-dessus de la prochaine chose à faire. */
    cibler(id) { const p = points.find((q) => q.id === id); cible = p && { x: p.x, z: p.z, y: p.ordi ? 1.75 : p.porte ? 2.35 : 2.15 }; if (fleche.parent !== scene) scene.add(fleche) },
    grosPlan(id) { const p = gens.find((g) => g.id === id) ?? null; if (gros && gros !== p) gros.anime('attente'); gros = p; but = vers = null; touches.clear(); if (p) { p.cap = p.g.rotation.y = Math.atan2(moi.g.position.x - p.g.position.x, moi.g.position.z - p.g.position.z); p.anime('parle'); surProche(null) } else surProche(proche) },
    bouche(id) { const p = gens.find((g) => g.id === id); return (n) => p?.parle(n) },
    /** Prête l'écran 3D à la poursuite : le lieu en cours s'arrête. */
    preter() { numero++; actif = false; r.setAnimationLoop(null); taille(); return { r, cam, reflets, personnage } },
    /** Retire l'objet ramassé dans la rue. */
    oter() { points = points.filter((p) => p.id !== 'objet'); if (anneaux.objet) anneaux.objet.visible = false; objet?.removeFromParent(); delete anneaux.objet; proche = null },
    pause(v) { actif = !v; touches.clear(); r.setAnimationLoop(v ? null : image); dernier = 0 },
    get etat() { return { lieu, moi, points, proche, cam, gros } },
  }
}

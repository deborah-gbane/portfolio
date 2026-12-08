// Mains au Volant, version navigateur : Three.js (3D) + MediaPipe (mains). Logique dans logique.js.
import * as THREE from 'three'
import {
  ANGLE_MAX_VOLANT, Classifieur, parRegles, CompteTours, DEMI_LARGEUR as W, Chauffard, CHAUFFARDS, CONSEILS_OBSTACLES, EXPLICATIONS, collisionDecor, latPieton, latPietonFeu, latTraversee, Depasseur, decalageLateral, rondPoint, VEHICULES, categorieDebloquee, Taxi, MAX_OBSTACLES, pontPeage, TARIFS_PEAGE, Moniteur, NIVEAUX, POINTS_PERMIS, Piste, RESERVE_NITRO_S,
  avant, calculerCommandes, commandesVides, etatFeu, genererParcours, nouvelleVoiture, obstacleTouche, pas, positionObstacle, repartir,
  vLat, vLong, vitesse,
} from './logique.js'
import { son, demarrerSon, basculerSon, majMoteur, majFreinSon, dire, clignotant, sifflet, klaxon, declic, choc as sonChoc, majPluieSon, majSirene, majMotoSon } from './sons.js'
import { typeFaute, ajouterExamen, lireHistorique, resumer, svgBarres, svgCourbe, tableau, TYPES_FAUTES } from './bilan.js'
import { tirerQuiz, noterQuiz, lireQuiz, REUSSITE_QUIZ, QUESTIONS_PAR_QUIZ } from './quiz.js'
import { ReseauGestes, normaliser, separer, evaluer, GESTES_IA, NOMS_GESTES } from './reseau.js'

// Servis depuis ce dossier (vendor/) : ~18 Mo qu'on ne retélécharge pas à chaque partie.
const MP = './vendor'
const MODELE_MAIN = './vendor/hand_landmarker.task'
const LIAISONS = [[0, 1], [1, 2], [2, 3], [3, 4], [0, 5], [5, 6], [6, 7], [7, 8], [5, 9], [9, 10], [10, 11], [11, 12],
  [9, 13], [13, 14], [14, 15], [15, 16], [13, 17], [17, 18], [18, 19], [19, 20], [0, 17]]
const LISSAGE = 0.35
const $ = (s) => document.querySelector(s)

// Monde 3D : la physique a +x à droite ; Three.js (repère direct) l'aurait à gauche vu de derrière → on inverse x.
const V3 = (x, y, z) => new THREE.Vector3(-x, y, z)

/* ---------- Scène ---------- */
const renderer = new THREE.WebGLRenderer({ canvas: $('#scene'), antialias: true })
renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
renderer.toneMapping = THREE.ACESFilmicToneMapping // couleurs plus douces et plus réalistes
renderer.toneMappingExposure = 1.15
const scene = new THREE.Scene()
scene.background = new THREE.Color('#87ceeb')
scene.fog = new THREE.Fog('#87ceeb', 180, 650)
const ciel = new THREE.HemisphereLight('#ffffff', '#4a6b3a', 1.6)
scene.add(ciel)
const soleil = new THREE.DirectionalLight('#ffffff', 1.4)
soleil.position.set(-80, 120, 40)
scene.add(soleil, soleil.target)
/** Reflets (chromes, peinture vernie) : petite scène de ciel en dégradé, convertie en carte d'environnement. */
const pmrem = new THREE.PMREMGenerator(renderer)
function environnement(haut, milieu, bas) {
  const ciel3 = new THREE.Scene(), cv = document.createElement('canvas'); cv.width = 2; cv.height = 128
  const g = cv.getContext('2d'), d = g.createLinearGradient(0, 0, 0, 128)
  d.addColorStop(0, haut); d.addColorStop(0.5, milieu); d.addColorStop(1, bas); g.fillStyle = d; g.fillRect(0, 0, 2, 128)
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace
  ciel3.add(new THREE.Mesh(new THREE.SphereGeometry(10, 32, 16), new THREE.MeshBasicMaterial({ map: t, side: THREE.BackSide })))
  scene.environment = pmrem.fromScene(ciel3, 0.03).texture
}
environnement('#5aa0e0', '#d8ecf5', '#6f7f5a')

const piste = new Piste()
const P = piste.points, N = piste.normales
const centre = P.reduce((s, p) => [s[0] + p[0] / P.length, s[1] + p[1] / P.length], [0, 0])
const sol = new THREE.Mesh(new THREE.PlaneGeometry(1500, 1500), new THREE.MeshLambertMaterial({ color: '#3f7f3a' }))
sol.rotation.x = -Math.PI / 2
sol.position.copy(V3(centre[0], 0, centre[1]))
scene.add(sol)

/** Bandes de quads le long de la piste, entre deux décalages latéraux. */
function bande(interieur, exterieur, y, couleurDe, pasI = 1, longueur = 1, debut = 0) {
  const pos = [], col = [], c = new THREE.Color()
  for (let i = debut; i < debut + piste.n; i += pasI) {
    const j = (i + longueur) % piste.n
    if (i >= piste.n) break
    const coin = (k, off) => V3(P[k][0] + N[k][0] * off, y, P[k][1] + N[k][1] * off)
    const q = [coin(i, interieur), coin(i, exterieur), coin(j, exterieur), coin(j, interieur)]
    c.set(couleurDe(i))
    for (const s of [q[0], q[1], q[2], q[0], q[2], q[3]]) { pos.push(s.x, s.y, s.z); col.push(c.r, c.g, c.b) }
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3))
  g.computeVertexNormals()
  scene.add(new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })))
}
bande(-W, W, 0.02, (i) => ['#3b3b40', '#37373c', '#3f3f44', '#3a3a3f'][(i * 7) % 4]) // asphalte légèrement tacheté
bande(W - 0.65, W - 0.4, 0.035, () => '#e8e8e8') // lignes de rive
bande(-W + 0.4, -W + 0.65, 0.035, () => '#e8e8e8')
const rougeBlanc = (i) => (Math.floor(i / 4) % 2 ? '#d6332b' : '#ffffff')
bande(W, W + 1.6, 0.03, rougeBlanc) // vibreurs
bande(-W - 1.6, -W, 0.03, rougeBlanc)
bande(-0.15, 0.15, 0.04, () => '#ffffff', 8, 4) // pointillés
bande(-W, W, 0.05, () => '#ffffff', piste.n, 1) // ligne de départ

/* ---------- Paysage : ciel, collines, palmiers, flamboyants, maisons, lampadaires ----------
   Tous les objets d'une même couleur sont fusionnés en un seul maillage : peu d'appels de dessin,
   le jeu reste fluide même avec le suivi des mains qui tourne en parallèle. */
let graine = 4
const hasard = () => ((graine = (graine * 1664525 + 1013904223) >>> 0) / 2 ** 32)
const lots = new Map()
const solides = [] // décor qu'on ne peut pas traverser (coordonnées de la physique)
const maillages = new Map() // couleur → maillage fusionné (pour changer la matière la nuit)
const lampadaires = []
const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), e4 = new THREE.Euler()
function poser(geo, couleur, x, y, z, { rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1 } = {}) {
  m4.compose(V3(x, y, z), q4.setFromEuler(e4.set(rx, ry, rz)), new THREE.Vector3(sx, sy, sz))
  const g = (geo.index ? geo.toNonIndexed() : geo.clone()).applyMatrix4(m4)
  if (!lots.has(couleur)) lots.set(couleur, [])
  lots.get(couleur).push(g)
}
function fusionnerLots() {
  for (const [couleur, geos] of lots) {
    const total = geos.reduce((t, g) => t + g.attributes.position.count, 0)
    const pos = new Float32Array(total * 3), nor = new Float32Array(total * 3)
    let k = 0
    for (const g of geos) { pos.set(g.attributes.position.array, k * 3); nor.set(g.attributes.normal.array, k * 3); k += g.attributes.position.count }
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3))
    const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color: couleur, flatShading: true }))
    maillages.set(couleur, m)
    scene.add(m)
  }
}
const rp = rondPoint(piste)
// Rien sur la route ni sur le rond-point (anneau complet, îlot compris)
const loinDeLaRoute = (x, z, marge) => piste.plusProche(x, z)[1] > W + marge && Math.hypot(x - rp.cx, z - rp.cz) > rp.rayonExt + marge && !dansRiviere(x, z, 2)

/* Rond-point : îlot central (pelouse, bordure, palmier, fontaine), anneau d'asphalte complet, deux routes qui en partent. */
{
  const c = V3(rp.cx, 0, rp.cz)
  const anneau = new THREE.Mesh(new THREE.RingGeometry(rp.rayonIle, rp.rayonExt, 64), new THREE.MeshLambertMaterial({ color: '#3b3b40' }))
  anneau.rotation.x = -Math.PI / 2; anneau.position.copy(c).setY(0.018); scene.add(anneau)
  const bordure = new THREE.Mesh(new THREE.CylinderGeometry(rp.rayonIle, rp.rayonIle, 0.35, 48, 1, true), new THREE.MeshLambertMaterial({ color: '#e8e8e8', side: THREE.DoubleSide }))
  bordure.position.copy(c).setY(0.17); scene.add(bordure)
  const ile = new THREE.Mesh(new THREE.CircleGeometry(rp.rayonIle, 48), new THREE.MeshLambertMaterial({ color: '#4f9a3a' }))
  ile.rotation.x = -Math.PI / 2; ile.position.copy(c).setY(0.34); scene.add(ile)
  const fleurs = new THREE.Mesh(new THREE.RingGeometry(rp.rayonIle * 0.45, rp.rayonIle * 0.6, 32), new THREE.MeshLambertMaterial({ color: '#e0457b' }))
  fleurs.rotation.x = -Math.PI / 2; fleurs.position.copy(c).setY(0.36); scene.add(fleurs)
  const bassin = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.4, 0.6, 24), new THREE.MeshLambertMaterial({ color: '#d8d2c4' }))
  bassin.position.copy(c).setY(0.6); scene.add(bassin)
  const eau = new THREE.Mesh(new THREE.CircleGeometry(1.9, 24), new THREE.MeshLambertMaterial({ color: '#3fa9f5' }))
  eau.rotation.x = -Math.PI / 2; eau.position.copy(c).setY(0.92); scene.add(eau)
  const jet = new THREE.Mesh(new THREE.ConeGeometry(0.4, 2.4, 12), new THREE.MeshLambertMaterial({ color: '#bfe6ff', transparent: true, opacity: 0.7 }))
  jet.position.copy(c).setY(2.1); scene.add(jet)
  // Routes qui partent du rond-point, là où il n'y a pas le circuit
  for (let a = 0; a < 2 * Math.PI; a += Math.PI / 18) {
    const ux = Math.cos(a), uz = Math.sin(a), long = 45
    const libre = [0.25, 0.5, 0.75, 1].every((f) => piste.plusProche(rp.cx + ux * (rp.rayonExt + f * long), rp.cz + uz * (rp.rayonExt + f * long))[1] > W + 10)
    const dejaUne = (rp.routes ??= []).some((b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b))) < 1.2)
    if (!libre || dejaUne || rp.routes.length >= 2) continue
    rp.routes.push(a)
    const route = new THREE.Mesh(new THREE.PlaneGeometry(2 * W, long), new THREE.MeshLambertMaterial({ color: '#3b3b40' }))
    route.rotation.x = -Math.PI / 2; route.rotation.z = Math.atan2(-ux, uz) // V3 inverse x
    route.position.copy(V3(rp.cx + ux * (rp.rayonExt + long / 2 - 1), 0.017, rp.cz + uz * (rp.rayonExt + long / 2 - 1)))
    scene.add(route)
  }
}
solides.push({ x: rp.cx, z: rp.cz, r: rp.rayonIle }) // îlot du rond-point : on ne le traverse pas

/* Pont sur la rivière, juste après le péage : la route reste à plat, la rivière la coupe en travers. */
const pont = pontPeage(piste)
const riviere = (() => {
  const nb = (pont.fin - pont.debut + piste.n) % piste.n, ic = (pont.debut + Math.round(nb / 2)) % piste.n
  // La rivière s'arrête avant de recroiser le circuit ou d'atteindre le rond-point
  const portee = [1, -1].map((sg) => {
    let d = 44
    for (; d < 380; d += 4) {
      const x = P[ic][0] + N[ic][0] * d * sg, z = P[ic][1] + N[ic][1] * d * sg, [k, dist] = piste.plusProche(x, z)
      if ((Math.min(Math.abs(k - ic), piste.n - Math.abs(k - ic)) > 20 && dist < W + 25) || Math.hypot(x - rp.cx, z - rp.cz) < rp.rayonExt + 20) break
    }
    return d
  })
  return { ic, nb, demiLargeur: 16, portee }
})()
/** Point dans la rivière (hors de la route) : on n'y pose ni arbre ni maison. */
function dansRiviere(x, z, marge = 0) {
  const c = P[riviere.ic], n0 = N[riviere.ic], dx = x - c[0], dz = z - c[1]
  const le = dx * n0[0] + dz * n0[1], tr = Math.abs(dx * n0[1] - dz * n0[0])
  return tr < riviere.demiLargeur + 6 + marge && le > -riviere.portee[1] - marge && le < riviere.portee[0] + marge
}
const eauMat = new THREE.MeshLambertMaterial({ color: '#2f7fb5', side: THREE.DoubleSide })
{
  const n = piste.n, ic = riviere.ic, boite = new THREE.BoxGeometry(1, 1, 1)
  // Eau près du pont (elle suit la route), puis la rivière en ligne droite jusqu'au loin
  for (const sg of [1, -1]) {
    const pos = []
    for (let k = 3; k < riviere.nb - 3; k++) {
      const i = (pont.debut + k) % n, j = (i + 1) % n, c = (q, off) => V3(P[q][0] + N[q][0] * off * sg, 0.016, P[q][1] + N[q][1] * off * sg)
      const q = [c(i, W + 4.1), c(i, 44), c(j, 44), c(j, W + 4.1)]
      for (const v of [q[0], q[1], q[2], q[0], q[2], q[3]]) pos.push(v.x, v.y, v.z)
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals()
    scene.add(new THREE.Mesh(g, eauMat))
    const long = riviere.portee[sg > 0 ? 0 : 1] - 42
    if (long > 0) {
      const ux = N[ic][0] * sg, uz = N[ic][1] * sg, m = new THREE.Mesh(new THREE.PlaneGeometry(2 * riviere.demiLargeur, long), eauMat)
      m.rotation.x = -Math.PI / 2; m.rotation.z = Math.atan2(-ux, uz) // V3 inverse x
      m.position.copy(V3(P[ic][0] + ux * (42 + long / 2), 0.016, P[ic][1] + uz * (42 + long / 2))); scene.add(m)
      for (let k = 0; k < 3; k++) { // pirogues de pêcheurs
        const d = 60 + k * 45; if (d > long + 30) break
        poser(boite, '#6b4423', P[ic][0] + ux * d + uz * (k - 1) * 7, 0.2, P[ic][1] + uz * d - ux * (k - 1) * 7, { ry: -Math.atan2(ux, uz) + 0.4 * k, sx: 1.1, sy: 0.4, sz: 5 })
      }
    }
  }
  // Tablier : trottoirs en béton, parapets (on ne tombe pas à l'eau), arches et lampadaires
  bandePartielle(pont.debut, riviere.nb, W, W + 4.1, 0.045, '#b9b6ae')
  bandePartielle(pont.debut, riviere.nb, -W - 4.1, -W, 0.045, '#b9b6ae')
  for (let k = 0; k < riviere.nb; k++) for (const lat of [W + 3.9, -W - 3.9]) {
    const a = repere(pont.debut + k, 0, lat), b = repere(pont.debut + k + 1, 0, lat)
    const lg = Math.hypot(b.x - a.x, b.z - a.z), cap = Math.atan2(b.x - a.x, b.z - a.z), mx = (a.x + b.x) / 2, mz = (a.z + b.z) / 2
    poser(boite, '#e4e0d6', mx, 0.55, mz, { ry: -cap, sx: 0.35, sy: 1.1, sz: lg + 0.06 })
    poser(boite, '#7f7b72', mx, -0.1, mz, { ry: -cap, sx: 0.9, sy: 0.5, sz: lg + 0.06 }) // bord du tablier au-dessus de l'eau
    solides.push({ x: mx, z: mz, dl: lg / 2 + 0.05, dp: 0.25, angle: cap })
  }
  const arche = new THREE.TorusGeometry(W + 3.9, 0.32, 8, 28, Math.PI)
  for (const f of [0.25, 0.75]) { const r = repere(pont.debut + Math.round(riviere.nb * f), 0, 0); poser(arche, '#d8482b', r.x, 0, r.z, { ry: -r.cap }) }
  const poteau = new THREE.CylinderGeometry(0.08, 0.1, 5, 6)
  for (const f of [0.1, 0.5, 0.9]) for (const lat of [W + 3.9, -W - 3.9]) {
    const r = repere(pont.debut + Math.round(riviere.nb * f), 0, lat), l = repere(pont.debut + Math.round(riviere.nb * f), 0, lat - Math.sign(lat) * 1.2)
    poser(poteau, '#59606a', r.x, 3.6, r.z); poser(boite, '#fff3c4', l.x, 6, l.z, { sx: 0.5, sy: 0.15, sz: 0.5 })
    lampadaires.push([l.x, l.z])
  }
}
const autour = (r) => [centre[0] + (hasard() - 0.5) * r, centre[1] + (hasard() - 0.5) * r]

// Ciel en dégradé + brume de la même couleur que l'horizon
{
  const cv = document.createElement('canvas'); cv.width = 2; cv.height = 256
  const g = cv.getContext('2d'), d = g.createLinearGradient(0, 0, 0, 256)
  d.addColorStop(0, '#2f7fd0'); d.addColorStop(0.55, '#8cc6ee'); d.addColorStop(1, '#e8f3f7')
  g.fillStyle = d; g.fillRect(0, 0, 2, 256)
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace
  scene.background = t
  scene.fog.color.set('#d6ebf3')
}
// Herbe tachetée (texture répétée) et terre rouge (latérite) sur les bas-côtés
{
  const cv = document.createElement('canvas'); cv.width = cv.height = 128
  const g = cv.getContext('2d')
  g.fillStyle = '#4a8a3c'; g.fillRect(0, 0, 128, 128)
  for (let k = 0; k < 900; k++) { g.fillStyle = ['#3f7d33', '#579a45', '#6a9e3e', '#3a6e2e'][k % 4]; g.fillRect(hasard() * 128, hasard() * 128, 2 + hasard() * 3, 2 + hasard() * 3) }
  const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(150, 150); t.colorSpace = THREE.SRGBColorSpace
  sol.material = new THREE.MeshLambertMaterial({ map: t })
}
bande(W + 1.6, W + 4, 0.015, (i) => (i % 7 ? '#b4643a' : '#a9592f'))
bande(-W - 4, -W - 1.6, 0.015, (i) => (i % 5 ? '#b4643a' : '#a9592f'))

// Collines au loin (dans la brume)
for (let k = 0; k < 26; k++) {
  const a = (k / 26) * 2 * Math.PI + hasard() * 0.2, r = 440 + hasard() * 70 // circuit : rayon ~180 m
  const h = 25 + hasard() * 45
  poser(new THREE.SphereGeometry(1, 9, 6, 0, 2 * Math.PI, 0, Math.PI / 2), k % 2 ? '#4f7f4a' : '#5c8c52',
    centre[0] + Math.cos(a) * r, 0, centre[1] + Math.sin(a) * r, { sx: 60 + hasard() * 50, sy: h, sz: 50 + hasard() * 40 })
  solides.push({ x: centre[0] + Math.cos(a) * r, z: centre[1] + Math.sin(a) * r, r: 45 })
}

// Palmiers : tronc courbé en segments, palmes retombantes
const segTronc = new THREE.CylinderGeometry(0.22, 0.3, 1.6, 6), palme = new THREE.BoxGeometry(0.5, 0.08, 3.6)
for (let k = 0; k < 55; k++) {
  const [x, z] = autour(480)
  if (!loinDeLaRoute(x, z, 6)) continue
  const n = 5 + Math.floor(hasard() * 3), pente = (hasard() - 0.5) * 0.5, sens = hasard() * 2 * Math.PI
  let px = x, py = 0, pz = z
  solides.push({ x, z, r: 0.5 })
  for (let s = 0; s < n; s++) {
    const inc = pente * (s / n)
    poser(segTronc, s % 2 ? '#7a5a3a' : '#8a6a48', px, py + 0.8, pz, { rx: inc * Math.cos(sens), rz: inc * Math.sin(sens) })
    px += Math.sin(inc) * Math.sin(sens) * 1.6; pz += Math.sin(inc) * Math.cos(sens) * 1.6; py += 1.5
  }
  for (let f = 0; f < 8; f++) {
    const a = (f / 8) * 2 * Math.PI
    poser(palme, f % 2 ? '#2f8a3a' : '#3fa045', px - Math.sin(a) * 1.6, py + 0.1, pz + Math.cos(a) * 1.6, { ry: a, rx: 0.45 })
  }
  poser(new THREE.SphereGeometry(0.35, 6, 4), '#6b4a1f', px, py - 0.2, pz) // noix de coco
}

// Arbres ronds et flamboyants (fleurs rouge-orangé)
const tronc = new THREE.CylinderGeometry(0.3, 0.45, 1, 6), houppier = new THREE.IcosahedronGeometry(1, 1)
for (let k = 0; k < 60; k++) {
  const [x, z] = autour(520)
  if (!loinDeLaRoute(x, z, 7)) continue
  const h = 2.5 + hasard() * 2.5, flamboyant = k % 6 === 0
  poser(tronc, '#6b4a2f', x, h / 2, z, { sy: h })
  const r = 1.8 + hasard() * 1.4
  solides.push({ x, z, r: Math.max(0.6, r) })
  poser(houppier, flamboyant ? '#d9482b' : ['#2f6b2a', '#3c8a34', '#4f9a3a'][k % 3], x, h + r * 0.5, z, { sx: r * 1.3, sy: r * 0.8, sz: r * 1.3 })
}
// Buissons le long de la route
const buisson = new THREE.IcosahedronGeometry(0.8, 1)
for (let k = 0; k < 120; k++) {
  const i = Math.floor(hasard() * piste.n), cote = hasard() < 0.5 ? -1 : 1, d = W + 5 + hasard() * 6
  if (dansRiviere(P[i][0] + N[i][0] * d * cote, P[i][1] + N[i][1] * d * cote)) continue
  const bx = P[i][0] + N[i][0] * d * cote, bz = P[i][1] + N[i][1] * d * cote, sx = 1 + hasard(), sz = 1 + hasard()
  poser(buisson, k % 2 ? '#3d7a33' : '#4b8c3a', bx, 0.4, bz, { sx, sy: 0.7, sz })
  solides.push({ x: bx, z: bz, r: 0.75 * Math.max(sx, sz) })
}

// Maisons : murs colorés, toit en tôle ou en tuiles, porte et fenêtres
const cube = new THREE.BoxGeometry(1, 1, 1), toit = new THREE.ConeGeometry(Math.SQRT2 * 0.5 * 1.25, 1, 4).rotateY(Math.PI / 4) // base carrée alignée, 1,25 × la maison
const murs = ['#e9d8a6', '#f2efe6', '#e8b4a0', '#a7c7e7', '#f0c75e', '#d98e5f']
for (let k = 0, posees = 0; k < 200 && posees < 32; k++) {
  const i = Math.floor(hasard() * piste.n), cote = hasard() < 0.5 ? -1 : 1, d = W + 16 + hasard() * 30
  const x = P[i][0] + N[i][0] * d * cote, z = P[i][1] + N[i][1] * d * cote
  if (!loinDeLaRoute(x, z, 14)) continue
  posees++
  const l = 5 + hasard() * 4, p = 4 + hasard() * 3, h = 3 + hasard() * 1.5 // l le long de la route, p en profondeur
  const s = P[(i + 1) % piste.n], ry = -Math.atan2(s[0] - P[i][0], s[1] - P[i][1]) // x local = travers, z local = le long
  solides.push({ x, z, dl: l / 2, dp: p / 2, angle: -ry })
  poser(cube, murs[k % murs.length], x, h / 2, z, { ry, sx: p, sy: h, sz: l })
  poser(toit, k % 3 ? '#9aa3ab' : '#a84a2a', x, h + 1, z, { ry, sx: p * 0.78, sy: 2, sz: l * 0.78 })
  // Façade tournée vers la route : porte + 2 fenêtres
  const nx = N[i][0] * -cote, nz = N[i][1] * -cote, f = p / 2 + 0.05
  const ox = s[0] - P[i][0], oz = s[1] - P[i][1], nrm = Math.hypot(ox, oz)
  poser(cube, '#5a3a22', x + nx * f, 1, z + nz * f, { ry, sx: 0.1, sy: 2, sz: 1.1 })
  for (const dec of [-1, 1]) {
    poser(cube, '#2c3e50', x + nx * f + (ox / nrm) * dec * l * 0.3, h * 0.6, z + nz * f + (oz / nrm) * dec * l * 0.3, { ry, sx: 0.1, sy: 0.9, sz: 1 })
  }
}

// Lampadaires d'un côté de la route
const poteauL = new THREE.CylinderGeometry(0.09, 0.12, 6, 6), bras = new THREE.BoxGeometry(0.12, 0.12, 2)
for (let i = 10; i < piste.n; i += 35) {
  if ((i - pont.debut + piste.n) % piste.n < riviere.nb) continue // le pont a ses propres lampadaires
  const d = -W - 2.6
  const x = P[i][0] + N[i][0] * d, z = P[i][1] + N[i][1] * d
  poser(poteauL, '#7d838a', x, 3, z)
  solides.push({ x, z, r: 0.3 })
  const bx = P[i][0] + N[i][0] * (d + 1), bz = P[i][1] + N[i][1] * (d + 1)
  poser(cube, '#7d838a', bx, 6, bz, { sx: 0.12, sy: 0.12, sz: 0.12 })
  poser(cube, '#fff3c4', bx, 5.9, bz, { sx: 0.6, sy: 0.15, sz: 0.4 })
  lampadaires.push([bx, bz])
}
fusionnerLots()

// Nuages (hors brume pour rester blancs)
/* Les nuages sont aussi assombris par la pluie et la nuit (voir appliquerAmbiance). */
const nuageMat = new THREE.MeshLambertMaterial({ color: '#ffffff', fog: false, transparent: true, opacity: 0.92 })
for (let k = 0; k < 16; k++) {
  const g = new THREE.Group()
  for (let b = 0; b < 5; b++) {
    const boule = new THREE.Mesh(new THREE.IcosahedronGeometry(6 + hasard() * 6, 1), nuageMat)
    boule.position.set((b - 2) * 8 + hasard() * 4, hasard() * 4, hasard() * 6)
    boule.scale.y = 0.55
    g.add(boule)
  }
  const a = hasard() * 2 * Math.PI, r = 120 + hasard() * 220
  g.position.copy(V3(centre[0] + Math.cos(a) * r, 70 + hasard() * 40, centre[1] + Math.sin(a) * r))
  scene.add(g)
}

/* ---------- Ambiance : jour / nuit, sec / pluie ---------- */
const meteo = { nuit: false, pluie: false, soir: false }
function degrade(haut, milieu, bas) {
  const cv = document.createElement('canvas'); cv.width = 2; cv.height = 256
  const g = cv.getContext('2d'), d = g.createLinearGradient(0, 0, 0, 256)
  d.addColorStop(0, haut); d.addColorStop(0.55, milieu); d.addColorStop(1, bas)
  g.fillStyle = d; g.fillRect(0, 0, 2, 256)
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace
  return t
}
let pluie = null
const soleilDir = new THREE.Vector3(-80, 120, 40).normalize() // direction vers le soleil (repère Three.js)
let disqueSoleil = null, ombres = false
/** Vraies ombres portées (de jour et au coucher du soleil) : la carte d'ombre suit le joueur. */
function activerOmbres() {
  ombres = true
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false
  soleil.castShadow = true; soleil.shadow.mapSize.set(2048, 2048)
  Object.assign(soleil.shadow.camera, { left: -70, right: 70, top: 70, bottom: -70, near: 1, far: 500 }); soleil.shadow.camera.updateProjectionMatrix()
  soleil.shadow.bias = -0.0004; soleil.shadow.normalBias = 0.05
  const taille = new THREE.Vector3(), boite = new THREE.Box3()
  scene.updateMatrixWorld(true)
  scene.traverse((o) => {
    if (!o.isMesh || o.material.transparent) return
    boite.setFromObject(o).getSize(taille)
    o.castShadow = o !== sol && o.material !== nuageMat && taille.y > 0.3 // sol, route, eau : plats ; nuages : avec le soleil bas, leur ombre couvrirait tout
    o.receiveShadow = true
  })
  for (const c of ['#4f7f4a', '#5c8c52']) if (maillages.get(c)) maillages.get(c).castShadow = false // collines : soleil bas → ombres de 300 m sur tout le circuit
}
function suivreSoleil(x, z, cam, cap = null) {
  if (meteo.soir && cap != null) { // contre-jour « de cinéma » : le soleil bas reste devant toi, un peu sur le côté ; les ombres viennent vers la caméra
    const a = cap + 0.35, f = V3(Math.sin(a), 0, Math.cos(a)); soleilDir.set(f.x * 0.9, 0.36, f.z * 0.9).normalize()
  }
  if (ombres) { const c = V3(x, 0, z); soleil.target.position.copy(c); soleil.position.copy(c).addScaledVector(soleilDir, 250); renderer.shadowMap.needsUpdate = true }
  if (disqueSoleil) disqueSoleil.position.copy(cam.position).addScaledVector(soleilDir, 900)
}
function appliquerAmbiance() {
  const { nuit, pluie: pleut } = meteo
  if (nuit) {
    scene.background = degrade('#02050f', '#0b1733', pleut ? '#1a2333' : '#1d2b4a')
    scene.fog.color.set(pleut ? '#151c28' : '#101a30'); scene.fog.near = 25; scene.fog.far = pleut ? 170 : 260
    ciel.intensity = 0.22; ciel.color.set('#9fb4ff'); soleil.intensity = 0.18; soleil.color.set('#9fb4ff')
    environnement('#0b1733', '#1d2b4a', '#05070c')
    nuageMat.color.set('#2a3244')
    // lampes des lampadaires et fenêtres des maisons allumées
    for (const [c, couleur] of [['#fff3c4', '#ffe9a0'], ['#2c3e50', '#f7d774']]) maillages.get(c).material = new THREE.MeshBasicMaterial({ color: couleur })
    const halo = new THREE.MeshBasicMaterial({ color: '#ffd27a', transparent: true, opacity: 0.22, depthWrite: false })
    for (const [x, z] of lampadaires) { const d = new THREE.Mesh(new THREE.CircleGeometry(5, 20), halo); d.rotation.x = -Math.PI / 2; d.position.copy(V3(x, 0.07, z)); scene.add(d) }
    if (!pleut) { // étoiles et lune
      const pos = []
      for (let k = 0; k < 700; k++) { const a = hasard() * 2 * Math.PI, h = 0.15 + hasard() * 0.85; pos.push(Math.cos(a) * 800 * Math.sqrt(1 - h * h), 800 * h, Math.sin(a) * 800 * Math.sqrt(1 - h * h)) }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
      const etoiles = new THREE.Points(g, new THREE.PointsMaterial({ color: '#ffffff', size: 2, sizeAttenuation: false, fog: false }))
      etoiles.position.copy(V3(centre[0], 0, centre[1])); scene.add(etoiles)
      const lune = new THREE.Mesh(new THREE.SphereGeometry(18, 20, 12), new THREE.MeshBasicMaterial({ color: '#f4f1de', fog: false }))
      lune.position.copy(V3(centre[0] - 300, 260, centre[1] + 500)); scene.add(lune)
    }
  } else if (meteo.soir && !pleut) { // coucher de soleil : lumière dorée rasante, brume chaude, longues ombres
    scene.background = degrade('#c9a46a', '#f3d79c', '#fbeacb')
    scene.fog.color.set('#ecd3a0'); scene.fog.near = 140; scene.fog.far = 900
    ciel.intensity = 1.7; ciel.color.set('#ffe6bf'); ciel.groundColor.set('#8a6a44') // la brume dorée éclaire tout
    soleil.intensity = 3.0; soleil.color.set('#ffc98a')
    renderer.toneMappingExposure = 1.1
    nuageMat.color.set('#f6d7a8')
    environnement('#d9a35c', '#ffe4b5', '#4a3a28')
    soleilDir.set(0.55, 0.42, -0.72).normalize() // soleil bas (≈ 25°) : longues ombres
    const cv = document.createElement('canvas'); cv.width = cv.height = 128
    const g = cv.getContext('2d'), d = g.createRadialGradient(64, 64, 0, 64, 64, 64)
    d.addColorStop(0, '#fffbe8ff'); d.addColorStop(0.12, '#fff1c8ee'); d.addColorStop(0.4, '#ffd27a55'); d.addColorStop(1, '#ffd27a00')
    g.fillStyle = d; g.fillRect(0, 0, 128, 128)
    const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace
    disqueSoleil = new THREE.Sprite(new THREE.SpriteMaterial({ map: tx, fog: false, depthWrite: false, blending: THREE.AdditiveBlending, transparent: true }))
    disqueSoleil.scale.set(260, 260, 1); scene.add(disqueSoleil)
  } else if (pleut) {
    scene.background = degrade('#4d5862', '#7d8892', '#a9b3ba')
    scene.fog.color.set('#9aa5ad'); scene.fog.near = 50; scene.fog.far = 300
    ciel.intensity = 1.0; soleil.intensity = 0.45
    nuageMat.color.set('#8a939b')
  }
  if (pleut) { // gouttes : traits qui tombent dans une boîte autour de la caméra
    const nb = 2600, pos = new Float32Array(nb * 6)
    for (let k = 0; k < nb; k++) {
      const x = (hasard() - 0.5) * 120, y = hasard() * 45, z = (hasard() - 0.5) * 120
      pos.set([x, y, z, x + 0.15, y + 1.1, z], k * 6)
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    pluie = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: nuit ? '#8a9bb8' : '#d6e2ec', transparent: true, opacity: 0.55 }))
    scene.add(pluie)
  }
}
/** Un paysage par permis : A savane du Nord, B Abidjan et la lagune (décor de base), C montagnes de l'Ouest, D bord de mer. */
const PAYSAGES = {
  A: { nom: '🌾 Savane du Nord', sol: ['#b59a4f', '#a88a42', '#c7ad5f', '#9c7f3a', '#8f9a45'], ciel: ['#3d86c9', '#f2c48a', '#f7e2bc'], brume: '#f0d9b0', terre: '#8a6a3a', soleil: '#ffe3b0', eau: '#4f8fa8',
    couleurs: { '#4f7f4a': '#b0703c', '#5c8c52': '#c4854a', '#2f6b2a': '#6f7a26', '#3c8a34': '#8a8f2e', '#4f9a3a': '#a39a3a', '#3d7a33': '#8c7f35', '#4b8c3a': '#a08d3e', '#2f8a3a': '#5d8a2a', '#3fa045': '#76983a' } },
  B: { nom: '🌴 Abidjan et la lagune Ébrié' },
  C: { nom: '⛰️ Montagnes de l’Ouest (Man)', sol: ['#2f6a2e', '#285e27', '#387a34', '#24521f', '#3f7d33'], ciel: ['#5f87a8', '#a9bccb', '#d6dfe4'], brume: '#c9d3d8', terre: '#3a4a2a', soleil: '#f4f1e8', eau: '#3f6f5a',
    couleurs: { '#4f7f4a': '#2e5a2c', '#5c8c52': '#3a6b36', '#2f6b2a': '#1f4f1d', '#3c8a34': '#2c6a28', '#4f9a3a': '#3a7a30' }, collines: 2.6, brumeProche: [160, 900] },
  D: { nom: '🏖️ Bord de mer (Grand-Bassam)', sol: ['#e6d3a3', '#dcc894', '#efdeb2', '#d6c08a', '#b9c27a'], ciel: ['#1f8fe0', '#8fd0f5', '#e9f6fb'], brume: '#dff1f8', terre: '#c9b07a', soleil: '#fff6e0', eau: '#1fb3c4',
    couleurs: { '#4f7f4a': '#e2cf9c', '#5c8c52': '#d8c38c', '#3d7a33': '#5f9a3a', '#4b8c3a': '#6fa845' }, collines: 0.35, mer: true },
}
function paysage(cat) {
  const p = PAYSAGES[cat]
  if (!p?.sol) return p
  for (const [de, vers] of Object.entries(p.couleurs)) maillages.get(de)?.material.color.set(vers)
  if (p.collines) for (const c of ['#4f7f4a', '#5c8c52']) maillages.get(c)?.scale.setY(p.collines) // montagnes ou dunes
  const cv = document.createElement('canvas'); cv.width = cv.height = 128
  const g = cv.getContext('2d'); g.fillStyle = p.sol[0]; g.fillRect(0, 0, 128, 128)
  for (let k = 0; k < 900; k++) { g.fillStyle = p.sol[1 + (k % 4)]; g.fillRect(hasard() * 128, hasard() * 128, 2 + hasard() * 3, 2 + hasard() * 3) }
  const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(150, 150); t.colorSpace = THREE.SRGBColorSpace
  sol.material = new THREE.MeshLambertMaterial({ map: t })
  scene.background = degrade(...p.ciel); scene.fog.color.set(p.brume)
  if (p.brumeProche) [scene.fog.near, scene.fog.far] = p.brumeProche
  ciel.groundColor.set(p.terre); soleil.color.set(p.soleil); eauMat.color.set(p.eau)
  if (p.mer) { // l'océan au-delà des dunes
    const mer = new THREE.Mesh(new THREE.RingGeometry(400, 2000, 64), new THREE.MeshLambertMaterial({ color: '#1f9ed8' }))
    mer.rotation.x = -Math.PI / 2; mer.position.copy(V3(centre[0], 0.03, centre[1])); scene.add(mer)
  }
  return p
}
function majPluie(dt, centreX, centreZ) {
  if (!pluie) return
  pluie.position.set(centreX, 0, centreZ)
  const a = pluie.geometry.attributes.position.array
  for (let k = 0; k < a.length; k += 6) {
    a[k + 1] -= 32 * dt; a[k + 4] -= 32 * dt
    if (a[k + 1] < 0) { a[k + 1] += 45; a[k + 4] += 45 }
  }
  pluie.geometry.attributes.position.needsUpdate = true
}
/** Phares (de vrais projecteurs) pour rouler la nuit. */
function ajouterPhares(voiture) {
  const phare = new THREE.SpotLight('#fff4d6', 60, 70, 0.55, 0.5, 1.2)
  phare.position.set(0, 1, 2.2)
  phare.target.position.set(0, 0, 18)
  voiture.add(phare, phare.target)
}

/* ---------- Parcours de formation : panneaux, marquages, chantiers ---------- */
let parcours = { panneaux: [], obstacles: [] } // mode course : route libre
let niveau = NIVEAUX[0]
let reglages = { obstacles: 2, typeObstacles: 'melange', chauffard: CHAUFFARDS.lent, nbChauffards: 1, nbTaxis: 1 } // choisis sur l'accueil

/** Pictogrammes des triangles de danger. */
const pictogramme = (emoji, taille = 46) => (g) => { g.font = `${taille}px Arial`; g.fillStyle = '#111'; g.fillText(emoji, 64, 80) }
const DANGERS = {
  travaux: pictogramme('🚧'),
  glissant: pictogramme('🚗', 34),
  animaux: pictogramme('🦌'),
  ralentisseur: (g) => { g.fillStyle = '#111'; g.beginPath(); g.ellipse(64, 92, 34, 16, 0, Math.PI, 0); g.fill() },
  chaussee: (g) => { g.fillStyle = '#111'; for (const x of [44, 84]) { g.beginPath(); g.ellipse(x, 96, 18, 12, 0, Math.PI, 0); g.fill() } },
  priorite_droite: (g) => { g.strokeStyle = '#111'; g.lineWidth = 9; g.beginPath(); g.moveTo(46, 62); g.lineTo(82, 100); g.moveTo(82, 62); g.lineTo(46, 100); g.stroke() },
}
const rond = (fond, bord) => (g) => {
  g.fillStyle = bord; g.beginPath(); g.arc(64, 64, 60, 0, 7); g.fill()
  g.fillStyle = fond; g.beginPath(); g.arc(64, 64, bord === fond ? 60 : 48, 0, 7); g.fill()
}
const INTERDITS = {
  depassement_interdit: (g) => { rond('#fff', '#d31f1f')(g); g.fillStyle = '#d31f1f'; g.fillRect(70, 50, 22, 30); g.fillStyle = '#111'; g.fillRect(36, 50, 22, 30) },
  sens_interdit: (g) => { rond('#d31f1f', '#d31f1f')(g); g.fillStyle = '#fff'; g.fillRect(22, 54, 84, 20) },
  stationnement_interdit: (g) => { rond('#1f5fd3', '#d31f1f')(g); g.strokeStyle = '#d31f1f'; g.lineWidth = 12; g.beginPath(); g.moveTo(32, 32); g.lineTo(96, 96); g.stroke() },
  giratoire: (g) => { rond('#1f5fd3', '#1f5fd3')(g); g.fillStyle = '#fff'; g.font = 'bold 70px Arial'; g.fillText('⟳', 64, 66) },
  obligation_droite: (g) => { rond('#1f5fd3', '#1f5fd3')(g); g.fillStyle = '#fff'; g.font = 'bold 72px Arial'; g.fillText('➜', 66, 64) },
  fin_limitation: (g) => {
    rond('#fff', '#111')(g); g.fillStyle = '#fff'; g.beginPath(); g.arc(64, 64, 56, 0, 7); g.fill()
    g.fillStyle = '#888'; g.font = 'bold 48px Arial'; g.fillText('50', 64, 68)
    g.strokeStyle = '#111'; g.lineWidth = 6; for (const d of [-10, 0, 10]) { g.beginPath(); g.moveTo(26 + d, 102 + d); g.lineTo(102 + d, 26 + d); g.stroke() }
  },
}

/** Dessine un panneau routier dans une texture (pas d'image à télécharger). */
function texturePanneau(p) {
  const cv = document.createElement('canvas')
  cv.width = cv.height = 128
  const g = cv.getContext('2d')
  g.textAlign = 'center'; g.textBaseline = 'middle'
  if (p.type === 'limite') {
    g.fillStyle = '#fff'; g.beginPath(); g.arc(64, 64, 60, 0, 7); g.fill()
    g.strokeStyle = '#d31f1f'; g.lineWidth = 14; g.beginPath(); g.arc(64, 64, 52, 0, 7); g.stroke()
    g.fillStyle = '#111'; g.font = 'bold 52px Arial'; g.fillText(String(p.valeur), 64, p.ecole ? 58 : 68)
    if (p.ecole || p.marche) { g.font = 'bold 15px Arial'; g.fillText(p.ecole ? 'ÉCOLE' : 'MARCHÉ', 64, 92) }
  } else if (p.type === 'peage') { // panneau bleu « péage »
    g.fillStyle = '#1f5fd3'; g.fillRect(4, 14, 120, 100); g.strokeStyle = '#fff'; g.lineWidth = 4; g.strokeRect(10, 20, 108, 88)
    g.fillStyle = '#fff'; g.font = 'bold 26px Arial'; g.fillText('PÉAGE', 64, 48); g.font = 'bold 19px Arial'; g.fillText(`${(TARIFS_PEAGE[categorie] ?? 1000).toLocaleString('fr-FR')} F`, 64, 82)
  } else if (p.type === 'bus_scolaire') { // carré jaune « transport d'enfants »
    g.fillStyle = '#f5c400'; g.fillRect(4, 4, 120, 120); g.strokeStyle = '#111'; g.lineWidth = 4; g.strokeRect(8, 8, 112, 112)
    g.font = '54px Arial'; g.fillText('🚸', 64, 52); g.fillStyle = '#111'; g.font = 'bold 16px Arial'; g.fillText('BUS', 64, 96); g.fillText('SCOLAIRE', 64, 113)
  } else if (p.type === 'cedez') { // triangle pointe en bas
    g.fillStyle = '#fff'; g.strokeStyle = '#d31f1f'; g.lineWidth = 14; g.lineJoin = 'round'; g.beginPath()
    g.moveTo(10, 16); g.lineTo(118, 16); g.lineTo(64, 116); g.closePath(); g.fill(); g.stroke()
  } else if (p.type === 'police') {
    g.fillStyle = '#1d3f8a'; g.fillRect(4, 4, 120, 120)
    g.fillStyle = '#fff'; g.font = '52px Arial'; g.fillText('👮🏾', 64, 48)
    g.font = 'bold 17px Arial'; g.fillText('CONTRÔLE', 64, 96); g.fillText('POLICE', 64, 114)
  } else if (p.type === 'radar') {
    g.fillStyle = '#1f5fd3'; g.fillRect(4, 4, 120, 120)
    g.fillStyle = '#fff'; g.font = '56px Arial'; g.fillText('📸', 64, 54)
    g.font = 'bold 17px Arial'; g.fillText('CONTRÔLE', 64, 98); g.fillText('RADAR', 64, 116)
  } else if (p.type === 'stop') {
    g.fillStyle = '#d31f1f'; g.strokeStyle = '#fff'; g.lineWidth = 6; g.beginPath()
    for (let k = 0; k < 8; k++) { const a = Math.PI / 8 + (k * Math.PI) / 4; g.lineTo(64 + 60 * Math.cos(a), 64 + 60 * Math.sin(a)) }
    g.closePath(); g.fill(); g.stroke()
    g.fillStyle = '#fff'; g.font = 'bold 38px Arial'; g.fillText('STOP', 64, 66)
  } else if (p.type === 'pieton') {
    g.fillStyle = '#1f5fd3'; g.fillRect(4, 4, 120, 120)
    g.fillStyle = '#fff'; g.beginPath(); g.moveTo(64, 14); g.lineTo(116, 110); g.lineTo(12, 110); g.closePath(); g.fill()
    g.font = '50px Arial'; g.fillText('🚶', 64, 80)
  } else if (DANGERS[p.type]) { // triangle de danger + pictogramme
    g.fillStyle = '#fff'; g.strokeStyle = '#d31f1f'; g.lineWidth = 12; g.lineJoin = 'round'; g.beginPath()
    g.moveTo(64, 10); g.lineTo(120, 112); g.lineTo(8, 112); g.closePath(); g.fill(); g.stroke()
    DANGERS[p.type](g)
  } else if (INTERDITS[p.type]) { // rond : interdiction, obligation ou fin
    INTERDITS[p.type](g)
  } else if (p.type === 'priorite') {
    g.translate(64, 64); g.rotate(Math.PI / 4)
    g.fillStyle = '#fff'; g.fillRect(-42, -42, 84, 84); g.fillStyle = '#f5c400'; g.fillRect(-30, -30, 60, 60)
    g.strokeStyle = '#111'; g.lineWidth = 2; g.strokeRect(-42, -42, 84, 84)
  } else if (p.type === 'feu') {
    g.fillStyle = '#222'; g.fillRect(40, 4, 48, 120)
    ;['#e0101a', '#ffb000', '#1fbf4a'].forEach((c, k) => { g.fillStyle = c; g.beginPath(); g.arc(64, 26 + k * 38, 15, 0, 7); g.fill() })
  } else { // virage dangereux : triangle rouge, flèche courbée
    g.fillStyle = '#fff'; g.strokeStyle = '#d31f1f'; g.lineWidth = 12; g.lineJoin = 'round'; g.beginPath()
    g.moveTo(64, 10); g.lineTo(120, 112); g.lineTo(8, 112); g.closePath(); g.fill(); g.stroke()
    const sens = p.type === 'virage_droite' ? 1 : -1
    g.strokeStyle = '#111'; g.lineWidth = 9; g.beginPath(); g.moveTo(64 - 8 * sens, 100); g.lineTo(64 - 8 * sens, 72)
    g.quadraticCurveTo(64 - 8 * sens, 56, 64 + 14 * sens, 54); g.stroke()
    g.fillStyle = '#111'; g.beginPath(); g.moveTo(64 + 28 * sens, 54); g.lineTo(64 + 12 * sens, 42); g.lineTo(64 + 12 * sens, 66); g.closePath(); g.fill()
  }
  const t = new THREE.CanvasTexture(cv)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}

const poteauMat = new THREE.MeshLambertMaterial({ color: '#9aa0a6' })
const coneMat = new THREE.MeshLambertMaterial({ color: '#ff7a00' })
const rougeMat = new THREE.MeshLambertMaterial({ color: '#d31f1f' }), blancMat = new THREE.MeshLambertMaterial({ color: '#ffffff' })
const radarMat = new THREE.MeshLambertMaterial({ color: '#5b6068' })

function textureTriangle() {
  const cv = document.createElement('canvas'); cv.width = cv.height = 64
  const c = cv.getContext('2d')
  c.strokeStyle = '#e0101a'; c.lineWidth = 9; c.lineJoin = 'round'
  c.beginPath(); c.moveTo(32, 6); c.lineTo(59, 56); c.lineTo(5, 56); c.closePath(); c.stroke()
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace
  return t
}

/** Contrôle de police : voiture de police (gyrophare qui clignote) + agent au bord de la route. */
const gyrophares = []
function construirePolice(i) {
  const k = (i + 4) % piste.n, s2 = P[(k + 1) % piste.n], cap = Math.atan2(s2[0] - P[k][0], s2[1] - P[k][1])
  const lat = W + 3.4, x = P[k][0] + N[k][0] * lat, z = P[k][1] + N[k][1] * lat
  const voiture = voiture3d('#f4f4f4')
  voiture.position.copy(V3(x, 0, z)); voiture.rotation.y = -cap
  const bande = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.18, 3.6), new THREE.MeshLambertMaterial({ color: '#1d3f8a' }))
  bande.position.y = 0.75; voiture.add(bande)
  const bleu = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.18, 0.25), new THREE.MeshBasicMaterial({ color: '#2f6bff' }))
  const rouge = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.18, 0.25), new THREE.MeshBasicMaterial({ color: '#ff2a2a' }))
  bleu.position.set(-0.25, 1.68, -0.5); rouge.position.set(0.25, 1.68, -0.5)
  voiture.add(bleu, rouge)
  gyrophares.push([bleu, rouge])
  solides.push({ x, z, dl: 2.2, dp: 1, angle: cap })
  // L'agent, gilet jaune, au bord de la route avant la voiture
  const a = new THREE.Group(), m = (c) => new THREE.MeshLambertMaterial({ color: c })
  const corps = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.3, 1, 8), m('#1d3f8a')); corps.position.y = 1.25
  const gilet = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.31, 0.5, 8), m('#d8ff3a')); gilet.position.y = 1.4
  const tete = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), m('#4a2e1e')); tete.position.y = 1.95
  const kepi = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.14, 10), m('#1d3f8a')); kepi.position.y = 2.15
  const jambes = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.75, 0.2), m('#16264f')); jambes.position.y = 0.38
  jambes.scale.set(1, 1, 1); jambes.visible = false // remplacé par deux jambes qui marchent
  const jb = [-0.11, 0.11].map((dx) => { const l = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.75, 0.2), m('#16264f')); l.geometry.translate(0, -0.37, 0); l.position.set(dx, 0.75, 0); a.add(l); return l })
  const bras = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.7, 0.12), m('#1d3f8a')); bras.geometry.translate(0, 0.33, 0); bras.position.set(0.32, 1.6, 0)
  a.add(corps, gilet, tete, kepi, jambes, bras)
  const la = W + 1.2, ia = (i - 2 + piste.n) % piste.n
  const base = [P[ia][0] + N[ia][0] * la, P[ia][1] + N[ia][1] * la]
  a.position.copy(V3(base[0], 0, base[1]))
  scene.add(a)
  agent = { g: a, bras, jambes: jb, base, x: base[0], z: base[1], cap: 0 }
}
/** L'agent de police : bras levé quand une voiture arrive, marche jusqu'à la portière pendant le contrôle, puis revient. */
let agent = null
const ECART = P.reduce((t, p, k) => t + Math.hypot(p[0] - P[(k + 1) % P.length][0], p[1] - P[(k + 1) % P.length][1]), 0) / P.length // mètres entre deux points
function majAgent(dt, cible, signe) {
  if (!agent) return false
  const [cx, cz] = cible ?? agent.base, dx = cx - agent.x, dz = cz - agent.z, d = Math.hypot(dx, dz)
  const marche = d > 0.15
  if (marche) { const pasM = Math.min(d, 2.2 * dt); agent.x += (dx / d) * pasM; agent.z += (dz / d) * pasM; agent.cap = Math.atan2(dx, dz) }
  agent.g.position.copy(V3(agent.x, 0, agent.z)); agent.g.rotation.y = -agent.cap
  agent.jambes.forEach((l, k) => { l.rotation.x = marche ? Math.sin(tempsJeu * 7 + k * Math.PI) * 0.5 : 0 })
  agent.bras.rotation.z = signe ? 0.2 + Math.sin(tempsJeu * 5) * 0.15 : marche ? Math.PI - 0.1 : Math.PI / 2 // signe « stop », bras le long du corps, ou main tendue (papiers)
  return !marche
}
function majGyrophares(t) {
  const on = Math.floor(t * 4) % 2 === 0
  for (const [b, r] of gyrophares) { b.material.color.set(on ? '#2f6bff' : '#0a1640'); r.material.color.set(on ? '#3a0a0a' : '#ff2a2a') }
}

/** Piétons : celui du passage piéton (en boucle) et ceux des passages à feu (ils traversent au rouge). */
const pietons = [] // { i, lat(t), avance, g, jambes }
function modelePieton(habit, pagne, foulard) {
  const g = new THREE.Group()
  const m = (c) => new THREE.MeshLambertMaterial({ color: c })
  const corps = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.32, 0.9, 8), m(habit)); corps.position.y = 1.25
  const bas = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 0.6, 8), m(pagne)); bas.position.y = 0.6
  const tete = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), m('#5a3a26')); tete.position.y = 1.9
  const fou = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 6, 0, 7, 0, 1.4), m(foulard)); fou.position.y = 1.95
  const jambes = [-0.12, 0.12].map((dx) => { const j = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.35, 0.12), m('#5a3a26')); j.position.set(dx, 0.17, 0); g.add(j); return j })
  g.add(corps, bas, tete, fou)
  scene.add(g)
  return { g, jambes }
}
function construirePieton(i) { // un petit groupe qui traverse ensemble
  for (const [k, h] of [['#e0662b', '#1f8a5a', '#f5c400'], ['#2b6fd6', '#f2c14e', '#d9482b'], ['#ffffff', '#8a3fb8', '#1fbf4a']].entries())
    pietons.push({ i, lat: (t) => latPieton(t - k * 0.3), avance: (k - 1) * 0.9, ...modelePieton(...h) })
}
function construirePietonsFeu(i, decalage) {
  const habits = [['#2b6fd6', '#f2c14e', '#d9482b'], ['#ffffff', '#8a3fb8', '#1fbf4a'], ['#d9482b', '#14324f', '#ffd400']]
  habits.forEach((h, k) => pietons.push({ i, lat: (t) => latPietonFeu(t + decalage - k * 0.15, k === 1 ? -1 : 1), avance: (k - 1) * 0.9, ...modelePieton(...h) }))
}
const positionPieton = (p, t) => {
  const lat = p.lat(t), s2 = P[(p.i + 1) % piste.n], tx = s2[0] - P[p.i][0], tz = s2[1] - P[p.i][1], l = Math.hypot(tx, tz)
  return [P[p.i][0] + N[p.i][0] * lat + (tx / l) * p.avance, P[p.i][1] + N[p.i][1] * lat + (tz / l) * p.avance]
}
function majPieton(t) {
  for (const p of pietons) {
    const [x, z] = positionPieton(p, t), bouge = Math.abs(p.lat(t + 0.1) - p.lat(t)) > 0.01
    p.g.position.copy(V3(x, bouge ? Math.abs(Math.sin(t * 8)) * 0.06 : 0, z)) // petits pas
    p.jambes.forEach((jb, k) => { jb.rotation.x = bouge ? Math.sin(t * 8 + k * Math.PI) * 0.5 : 0 })
  }
}

/** Feu tricolore en 3D : poteau au bord + potence au-dessus de la voie, deux têtes de feux, halo sur la lampe allumée. */
const feux = []
const haloTexture = (() => {
  const cv = document.createElement('canvas'); cv.width = cv.height = 64
  const g = cv.getContext('2d'), d = g.createRadialGradient(32, 32, 0, 32, 32, 32)
  d.addColorStop(0, '#ffffffff'); d.addColorStop(0.35, '#ffffff88'); d.addColorStop(1, '#ffffff00')
  g.fillStyle = d; g.fillRect(0, 0, 64, 64)
  return new THREE.CanvasTexture(cv)
})()
function teteDeFeu(pos) {
  const tete = new THREE.Group()
  tete.position.copy(pos)
  const boitier = new THREE.Mesh(new THREE.BoxGeometry(0.75, 2.1, 0.5), new THREE.MeshLambertMaterial({ color: '#1b1b1b' }))
  const fond = new THREE.Mesh(new THREE.BoxGeometry(1.05, 2.4, 0.06), new THREE.MeshLambertMaterial({ color: '#f5f5f5' })) // plaque blanche : contraste
  fond.position.z = -0.27
  tete.add(fond, boitier)
  const lampes = ['rouge', 'orange', 'vert'].map((etat, k) => {
    const l = new THREE.Mesh(new THREE.CircleGeometry(0.26, 18), new THREE.MeshBasicMaterial({ color: '#333' }))
    l.position.set(0, 0.68 - k * 0.68, 0.26)
    l.userData.etat = etat
    const visiere = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.3, 14, 1, true, 0, Math.PI), new THREE.MeshLambertMaterial({ color: '#111', side: THREE.DoubleSide }))
    visiere.rotation.x = Math.PI / 2; visiere.rotation.y = Math.PI / 2; visiere.position.set(0, 0.68 - k * 0.68 + 0.05, 0.4)
    tete.add(l, visiere)
    return l
  })
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTexture, color: '#ff2020', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }))
  halo.scale.set(1.8, 1.8, 1); halo.position.z = 0.35
  tete.add(halo)
  return { tete, lampes, halo }
}
function construireFeu(p) {
  const lat = W + 2.2, x = P[p.i][0] + N[p.i][0] * lat, z = P[p.i][1] + N[p.i][1] * lat
  const s2 = P[(p.i + 1) % piste.n], cap = Math.atan2(s2[0] - P[p.i][0], s2[1] - P[p.i][1])
  const g = new THREE.Group()
  g.position.copy(V3(x, 0, z)); g.rotation.y = -cap + Math.PI // les feux regardent les voitures qui arrivent
  const metal = new THREE.MeshLambertMaterial({ color: '#59606a' })
  const poteau = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.17, 6.6, 10), metal); poteau.position.y = 3.3
  // Potence : bras au-dessus de la voie (le côté route est vers -x local après la rotation de demi-tour)
  const cote = -Math.sign(V3(N[p.i][0], 0, N[p.i][1]).x) || -1 // vers la route (avant : la potence partait au-dessus de l'herbe)
  const bras = new THREE.Mesh(new THREE.BoxGeometry(5.5, 0.18, 0.18), metal); bras.position.set(cote * 2.75, 6.4, 0)
  g.add(poteau, bras)
  const haut = teteDeFeu(new THREE.Vector3(cote * 4.6, 5.1, 0.2))
  const bas = teteDeFeu(new THREE.Vector3(0, 3.0, 0.25)); bas.tete.scale.setScalar(0.8)
  g.add(haut.tete, bas.tete)
  scene.add(g)
  solides.push({ x, z, r: 0.35 })
  bande(-W, W, 0.06, () => '#ffffff', piste.n, 1, p.i) // ligne d'arrêt
  if (p.pietons || p.passage) { // passage piéton juste après la ligne d'arrêt, avec ses piétons
    const ip = (p.i + 2) % piste.n
    for (let lt = -W + 0.6; lt < W - 0.6; lt += 1.8) bande(lt, lt + 0.9, 0.06, () => '#ffffff', piste.n, 2, ip)
    construirePietonsFeu(ip, p.decalage ?? 0)
    // Feux des piétons, des deux côtés : bonhomme rouge (attends) ou vert (traverse)
    for (const cote of [1, -1]) {
      const r = repere(ip, cote * 1.4 + 1.2, cote * (W + 0.9)), mt = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.6), poteauMat)
      mt.position.copy(V3(r.x, 1.3, r.z)); const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: BONHOMMES.rouge }))
      sp.scale.set(0.7, 1, 1); sp.position.copy(V3(r.x, 2.9, r.z)); scene.add(mt, sp); signauxPietons.push([sp, p.decalage ?? 0])
      solides.push({ x: r.x, z: r.z, r: 0.15 })
    }
  }
  feux.push({ decalage: p.decalage ?? 0, tetes: [haut, bas] })
}
const COULEURS_FEU = { rouge: '#ff2020', orange: '#ffb000', vert: '#20e050' }
const BONHOMMES = Object.fromEntries(['rouge', 'vert'].map((etat) => {
  const cv = document.createElement('canvas'); cv.width = 64; cv.height = 96
  const g = cv.getContext('2d'); g.fillStyle = '#111'; g.fillRect(0, 0, 64, 96)
  g.font = '56px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'
  g.fillStyle = etat === 'vert' ? '#20e050' : '#ff2020'; g.fillText(etat === 'vert' ? '🚶' : '🧍', 32, 50)
  g.globalCompositeOperation = 'source-atop'; g.fillRect(0, 0, 64, 96) // pictogramme coloré
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return [etat, t]
}))
const signauxPietons = []
function majFeux(t) {
  for (const [sp, dec] of signauxPietons) { // vert pour les piétons pendant le rouge des voitures (ils traversent de 9,2 à 13,8 s)
    const c = (((t + dec) % 14) + 14) % 14
    sp.material.map = c >= 9.1 && c < 13.6 ? BONHOMMES.vert : BONHOMMES.rouge
  }
  for (const f of feux) {
    const etat = etatFeu(t + f.decalage)
    for (const { lampes, halo } of f.tetes) {
      for (const l of lampes) {
        const allume = l.userData.etat === etat
        l.material.color.set(allume ? COULEURS_FEU[etat] : '#2a2a2a')
        if (allume) halo.position.y = l.position.y
      }
      halo.material.color.set(COULEURS_FEU[etat])
    }
  }
}

/* ---------- Situations réelles et ville ---------- */
/** Point du circuit : avance s (m) le long de la route et décalage lat (m) depuis le centre, au point i. */
function repere(i, s = 0, lat = 0) {
  const k = ((i % piste.n) + piste.n) % piste.n, s2 = P[(k + 1) % piste.n], tx = s2[0] - P[k][0], tz = s2[1] - P[k][1], l = Math.hypot(tx, tz)
  return { x: P[k][0] + (tx / l) * s + N[k][0] * lat, z: P[k][1] + (tz / l) * s + N[k][1] * lat, cap: Math.atan2(tx, tz), tx: tx / l, tz: tz / l }
}
const clignotantsDecor = [] // matériaux qui clignotent (feux de détresse du bus, gyrophares de l'ambulance)
function majClignotantsDecor(t) { const on = Math.floor(t * 3) % 2 === 0; for (const [m, a, b] of clignotantsDecor) m.color.set(on ? a : b) }
/** Bande au sol sur une portion du circuit seulement (trottoir, marquage). */
function bandePartielle(debut, longueur, interieur, exterieur, y, couleur) {
  const pos = []
  for (let k = 0; k < longueur; k++) {
    const i = (debut + k) % piste.n, j = (i + 1) % piste.n
    const c = (q, off) => V3(P[q][0] + N[q][0] * off, y, P[q][1] + N[q][1] * off)
    const q = [c(i, interieur), c(i, exterieur), c(j, exterieur), c(j, interieur)]
    for (const v of [q[0], q[1], q[2], q[0], q[2], q[3]]) pos.push(v.x, v.y, v.z)
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals()
  scene.add(new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color: couleur, side: THREE.DoubleSide })))
}
/** Enseigne peinte (texte sur fond coloré). */
function enseigne(texte, fond, encre = '#fff') {
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 64
  const c = cv.getContext('2d'); c.fillStyle = fond; c.fillRect(0, 0, 256, 64); c.fillStyle = encre; c.font = 'bold 34px Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(texte, 128, 34)
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace
  return new THREE.MeshBasicMaterial({ map: t })
}
/** Objet posé au bord de la route, tourné vers elle, avec une boîte de collision. */
function poserBord(obj, i, s, lat, { dl = 0, dp = 0, face = true } = {}) {
  const r = repere(i, s, lat)
  obj.position.copy(V3(r.x, 0, r.z)); obj.rotation.y = -r.cap + (face && lat < 0 ? Math.PI : 0)
  scene.add(obj)
  if (dl) solides.push({ x: r.x, z: r.z, dl, dp, angle: r.cap })
  return r
}

/** Gare de péage : auvent sur toute la route, cabine au milieu, barrière qui se lève quand tu t'es arrêté·e. */
let peage = null
function construirePeage(i) {
  const m = (c) => new THREE.MeshLambertMaterial({ color: c }), r0 = repere(i, 0, 0)
  const pose = (obj, s, lat, y) => { const r = repere(i, s, lat); obj.position.copy(V3(r.x, y, r.z)); obj.rotation.y = -r.cap; scene.add(obj); return r }
  pose(new THREE.Mesh(new THREE.BoxGeometry(2 * W + 18, 0.6, 8), m('#e8e4da')), 0, 0, 9.6) // auvent (assez haut pour la caméra du bus)
  pose(new THREE.Mesh(new THREE.BoxGeometry(2 * W + 18.2, 0.3, 8.2), m('#d9482b')), 0, 0, 9.2) // bandeau rouge
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 128
  const g = cv.getContext('2d'); g.fillStyle = '#1f5fd3'; g.fillRect(0, 0, 512, 128); g.strokeStyle = '#fff'; g.lineWidth = 6; g.strokeRect(8, 8, 496, 112)
  g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = 'bold 44px Arial'
  g.fillText(`PÉAGE · ${(TARIFS_PEAGE[categorie] ?? 1000).toLocaleString('fr-FR')} F CFA`, 256, 66)
  const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace
  const panneau = new THREE.Sprite(new THREE.SpriteMaterial({ map: tx }))
  panneau.scale.set(9, 2.25, 1); pose(panneau, -4.2, W / 2, 11)
  for (const lat of [W + 1.4, -W - 1.4, 0, W + 5.6, -W - 5.6]) for (const sv of [-3, 3]) {
    pose(new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 9.4, 10), m('#9aa0a6')), sv, lat, 4.7)
    const r = repere(i, sv, lat); solides.push({ x: r.x, z: r.z, r: 0.35 })
  }
  // Îlot central et cabine du caissier (vitre bleue), plots jaune et noir
  pose(new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.3, 9), m('#f5c400')), 0, 0, 0.15)
  pose(new THREE.Mesh(new THREE.BoxGeometry(1.5, 2.6, 2.6), m('#f2efe6')), 0.6, 0, 1.6)
  pose(new THREE.Mesh(new THREE.BoxGeometry(1.56, 1, 1.8), new THREE.MeshLambertMaterial({ color: '#6fb3e0', transparent: true, opacity: 0.8 })), 0.6, 0, 2.1)
  const caissier = modelePieton('#1f5fd3', '#1f5fd3', '#111'); caissier.g.scale.setScalar(0.9); pose(caissier.g, 0.6, 0.2, 0.3)
  solides.push({ x: r0.x, z: r0.z, dl: 4.5, dp: 0.9, angle: r0.cap })
  // Barrières : pivot près de l'îlot ; la nôtre (côté +N) est baissée, celle d'en face est levée
  const barriere = (lat, leve) => {
    const pivot = new THREE.Group(), rp0 = pose(pivot, 1.6, lat, 1.05)
    const dirN = V3(N[i][0], 0, N[i][1]).normalize(), axeX = new THREE.Vector3(1, 0, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), -rp0.cap)
    const sens = Math.sign(axeX.dot(dirN)) * Math.sign(lat) // le bras part vers le bord de la route
    const longueur = W - 1.1, bras = new THREE.Group()
    for (let k = 0; k < 6; k++) { const b = new THREE.Mesh(new THREE.BoxGeometry(longueur / 6, 0.16, 0.12), m(k % 2 ? '#d31f1f' : '#ffffff')); b.position.x = sens * (k + 0.5) * (longueur / 6); bras.add(b) }
    pivot.add(bras); pivot.rotation.z = leve ? sens * 1.35 : 0
    return { pivot, sens }
  }
  barriere(-1.1, true)
  // Lumières sous l'auvent, cabines supplémentaires sur les bas-côtés, signal de voie (✕ rouge → flèche verte)
  const neon = new THREE.MeshBasicMaterial({ color: '#fff4d6' })
  for (const lat of [-W / 2, W / 2]) pose(new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.08, 6.5), neon), 0, lat, 9.25)
  for (const lat of [W + 4.2, -W - 4.2]) {
    pose(new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.3, 9), m('#f5c400')), 0, lat, 0.15)
    pose(new THREE.Mesh(new THREE.BoxGeometry(1.5, 2.6, 2.6), m('#f2efe6')), 0.6, lat, 1.6)
    const r = repere(i, 0, lat); solides.push({ x: r.x, z: r.z, dl: 4.5, dp: 0.9, angle: r.cap })
  }
  const signal = (texte, fond) => { const cv = document.createElement('canvas'); cv.width = cv.height = 64; const c = cv.getContext('2d'); c.fillStyle = '#111'; c.fillRect(0, 0, 64, 64); c.fillStyle = fond; c.font = 'bold 50px Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(texte, 32, 36); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t }
  const feuxVoie = { ferme: signal('✕', '#ff2a2a'), ouvert: signal('↓', '#2aff6a') }
  const voyant = new THREE.Sprite(new THREE.SpriteMaterial({ map: feuxVoie.ferme, fog: false })); voyant.scale.set(1.3, 1.3, 1); pose(voyant, -4.3, W / 2 + 0.5, 8.6)
  const notre = barriere(1.1, false), rb = repere(i, 1.6, (W + 1.1) / 2)
  const solide = { x: rb.x, z: rb.z, dl: 0.2, dp: (W - 1.1) / 2, angle: rb.cap }
  solides.push(solide)
  // Pré-signalisation 150 m avant
  const pre = repere(i, -150, W + 2.6), face = new THREE.Sprite(new THREE.SpriteMaterial({ map: texturePanneau({ type: 'peage' }) }))
  face.scale.set(2.6, 2.6, 1); face.position.copy(V3(pre.x, 3.6, pre.z)); scene.add(face)
  const mat = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 3), poteauMat); mat.position.copy(V3(pre.x, 1.5, pre.z)); scene.add(mat)
  bande(0, W, 0.06, () => '#ffffff', piste.n, 1, (i - 2 + piste.n) % piste.n) // ligne d'arrêt
  peage = { i, ...notre, solide, ouvert: 0, paye: false, angle: 0, voyant, feuxVoie }
}
/** Barrière : tu t'arrêtes devant, tu paies, elle se lève ; elle se referme derrière toi. Elle s'ouvre aussi pour les taxis qui ont payé. */
function majPeage(j, kmh, dt) {
  if (!peage) return
  const n = piste.n, devant = (peage.i - j.indice + n) % n
  if (!peage.paye && devant < 9 && devant > 0 && kmh < 3) {
    peage.paye = true; declic()
    const tarif = TARIFS_PEAGE[categorie] ?? 1000
    stats.peages = (stats.peages ?? 0) + tarif
    j.hud.alerte.textContent = `💳 Péage payé : ${tarif.toLocaleString('fr-FR')} F CFA. La barrière se lève, bonne route !`; j.messageJusqua = performance.now() + 3000
  }
  if (peage.paye && devant > n / 2 && n - devant > 12) peage.paye = false // passé : elle se referme pour le prochain tour
  const taxiPaye = j.taxis.some((tx) => tx.ia.actif && tx.ia.paye === peage.i && ((tx.ia.s - peage.i + n) % n) < 5)
  const ouvrir = peage.paye || taxiPaye
  peage.angle += Math.max(-1.6 * dt, Math.min(1.6 * dt, (ouvrir ? 1.35 : 0) - peage.angle))
  peage.pivot.rotation.z = peage.sens * peage.angle
  peage.voyant.material.map = ouvrir ? peage.feuxVoie.ouvert : peage.feuxVoie.ferme
  const k = solides.indexOf(peage.solide)
  if (peage.angle > 1 && k >= 0) solides.splice(k, 1)
  else if (peage.angle < 0.3 && k < 0) solides.push(peage.solide)
}

/** Bus scolaire jaune arrêté sur le bas-côté, feux de détresse, enfants à la porte. */
function construireBus(i) {
  const bus = vehicule3d('D', '#f5c400'); scene.remove(bus)
  const panneau = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.5, 2.2), enseigne('ÉCOLE', '#111', '#f5c400'))
  panneau.position.set(1.28, 3.1, 0); bus.add(panneau)
  for (const [x, z] of [[-1.2, 5.28], [1.2, 5.28], [-1.2, -5.28], [1.2, -5.28]]) {
    const m = new THREE.MeshBasicMaterial({ color: '#ffb000' }), l = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.25, 0.06), m)
    l.position.set(x, 1.1, z); bus.add(l); clignotantsDecor.push([m, '#ffb000', '#4a3000'])
  }
  poserBord(bus, i, 6, W - 0.2, { dl: 5.3, dp: 1.3, face: false })
  for (let k = 0; k < 3; k++) { // enfants en uniforme, sur le trottoir près de la porte
    const e = modelePieton('#f2f2f2', '#2b6fd6', '#111'); e.g.scale.setScalar(0.65)
    const r = repere(i, 9 + k * 0.8, W + 1.6 + (k % 2) * 0.5); e.g.position.copy(V3(r.x, 0, r.z)); solides.push({ x: r.x, z: r.z, r: 0.3 })
  }
}

/** Marché au bord de la route : étals avec parasols, fruits, et des piétons qui traversent. */
function construireMarche(debut, longueur = 26) {
  const toiles = ['#e0662b', '#1f8a5a', '#f5c400', '#2b6fd6', '#d9482b', '#8a3fb8']
  for (let k = 0; k < longueur; k += 3) for (const cote of [1, -1]) {
    if ((k / 3 + (cote > 0 ? 0 : 1)) % 3 === 2) continue
    const etal = new THREE.Group(), m = (c) => new THREE.MeshLambertMaterial({ color: c })
    const table = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.8, 1.2), m('#8a6a48')); table.position.y = 0.4
    const toile = new THREE.Mesh(new THREE.ConeGeometry(1.9, 0.7, 4), m(toiles[(k + (cote > 0 ? 0 : 3)) % toiles.length])); toile.position.y = 2.5; toile.rotation.y = Math.PI / 4
    const mat = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.2), m('#59606a')); mat.position.y = 1.2
    etal.add(table, toile, mat)
    for (let f = 0; f < 5; f++) { const fruit = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), m(['#f5c400', '#e0662b', '#3c8a34', '#d9482b'][(f + k) % 4])); fruit.position.set(-0.8 + f * 0.4, 0.92, (f % 2) * 0.3 - 0.15); etal.add(fruit) }
    poserBord(etal, debut + k, 0, cote * (W + 2.8), { dl: 1.2, dp: 0.8 })
    const vendeuse = modelePieton(['#e0662b', '#8a3fb8', '#1f8a5a'][k % 3], '#f5c400', '#d9482b'), r = repere(debut + k, 1.4, cote * (W + 3.9))
    vendeuse.g.position.copy(V3(r.x, 0, r.z)); solides.push({ x: r.x, z: r.z, r: 0.4 })
  }
  // Piétons qui traversent de temps en temps (chacun à son rythme)
  ;[[5, 0, 1], [11, 9, -1], [17, 17, 1], [22, 25, -1]].forEach(([k, debutT, sens], q) => {
    const h = [['#d9482b', '#14324f', '#ffd400'], ['#2b6fd6', '#f2c14e', '#d9482b'], ['#ffffff', '#1f8a5a', '#e0662b'], ['#8a3fb8', '#f5c400', '#1fbf4a']][q]
    for (let m = 0; m < 3; m++) pietons.push({ i: (debut + k) % piste.n, lat: (t) => latTraversee(t - m * 0.35, { periode: 22 + q * 3, debut: debutT, duree: 5, sens }), avance: (m - 1) * 0.85, ...modelePieton(h[(m) % 3], h[(m + 1) % 3], h[(m + 2) % 3]) })
  })
}

/** Ville façon Abidjan : trottoirs, boutiques et maquis colorés, gbakas et taxis garés. */
const BOUTIQUES = [['MAQUIS', '#d9482b'], ['BOUTIQUE', '#2b6fd6'], ['PHARMACIE', '#1f8a5a'], ['COIFFURE', '#8a3fb8'], ['ATTIÉKÉ', '#e0662b'], ['CABINE', '#14324f'], ['ALIMENTATION', '#b07a1a'], ['GARBA', '#1f5fd3']]
function construireVille(debut, longueur) {
  for (const cote of [1, -1]) {
    bandePartielle(debut, longueur, cote * (W + 0.15), cote * (W + 2.6), 0.13, '#b9b4aa') // trottoir
    bandePartielle(debut, longueur, cote * (W + 0.05), cote * (W + 0.3), 0.16, '#e8e2d4') // bordure
  }
  const murs = ['#f2efe6', '#e9d8a6', '#e8b4a0', '#a7c7e7', '#f0c75e', '#d98e5f', '#cfe3c8']
  for (let k = 0, q = 0; k < longueur; k += 4, q++) for (const cote of [1, -1]) {
    const h = 3.2 + ((q * 7 + (cote > 0 ? 0 : 3)) % 4) * 1.1, largeur = 6.5, prof = 5
    const g = new THREE.Group()
    const corps = new THREE.Mesh(new THREE.BoxGeometry(largeur, h, prof), new THREE.MeshLambertMaterial({ color: murs[(q + (cote > 0 ? 0 : 2)) % murs.length] })); corps.position.y = h / 2
    const toit = new THREE.Mesh(new THREE.BoxGeometry(largeur + 0.4, 0.25, prof + 0.4), new THREE.MeshLambertMaterial({ color: '#7d838a' })); toit.position.y = h + 0.12
    const [nom, couleur] = BOUTIQUES[(q * 2 + (cote > 0 ? 0 : 1)) % BOUTIQUES.length]
    const pancarte = new THREE.Mesh(new THREE.BoxGeometry(largeur * 0.8, 0.9, 0.12), enseigne(nom, couleur)); pancarte.position.set(0, 2.9, -prof / 2 - 0.08)
    const porte = new THREE.Mesh(new THREE.BoxGeometry(1.4, 2.2, 0.1), new THREE.MeshLambertMaterial({ color: '#5a3a22' })); porte.position.set(0, 1.1, -prof / 2 - 0.05)
    const auvent = new THREE.Mesh(new THREE.BoxGeometry(largeur * 0.9, 0.12, 1.4), new THREE.MeshLambertMaterial({ color: couleur })); auvent.position.set(0, 2.35, -prof / 2 - 0.7)
    g.add(corps, toit, pancarte, porte, auvent)
    g.rotation.y = Math.PI // la façade (−z local) regarde la route
    const conteneur = new THREE.Group(); conteneur.add(g)
    poserBord(conteneur, debut + k, 0, cote * (W + 6.2), { dl: largeur / 2, dp: prof / 2 })
  }
  // Véhicules garés le long du trottoir : gbaka (minibus vert et jaune), taxis orange et vieux coupés
  const anciennes = ['#efe6cf', '#8f1f1f', '#2a3f6b', '#1b1b1d', '#c9b48a', '#5b6f4a']
  for (let k = 3, q = 0; k < longueur - 3; k += 7, q++) {
    const sorte = q % 3
    const v = sorte === 0 ? vehicule3d('D', '#1f8a5a') : sorte === 1 ? modeleTaxi() : voitureClassique(anciennes[q % anciennes.length], { bandes: q % 2 === 0 }); scene.remove(v)
    if (sorte === 0) { v.scale.set(0.8, 0.8, 0.55); const b = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.35, 10.6), new THREE.MeshLambertMaterial({ color: '#f5c400' })); b.position.y = 1.4; v.add(b) }
    poserBord(v, debut + k, 0, -(W + 1.5), { dl: sorte === 0 ? 3 : 2.4, dp: 1.1, face: false }) // garé sur le trottoir d'en face, comme souvent
  }
  // Derrière les boutiques : immeubles pastel à balcons ; le long du trottoir : une rangée de palmiers
  const pastels = ['#f0a35e', '#e9c46a', '#f4b6c2', '#d98e5f', '#f2e3c6', '#8fc1d4', '#c9a0dc']
  for (let k = 0, q = 0; k < longueur; k += 7, q++) for (const cote of [1, -1]) {
    const h = 12 + ((q * 5 + (cote > 0 ? 1 : 4)) % 5) * 4, l = 9, pr = 8, g = new THREE.Group()
    const corps = new THREE.Mesh(new THREE.BoxGeometry(l, h, pr), new THREE.MeshLambertMaterial({ color: pastels[(q + (cote > 0 ? 0 : 3)) % pastels.length] })); corps.position.y = h / 2; g.add(corps)
    const blancBalcon = new THREE.MeshLambertMaterial({ color: '#f7f3ea' }), vitres = new THREE.MeshStandardMaterial({ color: '#2d3e4e', metalness: 0.5, roughness: 0.2 })
    for (let et = 1; et * 3 < h - 1; et++) {
      const balcon = new THREE.Mesh(new THREE.BoxGeometry(l * 0.92, 0.18, 0.9), blancBalcon); balcon.position.set(0, et * 3, -pr / 2 - 0.45); g.add(balcon)
      const fen = new THREE.Mesh(new THREE.BoxGeometry(l * 0.8, 1.4, 0.06), vitres); fen.position.set(0, et * 3 + 1.1, -pr / 2 - 0.03); g.add(fen)
    }
    const conteneur = new THREE.Group(); g.rotation.y = Math.PI; conteneur.add(g)
    poserBord(conteneur, debut + k + 2, 0, cote * (W + 15), { dl: l / 2, dp: pr / 2 })
  }
  const tronc = new THREE.CylinderGeometry(0.16, 0.26, 7, 7), palme = new THREE.BoxGeometry(0.4, 0.05, 3.4), brun = new THREE.MeshLambertMaterial({ color: '#7a5a3a' }), vert = new THREE.MeshLambertMaterial({ color: '#3f7f2e' })
  for (let k = 1; k < longueur; k += 5) {
    const pal = new THREE.Group(), t = new THREE.Mesh(tronc, brun); t.position.y = 3.5; pal.add(t)
    for (let f = 0; f < 8; f++) { const a = (f / 8) * Math.PI * 2, pm = new THREE.Mesh(palme, vert); pm.position.set(Math.sin(a) * 1.5, 7, Math.cos(a) * 1.5); pm.rotation.y = a; pm.rotation.x = 0.4; pm.rotation.order = 'YXZ'; pal.add(pm) }
    poserBord(pal, debut + k, 0, W + 2.1, { dl: 0.3, dp: 0.3 })
  }
}

/** Ambulance blanche, croix rouge, gyrophares bleus. */
function modeleAmbulance() {
  const g = vehicule3d('C', '#ffffff'); scene.remove(g)
  g.scale.set(0.85, 0.8, 0.6)
  const croix = new THREE.Mesh(new THREE.BoxGeometry(2.45, 1.2, 1.2), enseigne('✚ SAMU', '#ffffff', '#d31f1f')); croix.position.set(0, 2.4, -1.2); g.add(croix)
  for (const x of [-0.6, 0.6]) {
    const m = new THREE.MeshBasicMaterial({ color: '#2f6bff' }), l = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.25, 0.4), m)
    l.position.set(x, 3.5, 2.6); g.add(l); clignotantsDecor.push([m, x < 0 ? '#2f6bff' : '#0a1640', x < 0 ? '#0a1640' : '#2f6bff'])
  }
  scene.add(g)
  return g
}

/** Pose les panneaux, marquages et chantiers du niveau choisi (une fois, au démarrage). */
function construireParcours(p) {
  parcours = p
for (const p of parcours.panneaux) {
  if (p.type === 'feu') { construireFeu(p); continue }
  if (p.type === 'bus_scolaire') construireBus(p.i)
  if (p.type === 'peage') { construirePeage(p.i); continue }
  if (p.marche) construireMarche(p.i)
  const lat = W + 2.6 // bord droit de la route, dans le sens de circulation
  const base = V3(P[p.i][0] + N[p.i][0] * lat, 0, P[p.i][1] + N[p.i][1] * lat)
  const poteau = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 3), poteauMat)
  poteau.position.copy(base).setY(1.5)
  const face = new THREE.Sprite(new THREE.SpriteMaterial({ map: texturePanneau(p) }))
  face.scale.set(2.4, 2.4, 1)
  face.position.copy(base).setY(3.6)
  scene.add(poteau, face)
  solides.push({ x: P[p.i][0] + N[p.i][0] * lat, z: P[p.i][1] + N[p.i][1] * lat, r: 0.25 })
  if (p.type === 'stop') bande(-W, W, 0.06, () => '#ffffff', piste.n, 1, p.i) // ligne d'arrêt
  if (p.type === 'pieton') construirePieton(p.i)
  if (p.type === 'police') construirePolice(p.i)
  if (p.type === 'pieton') for (let lt = -W + 0.6; lt < W - 0.6; lt += 1.8) bande(lt, lt + 0.9, 0.06, () => '#ffffff', piste.n, 2, p.i) // zébras
  if (p.type === 'ralentisseur') { // bosse jaune et noire en travers de la route
    for (let k = 0, lt = -W; lt < W; lt += 1, k++) bande(lt, lt + 1, 0.12, () => (k % 2 ? '#f5c400' : '#1b1b1b'), piste.n, 2, p.i)
  }
  if (p.type === 'cedez') for (let lt = -W; lt < W; lt += 1.2) bande(lt, lt + 0.6, 0.06, () => '#ffffff', piste.n, 1, p.i) // ligne pointillée
  if (p.type === 'radar') { // cabine du radar, un peu après le panneau
    const k = (p.i + 12) % piste.n, l = W + 2.2
    const cabine = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.1, 0.9), radarMat)
    cabine.position.copy(V3(P[k][0] + N[k][0] * l, 2.2, P[k][1] + N[k][1] * l))
    const pied = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 1.7), poteauMat)
    pied.position.copy(cabine.position).setY(0.85)
    scene.add(cabine, pied)
    solides.push({ x: P[k][0] + N[k][0] * l, z: P[k][1] + N[k][1] * l, r: 0.6 })
  }
}

const passages = parcours.panneaux.filter((p) => p.pietons).map((p) => p.i)
if (passages.length) construireVille(Math.min(...passages) - 14, Math.max(...passages) - Math.min(...passages) + 22)
const marche = parcours.panneaux.find((p) => p.marche)
if (marche) construireVille(marche.i - 4, 4) // quelques boutiques à l'entrée du marché

// Route abîmée : rapiéçages plus sombres autour des nids-de-poule
const rapiecage = new THREE.MeshLambertMaterial({ color: '#2a2a2d' })
for (const o of parcours.obstacles.filter((x) => x.abime)) for (let k = 0; k < 3; k++) {
  const r = repere(o.i, (k - 1) * 2.4 + hasard(), o.lat + (hasard() - 0.5) * 3), m = new THREE.Mesh(new THREE.CircleGeometry(0.7 + hasard() * 0.8, 7), rapiecage)
  m.rotation.x = -Math.PI / 2; m.position.copy(V3(r.x, 0.025, r.z)); scene.add(m)
}
for (const o of parcours.obstacles) {
  const [ox, oz] = positionObstacle(piste, o)
  const g = new THREE.Group()
  g.position.copy(V3(ox, 0, oz))
  const s = P[(o.i + 1) % piste.n]
  g.rotation.y = -Math.atan2(s[0] - P[o.i][0], s[1] - P[o.i][1]) // aligné sur la route (x local = travers)
  if (o.type === 'cones') {
    for (const dx of [-1.4, 0, 1.4]) {
      const c = new THREE.Mesh(new THREE.ConeGeometry(0.33, 0.85, 16), coneMat); c.position.set(dx, 0.5, 0)
      const bande = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.21, 0.16, 16), blancMat); bande.position.set(dx, 0.55, 0) // bande réfléchissante
      const socle = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.08, 0.7), poteauMat); socle.position.set(dx, 0.04, 0)
      g.add(c, bande, socle)
    }
  } else if (o.type === 'voiture_panne') { // capot levé, warnings, triangle 8 m avant
    const car = voiture3d('#8d99a6')
    car.position.set(0, 0, 0)
    g.add(car)
    const tri = new THREE.Sprite(new THREE.SpriteMaterial({ map: textureTriangle() }))
    tri.scale.set(0.9, 0.9, 1); tri.position.set(0, 0.45, -8)
    g.add(tri)
  } else if (o.type === 'nid') { // nid-de-poule bien visible : bord d'asphalte cassé clair, trou profond, gravats, flaque
    const plat = (geo, couleur, y) => { const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color: couleur })); m.rotation.x = -Math.PI / 2; m.position.y = y; m.scale.set(1, 0.75, 1); g.add(m); return m }
    plat(new THREE.CircleGeometry(1.75, 9), '#8f877a', 0.035) // auréole d'asphalte cassé, plus claire que la route
    plat(new THREE.RingGeometry(1.15, 1.45, 9), '#c9bfae', 0.045) // arête claire du bord
    plat(new THREE.CircleGeometry(1.15, 9), '#050505', 0.05) // fond du trou
    plat(new THREE.CircleGeometry(0.55, 12), '#3d5a6e', 0.055).material = new THREE.MeshStandardMaterial({ color: '#4a6a80', roughness: 0.05, metalness: 0.3 }) // flaque qui brille
    for (let k = 0; k < 6; k++) { // gravats sur le bord
      const a = (k / 6) * Math.PI * 2 + hasard(), r = 1.35 + hasard() * 0.4
      const caillou = new THREE.Mesh(new THREE.DodecahedronGeometry(0.1 + hasard() * 0.08), new THREE.MeshLambertMaterial({ color: '#7a7266' }))
      caillou.position.set(Math.cos(a) * r, 0.08, Math.sin(a) * r * 0.75); g.add(caillou)
    }
  } else if (o.type === 'vache') { // vache blanche tachetée, en travers de la route
    const blanc = new THREE.MeshLambertMaterial({ color: '#f1ece4' }), noir = new THREE.MeshLambertMaterial({ color: '#2a2522' })
    const vache = new THREE.Group()
    const corps = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.85, 1.8), blanc); corps.position.y = 1.15
    const tache = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.5, 0.6), noir); tache.position.set(0, 1.25, 0.2)
    const tete = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 0.6), blanc); tete.position.set(0, 1.5, 1.1)
    for (const dx of [-0.2, 0.2]) { const corne = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.3, 6), blanc); corne.position.set(dx, 1.85, 1.0); vache.add(corne) }
    for (const [dx, dz] of [[-0.3, -0.7], [0.3, -0.7], [-0.3, 0.7], [0.3, 0.7]]) { const patte = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.75, 0.18), noir); patte.position.set(dx, 0.37, dz); vache.add(patte) }
    vache.add(corps, tache, tete)
    vache.rotation.y = Math.PI / 2 // en travers
    g.add(vache)
  } else {
    for (let k = 0; k < 5; k++) {
      const b = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.5, 0.25), k % 2 ? blancMat : rougeMat)
      b.position.set(-1.6 + k * 0.8, 0.9, 0)
      g.add(b)
    }
    for (const dx of [-1.6, 1.6]) for (const dz of [-0.25, 0.25]) { const pied = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.0, 0.08), poteauMat); pied.position.set(dx, 0.48, dz * 0.6); pied.rotation.x = dz * 0.9; g.add(pied) } // pieds en V
    for (const dx of [-1.6, 1.6]) { const lampe = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), new THREE.MeshBasicMaterial({ color: '#ffb000' })); lampe.position.set(dx, 1.3, 0); g.add(lampe) } // lampes de chantier
  }
  scene.add(g)
}
}

/** Extrusion d'un profil latéral (z = avant/arrière, y = hauteur) sur la largeur de la voiture. */
function profil(points, largeur, mat, biseau = 0.08) {
  const forme = new THREE.Shape(points.map(([z, y]) => new THREE.Vector2(z, y)))
  const geo = new THREE.ExtrudeGeometry(forme, { depth: largeur - 2 * biseau, bevelEnabled: true, bevelSize: biseau, bevelThickness: biseau, bevelSegments: 3 })
  geo.rotateY(-Math.PI / 2) // x du profil → z de la voiture, extrusion → largeur
  geo.translate((largeur - 2 * biseau) / 2, 0, 0)
  return new THREE.Mesh(geo, mat)
}

/** Citadine 3D sans fichier externe : carrosserie galbée, vitres, jantes, phares, rétroviseurs. Avant = +z. */
function voiture3d(couleur) {
  const g = new THREE.Group()
  const peinture = new THREE.MeshStandardMaterial({ color: couleur, metalness: 0.15, roughness: 0.35 })
  const vitre = new THREE.MeshStandardMaterial({ color: '#16202c', metalness: 0.4, roughness: 0.1 })
  const noir = new THREE.MeshStandardMaterial({ color: '#141416', roughness: 0.8 })
  const chrome = new THREE.MeshStandardMaterial({ color: '#c9ccd2', metalness: 0.6, roughness: 0.3 })
  const lumiere = (c) => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.8 })
  const boite = (sx, sy, sz, x, y, z, m) => { const b = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), m); b.position.set(x, y, z); g.add(b); return b }

  // Bas de caisse + capot + coffre (ligne de ceinture à ~1 m)
  g.add(profil([[-2.1, 0.32], [2.05, 0.32], [2.15, 0.55], [2.1, 0.8], [1.3, 0.98], [-1.8, 1.02], [-2.12, 0.95], [-2.15, 0.45]], 1.9, peinture))
  // Habitacle vitré, puis toit peint par-dessus
  g.add(profil([[1.1, 0.98], [0.2, 1.52], [-1.15, 1.52], [-1.75, 1.0]], 1.66, vitre, 0.05))
  g.add(profil([[0.12, 1.5], [-1.1, 1.5], [-1.1, 1.58], [0.05, 1.58]], 1.6, peinture, 0.04))
  // Montants (piliers) pour séparer les vitres
  for (const x of [-0.81, 0.81]) boite(0.06, 0.5, 0.12, x, 1.26, -0.45, peinture)

  // Pare-chocs, calandre, phares, feux, plaque
  boite(1.95, 0.22, 0.2, 0, 0.42, 2.12, noir)
  boite(1.95, 0.22, 0.2, 0, 0.42, -2.18, noir)
  boite(0.9, 0.16, 0.06, 0, 0.66, 2.17, noir)
  for (const x of [-0.68, 0.68]) {
    boite(0.42, 0.14, 0.06, x, 0.74, 2.14, lumiere('#fff6d8'))
    const feuArriere = boite(0.4, 0.14, 0.06, x, 0.82, -2.16, lumiere('#e0101a'))
    ;(g.userData.feuxStop ??= []).push(feuArriere.material)
    boite(0.08, 0.14, 0.22, x * 1.48, 1.08, 0.95, peinture) // rétroviseurs
  }
  boite(0.52, 0.14, 0.03, 0, 0.6, -2.2, new THREE.MeshStandardMaterial({ color: '#f4f4f4' }))

  // Roues : pneu + jante chromée ; les roues avant braquent (userData.avant)
  g.userData.avant = []
  const pneu = new THREE.CylinderGeometry(0.37, 0.37, 0.26, 24).rotateZ(Math.PI / 2)
  const jante = new THREE.CylinderGeometry(0.22, 0.22, 0.28, 12).rotateZ(Math.PI / 2)
  for (const rz of [1.35, -1.35]) for (const rx of [-0.86, 0.86]) {
    const roue = new THREE.Group()
    roue.position.set(rx, 0.37, rz)
    roue.add(new THREE.Mesh(pneu, noir), new THREE.Mesh(jante, chrome))
    g.add(roue)
    if (rz > 0) g.userData.avant.push(roue)
  }
  // Ombre douce au sol (pas de calcul d'ombres : trop coûteux avec la vision)
  const ombre = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 4.6), new THREE.MeshBasicMaterial({ color: '#000', transparent: true, opacity: 0.3 }))
  ombre.rotation.x = -Math.PI / 2; ombre.position.y = 0.03
  g.add(ombre)
  scene.add(g)
  return g
}

/** Coupé classique (années 70) : long capot, arrière fuyant, bandes blanches, chromes, 4 feux ronds, double échappement. Avant = +z. */
function voitureClassique(couleur, { bandes = true } = {}) {
  const g = new THREE.Group()
  const peinture = new THREE.MeshStandardMaterial({ color: couleur, metalness: 0.25, roughness: 0.38, envMapIntensity: 0.6 })
  const blanc = new THREE.MeshPhysicalMaterial({ color: '#f1ede2', metalness: 0.2, roughness: 0.3, clearcoat: 1 })
  const vitre = new THREE.MeshStandardMaterial({ color: '#0f161d', metalness: 0.6, roughness: 0.05 })
  const noir = new THREE.MeshStandardMaterial({ color: '#121214', roughness: 0.75 })
  const chrome = new THREE.MeshStandardMaterial({ color: '#e8eaee', metalness: 1, roughness: 0.12 })
  const interieur = new THREE.MeshStandardMaterial({ color: '#6b3a22', roughness: 0.7 })
  const boite = (sx, sy, sz, x, y, z, m, rx = 0) => { const b = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), m); b.position.set(x, y, z); b.rotation.x = rx; g.add(b); return b }
  // Caisse : capot long et bas, ailes arrière, arrière tronqué
  g.add(profil([[-2.34, 0.34], [2.3, 0.34], [2.4, 0.5], [2.38, 0.74], [0.85, 0.9], [-1.55, 0.94], [-2.3, 0.92], [-2.4, 0.82], [-2.42, 0.48]], 1.96, peinture, 0.1))
  g.add(profil([[0.7, 0.9], [0.02, 1.33], [-0.9, 1.35], [-2.05, 0.95]], 1.62, vitre, 0.05)) // pavillon vitré, lunette fuyante
  g.add(profil([[-0.02, 1.32], [-0.9, 1.34], [-0.9, 1.41], [-0.04, 1.39]], 1.58, peinture, 0.04)) // toit
  for (const x of [-0.79, 0.79]) { boite(0.06, 0.42, 0.1, x, 1.12, 0.38, peinture, -0.6); boite(0.06, 0.4, 0.5, x, 1.1, -1.45, peinture, 0.75) } // montants
  boite(1.4, 0.35, 0.6, 0, 1.0, -0.6, interieur) // sièges en cuir vus par la vitre
  if (bandes) for (const x of [-0.19, 0.19]) { // bandes de course
    boite(0.24, 0.025, 1.58, x, 0.935, 1.6, blanc, 0.1)
    boite(0.24, 0.025, 0.9, x, 1.455, -0.46, blanc)
    boite(0.24, 0.025, 0.75, x, 1.035, -1.95, blanc)
  }
  // Avant : calandre, 4 phares ronds, pare-chocs chromé
  boite(1.5, 0.26, 0.06, 0, 0.6, 2.5, noir)
  for (const x of [-0.78, -0.52, 0.52, 0.78]) {
    const ph = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.05, 18).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#fff6dc', emissive: '#fff1c8', emissiveIntensity: 0.9 }))
    ph.position.set(x, 0.62, 2.53); g.add(ph)
  }
  boite(2.06, 0.13, 0.14, 0, 0.42, 2.56, chrome)
  // Arrière : panneau noir, 4 feux ronds cerclés de chrome, emblème, pare-chocs et butoirs, deux sorties d'échappement
  boite(1.78, 0.34, 0.05, 0, 0.66, -2.53, noir)
  const feuRouge = new THREE.MeshStandardMaterial({ color: '#6a0006', emissive: '#a00008', emissiveIntensity: 0.8, roughness: 0.3 }) // rouge sombre : reste rouge (pas rose) quand il s'allume au freinage
  g.userData.feuxStop = [feuRouge]
  for (const x of [-0.74, -0.4, 0.4, 0.74]) {
    const f = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.05, 20).rotateX(Math.PI / 2), feuRouge); f.position.set(x, 0.66, -2.56); g.add(f)
    const anneau = new THREE.Mesh(new THREE.TorusGeometry(0.135, 0.02, 6, 20), chrome); anneau.position.set(x, 0.66, -2.575); g.add(anneau)
  }
  const embleme = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.03, 14).rotateX(Math.PI / 2), chrome); embleme.position.set(0, 0.66, -2.565); g.add(embleme)
  boite(2.06, 0.12, 0.14, 0, 0.42, -2.6, chrome)
  for (const x of [-0.55, 0.55]) boite(0.08, 0.3, 0.1, x, 0.36, -2.68, chrome) // butoirs
  for (const x of [-0.42, 0.42]) { const e = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.06, 0.34, 12).rotateX(Math.PI / 2), chrome); e.position.set(x, 0.24, -2.62); g.add(e) }
  for (const x of [-0.99, 0.99]) { boite(0.03, 0.04, 4.2, x, 0.56, 0, chrome); boite(0.08, 0.09, 0.18, x * 1.02, 0.98, 0.72, chrome) } // jonc latéral, rétros
  const antenne = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.9), chrome); antenne.position.set(0.82, 1.35, -1.9); g.add(antenne)
  // Roues larges, jantes chromées à bâtons
  g.userData.avant = []
  const pneu = new THREE.CylinderGeometry(0.36, 0.36, 0.3, 26).rotateZ(Math.PI / 2), jante = new THREE.CylinderGeometry(0.23, 0.23, 0.31, 18).rotateZ(Math.PI / 2)
  const baton = new THREE.BoxGeometry(0.32, 0.05, 0.05)
  for (const rz of [1.45, -1.42]) for (const rx of [-0.88, 0.88]) {
    const roue = new THREE.Group(); roue.position.set(rx, 0.36, rz)
    roue.add(new THREE.Mesh(pneu, noir), new THREE.Mesh(jante, chrome))
    for (let k = 0; k < 3; k++) { const b = new THREE.Mesh(baton, noir); b.rotation.x = (k * Math.PI) / 3; b.position.x = Math.sign(rx) * 0.16; roue.add(b) }
    g.add(roue); if (rz > 0) g.userData.avant.push(roue)
  }
  const ombre = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 4.9), new THREE.MeshBasicMaterial({ color: '#000', transparent: true, opacity: 0.25 }))
  ombre.rotation.x = -Math.PI / 2; ombre.position.y = 0.03; g.add(ombre)
  scene.add(g)
  return g
}

/** Taxi orange : enseigne TAXI sur le toit, feux de détresse qui clignotent à l'arrêt, client qui fait signe. */
function modeleTaxi() {
  const g = voiture3d('#f28c00')
  const cv = document.createElement('canvas'); cv.width = 128; cv.height = 48
  const c = cv.getContext('2d'); c.fillStyle = '#fff8d0'; c.fillRect(0, 0, 128, 48); c.fillStyle = '#111'; c.font = 'bold 34px Arial'; c.textAlign = 'center'; c.fillText('TAXI', 64, 37)
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace
  const enseigne = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.32, 0.35), new THREE.MeshBasicMaterial({ map: t }))
  enseigne.position.set(0, 1.76, -0.5); enseigne.rotation.y = Math.PI / 2; g.add(enseigne)
  const damier = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.12, 2.6), new THREE.MeshLambertMaterial({ color: '#111' })); damier.position.set(0, 0.95, -0.2); g.add(damier)
  g.userData.detresse = []
  for (const [x, z] of [[-0.85, 2.13], [0.85, 2.13], [-0.85, -2.18], [0.85, -2.18]]) {
    const l = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.12, 0.08), new THREE.MeshBasicMaterial({ color: '#ffb000' }))
    l.position.set(x, 0.62, z); g.add(l); g.userData.detresse.push(l)
  }
  // Client au bord de la route (visible quand le taxi s'arrête), bras levé
  const client = new THREE.Group(), m = (c2) => new THREE.MeshLambertMaterial({ color: c2 })
  const corps = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.3, 1.1, 8), m('#7a3fd0')); corps.position.y = 1.0
  const tete = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), m('#4a2e1e')); tete.position.y = 1.75
  const bras = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.6, 0.1), m('#4a2e1e')); bras.position.set(0.32, 1.85, 0)
  client.add(corps, tete, bras); client.position.set(2.2, 0, 1.0); client.visible = false
  g.add(client); g.userData.client = client
  return g
}

/** Le chauffard : voiture jaune vif avec un ⚠ rouge au-dessus, visible de loin. */
function modeleChauffard(couleur = '#ffd400') {
  const g = voiture3d(couleur)
  const cv = document.createElement('canvas'); cv.width = cv.height = 64
  const c = cv.getContext('2d')
  c.fillStyle = '#e0101a'; c.beginPath(); c.moveTo(32, 2); c.lineTo(62, 58); c.lineTo(2, 58); c.closePath(); c.fill()
  c.fillStyle = '#fff'; c.font = 'bold 40px Arial'; c.textAlign = 'center'; c.fillText('!', 32, 52)
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace
  const alerte = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false }))
  alerte.scale.set(3.4, 3.4, 1); alerte.position.y = 4.4
  g.add(alerte)
  return g
}

/** Modèle 3D selon la catégorie du permis. Tous exposent userData.avant (roues qui braquent) et userData.feuxStop. */
/* ---------- Vue intérieure (ceinture attachée) : poste de conduite, place passager, ceinture ----------
   Repère : l'œil du conducteur, avant = +z. La cabine est centrée en x = -oeil[0]. Pas de moto : on y met un casque. */
const POSTE = { B: { oeil: [0.36, 1.12, -0.42], larg: 1.5, capot: 1.6 }, C: { oeil: [0.55, 2.05, 2.75], larg: 2.2, capot: 0.5 }, D: { oeil: [0.7, 2.35, 4.4], larg: 2.4, capot: 0 } }
function habitacle3d(cat, couleur) {
  const { oeil, larg: W, capot } = POSTE[cat], d = oeil[0], s = Math.sign(d) // s : côté de la portière du conducteur
  const g = new THREE.Group(); g.position.set(...oeil); g.visible = false
  const m = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.7, ...o })
  const plastique = m('#2b2724'), cuir = m('#6b3a22', { roughness: 0.55 }), plafond = m('#d9d0c1'), chrome = m('#d6d8dc', { metalness: 0.8, roughness: 0.2 })
  const boite = (sx, sy, sz, x, y, z, mat, rx = 0, rz = 0, parent = g) => { const b = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), mat); b.position.set(x, y, z); b.rotation.set(rx, 0, rz); parent.add(b); return b }
  boite(W, 0.22, 0.5, -d, -0.37, 1.02, plastique) // tableau de bord
  boite(W - 0.1, 0.02, 0.46, -d, -0.255, 1.02, m('#3a3430')) // dessus du tableau de bord
  if (capot) boite(W, 0.05, capot, -d, -0.42, 1.27 + capot / 2, m(couleur, { roughness: 0.35, metalness: 0.15 })) // capot vu par le pare-brise
  boite(W, 0.04, 1.7, -d, 0.27, -0.25, plafond) // plafond
  for (const k of [-1, 1]) {
    boite(0.07, 0.66, 0.08, -d + k * (W / 2 - 0.04), -0.02, 0.62, plastique, -0.6) // montants du pare-brise
    boite(0.06, 0.42, 1.9, -d + k * W / 2, -0.5, -0.1, cuir) // portières
    boite(0.1, 0.03, 1.9, -d + k * (W / 2 - 0.04), -0.29, -0.1, plastique) // rebord des vitres
  }
  boite(0.24, 0.07, 0.025, -d, 0.17, 0.5, plastique) // rétroviseur intérieur…
  boite(0.21, 0.05, 0.004, -d, 0.17, 0.486, m('#a9bccb', { metalness: 0.9, roughness: 0.08 })) // …et son miroir
  // Compteur : cadran lumineux, aiguille qui suit la vitesse
  const compteur = new THREE.Group(); compteur.position.set(0, -0.19, 0.9); g.add(compteur)
  const cadran = new THREE.Mesh(new THREE.CircleGeometry(0.065, 28), m('#151311', { emissive: '#ff8a3d', emissiveIntensity: 0.04 })); cadran.rotation.y = Math.PI; compteur.add(cadran)
  const anneau = new THREE.Mesh(new THREE.RingGeometry(0.058, 0.066, 28), m('#f3e7d8', { emissive: '#ffb070', emissiveIntensity: 0.25 })); anneau.rotation.y = Math.PI; anneau.position.z = -0.002; compteur.add(anneau)
  const aiguille = new THREE.Mesh(new THREE.BoxGeometry(0.005, 0.055, 0.003).translate(0, 0.026, 0), m('#ff4d1a', { emissive: '#ff4d1a', emissiveIntensity: 1 })); aiguille.position.z = -0.004; compteur.add(aiguille)
  boite(0.36, 0.03, 0.14, 0, -0.11, 0.88, plastique) // visière au-dessus du compteur
  // Volant : il tourne avec tes mains (userData.volant)
  const volant = new THREE.Group(); volant.position.set(0, -0.4, 0.68); volant.rotation.x = 0.35; g.add(volant)
  const roueVolant = new THREE.Group(); volant.add(roueVolant)
  roueVolant.add(new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.02, 10, 40), m('#1b1918', { roughness: 0.5 })))
  for (const a of [Math.PI / 2, -Math.PI / 6, Math.PI + Math.PI / 6]) { const b = boite(0.17, 0.03, 0.02, Math.cos(a) * 0.09, Math.sin(a) * 0.09, 0, plastique, 0, a, roueVolant) }
  roueVolant.add(Object.assign(new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.03, 20).rotateX(Math.PI / 2), chrome)))
  // Levier de vitesse, place passager, ceinture du conducteur
  boite(0.03, 0.16, 0.03, -d, -0.5, 0.55, chrome); boite(0.06, 0.06, 0.06, -d, -0.41, 0.55, plastique)
  boite(0.52, 0.12, 0.5, -2 * d, -0.62, 0.05, cuir); boite(0.52, 0.66, 0.12, -2 * d, -0.25, -0.25, cuir); boite(0.26, 0.17, 0.1, -2 * d, 0.2, -0.27, cuir)
  const ceinture = new THREE.Group(); g.add(ceinture)
  boite(0.055, 0.42, 0.008, s * 0.12, -0.24, 0.24, m('#26221f'), 0, s * 0.95, ceinture) // sangle de l'épaule vers la hanche
  boite(0.05, 0.035, 0.012, -s * 0.06, -0.33, 0.25, chrome, 0, s * 0.95, ceinture) // boucle
  g.userData = { volant: roueVolant, aiguille, ceinture }
  return g
}

/** Pendant le rendu de la vue d'un joueur en vue intérieure : on cache la carrosserie et on montre l'habitacle (pas les phares). */
function vueDedans(j, dedans) {
  if (!j.habitacle || j.regard !== 'interieur') return
  for (const o of j.modele.children) {
    if (o.isLight) continue
    if (o === j.habitacle) o.visible = dedans
    else if (dedans) { o.userData.vu = o.visible; o.visible = false } else o.visible = o.userData.vu ?? true
  }
}

function vehicule3d(cat, couleur) {
  if (cat === 'B') return voitureClassique(couleur)
  const g = new THREE.Group()
  const mat = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.45, metalness: 0.1, ...o })
  const peinture = mat(couleur), noir = mat('#141416', { roughness: 0.8 }), vitre = mat('#16202c', { metalness: 0.4, roughness: 0.1 }), chrome = mat('#c9ccd2', { metalness: 0.6, roughness: 0.3 })
  const lumiere = (c) => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.8 })
  const boite = (parent, sx, sy, sz, x, y, z, m) => { const b = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), m); b.position.set(x, y, z); parent.add(b); return b }
  const roue = (parent, r, l, x, y, z) => {
    const w = new THREE.Group(); w.position.set(x, y, z)
    w.add(new THREE.Mesh(new THREE.CylinderGeometry(r, r, l, 20).rotateZ(Math.PI / 2), noir), new THREE.Mesh(new THREE.CylinderGeometry(r * 0.6, r * 0.6, l + 0.02, 10).rotateZ(Math.PI / 2), chrome))
    parent.add(w); return w
  }
  g.userData.avant = []; g.userData.feuxStop = []
  // Pièce au profil latéral arrondi : points [z, y] du contour vu de côté, extrudée sur la largeur (bords biseautés).
  const profil = (parent, larg, pts, arrondi, m) => {
    const f = new THREE.Shape(pts.map(([z, y]) => new THREE.Vector2(z, y)))
    const geo = new THREE.ExtrudeGeometry(f, { depth: Math.max(0.01, larg - 2 * arrondi), bevelEnabled: arrondi > 0, bevelSize: arrondi, bevelThickness: arrondi, bevelSegments: 3, curveSegments: 4 })
    geo.rotateY(-Math.PI / 2); geo.translate(larg / 2 - arrondi, 0, 0) // la forme est dessinée en (z, y) : on la couche dans le bon sens
    const o = new THREE.Mesh(geo, m); o.castShadow = true; parent.add(o); return o
  }
  if (cat === 'A') { // moto sportive + pilote casqué ; le « corps » se penche dans les virages
    const corps = new THREE.Group(); g.add(corps); g.userData.corps = corps
    const ajoute = (geo, m, x, y, z, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); corps.add(o); return o }
    const tube = (r, l, m, x, y, z, rx = 0, rz = 0) => ajoute(new THREE.CylinderGeometry(r, r, l, 10), m, x, y, z, rx, 0, rz)
    const roueMoto = (z, larg) => { // pneu rond + jante à rayons + disque de frein
      const w = new THREE.Group(); w.position.set(0, 0.33, z); corps.add(w)
      w.add(new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.075 + larg, 12, 28).rotateY(Math.PI / 2), noir))
      w.add(new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.06, 20).rotateZ(Math.PI / 2), mat('#2b2b30', { metalness: 0.7, roughness: 0.3 })))
      for (let k = 0; k < 5; k++) { const r = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.4, 0.04), chrome); r.rotation.x = (k * Math.PI) / 5; w.add(r) }
      w.add(new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.1, 16).rotateZ(Math.PI / 2), mat('#9aa0a8', { metalness: 0.8, roughness: 0.25 })))
      return w
    }
    g.userData.avant.push(roueMoto(0.78, 0)); roueMoto(-0.72, 0.02)
    // Fourche inclinée, bras oscillant, moteur
    for (const x of [-0.1, 0.1]) tube(0.03, 0.75, chrome, x, 0.66, 0.68, -0.35)
    for (const x of [-0.12, 0.12]) tube(0.03, 0.62, noir, x, 0.4, -0.42, Math.PI / 2 - 0.12)
    ajoute(new THREE.BoxGeometry(0.34, 0.32, 0.46), mat('#3a3d44', { metalness: 0.6, roughness: 0.35 }), 0, 0.5, 0.08)
    // Carénage avant + bulle, réservoir galbé, selle, coque arrière
    const carene = ajoute(new THREE.SphereGeometry(0.3, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2).scale(0.85, 1.2, 1.5), peinture, 0, 0.72, 0.5, Math.PI / 2 + 0.25)
    carene.scale.set(1, 1, 1)
    ajoute(new THREE.SphereGeometry(0.2, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2.6).scale(1, 1.3, 0.5), mat('#9fc6e8', { transparent: true, opacity: 0.55, metalness: 0.3, roughness: 0.05 }), 0, 1.06, 0.6, -0.5)
    for (const x of [-0.19, 0.19]) ajoute(new THREE.BoxGeometry(0.03, 0.34, 0.7), peinture, x, 0.6, 0.18, 0.15) // flancs
    ajoute(new THREE.SphereGeometry(0.22, 16, 12).scale(0.95, 0.75, 1.5), peinture, 0, 0.9, 0.12)
    ajoute(new THREE.BoxGeometry(0.26, 0.08, 0.5), mat('#1b1b1f', { roughness: 0.9 }), 0, 0.88, -0.3, -0.12)
    ajoute(new THREE.ConeGeometry(0.15, 0.55, 10).rotateX(-Math.PI / 2), peinture, 0, 0.92, -0.62, -0.15)
    ajoute(new THREE.BoxGeometry(0.26, 0.04, 0.38), noir, 0, 0.62, -0.72, 0.3) // garde-boue arrière
    ajoute(new THREE.TorusGeometry(0.3, 0.025, 6, 16, Math.PI * 0.55).rotateY(Math.PI / 2), peinture, 0, 0.33, 0.78, -Math.PI * 0.05) // garde-boue avant
    // Échappement chromé, guidon bracelets, rétroviseurs
    tube(0.05, 0.6, chrome, 0.17, 0.48, -0.45, Math.PI / 2 - 0.25)
    tube(0.055, 0.04, mat('#111'), 0.17, 0.55, -0.75, Math.PI / 2 - 0.25)
    tube(0.022, 0.62, noir, 0, 0.98, 0.5, 0, Math.PI / 2)
    for (const x of [-0.26, 0.26]) { tube(0.01, 0.18, noir, x, 1.06, 0.55); ajoute(new THREE.BoxGeometry(0.1, 0.05, 0.02), noir, x, 1.16, 0.56) }
    // Phare double et feu stop LED
    for (const x of [-0.07, 0.07]) ajoute(new THREE.SphereGeometry(0.05, 10, 8), lumiere('#fff6d8'), x, 0.88, 0.86)
    const stop = boite(corps, 0.18, 0.05, 0.04, 0, 0.97, -0.88, lumiere('#e0101a')); g.userData.feuxStop.push(stop.material)
    boite(corps, 0.12, 0.08, 0.02, 0, 0.66, -0.9, mat('#f2f2f2')) // plaque
    // Pilote penché vers l'avant : veste, pantalon, gants, bottes, casque intégral
    const veste = mat('#20242c', { roughness: 0.7 }), bleu = mat('#1c2a44', { roughness: 0.8 }), gant = mat('#101010', { roughness: 0.6 })
    ajoute(new THREE.CapsuleGeometry(0.17, 0.42, 4, 10), veste, 0, 1.2, -0.12, 0.75) // buste
    ajoute(new THREE.BoxGeometry(0.36, 0.06, 0.26), mat(couleur), 0, 1.33, -0.05, 0.75) // bande couleur sur la veste
    for (const x of [-0.13, 0.13]) {
      ajoute(new THREE.CapsuleGeometry(0.075, 0.38, 4, 8), bleu, x, 0.98, -0.12, 1.25) // cuisse
      ajoute(new THREE.CapsuleGeometry(0.065, 0.36, 4, 8), bleu, x * 1.25, 0.74, 0.02, -0.5) // tibia
      ajoute(new THREE.BoxGeometry(0.1, 0.1, 0.22), gant, x * 1.3, 0.54, 0.08) // botte
      ajoute(new THREE.CapsuleGeometry(0.055, 0.36, 4, 8), veste, x * 1.75, 1.18, 0.26, 1.0, 0, -x * 0.6) // bras
      ajoute(new THREE.SphereGeometry(0.055, 8, 6), gant, x * 1.95, 1.0, 0.48) // gant
    }
    const casque = ajoute(new THREE.SphereGeometry(0.17, 18, 14).scale(1, 1, 1.12), mat('#e0101a', { metalness: 0.35, roughness: 0.25 }), 0, 1.5, 0.15)
    ajoute(new THREE.SphereGeometry(0.172, 16, 8, -0.95, 1.9, 1.05, 0.62).scale(1, 1, 1.12), vitre, 0, 1.5, 0.15)
    ajoute(new THREE.BoxGeometry(0.02, 0.05, 0.36), mat('#ffffff'), 0, 1.67, 0.12) // liseré blanc
    casque.castShadow = true
    } else if (cat === 'C') { // camion porteur : cabine arrondie, calandre, réservoirs, caisse bâchée, roues jumelées
    boite(g, 2.2, 0.35, 8.3, 0, 0.75, -0.1, noir) // châssis
    profil(g, 2.36, [[4.1, 0.75], [4.15, 2.2], [3.9, 3.35], [2.25, 3.45], [2.25, 0.75]], 0.22, peinture) // cabine
    profil(g, 2.38, [[4.33, 2.3], [4.12, 3.2], [3.85, 3.25], [4.05, 2.3]], 0.05, vitre) // pare-brise incliné
    for (const x of [-1.19, 1.19]) boite(g, 0.03, 0.75, 1.0, x, 2.75, 3.3, vitre) // vitres latérales
    boite(g, 2.3, 0.18, 1.7, 0, 3.55, 3.2, peinture) // casquette pare-soleil
    profil(g, 2.2, [[3.4, 3.45], [2.3, 3.45], [2.3, 4.2], [2.6, 4.2]], 0.15, mat('#d9dde2')) // déflecteur de toit
    boite(g, 1.5, 0.95, 0.06, 0, 1.55, 4.36, chrome) // calandre
    for (let k = 0; k < 5; k++) boite(g, 1.4, 0.05, 0.03, 0, 1.18 + k * 0.18, 4.4, noir)
    boite(g, 2.4, 0.3, 0.25, 0, 0.75, 4.32, mat('#2a2d33')) // pare-chocs
    for (const x of [-0.85, 0.85]) boite(g, 0.42, 0.2, 0.05, x, 1.0, 4.4, lumiere('#fff6d8')) // phares
    for (const x of [-1, 1]) { boite(g, 0.05, 0.08, 0.55, x * 1.3, 2.9, 3.9, noir); boite(g, 0.06, 0.5, 0.18, x * 1.55, 2.75, 4.1, noir) } // rétroviseurs sur bras
    for (const x of [-1.0, 1.0]) { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 1.2, 16).rotateX(Math.PI / 2), chrome); r.position.set(x, 0.85, 1.4); g.add(r) } // réservoirs
    profil(g, 2.5, [[1.95, 1.0], [1.95, 4.05], [-4.15, 4.05], [-4.15, 1.0]], 0.12, mat('#eae6dc', { roughness: 0.8 })) // caisse bâchée
    for (let z = 1.6; z > -4.2; z -= 1.15) for (const x of [-1.27, 1.27]) boite(g, 0.03, 2.9, 0.06, x, 2.55, z, mat('#c9c3b5')) // nervures
    for (const x of [-1.27, 1.27]) boite(g, 0.03, 0.3, 6.0, x, 1.25, -1.1, peinture) // bande de couleur
    boite(g, 0.04, 2.8, 0.03, 0, 2.55, -4.29, mat('#9b968a')) // séparation des portes arrière
    for (const x of [-0.9, 0.9]) { const st = boite(g, 0.32, 0.18, 0.06, x, 0.95, -4.3, lumiere('#e0101a')); g.userData.feuxStop.push(st.material); boite(g, 0.5, 0.5, 0.03, x, 0.55, -3.85, noir) } // feux + bavettes
    for (const [z, jumelle] of [[3.0, false], [-2.25, true], [-3.35, true]]) for (const x of [-1, 1]) {
      const w = roue(g, 0.52, jumelle ? 0.55 : 0.34, x * (jumelle ? 0.98 : 1.05), 0.52, z); if (!jumelle) g.userData.avant.push(w)
      profil(g, 0.2, [[z + 0.7, 0.9], [z + 0.6, 1.15], [z - 0.6, 1.15], [z - 0.7, 0.9]], 0.02, noir).position.x = x * 1.1 // garde-boue
    }
  } else { // D : autobus urbain, profil arrondi, bandeau de vitres avec montants, portes vitrées, girouette lumineuse
    profil(g, 2.5, [[5.4, 0.45], [5.45, 2.4], [5.2, 3.2], [-5.25, 3.2], [-5.4, 3.0], [-5.4, 0.45]], 0.3, peinture) // caisse
    boite(g, 2.54, 0.4, 10.6, 0, 0.6, 0, mat('#2a2d33')) // jupe basse
    profil(g, 2.52, [[5.8, 1.35], [5.78, 2.42], [5.54, 3.05], [5.3, 3.05], [5.3, 1.35]], 0.05, vitre) // grand pare-brise
    boite(g, 1.6, 0.24, 0.05, 0, 2.86, 5.68, lumiere('#ffb020')) // girouette (destination)
    for (const x of [-1.27, 1.27]) {
      boite(g, 0.03, 1.0, 9.4, x, 2.35, -0.45, vitre) // bandeau de vitres
      for (let z = 4.2; z > -5; z -= 1.35) boite(g, 0.04, 1.0, 0.1, x * 1.005, 2.35, z, peinture) // montants
      boite(g, 0.03, 0.12, 10.4, x, 1.55, 0, mat('#f4f4f4')) // filet blanc
    }
    for (const z of [4.35, 0.2]) { boite(g, 0.05, 2.3, 1.15, 1.27, 1.65, z, vitre); boite(g, 0.06, 2.3, 0.05, 1.28, 1.65, z, chrome) } // portes doubles
    profil(g, 1.6, [[1.4, 3.2], [1.3, 3.55], [-1.6, 3.55], [-1.7, 3.2]], 0.1, mat('#d9dde2')) // clim sur le toit
    for (const x of [-0.85, 0.85]) { boite(g, 0.4, 0.18, 0.05, x, 0.95, 5.73, lumiere('#fff6d8')); const st = boite(g, 0.3, 0.4, 0.06, x, 1.3, -5.72, lumiere('#e0101a')); g.userData.feuxStop.push(st.material) }
    boite(g, 1.4, 0.7, 0.04, 0, 2.5, -5.71, vitre) // lunette arrière
    for (const x of [-1, 1]) { boite(g, 0.05, 0.06, 0.6, x * 1.25, 3.0, 5.7, noir); boite(g, 0.05, 0.45, 0.16, x * 1.25, 2.7, 6.05, noir) } // rétroviseurs « antennes »
    for (const z of [3.7, -3.2]) for (const x of [-1, 1]) {
      const w = roue(g, 0.55, 0.36, x * 1.08, 0.55, z); if (z > 0) g.userData.avant.push(w)
      boite(g, 0.05, 0.9, 1.4, x * 1.265, 0.75, z, noir) // passage de roue
    }
  }
  const ombre = new THREE.Mesh(new THREE.PlaneGeometry(cat === 'A' ? 0.9 : 2.6, cat === 'A' ? 2.2 : cat === 'C' ? 8.8 : 10.8), new THREE.MeshBasicMaterial({ color: '#000', transparent: true, opacity: 0.3 }))
  ombre.rotation.x = -Math.PI / 2; ombre.position.y = 0.03; g.add(ombre)
  scene.add(g)
  return g
}
const CAMERAS = { A: [5.5, 2.4], B: [7.2, 2.3], C: [19, 8], D: [20, 8] } // distance, hauteur de la caméra poursuite

/* ---------- Joueurs ---------- */
const fmt = (t) => (t == null ? '--:--.--' : `${Math.floor(t / 60)}:${(t % 60).toFixed(2).padStart(5, '0')}`)
const TOUCHES = {
  solo: { ceinture: ['KeyB'], regul: ['KeyV'], regulMoins: ['Minus', 'NumpadSubtract'], regulPlus: ['Equal', 'NumpadAdd'], gauche: ['KeyA', 'ArrowLeft'], droite: ['KeyD', 'ArrowRight'], gaz: ['KeyW', 'ArrowUp'], frein: ['KeyS', 'ArrowDown'],
    freinMain: ['Space'], nitro: ['ShiftLeft', 'ShiftRight'], rapport: ['KeyG'] },
  // e.code = position physique : KeyW/KeyA = Z/Q sur un clavier AZERTY.
  j1: { ceinture: ['KeyB'], regul: ['KeyV'], regulMoins: ['Minus'], regulPlus: ['Equal'], gauche: ['KeyA'], droite: ['KeyD'], gaz: ['KeyW'], frein: ['KeyS'], freinMain: ['Space'], nitro: ['ShiftLeft'], rapport: ['KeyG'] },
  j2: { ceinture: ['Numpad0'], regul: ['ControlRight'], regulMoins: ['NumpadSubtract'], regulPlus: ['NumpadAdd'], gauche: ['ArrowLeft'], droite: ['ArrowRight'], gaz: ['ArrowUp'], frein: ['ArrowDown'], freinMain: ['Enter'], nitro: ['ShiftRight'], rapport: ['Backspace'] },
}
const appuyees = new Set()

const VOLANT_SVG = `<svg class="volant" viewBox="-100 -100 200 200" aria-hidden="true">
  <circle r="84" fill="none" stroke="#1b1b1f" stroke-width="20"/><circle r="84" fill="none" stroke="#3a3a42" stroke-width="5"/>
  <path d="M-76 6 L-26 6 M26 6 L76 6 M0 30 L0 78" stroke="#1b1b1f" stroke-width="18" stroke-linecap="round"/>
  <circle r="30" fill="#2a2a30" stroke="#111" stroke-width="3"/><circle r="11" fill="#ff4a1c"/>
  <rect x="-7" y="-104" width="14" height="22" rx="3" fill="#ffd84a"/></svg>`

function creerHud(gauche, largeur, couleur, deux) {
  const el = document.createElement('div')
  el.className = 'hud ombre'
  el.style.left = `${gauche * 100}%`
  el.style.width = `${largeur * 100}%`
  el.innerHTML = `<div class="progres-examen"><span class="etiquette"></span><div class="barre-fond"><div class="barre-plein"></div></div></div><div class="tour"></div><div class="score"></div>${deux ? `<div class="place" style="color:${couleur}"></div>` : ''}
    <div class="alerte"></div><div class="conseil"></div>${VOLANT_SVG}
    <button type="button" class="ceinture" aria-pressed="false"></button>
    <button type="button" class="frein-btn" aria-label="Freiner (maintenir appuyé)">🛑<br>FREIN</button>
    <div class="regul" role="group" aria-label="Régulateur de vitesse">
      <button type="button" class="moins" aria-label="Baisser la vitesse du régulateur">−</button>
      <button type="button" class="bascule" aria-pressed="false">⏱ Régulateur<br><b>50 km/h</b><br><small>OFF</small></button>
      <button type="button" class="plus" aria-label="Monter la vitesse du régulateur">+</button>
    </div>
    <div class="cligno" aria-hidden="true"></div>
    <div class="vitesse"><span class="panneau-limite"></span><span class="rapport"></span><span class="kmh"></span></div>
    <div class="nitro"><div class="plein" style="background:#3fa9f5"></div></div>
    <div class="barres">${[['VOLANT', '#ffa500'], ['GAZ', '#2ecc71'], ['FREIN', '#e74c3c']].map(([n, c]) =>
      `<div class="barre"><div class="fond"><div class="plein" style="background:${c}"></div></div>${n}</div>`).join('')}</div>`
  $('#huds').append(el)
  const q = (s) => el.querySelector(s)
  const [bv, bg, bf] = el.querySelectorAll('.barre .plein')
  return { tour: q('.tour'), score: q('.score'), place: q('.place'), alerte: q('.alerte'), rapport: q('.rapport'), kmh: q('.kmh'),
    volantSvg: q('.volant'), regul: q('.regul'), regulTexte: q('.regul .bascule'), freinBouton: q('.frein-btn'), ceinture: q('.ceinture'),
    progresTexte: q('.progres-examen .etiquette'), progresBarre: q('.progres-examen .barre-plein'), conseil: q('.conseil'), limite: q('.panneau-limite'),
    nitro: q('.nitro .plein'), volant: bv, gaz: bg, frein: bf, cligno: q('.cligno') }
}

// ?depart=0.5 : départ à mi-tour (sert aux tests, pour aller voir un endroit précis du circuit)
const iDepart = Math.floor(((Number(new URLSearchParams(location.search).get('depart')) || 0) % 1) * piste.n)
function creerJoueur(num, couleur, decalage, touches, vue, deux) {
  const j = {
    num, touches, vue, prefixe: deux ? `J${num + 1}  ` : '',
    v: nouvelleVoiture(P[iDepart][0] + N[iDepart][0] * decalage, P[iDepart][1] + N[iDepart][1] * decalage,
      Math.atan2(P[(iDepart + 1) % piste.n][0] - P[iDepart][0], P[(iDepart + 1) % piste.n][1] - P[iDepart][1])),
    tours: new CompteTours(piste.n), indice: 0, score: 0, combo: 0,
    debutTour: performance.now(), meilleur: null, dernier: null,
    moniteur: autoEcole ? new Moniteur(parcours, piste.n, niveau.tolerance, veh) : null, messageJusqua: 0, dernierObstacle: null,
    // Plusieurs voitures à contresens, qui arrivent les unes après les autres
    chauffards: Array.from({ length: reglages.chauffard ? reglages.nbChauffards : 0 }, (_, k) => {
      const ia = new Chauffard(piste, reglages.chauffard)
      ia.attente = 4 + k * 3.5
      return { ia, modele: modeleChauffard(['#ffd400', '#ff6ad5', '#3fe0ff', '#9dff3f', '#ffffff'][k % 5]) }
    }),
    // Taxis devant toi, qui s'arrêtent net pour prendre des clients
    taxis: Array.from({ length: reglages.nbTaxis }, (_, k) => {
      const ia = new Taxi(piste)
      ia.attente = 2 + k * 6
      ia.arrets = (parcours?.panneaux ?? []).filter((p) => p.type === 'feu' || p.type === 'peage').map((p) => ({ i: p.i, decalage: p.decalage, peage: p.type === 'peage' }))
      return { ia, modele: modeleTaxi() }
    }),
    // Ambulance et moto qui arrivent de derrière (auto-école)
    depasseurs: (autoEcole ? parcours.depasseurs ?? [] : []).map((d) => ({ ia: new Depasseur(piste, d.type, d.declenche), modele: d.type === 'ambulance' ? modeleAmbulance() : vehicule3d('A', '#2b2b2b') })),
    // Journal de l'examen : trajet (pour le revoir), fautes avec leur position, vitesses, temps de réaction aux feux
    trace: [], fautesVues: 0, fautesPos: [], sommeKmh: 0, tempsRoule: 0, reactions: [], reaction: null, tTrace: 0, tCligno: 0, etaitTropPres: false,
    retro: new THREE.PerspectiveCamera(55, 3.3, 0.5, 400),
    regulActif: false, regulCible: 50, freinBouton: false, contreDecor: false, ceinture: false, surDos: false, secousse: 0, // régulateur : vitesse choisie par le joueur
    modele: vehicule3d(categorie, categorie === 'B' && num === 0 ? '#1d5a3a' : couleur), cam: new THREE.PerspectiveCamera(55, 1, 0.1, 1000),
    hud: creerHud(vue[0], vue[1], couleur, deux),
  }
  j.regard = 'poursuite' // poursuite | cockpit (touche C) | interieur (2,5 s quand on attache la ceinture)
  if (POSTE[categorie]) { j.habitacle = habitacle3d(categorie, categorie === 'B' && num === 0 ? '#1d5a3a' : couleur); j.modele.add(j.habitacle) }
  if (meteo.nuit) { ajouterPhares(j.modele); for (const ch of [...j.chauffards, ...j.taxis, ...j.depasseurs]) ajouterPhares(ch.modele) }
  for (const d of j.depasseurs) d.modele.visible = false
  // Bouton FREIN à l'écran : on appuie (souris ou doigt) tant qu'on veut freiner.
  const fb = j.hud.freinBouton
  fb.onpointerdown = (e) => { j.freinBouton = true; fb.setPointerCapture(e.pointerId) }
  fb.onpointerup = fb.onpointercancel = () => { j.freinBouton = false }
  basculerCeinture(j, false)
  j.hud.ceinture.onclick = (e) => { basculerCeinture(j); e.currentTarget.blur() }
  const clic = (sel, f) => { j.hud.regul.querySelector(sel).onclick = (e) => { f(); e.currentTarget.blur() } }
  clic('.bascule', () => basculerRegulateur(j))
  clic('.moins', () => reglerRegulateur(j, -5))
  clic('.plus', () => reglerRegulateur(j, +5))
  return j
}

/** Régulateur : tu choisis la vitesse (− / +), il la garde. Freiner le coupe. */
const basculerRegulateur = (j) => { j.regulActif = !j.regulActif }
/** Équipement vérifié par la police : ceinture (voiture, camion, bus) ou casque (moto). */
const EQUIP = {
  ceinture: { on: '🔒 Ceinture<br><small>attachée</small>', off: '🔓 Ceinture<br><small>non attachée</small>', nom: 'ceinture', sans: 'SANS CEINTURE', mettre: 'Attachez-la' },
  casque: { on: '🪖 Casque<br><small>mis</small>', off: '⛑️ Casque<br><small>pas mis</small>', nom: 'casque', sans: 'SANS CASQUE', mettre: 'Mettez-le' },
}
const equip = () => EQUIP[veh.equipement]
function basculerCeinture(j, valeur = !j.ceinture) {
  j.ceinture = valeur
  j.hud.ceinture.innerHTML = j.ceinture ? equip().on : equip().off
  j.hud.ceinture.classList.toggle('ok', j.ceinture)
  j.hud.ceinture.setAttribute('aria-pressed', j.ceinture)
  if (!j.habitacle) return
  if (j.ceinture && j.regard !== 'interieur') { j.regardAvant = j.regard; j.regard = 'interieur'; j.resteInterieur = 2.5 } // un court instant dans la voiture pour voir la ceinture
  else if (!j.ceinture && j.regard === 'interieur') j.regard = j.regardAvant
}
const reglerRegulateur = (j, d) => { j.regulCible = Math.max(10, Math.min(130, j.regulCible + d)) }

function clavier(j) {
  const a = (k) => j.touches[k].some((c) => appuyees.has(c))
  return { ...commandesVides(), volant: a('droite') - a('gauche'), gaz: +a('gaz'), frein: +a('frein'), freinMain: a('freinMain'), nitro: a('nitro') }
}

function replacer(j) {
  const [i] = piste.plusProche(j.v.x, j.v.z)
  const s = P[(i + 1) % piste.n]
  Object.assign(j.v, { x: P[i][0], z: P[i][1], cap: Math.atan2(s[0] - P[i][0], s[1] - P[i][1]), vx: 0, vz: 0 })
}

function changerRapport(j) {
  if (Math.abs(vLong(j.v)) < 4) j.v.rapport = j.v.rapport === 'D' ? 'R' : 'D' // seulement à l'arrêt
}

let autoEcole = true
let modeCreneau = false, creneau = null // créneau : se garer entre deux voitures

/* Progression : niveau le plus haut débloqué, gardé dans le navigateur. */
let categorie = 'B', veh = VEHICULES.B
const CATS = Object.keys(VEHICULES)
const rangCategorie = (permis, cat) => NIVEAUX.filter((nv) => permis.niveaux[cat]?.[nv.id]).length
// Niveau débloqué par catégorie (l'ancienne clé sans catégorie = permis B)
const CLE_PROGRES = 'mains-au-volant-niveau'
const cleProgres = (cat) => (cat === 'B' ? CLE_PROGRES : `${CLE_PROGRES}-${cat}`)
const niveauDebloque = (cat = categorie) => Math.min(NIVEAUX.length - 1, Number(localStorage.getItem(cleProgres(cat))) || 0)

/** Le véhicule n'est pas un simple rond : on teste l'avant, le milieu et l'arrière (sinon le capot entre dans les arbres et les gens). */
const LONGUEUR = { A: 2.2, B: 4.6, C: 8.8, D: 10.8 }
const TAILLE_IA = { voiture: [2.25, 0.95], ambulance: [2.7, 1.1], moto: [1.1, 0.45] } // demi-longueur, demi-largeur des autres véhicules
function collisionVehicule(liste, v) {
  const [ax, az] = avant(v), d = Math.max(0, LONGUEUR[categorie] / 2 - veh.rayon)
  for (const k of d ? [1, -1, 0] : [0]) { const c = collisionDecor(liste, v.x + ax * d * k, v.z + az * d * k, veh.rayon); if (c) return c }
  return null
}

function majJoueur(j, cv, dt) {
  const v = j.v, cl = clavier(j)
  // Le clavier reste utilisable en même temps que les mains.
  const c = { volant: cl.volant || cv.volant, gaz: Math.max(cl.gaz, cv.gaz), frein: Math.max(cl.frein, cv.frein),
    freinMain: cl.freinMain || cv.freinMain, nitro: (cl.nitro || cv.nitro) && !autoEcole }
  if (cv.rapport && Math.abs(vLong(v)) < 4) v.rapport = cv.rapport
  // Ceinture aux gestes : en auto-école le nitro est coupé, donc 3 doigts tendus gardés ½ s l'attachent.
  if (autoEcole && cv.nitro && !j.ceinture) { j.ceintureDepuis ??= performance.now(); if (performance.now() - j.ceintureDepuis > 500) basculerCeinture(j, true) }
  else j.ceintureDepuis = null

  const [i, dist] = piste.plusProche(v.x, v.z)
  const surPiste = dist < W + 1.6
  const kmhAvant = Math.abs(vLong(v) * 3.6)
  if (j.freinBouton) c.frein = 1
  // Reculer sans geste de rapport (le pouce vers le bas est dur à faire après un accrochage) :
  // arrêté, on garde le frein (mains ouvertes, ↓, bouton FREIN) → marche arrière, le frein fait reculer ;
  // le gaz (poing, ↑) repart en avant. Le créneau garde ses rapports à la main (G / pouces).
  if (!modeCreneau) {
    const lent = Math.abs(vLong(v)) < 0.5
    j.reculDepuis = lent && c.frein > 0.3 && !c.gaz && v.rapport === 'D' ? (j.reculDepuis ?? performance.now()) : null
    if (j.reculDepuis && performance.now() - j.reculDepuis > 700) { j.reculDepuis = null; v.rapport = 'R'; j.hud.alerte.textContent = '↩ Marche arrière : garde les mains ouvertes pour reculer, ✊ pour repartir'; j.messageJusqua = performance.now() + 2500 }
    if (v.rapport === 'R') {
      if (c.gaz > 0) { if (Math.abs(vLong(v)) < 4) v.rapport = 'D'; else { c.frein = 1; c.gaz = 0 } } // on freine d'abord si on recule vite
      else { c.gaz = c.frein; c.frein = 0 }
    }
  }

  // Régulateur : suit la limitation, se coupe dès qu'on freine.
  if (j.regulActif) {
    if (c.frein > 0.3) j.regulActif = false
    else {
      c.gaz = Math.max(c.gaz, Math.min(1, Math.max(0, (j.regulCible - kmhAvant) / 6)))
      if (kmhAvant > j.regulCible + 4) c.frein = Math.max(c.frein, 0.25)
    }
  }
  const texte = `⏱ Régulateur<br><b>${j.regulCible} km/h</b><br><small>${j.regulActif ? 'ON' : 'OFF'}</small>`
  if (j.hud.regulTexte.innerHTML !== texte) j.hud.regulTexte.innerHTML = texte
  j.hud.regul.classList.toggle('actif', j.regulActif)
  j.hud.regulTexte.setAttribute('aria-pressed', j.regulActif)

  // Contrôle de police : l'agent fait signe de s'arrêter, la voiture est arrêtée sur le bas-côté.
  // Sans ceinture : −3 points, et on ne repart qu'une fois la ceinture attachée.
  const police = j.moniteur && parcours.panneaux.find((p) => p.type === 'police')
  if (police) {
    const d = (police.i - i + piste.n) % piste.n
    if (d > piste.n / 2) { j.controle = null; j.controleFait = false } // police derrière nous : prochain contrôle au tour suivant
    if (!j.controle && !j.controleFait && d <= 15 && d > 2) { j.controle = { depuis: 0, amende: false }; sifflet() }
    let cibleAgent = null
    if (j.controle) {
      const ct = j.controle
      // Le policier fait signe : on freine pour s'arrêter à sa hauteur (≈ 3 points avant lui), puis on avance au pas si on est trop loin.
      const reste = Math.max(0, (d - 3) * ECART), vm = Math.abs(vLong(v))
      j.regulActif = false; c.gaz = 0
      const vCible = reste < 1 ? 0 : Math.min(8, Math.sqrt(2 * 2.5 * reste)) // vitesse qui baisse en douceur jusqu'à l'agent
      if (vm > vCible) c.frein = reste < 1 ? 1 : Math.min(1, (vm - vCible) / 3 + 0.2)
      else { c.frein = 0; c.gaz = 1 } // la voiture est bridée au niveau débutant : plein gaz = avancer doucement
      if (kmhAvant < 3 && reste <= 6) {
        cibleAgent = [v.x + N[i][0] * 1.9, v.z + N[i][1] * 1.9] // il vient à la portière
        if (!majAgent(dt, cibleAgent, false)) cibleAgent = 'en route'
        else ct.depuis += dt
        if (cibleAgent !== 'en route' && !j.ceinture && !ct.amende) {
          ct.amende = true
          j.moniteur.faute(`Contrôle de police : ${equip().nom} absent${veh.equipement === 'ceinture' ? 'e' : ''} !`, 3)
        }
        if (j.ceinture && ct.depuis > 2) { j.controle = null; j.controleFait = true } // ceinture OK : on repart
      }
      if (j.controle) {
        j.hud.alerte.textContent = kmhAvant >= 3 || reste > 6 ? '👮🏾 POLICE ! Arrêtez-vous à hauteur de l’agent !'
          : cibleAgent === 'en route' ? '👮🏾 L’agent s’approche de ta portière… reste arrêté·e.'
          : j.ceinture ? `👮🏾 Contrôle : ${equip().nom} OK, permis ${veh.lettre} en règle… Vous pouvez repartir.`
          : `👮🏾 Vous roulez ${equip().sans} : −3 points. ${equip().mettre} (bouton ou touche B) pour repartir.`
        j.messageJusqua = performance.now() + 300
      }
    }
    if (!cibleAgent) majAgent(dt, null, j.controle != null && d < 40) // retour à sa place ; bras levé si on arrive
  }

  // Ralentisseur : trop vite, ça secoue et ça freine.
  const dos = parcours.panneaux.some((p) => p.type === 'ralentisseur' && Math.abs(p.i - i) <= 1)
  if (dos && !j.surDos && kmhAvant > 30) { v.vx *= 0.6; v.vz *= 0.6; j.secousse = 0.4 }
  j.surDos = dos
  // Auto-école : voiture bridée selon le niveau, avec limiteur (au-dessus de 90 possible : le moniteur sanctionne).
  const bride = autoEcole ? (Math.abs(vLong(v) * 3.6) > niveau.limiteur ? 0 : niveau.puissance) : 1
  pas(v, c.volant, c.gaz * bride, c.frein, c.freinMain, c.nitro, surPiste, dt, meteo.pluie ? 0.55 : 1, veh)
  j.indice = i
  if (j.num === 0) { stats.km += (vitesse(v) * dt) / 1000; stats.minutes += dt / 60 } // sauvés à chaque examen et toutes les 10 s
  // Décor solide : arbres, maisons, poteaux. On rebondit dessus au lieu de passer au travers.
  const choc = collisionVehicule(solides, v)
  if (choc) {
    v.x += choc.nx * choc.enfoncement; v.z += choc.nz * choc.enfoncement
    const vn = v.vx * choc.nx + v.vz * choc.nz
    if (vn < 0) { v.vx -= 1.3 * vn * choc.nx; v.vz -= 1.3 * vn * choc.nz } // rebond amorti
    v.vx *= 0.5; v.vz *= 0.5
    if (!j.contreDecor) {
      j.secousse = 0.5; j.regulActif = false; sonChoc()
      if (modeCreneau) j.touchesCreneau = (j.touchesCreneau ?? 0) + 1
      if (!j.moniteur) { j.combo = 0; j.score = Math.max(0, j.score - 200); j.hud.alerte.textContent = '💥 Choc contre le décor (−200)'; j.messageJusqua = performance.now() + 2000 }
    }
  }
  j.contreDecor = !!choc

  // Chantier percuté : la voiture est freinée net (une fois par contact).
  const obstacle = obstacleTouche(piste, parcours.obstacles, v.x, v.z)
  if (obstacle && obstacle !== j.dernierObstacle) { const f = obstacle.type === 'nid' ? 0.85 : 0.25; v.vx *= f; v.vz *= f; if (obstacle.type === 'nid') j.secousse = 0.4 } // un trou secoue, il ne bloque pas
  j.dernierObstacle = obstacle
  const kmh = Math.abs(vLong(v) * 3.6)

  // Taxis : ils pilent devant toi pour prendre un client. Freine à temps et garde 2 secondes d'écart.
  let chocTaxi = false, tropPres = false
  for (const tx of j.taxis) {
    const r = tx.ia.maj({ x: v.x, z: v.z, i, vitesse: Math.abs(vLong(v)), t: tempsJeu }, dt)
    const [px2, pz2, pcap] = tx.ia.position()
    tx.modele.visible = tx.ia.actif
    tx.modele.position.copy(V3(px2, 0, pz2)); tx.modele.rotation.y = -pcap
    const arret = tx.ia.etat === 'arret'
    tx.modele.userData.client.visible = arret && tx.ia.v < 2
    for (const l of tx.modele.userData.detresse) l.material.color.set(arret && Math.floor(tempsJeu * 3) % 2 ? '#ffb000' : '#5a3a00')
    for (const mat of tx.modele.userData.feuxStop) mat.emissiveIntensity = arret || tx.ia.vArret < 3 ? 4 : 0.8
    if (r === 'choc') {
      chocTaxi = true; v.vx *= 0.15; v.vz *= 0.15; j.secousse = 0.6; j.regulActif = false; sonChoc(); klaxon()
      j.hud.alerte.textContent = '💥 Tu as percuté le taxi ! Garde tes distances.'; j.messageJusqua = performance.now() + 2500
      if (!j.moniteur) { j.combo = 0; j.score = Math.max(0, j.score - 300) }
    } else if (r === 'freine' && performance.now() > j.messageJusqua) {
      j.hud.alerte.textContent = `🚕 Le taxi s’arrête ${arret ? 'pour un client' : 'au feu ou au péage'} : FREINE ! (mains ouvertes, ↓ ou bouton FREIN)`; j.messageJusqua = performance.now() + 400
    } else if (r === 'trop_pres') tropPres = true
  }
  if (tropPres && !j.etaitTropPres) klaxon() // le taxi klaxonne celui qui le colle
  j.etaitTropPres = tropPres

  // Ambulance (sirène : serre-toi à droite) et moto qui remonte la file (ne te déporte pas)
  let sirene = null, moto = null
  const latJ = decalageLateral(piste, i, v.x, v.z)
  for (const d of j.depasseurs) {
    const r = d.ia.maj({ x: v.x, z: v.z, i, lat: latJ, vitesse: Math.abs(vLong(v)), calme: !!j.controle }, dt)
    d.modele.visible = d.ia.actif
    if (!d.ia.actif) continue
    const [dx, dz, dcap] = d.ia.position()
    d.modele.position.copy(V3(dx, 0, dz)); d.modele.rotation.y = -dcap
    const dist = Math.hypot(dx - v.x, dz - v.z)
    if (d.ia.type === 'ambulance') sirene = dist; else moto = dist
    const amb = d.ia.type === 'ambulance'
    if (r === 'choc') {
      v.vx *= 0.3; v.vz *= 0.3; j.secousse = 0.6; sonChoc()
      j.moniteur?.faute(amb ? 'Collision avec l’ambulance : serre-toi à droite' : 'Choc avec la moto : regarde ton rétro avant de te déporter', 2)
    } else if (r === 'gene') j.moniteur?.faute('Ambulance gênée : serre-toi à droite pour la laisser passer', 2)
    else if (r === 'proche' && performance.now() > j.messageJusqua) {
      j.hud.alerte.textContent = amb ? '🚑 Ambulance derrière toi (rétro) : serre-toi à DROITE et laisse-la passer' : '🏍️ Une moto remonte la file à ta gauche : garde ta trajectoire !'
      j.messageJusqua = performance.now() + 300
    }
  }
  if (j.num === 0) { majSirene(sirene); majMotoSon(moto) }

  // Piétons : on ne passe pas au travers ; les toucher arrête la voiture net (faute du moniteur).
  let pietonTouche = false
  const contact = collisionVehicule(pietons.map((p) => { const [x, z] = positionPieton(p, tempsJeu); return { x, z, r: 0.4 } }), v)
  if (contact) { pietonTouche = true; v.x += contact.nx * contact.enfoncement; v.z += contact.nz * contact.enfoncement; v.vx = 0; v.vz = 0; j.secousse = 0.6 }

  // Chauffard à contresens : il fonce sur toi, à toi de l'esquiver.
  let attaque = null, procheEnFace = false
  for (const ch of j.chauffards) {
    const r = ch.ia.maj({ x: v.x, z: v.z, i, calme: !!j.controle }, dt) // au contrôle de police, personne ne te fonce dessus
    if (r === 'choc' || (r === 'esquive' && attaque !== 'choc')) attaque = r
    const [cx, cz, ccap] = ch.ia.position()
    ch.modele.visible = ch.ia.actif
    ch.modele.position.copy(V3(cx, 0, cz))
    ch.modele.rotation.y = -ccap
    if (ch.ia.actif && ((ch.ia.s - i + piste.n) % piste.n) < 70) procheEnFace = true
  }
  // Les autres véhicules sont solides : on ne passe plus au travers, on est repoussé (le choc lui-même est géré au-dessus).
  const autres = [...j.taxis, ...j.chauffards, ...j.depasseurs].filter((o) => o.ia.actif).map((o) => {
    const [x, z, cap] = o.ia.position(), [dl, dp] = TAILLE_IA[o.ia.type] ?? TAILLE_IA.voiture
    return { x, z, angle: cap, dl, dp }
  })
  const heurt = collisionVehicule(autres, v)
  if (heurt) {
    v.x += heurt.nx * heurt.enfoncement; v.z += heurt.nz * heurt.enfoncement
    const vn = v.vx * heurt.nx + v.vz * heurt.nz
    if (vn < 0) { v.vx -= vn * heurt.nx; v.vz -= vn * heurt.nz } // on ne garde que le glissement le long de l'autre véhicule
  }

  if (attaque === 'choc') {
    v.vx *= -0.3; v.vz *= -0.3; j.secousse = 0.6; j.regulActif = false; j.combo = 0
    j.hud.alerte.textContent = '💥 Accident ! Le chauffard t’a percuté'; j.messageJusqua = performance.now() + 2500
  } else if (attaque === 'esquive') {
    j.hud.alerte.textContent = '✓ Esquive réussie !'; j.messageJusqua = performance.now() + 2000
    if (!j.moniteur) j.score += 500
  } else if (procheEnFace && performance.now() > j.messageJusqua) {
    j.hud.alerte.textContent = '⚠ Chauffard en face !'; j.messageJusqua = performance.now() + 300
  }

  if (j.moniteur) {
    const m = j.moniteur
    const fautes = m.maj({ i, kmh, surPiste, obstacle, t: tempsJeu, accident: attaque === 'choc', decor: !!choc, pieton: pietonTouche, ceinture: j.ceinture, chocTaxi, tropPres }, dt)
    if (fautes.length) {
      j.hud.alerte.textContent = `✗ ${fautes.at(-1).texte}  (−${fautes.at(-1).retrait} pt)`
      if (j.num === 0) dire(`Faute : ${fautes.at(-1).texte}`)
      j.messageJusqua = performance.now() + 3500
      if (fautes.some((f) => f.texte.includes('radar'))) { flash(); declic() }
    } else if (performance.now() > j.messageJusqua) j.hud.alerte.textContent = m.points === 0 ? 'Permis perdu ! Touche N pour recommencer.' : ''
    if (m.controle === 'ok') {
      m.controle = null
      j.hud.alerte.textContent = `👮🏾 Contrôle OK : ${equip().nom} en place. Bonne route !`; j.messageJusqua = performance.now() + 3000
    }
    // Journal : chaque faute (même celles de la police ou des dépasseurs) avec l'endroit où elle a eu lieu
    while (j.fautesVues < m.fautes.length) { const f = m.fautes[j.fautesVues++]; j.fautesPos.push({ ...f, type: typeFaute(f.texte), x: v.x, z: v.z, k: j.trace.length }) }
    if (kmh > 3) { j.sommeKmh += kmh * dt; j.tempsRoule += dt }
    // Temps de réaction : le feu devant (moins de 60 m) passe à l'orange ou au rouge → combien de temps avant de freiner ?
    const feuDevant = parcours.panneaux.find((p) => p.type === 'feu' && ((p.i - i + piste.n) % piste.n) * ECART < 60 && ((p.i - i + piste.n) % piste.n) > 0)
    if (feuDevant && !j.reaction && kmh > 10 && etatFeu(tempsJeu + (feuDevant.decalage ?? 0)) !== 'vert' && j.feuMesure !== feuDevant) j.reaction = { t0: tempsJeu, feu: feuDevant }
    if (j.reaction) {
      if (c.frein > 0.3) { j.reactions.push(Math.min(3, tempsJeu - j.reaction.t0)); j.feuMesure = j.reaction.feu; j.reaction = null }
      else if (!feuDevant || tempsJeu - j.reaction.t0 > 3) { j.feuMesure = j.reaction.feu; j.reaction = null } // passé sans freiner : pas de mesure
    }
    const prochain = m.prochainPanneau(i)
    const devant = (o) => (o.i - i + piste.n) % piste.n
    const obst = parcours.obstacles.filter((o) => devant(o) <= 40).sort((a, b) => devant(a) - devant(b))[0]
    const police = parcours.panneaux.find((p) => p.type === 'police')
    if (police && kmh < 3 && (police.i - i + piste.n) % piste.n <= 25 && performance.now() > j.messageJusqua) {
      j.hud.alerte.textContent = j.ceinture ? `👮🏾 Le policier vérifie… ${equip().nom} OK, tu peux repartir.` : `👮🏾 Le policier regarde ton ${equip().nom}… (touche B !)`
      j.messageJusqua = performance.now() + 400
    }
    j.hud.conseil.textContent = tropPres ? '🚕 Moniteur : trop près du taxi ! Lâche le gaz et laisse 2 secondes d’écart (un poteau = « un… deux… »).'
      : !j.ceinture && kmh > 3 ? `🔔 Moniteur : ${veh.equipement === 'casque' ? 'mets ton casque' : 'attache ta ceinture'} (3 doigts levés, bouton ou touche B) !`
      : obst && (!prochain || devant(obst) < devant(prochain)) ? `Moniteur : ${CONSEILS_OBSTACLES[obst.type]}`
      : prochain?.type === 'feu' ? `Moniteur : ${conseilFeu(etatFeu(tempsJeu + (prochain.decalage ?? 0)))}${prochain.pietons ? ' 🚶🏾 Passage piéton juste après : au rouge, les piétons traversent.' : ''}`
      : prochain ? `Moniteur : ${EXPLICATIONS[prochain.type](prochain)}` : ''
    if (j.num === 0) dire(j.hud.conseil.textContent.replace('Moniteur : ', '')) // le moniteur parle (une fois par nouveau conseil)
    j.hud.limite.textContent = m.limiteA(i)
    j.hud.score.textContent = `PERMIS ${m.points}/${POINTS_PERMIS}  ·  fautes ${m.fautes.length}`
  }

  // Score de dérive (mode course) : la glisse à bonne vitesse rapporte, sortir de la piste fait tout perdre.
  if (j.moniteur) { /* auto-école : messages gérés par le moniteur */ }
  else if (!surPiste && j.combo > 0) { j.combo = 0; j.hud.alerte.textContent = 'DÉRIVE PERDUE – hors piste' }
  else if (Math.abs(vLat(v)) > 2.5 && vitesse(v) > 8) { j.combo += Math.abs(vLat(v)) * dt * 25; j.hud.alerte.textContent = `DÉRIVE +${Math.floor(j.combo)}` }
  else { j.score += j.combo; j.combo = 0; if (performance.now() > j.messageJusqua) j.hud.alerte.textContent = surPiste ? '' : 'HORS PISTE' }

  if (j.tours.maj(i)) {
    const t = (performance.now() - j.debutTour) / 1000
    j.dernier = t; j.debutTour = performance.now()
    j.meilleur = j.meilleur == null ? t : Math.min(t, j.meilleur)
    if (j.moniteur) finExamen(j)
  }

  j.modele.position.copy(V3(v.x, 0, v.z))
  j.modele.rotation.y = -v.cap // x inversé → rotation inversée
  for (const r of j.modele.userData.avant) r.rotation.y = -c.volant * 0.5 // les roues avant braquent avec le volant
  if (j.modele.userData.corps) j.modele.userData.corps.rotation.z = c.volant * 0.35 * Math.min(1, vitesse(v) / 8) // la moto se penche
  const [ax, az] = avant(v)
  if (j.regard === 'poursuite') {
    const [dc, hc] = modeCreneau ? [9, 7.5] : CAMERAS[categorie] // créneau : vue plus haute pour voir la place
    j.cam.position.lerp(V3(v.x - ax * dc, hc, v.z - az * dc), Math.min(1, dt * 5))
    j.cam.lookAt(V3(v.x + ax * 4, 1.2, v.z + az * 4))
    if (j.secousse > 0) { j.secousse -= dt; j.cam.position.y += (Math.random() - 0.5) * 0.4 }
  } else if (j.regard === 'interieur') { // assis au volant : la caméra suit l'œil du conducteur
    if ((j.resteInterieur -= dt) <= 0) j.regard = j.regardAvant // puis on ressort : la vue redevient comme avant
    const h = j.habitacle
    h.userData.volant.rotation.z = -c.volant * 1.6
    h.userData.aiguille.rotation.z = 2.2 - Math.min(kmh, 160) / 160 * 4.4
    h.userData.ceinture.visible = j.ceinture
    j.modele.updateMatrixWorld()
    h.localToWorld(j.cam.position.set(0, 0, 0))
    j.cam.lookAt(h.localToWorld(new THREE.Vector3(0, -0.5, 10)))
    if (j.secousse > 0) { j.secousse -= dt; j.cam.position.y += (Math.random() - 0.5) * 0.08 }
  } else {
    j.cam.position.copy(V3(v.x + ax * 0.2, 1.6, v.z + az * 0.2))
    j.cam.lookAt(V3(v.x + ax * 10, 1.3, v.z + az * 10))
  }

  // Trajet enregistré 10 fois par seconde (pour « Revoir ma conduite »)
  j.tTrace += dt
  if (j.tTrace >= 0.1) { j.tTrace = 0; j.trace.push([+v.x.toFixed(2), +v.z.toFixed(2), +v.cap.toFixed(3), Math.round(kmh)]); if (j.trace.length > 6000) j.trace.shift() }
  // Rétroviseur : caméra au-dessus du toit, qui regarde derrière
  j.retro.position.copy(V3(v.x - ax * 0.5, CAMERAS[categorie][1] * 0.45 + 0.9, v.z - az * 0.5))
  j.retro.lookAt(V3(v.x - ax * 20, 1.0, v.z - az * 20))
  // Sons : moteur, clignotant quand on tourne franchement
  const clignote = Math.abs(c.volant) > 0.4 && vitesse(v) > 3
  if (j.num === 0) {
    majMoteur(kmh, c.gaz, categorie)
    majFreinSon(c.frein, kmh)
    j.tCligno += dt
    if (clignote && j.tCligno > 0.4) { j.tCligno = 0; clignotant() }
  }
  j.hud.cligno.textContent = clignote && Math.floor(tempsJeu * 2.5) % 2 ? (c.volant < 0 ? '⬅' : '➡') : ''
  if (modeCreneau) majCreneau(j, kmh, dt)
  majPeage(j, kmh, dt)

  const h = j.hud
  // Progression de l'examen en cours : part du tour parcourue (sur les quarts validés) et objectif de points
  const fait = ((j.indice - iDepart + piste.n) % piste.n) / piste.n
  if (j.moniteur) {
    const pct = Math.round(fait * 100)
    h.progresTexte.textContent = `${veh.icone} Permis ${veh.lettre} · ${niveau.icone} ${niveau.nom} : ${pct} % · objectif ${niveau.reussite}/${POINTS_PERMIS} · niveau ${NIVEAUX.indexOf(niveau) + 1}/${NIVEAUX.length}`
    h.progresBarre.style.width = `${pct}%`
    h.progresBarre.style.background = j.moniteur.points >= niveau.reussite ? '#1fbf4a' : '#e0101a'
  }
  h.tour.innerHTML = `${j.prefixe}TOUR ${j.tours.tours + 1}  ${fmt((performance.now() - j.debutTour) / 1000)}<br>DERNIER ${fmt(j.dernier)}   MEILLEUR ${fmt(j.meilleur)}`
  if (!j.moniteur && !modeCreneau) h.score.textContent = `SCORE ${Math.floor(j.score + j.combo).toLocaleString('fr-FR')}`
  // Freinage (mains ouvertes, clavier ou bouton) : feux stop allumés et bouton FREIN qui s'éclaire
  const freine = c.frein > 0.3
  for (const mat of j.modele.userData.feuxStop) mat.emissiveIntensity = freine ? 4 : 0.8
  h.freinBouton.classList.toggle('actif', freine)
  h.volantSvg.style.transform = `rotate(${c.volant * 120}deg)` // le volant tourne comme tes mains
  h.volantSvg.style.visibility = j.regard === 'interieur' ? 'hidden' : '' // dedans : c'est le volant 3D qui tourne
  h.rapport.textContent = v.rapport
  h.kmh.textContent = `${kmh.toFixed(0)} km/h`
  h.volant.style.width = `${Math.abs(c.volant) * 100}%`
  h.gaz.style.width = `${c.gaz * 100}%`
  h.frein.style.width = `${c.frein * 100}%`
  h.nitro.style.width = `${(v.nitro / RESERVE_NITRO_S) * 100}%`
}

/* ---------- Vision (webcam + MediaPipe) ---------- */
const vision = { actif: false, pret: false, etape: '', detecteur: null, video: null, commandes: [], classifieurs: [], lisses: [], nbAvant: [],
  fps: 0, ms: 0, dernierTemps: -1, t0: performance.now(), erreur: '' }
const pip = $('#pip'), ctx = pip.getContext('2d')
// Webcam déplaçable comme le bouton flottant de l'iPhone : on la glisse, elle se colle au bord le plus proche.
{
  let prise = null
  const placer = (x, y) => Object.assign(pip.style, { left: `${x}px`, top: `${y}px`, right: 'auto' })
  pip.onpointerdown = (e) => { const r = pip.getBoundingClientRect(); prise = [e.clientX - r.left, e.clientY - r.top]; pip.setPointerCapture(e.pointerId); pip.classList.add('glisse') }
  pip.onpointermove = (e) => { if (prise) placer(e.clientX - prise[0], e.clientY - prise[1]) }
  pip.onpointerup = pip.onpointercancel = () => {
    if (!prise) return
    prise = null; pip.classList.remove('glisse')
    const r = pip.getBoundingClientRect(), m = 12
    const x = r.left + r.width / 2 < innerWidth / 2 ? m : innerWidth - r.width - m // bord gauche ou droit
    const y = Math.min(Math.max(r.top, m), innerHeight - r.height - m)
    placer(x, y); localStorage.setItem('mains-au-volant-pip', JSON.stringify([x / innerWidth, y / innerHeight]))
  }
  const memo = JSON.parse(localStorage.getItem('mains-au-volant-pip') || 'null')
  if (memo) placer(Math.min(memo[0] * innerWidth, innerWidth - 100), Math.min(memo[1] * innerHeight, innerHeight - 100))
}

// Le suivi des mains (~17 Mo : moteur + modèle) se charge dès l'ouverture de la page, pendant le menu :
// au départ de la course il est déjà prêt, on n'attend plus que la webcam.
const detecteurPromis = (async () => {
  const { FilesetResolver, HandLandmarker } = await import(`${MP}/vision_bundle.mjs`)
  const fichiers = await FilesetResolver.forVisionTasks(`${MP}/wasm`)
  // CPU : le délégué GPU peut se bloquer sans erreur sur certains Mac ; le CPU suffit pour du 640×480.
  return HandLandmarker.createFromOptions(fichiers, {
    baseOptions: { modelAssetPath: MODELE_MAIN, delegate: 'CPU' }, runningMode: 'VIDEO', numHands: 2,
    minHandDetectionConfidence: 0.6, minTrackingConfidence: 0.5,
  })
})()
detecteurPromis.catch(() => {}) // l'erreur éventuelle s'affiche quand la course demande la webcam

async function demarrerVision(joueurs) {
  vision.commandes = Array.from({ length: joueurs }, commandesVides)
  vision.lisses = Array.from({ length: joueurs }, commandesVides)
  vision.classifieurs = Array.from({ length: joueurs }, () => new Classifieur(reconnaitre))
  vision.nbAvant = Array(joueurs).fill(0)
  try {
    message('Ouverture de la webcam…')
    const video = document.createElement('video')
    video.srcObject = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480 } })
    video.muted = true
    video.playsInline = true
    await video.play()
    vision.video = video
    pip.hidden = false
    message('')
    vision.etape = 'Chargement du suivi des mains…'
    const detecteur = await detecteurPromis
    if (joueurs > 1) await detecteur.setOptions({ numHands: 2 * joueurs })
    vision.detecteur = detecteur
    vision.actif = vision.pret = true
    message('')
  } catch (e) {
    vision.erreur = e.name === 'NotAllowedError' ? 'Webcam refusée : autorise-la dans le navigateur, puis recharge la page.'
      : `Vision indisponible : ${e.message}`
    message(`${vision.erreur}\nTu peux jouer au clavier.`, 6000)
  }
}

function majVision(joueurs) {
  const video = vision.video
  if (!video || video.currentTime === vision.dernierTemps) return
  if (!vision.pret) return dessinerPip(video, [], joueurs, []) // la webcam s'affiche pendant le chargement
  vision.dernierTemps = video.currentTime
  const debut = performance.now()
  if (!video.videoWidth) return
  const res = vision.detecteur.detectForVideo(video, debut)
  // Image en miroir (comme un selfie) : x → 1 - x.
  const mains = res.landmarks.map((pts) => pts.map((p) => [1 - p.x, p.y, p.z])).sort((a, b) => a[0][0] - b[0][0])
  const groupes = repartir(mains, joueurs)
  const dessin = []
  groupes.forEach((groupe, k) => {
    if (groupe.length !== vision.nbAvant[k]) { vision.classifieurs[k].reinitialiser(); vision.nbAvant[k] = groupe.length }
    const gestes = groupe.map((p, i) => vision.classifieurs[k].predire(i, p))
    const brut = calculerCommandes(groupe, gestes)
    // Lissage exponentiel : le suivi tremble, la voiture ne doit pas trembler.
    const l = vision.lisses[k]
    brut.volant = groupe.length ? l.volant + LISSAGE * (brut.volant - l.volant) : 0
    brut.gaz = l.gaz + 0.5 * (brut.gaz - l.gaz)
    brut.frein = l.frein + 0.5 * (brut.frein - l.frein)
    vision.lisses[k] = brut
    groupe.forEach((p, i) => dessin.push([p, gestes[i]]))
  })
  vision.commandes = vision.lisses.map((c) => ({ ...c }))
  vision.ms = performance.now() - debut
  const dt = (performance.now() - vision.t0) / 1000
  vision.t0 = performance.now()
  vision.fps = 0.9 * vision.fps + 0.1 * (dt ? 1 / dt : 0)
  dessinerPip(video, dessin, joueurs, groupes)
}

/** Action comprise à partir des gestes visibles (même règles que calculerCommandes). */
/* Tutoriel du premier départ : chaque geste est montré et tenu ½ s avant de rouler (le jeu est en pause). */
const CLE_TUTO = 'mains-au-volant-tuto'
const TUTO = [
  ['✊ Montre un poing\nC’est l’accélérateur.', (g) => g.includes('poing') && !g.includes('ouverte')],
  ['✋✋ Ouvre les deux mains\nC’est le frein. À l’arrêt, garde-les ouvertes 1 s pour reculer.', (g) => g.filter((x) => x === 'ouverte').length >= Math.min(2, g.length) && g.length > 0],
  ['✋ + ✊ Une main ouverte, l’autre en poing\nTu ralentis doucement.', (g) => g.includes('ouverte') && g.includes('poing')],
  ['🎡 Mets tes deux mains comme sur un volant\net penche-les à gauche ou à droite.', (g, c) => g.length && Math.abs(c.volant) > 0.45],
  ['🤟 Lève 3 doigts\nCeinture en auto-école, nitro en course.', (g) => g.includes('trois')],
]
const tuto = { etape: -1, tenu: 0 }
function finirTuto() { tuto.etape = -1; $('#tuto').hidden = true; localStorage.setItem(CLE_TUTO, 'fait'); enPause = false; message('Bravo, tu connais les gestes ! Bonne route 🚗', 3000); dire('Bravo, tu connais les gestes. Bonne route !') }
function majTuto(dt, possible) {
  if (tuto.etape < 0) {
    if (!possible || !vision.pret || tempsJeu < 4 || localStorage.getItem(CLE_TUTO) || tuto.vu) return // après l'arrivée de la caméra
    tuto.vu = true; tuto.etape = 0; tuto.tenu = 0; enPause = true; $('#tuto').hidden = false
  }
  const [texte, ok] = TUTO[tuto.etape], c = vision.commandes[0] ?? commandesVides()
  if ($('#tuto-texte').textContent !== texte) { $('#tuto-texte').textContent = texte; $('#tuto-etape').textContent = `geste ${tuto.etape + 1}/${TUTO.length}`; dire(texte.replace('\n', '. ')) }
  tuto.tenu = ok(c.gestes, c) ? tuto.tenu + dt : Math.max(0, tuto.tenu - dt)
  $('#tuto-progres').style.width = `${Math.min(100, (tuto.tenu / 0.6) * 100)}%`
  if (tuto.tenu >= 0.6) { tuto.etape++; tuto.tenu = 0; if (tuto.etape >= TUTO.length) finirTuto() }
}
$('#tuto-passer').onclick = finirTuto

function actionDesGestes(g) {
  const nb = (x) => g.filter((y) => y === x).length
  if (!g.length) return 'Aucune main : roue libre'
  if (nb('ouverte') >= 2 || (g.length === 1 && nb('ouverte'))) return '✋✋ FREIN (à l’arrêt : recule)'
  if (nb('ouverte')) return '✋✊ RALENTIR'
  if (nb('trois')) return autoEcole ? '🤟 CEINTURE' : '🤟 NITRO'
  if (nb('deux')) return '✌️ FREIN À MAIN'
  if (g.every((x) => x === 'pouce_haut')) return '👍 MARCHE AVANT'
  if (g.every((x) => x === 'pouce_bas')) return '👎 MARCHE ARRIÈRE'
  if (nb('poing')) return nb('poing') === g.length ? '✊ ACCÉLÈRE' : '✊ accélère (moitié)'
  return '… geste pas reconnu'
}

function dessinerPip(video, dessin, joueurs, groupes) {
  const w = pip.width, h = pip.height
  ctx.save(); ctx.scale(-1, 1); ctx.drawImage(video, -w, 0, w, h); ctx.restore()
  for (const [p, geste] of dessin) {
    ctx.strokeStyle = '#50dc78'; ctx.lineWidth = 2
    for (const [a, b] of LIAISONS) { ctx.beginPath(); ctx.moveTo(p[a][0] * w, p[a][1] * h); ctx.lineTo(p[b][0] * w, p[b][1] * h); ctx.stroke() }
    ctx.font = '40px system-ui'; ctx.textAlign = 'center' // gros pictogramme du geste compris, sous le poignet
    ctx.fillText(NOMS_GESTES[geste]?.split(' ')[0] ?? '?', p[0][0] * w, Math.min(h - 40, p[0][1] * h + 44)); ctx.textAlign = 'start'
  }
  if (joueurs === 1) { // ce que la voiture va faire, en clair
    const action = actionDesGestes(dessin.map(([, g]) => g))
    ctx.fillStyle = '#000b'; ctx.fillRect(0, h - 30, w, 30)
    ctx.fillStyle = '#fff'; ctx.font = 'bold 17px system-ui'; ctx.textAlign = 'center'; ctx.fillText(action, w / 2, h - 9); ctx.textAlign = 'start'
  }
  if (joueurs === 2) {
    ctx.strokeStyle = '#fff'; ctx.beginPath(); ctx.moveTo(w / 2, 0); ctx.lineTo(w / 2, h); ctx.stroke()
    ctx.font = 'bold 18px system-ui'; ctx.fillStyle = '#ff4a1c'; ctx.fillText('J1', 8, 22); ctx.fillStyle = '#2f7dff'; ctx.fillText('J2', w - 30, 22)
  }
}

/* Pause : le jeu s'arrête (voitures, chauffard, chrono du moniteur), l'image reste affichée. */
let enPause = false
let tempsJeu = 0 // horloge du jeu (feux, piéton, moniteur) : s'arrête pendant la pause
function basculerPause() {
  enPause = !enPause
  $('#pause').hidden = !enPause
  $('#bouton-pause').textContent = enPause ? '▶ Reprendre' : '⏸ Pause'
  if (enPause) $('#reprendre').focus()
}

const CONSEILS_TYPES = {
  vitesse: 'Lis chaque panneau de limitation et lâche le gaz AVANT la zone, pas dedans.',
  feu: 'Feu orange ou STOP : ralentis tôt et arrête-toi complètement avant la ligne.',
  priorite: 'Piétons, bus scolaire, ambulance : ralentis et laisse-les passer.',
  securite: 'Ceinture avant de partir, et 2 secondes d’écart avec la voiture de devant.',
  trajectoire: 'Regarde loin devant, reste dans ta voie et ralentis avant les virages et les chantiers.',
}
/** Bilan affiché à la fin du tour : fautes regroupées par famille, avec un conseil pour chacune. */
function resumeExamen(fautes, pts) {
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`)
  if (!fautes.length) return `<h3>🏆 Tour parfait : ${pts}/${POINTS_PERMIS}, aucune faute !</h3>`
  const familles = TYPES_FAUTES.map(([id, nom]) => [id, nom, fautes.filter((f) => f.type === id)]).filter(([, , l]) => l.length)
  return `<h3>📋 Ton bilan : ${pts}/${POINTS_PERMIS} · ${fautes.length} faute${fautes.length > 1 ? 's' : ''}</h3><ul>${familles.map(([id, nom, l]) => {
    const textes = [...new Set(l.map((f) => f.texte))].slice(0, 2).map(esc).join(' ; ')
    return `<li><b>${esc(nom)} × ${l.length}</b> (−${l.reduce((a, f) => a + (f.retrait ?? 0), 0)} pt) : ${textes}<br><small>💡 ${CONSEILS_TYPES[id]}</small></li>`
  }).join('')}</ul>`
}

/** Un tour complet = un examen. Réussi : on débloque le niveau suivant. */
function finExamen(j) {
  const pts = j.moniteur.points, k = NIVEAUX.indexOf(niveau), suivant = NIVEAUX[k + 1]
  stats.examens++; stats.fautes += j.moniteur.fautes.length
  if (pts >= niveau.reussite) stats.reussis++
  sauverStats()
  const pe = lirePermis(), es = (pe.essais[categorie] ??= {})
  es[niveau.id] = Math.max(es[niveau.id] ?? 0, pts)
  localStorage.setItem(CLE_PERMIS, JSON.stringify(pe))
  if (pts >= niveau.reussite) {
    enregistrerPermis(niveau, pts)
    if (suivant && niveauDebloque() <= k) localStorage.setItem(cleProgres(categorie), String(k + 1))
    message(`🎓 ${j.prefixe}Examen ${niveau.nom} réussi : ${pts}/${POINTS_PERMIS} !\n🪪 Ton permis virtuel est à jour (Échap → « Mon permis »).\n${suivant ? `Niveau ${suivant.nom} débloqué.` : 'Tu as ton permis expert !'}`, 8000)
  } else {
    message(`${j.prefixe}Examen ${niveau.nom} raté : ${pts}/${POINTS_PERMIS}, il fallait ${niveau.reussite}.\nNouvel essai sur ce tour.`, 7000)
  }
  // Historique (tableau de bord), trajet à revoir, classement
  ajouterExamen(localStorage, {
    date: new Date().toLocaleDateString('fr-FR'), cat: categorie, niveau: niveau.id, points: pts,
    vitesseMoy: j.tempsRoule > 5 ? Math.round(j.sommeKmh / j.tempsRoule) : null, reactions: j.reactions.map((r) => +r.toFixed(2)),
    fautes: j.fautesPos.map(({ texte, retrait, type }) => ({ texte, retrait, type })),
  })
  dernierTour = { trace: j.trace, fautes: j.fautesPos }
  $('#apres-resume').innerHTML = resumeExamen(j.fautesPos, pts)
  envoyerScore({ nom: nomJoueur(), cat: categorie, niveau: niveau.id, points: pts, temps: Math.round(j.dernier ?? 0) })
  Object.assign(j, { trace: [], fautesPos: [], fautesVues: 0, sommeKmh: 0, tempsRoule: 0, reactions: [] })
  $('#apres-examen').hidden = false
  clearTimeout(finExamen.minuterie); finExamen.minuterie = setTimeout(() => ($('#apres-examen').hidden = true), 30000) // le temps de lire le bilan
  j.moniteur = new Moniteur(parcours, piste.n, niveau.tolerance, veh)
}
let dernierTour = null

/* ---------- Revoir sa conduite : le dernier tour en accéléré, vu de haut, fautes marquées sur la route ---------- */
let replay = null
function etiquetteFaute(texte) {
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 96
  const c = cv.getContext('2d'); c.fillStyle = '#d31f1fee'; c.beginPath(); c.roundRect(4, 8, 504, 80, 16); c.fill()
  c.fillStyle = '#fff'; c.font = 'bold 30px system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle'
  c.fillText(`✗ ${texte.length > 32 ? texte.slice(0, 31) + '…' : texte}`, 256, 49)
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false })); sp.scale.set(14, 2.6, 1)
  return sp
}
function revoirConduite() {
  if (!dernierTour?.trace.length) { message('Rien à revoir pour l’instant : termine d’abord un tour complet.', 3500); return }
  const fantome = vehicule3d(categorie, categorie === 'B' ? '#1d5a3a' : '#ff4a1c'), objets = [fantome]
  for (const f of dernierTour.fautes) {
    const sp = etiquetteFaute(f.texte); sp.position.copy(V3(f.x, 6, f.z))
    const rond = new THREE.Mesh(new THREE.RingGeometry(1.6, 2.4, 24), new THREE.MeshBasicMaterial({ color: '#ff2020', side: THREE.DoubleSide }))
    rond.rotation.x = -Math.PI / 2; rond.position.copy(V3(f.x, 0.2, f.z))
    scene.add(sp, rond); objets.push(sp, rond)
  }
  replay = { trace: dernierTour.trace, fautes: dernierTour.fautes, k: 0, vitesse: 4, objets, fantome, cam: new THREE.PerspectiveCamera(50, 1, 0.5, 1500) }
  const [x, z] = replay.trace[0]; replay.cam.position.copy(V3(x, 40, z))
  enPause = true; $('#apres-examen').hidden = true; $('#replay').hidden = false; document.body.classList.add('en-replay')
}
function majReplay(dt) {
  const r = replay
  r.k = Math.min(r.trace.length - 1, r.k + dt * 10 * r.vitesse)
  const [x, z, cap, kmh] = r.trace[Math.floor(r.k)], ax = Math.sin(cap), az = Math.cos(cap)
  r.fantome.position.copy(V3(x, 0, z)); r.fantome.rotation.y = -cap
  r.cam.position.lerp(V3(x - ax * 18, 34, z - az * 18), Math.min(1, dt * 3)); r.cam.lookAt(V3(x + ax * 8, 0, z + az * 8))
  const f = r.fautes.filter((q) => q.k <= r.k && r.k - q.k < 40).at(-1)
  $('#replay-barre').style.width = `${(r.k / Math.max(1, r.trace.length - 1)) * 100}%`
  $('#replay-info').textContent = `🎬 Ton dernier tour ×${r.vitesse} · ${kmh} km/h · ${r.fautes.length} faute${r.fautes.length > 1 ? 's' : ''}${f ? `  —  ✗ ${f.texte} (−${f.retrait})` : ''}`
}
function fermerReplay() {
  for (const o of replay.objets) scene.remove(o)
  replay = null; enPause = false; $('#replay').hidden = true; document.body.classList.remove('en-replay')
}

/* ---------- Créneau : se garer en marche arrière entre deux voitures ---------- */
function preparerCreneau(j) {
  const c = 14, latP = W - 1.35
  for (const [s, couleur] of [[-6.4, '#8d99a6'], [6.4, '#2b6fd6']]) {
    const auto = voiture3d(couleur), r = repere(c, s, latP)
    auto.position.copy(V3(r.x, 0, r.z)); auto.rotation.y = -r.cap
    solides.push({ x: r.x, z: r.z, dl: 2.25, dp: 0.95, angle: r.cap })
  }
  const blanc = new THREE.MeshBasicMaterial({ color: '#ffffff' }), ligne = (s, lat, ls, ll) => {
    const r = repere(c, s, lat), m = new THREE.Mesh(new THREE.BoxGeometry(ll, 0.02, ls), blanc)
    m.position.copy(V3(r.x, 0.06, r.z)); m.rotation.y = -r.cap; scene.add(m)
  }
  ligne(-3.9, latP, 0.15, 2.3); ligne(3.9, latP, 0.15, 2.3); ligne(0, latP - 1.15, 7.8, 0.15) // cadre de la place
  bandePartielle(c - 12, 24, W + 0.15, W + 2.6, 0.13, '#b9b4aa') // trottoir
  const centre = repere(c, 0, latP), depart = repere(c, -30, 3)
  Object.assign(j.v, { x: depart.x, z: depart.z, cap: depart.cap, vx: 0, vz: 0, rapport: 'D' })
  j.touchesCreneau = 0
  creneau = { c, centre, immobile: 0, debut: 0, fini: false }
}
function majCreneau(j, kmh, dt) {
  const k = creneau, v = j.v
  const dx = v.x - k.centre.x, dz = v.z - k.centre.z
  const ds = dx * k.centre.tx + dz * k.centre.tz, dl = dx * N[k.c][0] + dz * N[k.c][1] // le long de la route ; vers le trottoir (+)
  const angle = Math.atan2(Math.sin(v.cap - k.centre.cap), Math.cos(v.cap - k.centre.cap))
  if (!k.debut && kmh > 1) k.debut = tempsJeu
  const t = k.debut ? tempsJeu - k.debut : 0
  const dedans = Math.abs(ds) < 1.6 && Math.abs(dl) < 0.75 && Math.abs(angle) < 0.21
  k.immobile = dedans && kmh < 1 ? k.immobile + dt : 0
  j.hud.score.textContent = k.fini ? k.resultat : `🅿️ CRÉNEAU  ·  ${fmt(t)}  ·  contacts ${j.touchesCreneau}`
  if (k.fini) return
  j.hud.conseil.textContent = dedans ? '✅ Tu es dans la place : freine et reste immobile 2 secondes.'
    : v.rapport === 'D' && ds < 5.5 ? '1️⃣ Avance doucement et arrête-toi à hauteur de la voiture bleue (la place est à ta droite).'
    : v.rapport === 'D' ? '2️⃣ Arrêté·e ? Passe la marche arrière : touche G, ou les deux pouces vers le bas 👎.'
    : dl < -1.3 ? '3️⃣ Recule doucement en braquant à DROITE, vers le trottoir. Surveille la voiture grise derrière.'
    : dl < -0.4 ? '4️⃣ L’arrière est entré : braque à GAUCHE pour redresser la voiture.'
    : '5️⃣ Ajuste : avance (pouces en haut 👍 ou G) ou recule pour te centrer entre les deux voitures.'
  if (k.immobile > 1.5) {
    k.fini = true
    const pts = Math.max(0, 12 - 2 * j.touchesCreneau - (t > 90 ? 2 : 0) - (Math.abs(angle) > 0.1 ? 1 : 0))
    k.resultat = `🅿️ CRÉNEAU RÉUSSI  ·  ${pts}/12  ·  ${fmt(t)}`
    const meilleur = Math.max(pts, Number(localStorage.getItem('mains-au-volant-creneau')) || 0)
    localStorage.setItem('mains-au-volant-creneau', String(meilleur))
    j.hud.conseil.textContent = ''
    message(`🅿️ Créneau réussi : ${pts}/12 en ${fmt(t)}, ${j.touchesCreneau} contact${j.touchesCreneau > 1 ? 's' : ''} (−2 chacun).\nMeilleur score : ${meilleur}/12. Touche N pour recommencer, Échap pour le menu.`, 9000)
    envoyerScore({ nom: nomJoueur(), cat: categorie, niveau: 'creneau', points: pts, temps: Math.round(t) })
  }
}

const conseilFeu = (etat) => ({
  rouge: '🔴 Feu ROUGE : freine et arrête-toi avant la ligne blanche.',
  orange: '🟠 Feu ORANGE : arrête-toi, sauf si tu es trop près pour freiner sans danger.',
  vert: '🟢 Feu VERT : tu peux passer, en restant prudent·e.',
})[etat]

/* ---------- Permis virtuel (carte de jeu, gardée dans le navigateur) ---------- */
const CLE_PERMIS = 'mains-au-volant-permis'
/** Progression gardée dans le navigateur : examens, kilomètres, fautes, temps de conduite. */
const CLE_PROGRES_STATS = 'mains-au-volant-progression'
const lireStats = () => { try { return { examens: 0, reussis: 0, km: 0, fautes: 0, minutes: 0, ...JSON.parse(localStorage.getItem(CLE_PROGRES_STATS)) } } catch { return { examens: 0, reussis: 0, km: 0, fautes: 0, minutes: 0 } } }
const stats = lireStats()
const sauverStats = () => localStorage.setItem(CLE_PROGRES_STATS, JSON.stringify(stats))
/** Permis : { niveaux: { A: { debutant: {points, date} … }, B: … }, essais: { B: { debutant: 9 } }, photo }.
    Les anciennes sauvegardes (sans catégorie) deviennent le permis B. */
function lirePermis() {
  let p
  try { p = JSON.parse(localStorage.getItem(CLE_PERMIS)) || {} } catch { p = {} }
  const ids = NIVEAUX.map((nv) => nv.id)
  for (const champ of ['niveaux', 'essais']) {
    p[champ] = p[champ] || {}
    if (Object.keys(p[champ]).some((k) => ids.includes(k))) p[champ] = { B: p[champ] }
  }
  return p
}
function enregistrerPermis(nv, pts) {
  const permis = lirePermis()
  const cat = (permis.niveaux[categorie] ??= {})
  const avant = cat[nv.id]
  if (!avant || pts > avant.points) cat[nv.id] = { points: pts, date: new Date().toLocaleDateString('fr-FR') }
  // Photo prise par la webcam au moment de la réussite (si elle est allumée)
  if (vision.video?.videoWidth) {
    const c = document.createElement('canvas'); c.width = 150; c.height = 190
    const v = vision.video, r = Math.max(150 / v.videoWidth, 190 / v.videoHeight)
    const g = c.getContext('2d'); g.translate(150, 0); g.scale(-1, 1) // miroir, comme à l'écran
    g.drawImage(v, (150 - v.videoWidth * r) / 2, (190 - v.videoHeight * r) / 2, v.videoWidth * r, v.videoHeight * r)
    permis.photo = c.toDataURL('image/jpeg', 0.8)
  }
  localStorage.setItem(CLE_PERMIS, JSON.stringify(permis))
}

function flash() {
  const f = $('#flash')
  f.style.transition = 'none'; f.style.opacity = '0.85'
  requestAnimationFrame(() => { f.style.transition = 'opacity 0.6s'; f.style.opacity = '0' })
}

/* ---------- Interface commune ---------- */
let minuterieMessage
function message(texte, duree = 0) {
  const m = $('#message')
  m.style.display = texte ? 'block' : 'none'
  m.textContent = texte
  clearTimeout(minuterieMessage)
  if (duree) minuterieMessage = setTimeout(() => message(''), duree)
}

function aide(deux) {
  return `GUIDE DES MAINS (face à la caméra)
TOURNER       2 mains = un volant : penche-les comme un vrai volant (1 main : penche-la, max ${ANGLE_MAX_VOLANT}°)
ACCÉLÉRER     ✊ poing (2 poings = plein gaz, 1 = moitié)
RALENTIR      ✋ + ✊ une main ouverte, l’autre en poing = frein doux
FREINER       ✋✋ deux mains ouvertes = frein fort (1 seule main visible et ouverte : frein fort aussi)
ROUE LIBRE    aucune main : la voiture glisse et ralentit toute seule
RECULER       à l’arrêt, garde ✋✋ ouvertes 1 s → « R », tu recules tant qu’elles restent ouvertes
REPARTIR      ✊ poing : retour en marche avant (« D »)
RAPPORT       👍👍 2 pouces en haut = marche avant · 👎👎 2 pouces en bas = arrière (créneau)
FREIN À MAIN  ✌️ 2 doigts (dérapage en course)
CEINTURE      🤟 3 doigts levés ½ s (auto-école) : la vue passe dans la voiture, tu vois la ceinture
NITRO         🤟 3 doigts (mode course)
ASTUCES       mains bien éclairées, à 50 cm de la caméra ; garde le geste ½ s
${deux ? `2 JOUEURS : J1 à gauche de la caméra, J2 à droite
CLAVIER J1  ZQSD, espace, maj gauche, G
CLAVIER J2  flèches, entrée, maj droite, retour arrière` : 'CLAVIER     flèches/ZQSD, espace, maj, G rapport'}
B ceinture/casque  V régulateur, − / + vitesse${deux ? ' (J2 : Ctrl droit, pavé − +)' : ''}  C caméra  K vision/clavier  P pause  O webcam  R replacer  H aide${autoEcole ? '  N nouvel examen' : ''}  Échap menu`
}

/* ---------- Démarrage et boucle ---------- */
/* Jeu à distance : chaque ordinateur fait rouler son joueur et envoie sa position au serveur (/salle) ;
   les autres joueurs apparaissent en « fantômes » (on ne peut pas se percuter) avec leur prénom. */
const COULEURS_RESEAU = ['#2f7dff', '#1fbf4a', '#b44dff', '#ffb000', '#ff6ad5']
function etiquetteNom(texte, couleur) {
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 64
  const c = cv.getContext('2d'); c.fillStyle = couleur; c.beginPath(); c.roundRect(4, 8, 248, 48, 14); c.fill()
  c.fillStyle = '#fff'; c.font = 'bold 30px system-ui'; c.textAlign = 'center'; c.fillText(texte.slice(0, 14), 128, 43)
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false })); sp.scale.set(4, 1, 1); sp.position.y = 3.6
  return sp
}
/* Serveur des salles et du classement : serveur.py en local ; en ligne (GitHub Pages), le serveur hébergé ci-dessous. */
const SERVEUR_EN_LIGNE = '' // à remplir après l'hébergement, ex. 'https://mains-au-volant.onrender.com/'
const SERVEUR = location.hostname.endsWith('github.io') ? SERVEUR_EN_LIGNE : ''
const api = (chemin) => `${SERVEUR}${chemin}`
const idReseau = Math.random().toString(36).slice(2, 10)
const nomJoueur = () => localStorage.getItem('mains-au-volant-prenom') || 'Pilote'
const CODE_LETTRES = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789' // sans O/0 ni I/1, qu'on confond à l'oral
const nouveauCode = () => Array.from({ length: 4 }, () => CODE_LETTRES[Math.floor(Math.random() * CODE_LETTRES.length)]).join('')
const nettoyerCode = (c) => String(c).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8)
/** Envoie mon état au serveur ; reçoit les autres joueurs, l'heure du départ commun et l'écart d'horloge avec le serveur. */
async function envoyerSalle(salle, etat) {
  const r = await fetch(api('salle'), { method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ salle, id: idReseau, nom: nomJoueur(), cat: categorie, ...etat }) })
  if (!r.ok) throw new Error(r.status)
  const rep = await r.json()
  return { ...rep, horloge: rep.maintenant * 1000 - Date.now() }
}

/** Salle d'attente : lien d'invitation, joueurs prêts, départ commun avec compte à rebours. */
async function ouvrirSalon(code) {
  const salle = nettoyerCode(code) || nouveauCode()
  history.replaceState(null, '', `?salle=${salle}`)
  $('#salon').hidden = false; $('#salon-code').textContent = salle
  const info = await fetch(api('adresse')).then((r) => r.json()).catch(() => ({ reseau: false }))
  const lien = `${info.url || location.origin}${location.pathname}?salle=${salle}`
  $('#salon-lien').value = lien
  $('#salon-avert').hidden = info.reseau || !/localhost|127\.0\.0\.1/.test(location.hostname)
  let pret = false, lancer = false, parti = false, ids = [idReseau]
  // Chacun sa place sur la grille de départ (même ordre sur tous les écrans : tri des identifiants).
  const go = () => { if (parti) return; parti = true; clearInterval(tic); $('#salon').hidden = true; demarrer(1, salle, [-3.5, 3.5, -1.2, 1.2, 0][ids.sort().indexOf(idReseau) % 5]) }
  $('#salon-pret').onclick = () => { pret = !pret; $('#salon-pret').setAttribute('aria-pressed', pret); $('#salon-pret').textContent = pret ? '✅ Prêt !' : '✋ Je suis prêt' }
  $('#salon-lancer').onclick = () => { lancer = true }
  $('#salon-rejoindre').onclick = go
  $('#salon-quitter').onclick = () => { location.href = location.pathname }
  $('#salon-copier').onclick = async () => {
    try { await navigator.clipboard.writeText(lien); $('#salon-copier').textContent = '✓ Copié' } catch { $('#salon-lien').select() }
  }
  $('#salon-partager').hidden = !navigator.share
  $('#salon-partager').onclick = () => navigator.share({ title: 'Mains au Volant', text: `Viens conduire avec moi ! Salle ${salle}`, url: lien }).catch(() => {})
  const tic = setInterval(async () => {
    let rep
    try { rep = await envoyerSalle(salle, { phase: 'salon', pret, lancer }); lancer = false } catch { $('#salon-etat').textContent = '⚠ Serveur injoignable…'; return }
    ids = [idReseau, ...rep.joueurs.map((p) => String(p.id))]
    const autres = rep.joueurs, enSalon = autres.filter((p) => p.phase === 'salon'), enCourse = autres.filter((p) => p.phase === 'course')
    const li = (p, moi) => `<li>${p.pret || p.phase === 'course' ? '✅' : '⏳'} ${VEHICULES[p.cat]?.icone ?? '🚗'} ${escapeHtml(String(p.nom))}${moi ? ' (toi)' : ''}${p.phase === 'course' ? ' · en course' : ''}</li>`
    $('#salon-joueurs').innerHTML = li({ nom: nomJoueur(), cat: categorie, pret, phase: 'salon' }, true) + autres.map((p) => li(p)).join('')
    $('#salon-lancer').disabled = !pret || !autres.length || !enSalon.every((p) => p.pret)
    $('#salon-rejoindre').hidden = !enCourse.length
    $('#salon-etat').textContent = !autres.length ? '⏳ En attente d’un autre joueur… envoie-lui le lien.'
      : !pret ? 'Clique « Je suis prêt » quand ta webcam est en place.'
      : enSalon.some((p) => !p.pret) ? '⏳ On attend que tout le monde soit prêt…' : 'Tout le monde est prêt : lance la course !'
    const reste = rep.depart ? rep.depart * 1000 - (Date.now() + rep.horloge) : null
    if (pret && reste != null && reste > -1500 && reste < 4500) {
      $('#salon-decompte').textContent = reste > 0 ? Math.ceil(reste / 1000) : 'GO !'
      if (reste <= 0) go()
    } else $('#salon-decompte').textContent = ''
  }, 250)
}
const escapeHtml = (t) => t.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)

function lancerReseau(j, salle) {
  const nom = nomJoueur()
  const autres = new Map() // id → { modele, cible, etat }
  let enCours = false, horsLigne = false
  setInterval(async () => {
    if (enCours) return
    enCours = true
    const progres = j.tours.tours * piste.n + j.indice
    try {
      const rep = await envoyerSalle(salle, { phase: 'course', x: j.v.x, z: j.v.z, cap: j.v.cap, kmh: Math.round(Math.abs(vLong(j.v)) * 3.6), progres,
        points: j.moniteur?.points ?? null, arrivee: j.tours.tours >= 1 ? j.dernier : null })
      const recus = rep.joueurs.filter((e) => e.phase === 'course')
      horsLigne = false
      for (const e of recus) {
        if (!autres.has(e.id)) {
          message(`🌐 ${String(e.nom).slice(0, 20)} a rejoint la course`, 2500)
          const couleur = COULEURS_RESEAU[autres.size % COULEURS_RESEAU.length]
          const modele = vehicule3d(VEHICULES[e.cat] ? e.cat : 'B', couleur); modele.add(etiquetteNom(String(e.nom), couleur))
          if (meteo.nuit) ajouterPhares(modele)
          autres.set(e.id, { modele, couleur, cible: e, x: e.x, z: e.z, cap: e.cap })
        }
        Object.assign(autres.get(e.id), { cible: e, vu: performance.now() })
      }
      for (const [k, a] of autres) if (performance.now() - a.vu > 6000) { scene.remove(a.modele); autres.delete(k); message(`🌐 ${String(a.cible.nom).slice(0, 20)} a quitté la course`, 2500) }
    } catch { horsLigne = true }
    enCours = false
    // Classement : celui qui a parcouru le plus de circuit est devant.
    // Arrivés d'abord (au meilleur temps), puis ceux qui roulent encore (au plus avancé).
    const liste = [{ nom: `${nom} (toi)`, progres, points: j.moniteur?.points, arrivee: j.tours.tours >= 1 ? j.dernier : null },
      ...[...autres.values()].map((a) => ({ nom: String(a.cible.nom), progres: a.cible.progres, points: a.cible.points, arrivee: a.cible.arrivee }))]
      .sort((a, b) => (a.arrivee != null && b.arrivee != null ? a.arrivee - b.arrivee : a.arrivee != null ? -1 : b.arrivee != null ? 1 : b.progres - a.progres))
    $('#classement').textContent = horsLigne ? `🌐 Salle « ${salle} » : serveur injoignable…`
      : `🌐 Salle « ${salle} »${liste.length === 1 ? ' : en attente des autres joueurs…' : ''}\n`
        + liste.map((p, k) => `${k + 1}${k ? 'e' : 'er'}  ${p.nom}${p.points != null ? `  ·  ${p.points}/12` : ''}${p.arrivee != null ? `  ·  🏁 ${fmt(p.arrivee)}` : ''}`).join('\n')
        + '\nÉchap : retour au salon (revanche)'
  }, 100)
  // Appelé à chaque image : les fantômes glissent vers leur dernière position reçue.
  return (dt) => {
    for (const a of autres.values()) {
      const f = Math.min(1, dt * 10)
      a.x += (a.cible.x - a.x) * f; a.z += (a.cible.z - a.z) * f
      a.cap += Math.atan2(Math.sin(a.cible.cap - a.cap), Math.cos(a.cible.cap - a.cap)) * f
      a.modele.position.copy(V3(a.x, 0, a.z)); a.modele.rotation.y = -a.cap
    }
  }
}

function demarrer(nbJoueurs, salle = '', voie = 0) {
  const deux = nbJoueurs === 2
  const webcam = $('#webcam').checked // lu avant de retirer l'écran d'accueil qui contient la case
  autoEcole = $('#mode-auto').checked
  modeCreneau = $('#mode-creneau').checked
  document.body.classList.toggle('auto-ecole', autoEcole)
  jeuLance = true
  demarrerSon()
  meteo.nuit = $('#moment').value === 'nuit'
  meteo.pluie = $('#temps').value === 'pluie'
  meteo.soir = $('#moment').value === 'soir'
  const decor = paysage(categorie) // avant l'ambiance : la nuit et la pluie passent par-dessus
  appliquerAmbiance()
  reglages = { obstacles: Number($('#nb-obstacles').value), typeObstacles: $('#type-obstacles').value, chauffard: CHAUFFARDS[$('#chauffard').value], nbChauffards: Number($('#nb-chauffards').value), nbTaxis: Number($('#nb-taxis').value) }
  if (modeCreneau) Object.assign(reglages, { obstacles: 0, nbChauffards: 0, chauffard: null, nbTaxis: 0 })
  const complet = genererParcours(piste, { ...niveau, ...reglages })
  construireParcours(autoEcole ? complet : { panneaux: [], obstacles: modeCreneau ? [] : complet.obstacles }) // course : chantiers sans panneaux
  majPluieSon(meteo.pluie)
  if (autoEcole) { message(`${veh.icone} Permis ${veh.lettre} (${veh.nom}) · ${niveau.icone} Niveau ${niveau.nom} : ${niveau.resume}\nPaysage : ${decor.nom}. ${veh.conseil}\nRéussite : un tour avec au moins ${niveau.reussite}/${POINTS_PERMIS} points.`, 6000) }
  $('#accueil').remove()
  document.body.classList.toggle('deux', deux)
  $('#separation').style.display = deux ? 'block' : 'none'
  $('#aide').textContent = aide(deux)
  setTimeout(() => ($('#aide').hidden = true), 8000) // libère la place pour le moniteur ; H pour la revoir
  if (autoEcole && !salle && !voie) voie = 3.5 // auto-école : on roule à droite (taxis devant, ambulance qui double à gauche, péage)
  const joueurs = deux
    ? [creerJoueur(0, '#ff4a1c', -3.5, TOUCHES.j1, [0, 0.5], true), creerJoueur(1, '#2f7dff', 3.5, TOUCHES.j2, [0.5, 0.5], true)]
    : [creerJoueur(0, '#ff4a1c', voie, TOUCHES.solo, [0, 1], false)]
  if (modeCreneau) {
    preparerCreneau(joueurs[0])
    message('🅿️ Créneau : gare-toi en marche arrière dans le cadre blanc, entre les deux voitures.\nG = marche avant / arrière (ou les deux pouces 👍 / 👎). Chaque contact coûte 2 points.', 7000)
  }
  document.body.classList.toggle('avec-retro', retroActif && !deux)
  if (webcam) { if (vision.detecteur) pip.hidden = false; else demarrerVision(nbJoueurs) } // déjà ouverte par l'entraînement
  const majFantomes = salle && !deux ? lancerReseau(joueurs[0], salle) : null
  let modeVision = true

  addEventListener('keydown', (e) => {
    appuyees.add(e.code)
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Backspace'].includes(e.code)) e.preventDefault()
    if (e.repeat) return
    if (e.code === 'Escape' && replay) { fermerReplay(); return }
    if (e.code === 'Escape' && fenetreOuverte()) { fermerFenetre(); return }
    if (e.code === 'KeyM') { retroActif = !retroActif; document.body.classList.toggle('avec-retro', retroActif && !deux); return }
    if (e.code === 'KeyN' && modeCreneau) { const d = repere(creneau.c, -30, 3); Object.assign(joueurs[0].v, { x: d.x, z: d.z, cap: d.cap, vx: 0, vz: 0, rapport: 'D' }); Object.assign(creneau, { immobile: 0, debut: 0, fini: false }); joueurs[0].touchesCreneau = 0; message(''); return }
    if (e.code === 'KeyC') for (const j of joueurs) j.regard = j.regard === 'poursuite' ? 'cockpit' : 'poursuite'
    else if (e.code === 'KeyK') modeVision = !modeVision
    else if (e.code === 'KeyP') basculerPause()
    else if (e.code === 'KeyO') pip.hidden = !pip.hidden || !vision.video
    else if (e.code === 'KeyH') $('#aide').hidden = !$('#aide').hidden
    else if (e.code === 'KeyR') joueurs.forEach(replacer)
    else if (e.code === 'KeyN' && autoEcole) joueurs.forEach((j) => { j.moniteur = new Moniteur(parcours, piste.n, niveau.tolerance, veh); replacer(j) })
    else if (e.code === 'Escape') location.href = location.pathname + (salle ? `?salle=${salle}` : '') // menu, ou salon en jeu à distance
    else joueurs.forEach((j) => {
      if (j.touches.rapport.includes(e.code)) changerRapport(j)
      if (j.touches.regul.includes(e.code)) basculerRegulateur(j)
      if (j.touches.ceinture.includes(e.code)) basculerCeinture(j)
      if (j.touches.regulMoins.includes(e.code)) reglerRegulateur(j, -5)
      if (j.touches.regulPlus.includes(e.code)) reglerRegulateur(j, +5)
    })
  })
  addEventListener('keyup', (e) => appuyees.delete(e.code))
  addEventListener('blur', () => appuyees.clear())

  if (!meteo.nuit) activerOmbres() // une fois tout le décor posé
  let avantT = performance.now()
  $('#bouton-pause').hidden = false
  $('#bouton-son').hidden = false
  $('#bouton-pause').onclick = (e) => { basculerPause(); e.currentTarget.blur() }
  $('#reprendre').onclick = () => basculerPause()
  $('#menu').onclick = () => { location.href = location.pathname + (salle ? `?salle=${salle}` : '') }
  // Une erreur dans une image ne doit pas figer tout le jeu : on la signale une fois et on continue.
  let erreurVue = false
  renderer.setAnimationLoop(() => {
    try { image() } catch (e) { console.error(e); if (!erreurVue) { erreurVue = true; message(`Petit souci technique (le jeu continue) : ${e.message}`, 5000) } }
  })
  const image = () => {
    const maintenant = performance.now()
    const dt = Math.min((maintenant - avantT) / 1000, 1 / 20)
    avantT = maintenant
    majVision(nbJoueurs)
    majTuto(dt, modeVision && nbJoueurs === 1)
    if (!enPause) tempsJeu += dt
    if (Math.floor(tempsJeu / 10) !== Math.floor((tempsJeu - dt) / 10)) sauverStats()
    majFeux(tempsJeu)
    majPieton(tempsJeu)
    majGyrophares(tempsJeu)
    majClignotantsDecor(tempsJeu)
    if (!enPause) {
      const cmd = modeVision && vision.actif ? vision.commandes : joueurs.map(commandesVides)
      joueurs.forEach((j, k) => majJoueur(j, cmd[k] ?? commandesVides(), dt))
      majFantomes?.(dt)
      majPluie(dt, joueurs[0].cam.position.x, joueurs[0].cam.position.z)
    }
    if (deux) {
      const premier = joueurs.reduce((a, b) => (b.tours.tours * piste.n + b.indice > a.tours.tours * piste.n + a.indice ? b : a))
      joueurs.forEach((j) => { j.hud.place.textContent = j === premier ? '1er' : '2e' })
    }
    $('#vision').textContent = !webcam ? 'MODE CLAVIER'
      : vision.erreur || (!vision.pret ? `${vision.etape || 'Ouverture de la webcam…'}\nLe clavier marche déjà.`
      : `${modeVision ? 'VISION' : 'CLAVIER'} | règles\n${vision.fps.toFixed(1)} img/s  ${vision.ms.toFixed(1)} ms  `
        + vision.commandes.map((c, k) => `${deux ? `J${k + 1} : ` : 'mains : '}${c.mains} ${c.gestes.join(' ')}`).join(' | '))

    // Écran partagé : une caméra par moitié du canevas.
    const L = innerWidth, H = innerHeight
    renderer.setSize(L, H, false)
    suivreSoleil(joueurs[0].v.x, joueurs[0].v.z, replay ? replay.cam : joueurs[0].cam, replay ? null : joueurs[0].v.cap)
    if (replay) { // revoir sa conduite : une seule caméra, vue de haut
      majReplay(dt)
      replay.cam.aspect = L / H; replay.cam.updateProjectionMatrix()
      renderer.setScissorTest(false); renderer.setViewport(0, 0, L, H); renderer.render(scene, replay.cam)
      return
    }
    if (meteo.soir && !deux) { rendreCine(joueurs[0], L, H, dt); if (retroActif) dessinerRetro(joueurs[0], L, H); return }
    renderer.setScissorTest(true)
    for (const j of joueurs) {
      const x = j.vue[0] * L, w = j.vue[1] * L
      j.cam.aspect = w / H
      j.cam.updateProjectionMatrix()
      renderer.setViewport(x, 0, w, H)
      renderer.setScissor(x, 0, w, H)
      vueDedans(j, true); renderer.render(scene, j.cam); vueDedans(j, false)
    }
    if (retroActif && !deux) dessinerRetro(joueurs[0], L, H)
  }
}

/* ---------- Image « cinéma » (coucher de soleil) : halo doré sur les zones claires, flou de vitesse sur les bords,
   étalonnage chaud et contrasté, vignette. L'image est rendue dans une texture, puis retraitée en une passe. ---------- */
const cine = { cible: null, scene: new THREE.Scene(), cam: new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), mat: null, flou: 0 }
cine.mat = new THREE.ShaderMaterial({
  uniforms: { image: { value: null }, flou: { value: 0 }, pixel: { value: new THREE.Vector2(1, 1) }, soleil: { value: new THREE.Vector2(0.6, 0.6) } },
  vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
  fragmentShader: `
    uniform sampler2D image; uniform float flou; uniform vec2 pixel, soleil; varying vec2 vUv;
    vec3 lire(vec2 p) { return texture2D(image, clamp(p, 0.001, 0.999)).rgb; }
    void main() {
      vec2 c = vUv - vec2(0.5, 0.45);
      // flou de vitesse radial : nul au centre, fort sur les bords
      vec3 col = vec3(0.0); float poids = 0.0;
      for (int k = 0; k < 8; k++) { float t = float(k) / 7.0; float w = 1.0 - t * 0.6; col += lire(vUv - c * t * flou * 0.09 * length(c) * 2.0) * w; poids += w; }
      col /= poids;
      // halo : ce qui est très lumineux (HDR > 1) déborde en lumière dorée
      vec3 halo = vec3(0.0);
      // anneaux serrés et décalés (pas de copies visibles autour des objets)
      for (int k = 0; k < 12; k++) { for (int r = 1; r <= 3; r++) { float a = float(k) * 0.5236 + float(r) * 0.26; vec3 s = lire(vUv + vec2(cos(a), sin(a)) * pixel * float(r * r) * 3.0); halo += clamp(s - 1.3, 0.0, 0.6); } }
      col += halo / 36.0 * vec3(1.2, 0.9, 0.55);
      // voile du soleil (contre-jour)
      float d = distance(vUv, soleil); col += vec3(1.0, 0.78, 0.42) * 0.22 * smoothstep(0.55, 0.0, d);
      gl_FragColor = vec4(col, 1.0);
      #include <tonemapping_fragment>
      // étalonnage chaud, un peu plus de contraste, vignette
      vec3 g = gl_FragColor.rgb * vec3(1.04, 1.0, 0.9);
      g = mix(vec3(dot(g, vec3(0.3, 0.55, 0.15))), g, 1.18);
      g = clamp(g, 0.0, 1.0); g = g * g * (3.0 - 2.0 * g) * 0.35 + g * 0.65;
      g *= 1.0 - 0.5 * pow(length(vUv - 0.5) * 1.25, 2.2);
      gl_FragColor = vec4(g, 1.0);
      #include <colorspace_fragment>
    }`,
  depthTest: false, depthWrite: false, toneMapped: true,
})
cine.scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), cine.mat))
const projSoleil = new THREE.Vector3()
function rendreCine(j, L, H, dt) {
  if (!cine.cible || cine.cible.width !== L || cine.cible.height !== H) {
    cine.cible?.dispose(); cine.cible = new THREE.WebGLRenderTarget(L, H, { samples: 4, type: THREE.HalfFloatType }); cine.cible.texture.colorSpace = THREE.LinearSRGBColorSpace
  }
  const kmh = vitesse(j.v) * 3.6
  cine.flou += (Math.min(1, Math.max(0, (kmh - 25) / 90)) - cine.flou) * Math.min(1, dt * 3)
  projSoleil.copy(j.cam.position).addScaledVector(soleilDir, 500).project(j.cam)
  cine.mat.uniforms.soleil.value.set(projSoleil.z < 1 ? projSoleil.x * 0.5 + 0.5 : 0.5, projSoleil.z < 1 ? projSoleil.y * 0.5 + 0.5 : 2)
  Object.assign(cine.mat.uniforms, {}); cine.mat.uniforms.flou.value = cine.flou; cine.mat.uniforms.pixel.value.set(1 / L, 1 / H); cine.mat.uniforms.image.value = cine.cible.texture
  renderer.setScissorTest(false); renderer.setRenderTarget(cine.cible); renderer.setViewport(0, 0, L, H); vueDedans(j, true); renderer.render(scene, j.cam); vueDedans(j, false)
  renderer.setRenderTarget(null); renderer.setViewport(0, 0, L, H); renderer.render(cine.scene, cine.cam)
}

/* ---------- Rétroviseur : la vue arrière est rendue dans une petite image, puis affichée en miroir en haut de l'écran ---------- */
let retroActif = true, jeuLance = false
const retro = { cible: null, scene: new THREE.Scene(), cam: new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 2), quad: null }
function dessinerRetro(j, L, H) {
  const rw = Math.round(Math.min(380, L * 0.32)), rh = Math.round(rw / 3.3), haut = 84
  if (!retro.cible || retro.cible.width !== rw) {
    retro.cible?.dispose()
    retro.cible = new THREE.WebGLRenderTarget(rw, rh)
    if (!retro.quad) { retro.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial()); retro.quad.scale.x = -1; retro.quad.position.z = -1; retro.scene.add(retro.quad) } // scale −1 : image en miroir, comme un vrai rétro
    retro.quad.material.map = retro.cible.texture; retro.quad.material.needsUpdate = true
    Object.assign($('#retro').style, { width: `${rw}px`, height: `${rh}px`, top: `${haut}px`, marginLeft: `${-rw / 2}px` })
  }
  j.retro.aspect = rw / rh; j.retro.updateProjectionMatrix()
  j.modele.visible = false // on ne se voit pas soi-même dans le rétro
  renderer.setRenderTarget(retro.cible); renderer.setScissorTest(false); renderer.setViewport(0, 0, rw, rh)
  renderer.render(scene, j.retro)
  renderer.setRenderTarget(null)
  j.modele.visible = true
  renderer.setScissorTest(true)
  const x = Math.round((L - rw) / 2), y = H - haut - rh
  renderer.setViewport(x, y, rw, rh); renderer.setScissor(x, y, rw, rh)
  renderer.render(retro.scene, retro.cam)
}

/* ---------- Fenêtres de l'accueil (et de la pause) : quiz, bilan, classement, entraînement ---------- */
let pauseAvantFenetre = false, apresFermeture = null
const fenetreOuverte = () => !$('#fenetre').hidden
function ouvrirFenetre(titre, html, quandFerme = null) {
  if (!fenetreOuverte()) { pauseAvantFenetre = enPause; if (jeuLance) enPause = true }
  apresFermeture = quandFerme
  $('#fenetre-titre').textContent = titre; $('#fenetre-corps').innerHTML = html
  $('#fenetre').hidden = false; $('#fermer-fenetre').focus()
  return $('#fenetre-corps')
}
function fermerFenetre() {
  $('#fenetre').hidden = true; if (jeuLance) enPause = pauseAvantFenetre
  apresFermeture?.(); apresFermeture = null
}
$('#fermer-fenetre').onclick = fermerFenetre
$('#fenetre').onkeydown = (e) => e.key === 'Escape' && fermerFenetre()

/* Quiz du code : 4 niveaux, 8 questions, 6 bonnes réponses pour débloquer le suivant */
const imagePanneau = (p) => texturePanneau(p).image.toDataURL()
function ouvrirQuiz(nv = Math.min(lireQuiz(localStorage).debloque, NIVEAUX.length - 1)) {
  const etat = lireQuiz(localStorage)
  const onglets = NIVEAUX.map((n, k) => `<button type="button" class="onglet${k === nv ? ' actif' : ''}" data-nv="${k}" ${k > etat.debloque ? 'disabled' : ''}>${k > etat.debloque ? '🔒' : n.icone} ${n.nom}${etat.meilleurs[k] != null ? ` · ${etat.meilleurs[k]}/${QUESTIONS_PAR_QUIZ}` : ''}</button>`).join('')
  const corps = ouvrirFenetre('🧠 Quiz du code de la route', `<div class="onglets">${onglets}</div><div id="quiz-zone"></div>`)
  corps.querySelectorAll('.onglet').forEach((b) => (b.onclick = () => ouvrirQuiz(Number(b.dataset.nv))))
  const questions = tirerQuiz(nv)
  let k = 0, bonnes = 0
  const zone = corps.querySelector('#quiz-zone')
  const afficher = () => {
    if (k === questions.length) {
      const reussi = bonnes >= REUSSITE_QUIZ, debloque = noterQuiz(localStorage, nv, bonnes, NIVEAUX.length)
      zone.innerHTML = `<div class="quiz-fin"><p class="gros">${reussi ? '🎉' : '📚'} ${bonnes}/${questions.length}</p>
        <p>${reussi ? (debloque ? `Bravo ! Quiz ${NIVEAUX[nv + 1].nom} débloqué.` : 'Bravo, quiz réussi !') : `Il faut ${REUSSITE_QUIZ}/${questions.length} pour réussir. Relis les explications et réessaie.`}</p>
        <button type="button" id="quiz-encore">🔁 Recommencer</button> ${debloque ? '<button type="button" id="quiz-suivant">Quiz suivant →</button>' : ''}</div>`
      zone.querySelector('#quiz-encore').onclick = () => ouvrirQuiz(nv)
      zone.querySelector('#quiz-suivant')?.addEventListener('click', () => ouvrirQuiz(nv + 1))
      return
    }
    const q = questions[k]
    zone.innerHTML = `<p class="petit">Question ${k + 1}/${questions.length} · ${bonnes} bonne${bonnes > 1 ? 's' : ''}</p>
      ${q.panneau ? `<img class="quiz-panneau" src="${imagePanneau(q.panneau)}" alt="Panneau de la question" />` : ''}
      <p class="quiz-question">${escapeHtml(q.question)}</p>
      <div class="quiz-choix">${q.choix.map((c, n) => `<button type="button" data-n="${n}">${escapeHtml(c)}</button>`).join('')}</div>
      <p class="quiz-explication" aria-live="polite"></p>`
    const boutons = zone.querySelectorAll('.quiz-choix button')
    boutons[0].focus()
    boutons.forEach((b) => (b.onclick = () => {
      const juste = q.choix[Number(b.dataset.n)] === q.bonne
      if (juste) bonnes++
      boutons.forEach((x) => { x.disabled = true; if (q.choix[Number(x.dataset.n)] === q.bonne) x.classList.add('bonne') })
      if (!juste) b.classList.add('fausse')
      const ex = zone.querySelector('.quiz-explication')
      ex.innerHTML = `${juste ? '✅ Juste !' : '❌ Pas tout à fait.'} ${escapeHtml(q.explication)} <button type="button" id="quiz-suite">${k + 1 < questions.length ? 'Question suivante →' : 'Voir mon score'}</button>`
      const suite = ex.querySelector('#quiz-suite'); suite.focus()
      suite.onclick = () => { k++; afficher() }
    }))
  }
  afficher()
}

/* Tableau de bord : statistiques et graphiques de progression */
function ouvrirBilan() {
  const h = lireHistorique(localStorage), r = resumer(h), st = lireStats()
  const tuile = (v, l) => `<div class="tuile"><b>${v}</b><span>${l}</span></div>`
  const barres = TYPES_FAUTES.map(([id, nom]) => ({ etiquette: nom, valeur: r.parType[id] }))
  const pire = [...barres].sort((a, b) => b.valeur - a.valeur)[0]
  ouvrirFenetre('📊 Mon tableau de bord', `<div class="tuiles">${tuile(st.examens, 'examens passés')}${tuile(st.reussis, 'réussis')}${tuile(st.km.toFixed(1).replace('.', ','), 'km parcourus')}${tuile(Math.round(st.minutes), 'minutes de conduite')}</div>
    ${!h.length ? '<p class="vide">Passe un examen (un tour complet en auto-école) : tes graphiques apparaîtront ici.</p>' : `
    <h3>Tes fautes, par famille</h3>${pire?.valeur ? `<p class="petit">À travailler en priorité : <b>${pire.etiquette}</b>.</p>` : ''}${svgBarres(barres)}
    ${tableau(['Famille', 'Fautes'], barres.map((b) => [b.etiquette, b.valeur]))}
    <h3>Points du permis à chaque examen (sur 12)</h3>${svgCourbe(r.points, { yMax: 12, unite: 'pts', decimales: 0 })}
    ${tableau(['Examen', 'Date', 'Points'], r.points.map((p) => [p.x, p.date ?? '', p.y]))}
    <h3>Vitesse moyenne (km/h)</h3>${svgCourbe(r.vitesses, { unite: 'km/h', decimales: 0 })}
    ${tableau(['Examen', 'Vitesse moyenne'], r.vitesses.map((p) => [p.x, p.y]))}
    <h3>Temps de réaction au feu orange ou rouge (secondes, plus bas = mieux)</h3>${svgCourbe(r.reactions, { unite: 's', decimales: 2 })}
    ${tableau(['Examen', 'Réaction moyenne (s)'], r.reactions.map((p) => [p.x, p.y.toFixed(2).replace('.', ',')]))}`}`)
}

/* Classement : meilleurs scores (serveur si disponible, sinon cet appareil) */
const CLE_CLASSEMENT = 'mains-au-volant-classement'
function envoyerScore(score) {
  const local = (() => { try { return JSON.parse(localStorage.getItem(CLE_CLASSEMENT)) || [] } catch { return [] } })()
  local.push({ ...score, date: new Date().toLocaleDateString('fr-FR') })
  localStorage.setItem(CLE_CLASSEMENT, JSON.stringify(local.sort((a, b) => b.points - a.points || a.temps - b.temps).slice(0, 50)))
  fetch(api('classement'), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(score) }).catch(() => {})
}
async function ouvrirClassement(filtre = 'tous') {
  let liste = null, source = 'sur le serveur'
  try { const r = await fetch(api('classement')); if (r.ok && (r.headers.get('content-type') || '').includes('json')) liste = await r.json() } catch { /* hors ligne */ }
  if (!Array.isArray(liste)) { source = 'sur cet appareil (pas de serveur de classement)'; try { liste = JSON.parse(localStorage.getItem(CLE_CLASSEMENT)) || [] } catch { liste = [] } }
  const filtres = [['tous', 'Tous'], ...NIVEAUX.map((n) => [n.id, `${n.icone} ${n.nom}`]), ['creneau', '🅿️ Créneau']]
  const vus = liste.filter((e) => filtre === 'tous' || e.niveau === filtre).slice(0, 20)
  const nomNiveau = (id) => (id === 'creneau' ? '🅿️ Créneau' : NIVEAUX.find((n) => n.id === id)?.nom ?? id)
  const corps = ouvrirFenetre('🏆 Classement', `<div class="onglets">${filtres.map(([id, nom]) => `<button type="button" class="onglet${id === filtre ? ' actif' : ''}" data-f="${id}">${nom}</button>`).join('')}</div>
    <p class="petit">Meilleurs scores ${source}.</p>
    ${vus.length ? `<table class="classement"><thead><tr><th>#</th><th>Pilote</th><th>Permis</th><th>Épreuve</th><th>Points</th><th>Temps</th><th>Date</th></tr></thead><tbody>
    ${vus.map((e, k) => `<tr${e.nom === nomJoueur() ? ' class="moi"' : ''}><td>${k < 3 ? ['🥇', '🥈', '🥉'][k] : k + 1}</td><td>${escapeHtml(String(e.nom))}</td><td>${VEHICULES[e.cat]?.icone ?? ''} ${escapeHtml(String(e.cat))}</td><td>${escapeHtml(nomNiveau(e.niveau))}</td><td>${Number(e.points)}/12</td><td>${fmt(Number(e.temps))}</td><td>${escapeHtml(String(e.date ?? ''))}</td></tr>`).join('')}</tbody></table>`
    : '<p class="vide">Aucun score pour l’instant : passe un examen ou un créneau !</p>'}`)
  corps.querySelectorAll('.onglet').forEach((b) => (b.onclick = () => ouvrirClassement(b.dataset.f)))
}

/* Entraîner son propre modèle de gestes (réseau de neurones, dans le navigateur) */
const CLE_MODELE = 'mains-au-volant-modele', CLE_EXEMPLES = 'mains-au-volant-exemples'
let modeleGestes = null
try { const m = JSON.parse(localStorage.getItem(CLE_MODELE)); if (m?.actif) modeleGestes = ReseauGestes.depuisJSON(m.reseau) } catch { /* pas de modèle */ }
/** Reconnaissance d'un geste : ton modèle s'il est sûr de lui, sinon les règles. */
const reconnaitre = (p) => { if (!modeleGestes) return parRegles(p); const r = modeleGestes.predire(normaliser(p)); return r.confiance > 0.6 ? r.geste : parRegles(p) }
async function ouvrirEntrainement() {
  let exemples = []
  try { exemples = (JSON.parse(localStorage.getItem(CLE_EXEMPLES)) || []).map((e) => ({ x: Float32Array.from(e.x), y: e.y })) } catch { /* rien */ }
  const corps = ouvrirFenetre('🤖 Entraîner mon modèle de gestes', `
    <p class="petit">1. Pour chaque geste, clique « Enregistrer » et fais le geste devant la caméra pendant 3 secondes (bouge un peu la main, essaie les deux mains). 2. Clique « Entraîner ». 3. Active ton modèle pour le jeu.</p>
    <div class="ent-haut"><canvas id="ent-video" width="320" height="240" aria-label="Webcam avec les points de la main"></canvas>
      <div><p id="ent-etat" aria-live="polite">Ouverture de la webcam…</p><p id="ent-prediction" class="gros"></p></div></div>
    <table class="classement"><thead><tr><th>Geste</th><th>Exemples</th><th></th></tr></thead><tbody>
    ${GESTES_IA.map((g, k) => `<tr><td>${NOMS_GESTES[g]}</td><td id="ent-n${k}">0</td><td><button type="button" data-k="${k}" class="ent-rec">● Enregistrer 3 s</button></td></tr>`).join('')}</tbody></table>
    <p><button type="button" id="ent-go">🧠 Entraîner le réseau</button> <button type="button" id="ent-effacer">Effacer mes exemples</button>
      <label><input type="checkbox" id="ent-actif" ${modeleGestes ? 'checked' : ''}/> Utiliser mon modèle dans le jeu</label></p>
    <div id="ent-resultat"></div>`, () => { ouvert = false })
  let ouvert = true, enregistre = null
  const compter = () => GESTES_IA.forEach((_, k) => (corps.querySelector(`#ent-n${k}`).textContent = exemples.filter((e) => e.y === k).length))
  const sauver = () => localStorage.setItem(CLE_EXEMPLES, JSON.stringify(exemples.map((e) => ({ x: [...e.x].map((v) => +v.toFixed(3)), y: e.y }))))
  compter()
  const etat = corps.querySelector('#ent-etat'), pred = corps.querySelector('#ent-prediction'), cv = corps.querySelector('#ent-video'), g = cv.getContext('2d')
  corps.querySelectorAll('.ent-rec').forEach((b) => (b.onclick = () => { enregistre = { y: Number(b.dataset.k), debut: performance.now() + 1500 } }))
  corps.querySelector('#ent-effacer').onclick = () => { exemples = []; sauver(); compter() }
  corps.querySelector('#ent-actif').onchange = (e) => {
    const m = JSON.parse(localStorage.getItem(CLE_MODELE) || 'null')
    if (!m) { e.target.checked = false; etat.textContent = 'Entraîne d’abord un modèle.'; return }
    m.actif = e.target.checked; localStorage.setItem(CLE_MODELE, JSON.stringify(m))
    modeleGestes = m.actif ? ReseauGestes.depuisJSON(m.reseau) : null
    etat.textContent = m.actif ? '✅ Ton modèle sera utilisé dans le jeu (les règles prennent le relais s’il hésite).' : 'Le jeu utilise les règles.'
  }
  corps.querySelector('#ent-go').onclick = () => {
    const parClasse = GESTES_IA.map((_, k) => exemples.filter((e) => e.y === k).length)
    if (parClasse.filter((n) => n >= 20).length < 2) { etat.textContent = 'Enregistre au moins 2 gestes (20 exemples chacun) avant d’entraîner.'; return }
    const { apprentissage, validation } = separer(exemples)
    const reseau = new ReseauGestes(), X = apprentissage.map((e) => e.x), Y = apprentissage.map((e) => e.y), pertes = []
    let ep = 0
    const res = corps.querySelector('#ent-resultat')
    const etape = () => {
      for (let q = 0; q < 3 && ep < 60; q++, ep++) pertes.push({ x: ep + 1, y: reseau.epoque(X, Y, { taux: 0.05 }) })
      res.innerHTML = `<h3>Apprentissage : époque ${ep}/60</h3><p class="petit">La perte (erreur du réseau) doit baisser.</p>${svgCourbe(pertes, { unite: '', decimales: 3, nomX: 'époque' })}`
      if (ep < 60 && ouvert) return requestAnimationFrame(etape)
      const { precision, matrice } = evaluer(reseau, validation)
      localStorage.setItem(CLE_MODELE, JSON.stringify({ actif: corps.querySelector('#ent-actif').checked, reseau: reseau.versJSON(), precision }))
      if (corps.querySelector('#ent-actif').checked) modeleGestes = reseau
      const presents = GESTES_IA.map((_, k) => k).filter((k) => parClasse[k])
      res.innerHTML += `<h3>Résultat : ${(precision * 100).toFixed(0)} % de gestes bien reconnus</h3>
        <p class="petit">Mesuré sur ${validation.length} exemples gardés de côté (le réseau ne les a jamais vus). Lignes = geste fait, colonnes = geste reconnu ; la diagonale = bonnes réponses.</p>
        <table class="classement confusion"><thead><tr><th></th>${presents.map((k) => `<th>${NOMS_GESTES[GESTES_IA[k]].split(' ')[0]}</th>`).join('')}</tr></thead><tbody>
        ${presents.map((a) => `<tr><th>${NOMS_GESTES[GESTES_IA[a]]}</th>${presents.map((b) => `<td class="${a === b ? 'diag' : matrice[a][b] ? 'erreur' : ''}">${matrice[a][b]}</td>`).join('')}</tr>`).join('')}</tbody></table>
        <p>Coche « Utiliser mon modèle dans le jeu » pour piloter avec.</p>`
      reseau.precision = precision; essai = reseau
    }
    etape()
  }
  let essai = modeleGestes
  if (!vision.detecteur) { vision.classifieurs = [new Classifieur(reconnaitre)]; await demarrerVision(1); message('') }
  if (!vision.detecteur) { etat.textContent = vision.erreur || 'Webcam indisponible.'; return }
  pip.hidden = true // la petite webcam du jeu reste cachée : l'aperçu est dans la fenêtre
  etat.textContent = 'Webcam prête : montre ta main.'
  const boucle = () => {
    if (!ouvert) return
    const video = vision.video
    if (video.videoWidth) {
      const res = vision.detecteur.detectForVideo(video, performance.now())
      const mains = res.landmarks.map((pts) => pts.map((p) => [1 - p.x, p.y, p.z]))
      g.save(); g.scale(-1, 1); g.drawImage(video, -cv.width, 0, cv.width, cv.height); g.restore()
      g.strokeStyle = '#50dc78'; g.lineWidth = 2
      for (const p of mains) for (const [a, b] of LIAISONS) { g.beginPath(); g.moveTo(p[a][0] * cv.width, p[a][1] * cv.height); g.lineTo(p[b][0] * cv.width, p[b][1] * cv.height); g.stroke() }
      if (mains[0]) {
        const r = essai?.predire(normaliser(mains[0]))
        pred.textContent = r ? `${NOMS_GESTES[r.geste]} (${Math.round(r.confiance * 100)} %)` : `Règles : ${parRegles(mains[0])}`
      } else pred.textContent = ''
      if (enregistre) {
        const reste = (enregistre.debut - performance.now()) / 1000
        if (reste > 0) etat.textContent = `Prépare le geste « ${NOMS_GESTES[GESTES_IA[enregistre.y]]} »… ${Math.ceil(reste)}`
        else if (reste > -3) { for (const p of mains) exemples.push({ x: normaliser(p), y: enregistre.y }); etat.textContent = `● Enregistrement… ${Math.ceil(3 + reste)} s`; compter() }
        else { enregistre = null; sauver(); etat.textContent = 'Enregistré ! Passe au geste suivant.' }
      }
    }
    requestAnimationFrame(boucle)
  }
  boucle()
}

$('#ouvrir-quiz').onclick = () => ouvrirQuiz()
$('#ouvrir-bilan').onclick = ouvrirBilan
$('#ouvrir-classement').onclick = () => ouvrirClassement()
$('#ouvrir-entrainement').onclick = ouvrirEntrainement
$('#apres-revoir').onclick = revoirConduite
$('#apres-quiz').onclick = () => { $('#apres-examen').hidden = true; ouvrirQuiz() }
$('#apres-bilan').onclick = () => { $('#apres-examen').hidden = true; ouvrirBilan() }
$('#apres-fermer').onclick = () => ($('#apres-examen').hidden = true)
$('#replay-fermer').onclick = fermerReplay
$('#replay-debut').onclick = () => { if (replay) replay.k = 0 }
document.querySelectorAll('#replay [data-vitesse]').forEach((b) => (b.onclick = () => { if (replay) replay.vitesse = Number(b.dataset.vitesse) }))
const majBoutonSon = () => { $('#bouton-son').textContent = son.actif ? '🔊' : '🔇'; $('#bouton-son').setAttribute('aria-label', son.actif ? 'Couper le son' : 'Remettre le son') }
$('#bouton-son').onclick = (e) => { demarrerSon(); basculerSon(); majBoutonSon(); e.currentTarget.blur() }
majBoutonSon()

$('#solo').onclick = () => demarrer(1)
$('#creer-salle').onclick = () => ouvrirSalon(nouveauCode())
$('#distance').onclick = () => { if (nettoyerCode($('#salle').value)) ouvrirSalon($('#salle').value); else $('#salle').focus() }
$('#salle').onkeydown = (e) => e.key === 'Enter' && $('#distance').click()
// Lien direct : ?joueurs=2&clavier pour sauter l'accueil.
const params = new URLSearchParams(location.search)
if (params.has('clavier')) $('#webcam').checked = false
if (params.get('mode') === 'course') $('#mode-course').checked = true
if (params.get('mode') === 'creneau') $('#mode-creneau').checked = true

// Menu des niveaux : débutant → expert, les suivants se débloquent en réussissant l'examen.
if (VEHICULES[params.get('categorie')]) { categorie = params.get('categorie'); veh = VEHICULES[categorie] }
const niveauParam = NIVEAUX.find((nv) => nv.id === params.get('niveau'))
niveau = niveauParam ?? NIVEAUX[niveauDebloque()]
function afficherCategories() {
  const permis = lirePermis()
  $('#categories').innerHTML = CATS.map((cat) => {
    const v = VEHICULES[cat], ouverte = categorieDebloquee(cat, permis.niveaux)
    return `<button type="button" data-cat="${cat}" class="categorie${cat === categorie ? ' choisi' : ''}" ${ouverte ? '' : 'disabled'} aria-pressed="${cat === categorie}">
      <span class="lettre">${cat}</span><span>${v.icone} ${v.nom}</span><small>${ouverte ? `${rangCategorie(permis, cat)}/${NIVEAUX.length} niveaux` : '🔒 après B niv. 2'}</small></button>`
  }).join('')
  $('#categories').querySelectorAll('button').forEach((b) => (b.onclick = () => {
    categorie = b.dataset.cat; veh = VEHICULES[categorie]
    niveau = NIVEAUX[niveauDebloque()]
    afficherCategories(); afficherNiveaux(); reglagesDuNiveau()
  }))
}
function afficherNiveaux() {
  const max = niveauDebloque()
  $('#niveaux').innerHTML = NIVEAUX.map((nv, k) => `<button type="button" data-k="${k}" class="niveau${nv === niveau ? ' choisi' : ''}"
    ${k > max && nv !== niveauParam ? 'disabled' : ''} aria-pressed="${nv === niveau}">
    <b>${k > max && nv !== niveauParam ? '🔒' : nv.icone} ${k + 1}. ${nv.nom}</b><small>${nv.resume}</small></button>`).join('')
  $('#niveaux').querySelectorAll('button').forEach((b) => (b.onclick = () => { niveau = NIVEAUX[b.dataset.k]; afficherNiveaux(); reglagesDuNiveau() }))
  $('#niveaux').hidden = !$('#mode-auto').checked
  $('#categories').hidden = false
}
afficherNiveaux()
afficherCategories()

// Réglages des obstacles : proposés selon le niveau, modifiables à la main.
function reglagesDuNiveau() {
  $('#nb-obstacles').value = niveau.obstacles
  $('#chauffard').value = ['lent', 'normal', 'rapide', 'fou'][NIVEAUX.indexOf(niveau)]
  $('#nb-chauffards').value = [1, 2, 2, 3][NIVEAUX.indexOf(niveau)]
  $('#nb-chauffards').oninput()
  $('#nb-taxis').value = [1, 1, 2, 2][NIVEAUX.indexOf(niveau)]
  $('#nb-taxis').oninput()
  $('#nb-obstacles').oninput()
}
$('#nb-obstacles').max = MAX_OBSTACLES
$('#nb-taxis').oninput = () => { $('#nb-taxis-val').textContent = $('#nb-taxis').value }
$('#nb-chauffards').oninput = () => { $('#nb-chauffards-val').textContent = $('#nb-chauffards').value }
$('#nb-obstacles').oninput = () => { $('#nb-obstacles-val').textContent = $('#nb-obstacles').value }
reglagesDuNiveau()

/* ---------- Leçon « Code de la route » : chaque panneau du jeu, ce qu'il veut dire, ce que coûte la faute ---------- */
const LECONS = [
  [{ type: 'limite', valeur: 50 }, 'Limitation de vitesse', 'Vitesse maximale autorisée, jusqu’au prochain panneau de limitation. En agglomération c’est en général 50 km/h, sur route 90 km/h.', 'Plus de 1,5 s au-dessus : −1 pt'],
  [{ type: 'limite', valeur: 30, ecole: true }, 'Zone école à 30', 'Des enfants peuvent traverser sans regarder. Roule à 30 km/h maximum et anticipe.', 'Excès de vitesse : −1 pt'],
  [{ type: 'stop' }, 'STOP', 'Arrêt complet obligatoire (0 km/h) avant la ligne blanche, même si la route est vide. Regarde à gauche et à droite, puis repars.', 'STOP non respecté : −4 pts'],
  [{ type: 'cedez' }, 'Cédez le passage', 'Tu dois laisser passer les véhicules de la route que tu croises. Pas d’arrêt obligatoire, mais ralentis fortement.', 'Passer à plus de 20 km/h : −2 pts'],
  [{ type: 'pieton' }, 'Passage piéton', 'Les piétons qui traversent ou s’apprêtent à traverser sont prioritaires. Ralentis et sois prêt·e à t’arrêter.', 'Passer à plus de 30 km/h : −2 pts'],
  [{ type: 'virage_droite' }, 'Virage dangereux à droite', 'Le virage est serré. Ralentis AVANT d’entrer dans le virage, pas pendant : freiner en tournant fait déraper.', 'Sortie de route : −1 pt'],
  [{ type: 'virage_gauche' }, 'Virage dangereux à gauche', 'Même règle : on freine en ligne droite, on tourne ensuite, on réaccélère en sortie.', 'Sortie de route : −1 pt'],
  [{ type: 'radar' }, 'Contrôle radar', 'Un radar automatique mesure ta vitesse un peu plus loin. Vérifie ton compteur : au-dessus de la limite, il flashe.', 'Flashé : −2 pts'],
  [{ type: 'feu' }, 'Feu tricolore', 'Rouge : arrêt obligatoire avant la ligne. Orange : arrête-toi, sauf si freiner serait dangereux. Vert : tu passes, prudemment.', 'Feu rouge grillé : −4 pts'],
  [{ type: 'ralentisseur' }, 'Ralentisseur (dos d’âne)', 'Une bosse sur la route pour faire ralentir, souvent près des écoles et des quartiers.', 'Plus de 30 km/h : −1 pt et ça secoue'],
  [{ type: 'travaux' }, 'Travaux', 'Chantier plus loin : voie rétrécie, ouvriers, cônes. Ralentis et sois attentif·ve.', 'Annonce les chantiers'],
  [{ type: 'glissant' }, 'Chaussée glissante', 'Pluie, huile, sable : la voiture adhère moins. Freine en douceur et évite les coups de volant.', 'Panneau de danger'],
  [{ type: 'animaux' }, 'Passage d’animaux', 'Un animal peut traverser. Ralentis, surtout la nuit, et ne fais pas d’écart brusque.', 'Panneau de danger'],
  [{ type: 'priorite_droite' }, 'Intersection, priorité à droite', 'Au croisement, tu laisses passer les véhicules qui arrivent de ta droite.', 'Panneau de danger'],
  [{ type: 'depassement_interdit' }, 'Dépassement interdit', 'Interdit de doubler les véhicules à moteur (sauf deux-roues) jusqu’à la fin de l’interdiction.', 'Panneau d’interdiction'],
  [{ type: 'priorite' }, 'Route prioritaire', 'Tu es sur une route à priorité : aux intersections, ce sont les autres qui te cèdent le passage.', 'À connaître (pas sur le circuit)'],
  [{ type: 'sens_interdit' }, 'Sens interdit', 'Interdit d’entrer dans cette rue : elle est en sens unique dans l’autre direction.', 'À connaître (pas sur le circuit)'],
  [{ type: 'stationnement_interdit' }, 'Stationnement interdit', 'Tu peux t’arrêter un instant (déposer quelqu’un), mais pas te garer.', 'À connaître (pas sur le circuit)'],
  [{ type: 'giratoire' }, 'Carrefour giratoire', 'Rond-point : tu cèdes le passage aux voitures déjà engagées dans l’anneau, puis tu tournes dans le sens de la flèche.', 'À connaître (pas sur le circuit)'],
  [{ type: 'obligation_droite' }, 'Obligation de tourner à droite', 'Panneau bleu rond = obligation. Ici, tu dois aller à droite.', 'À connaître (pas sur le circuit)'],
  [{ type: 'fin_limitation' }, 'Fin de limitation', 'La limitation indiquée s’arrête : la vitesse redevient celle de la route (50 en ville, 80 ou 90 hors ville).', 'À connaître (pas sur le circuit)'],
  [null, 'Comment freiner', 'Avec les mains : ouvre les mains face à la caméra (2 mains ouvertes = freinage fort ; une seule ouverte, l’autre en poing = ralentir doucement). Pour reculer (après un accrochage) : arrêté, garde les mains ouvertes une seconde, la voiture passe en marche arrière et recule ; un poing la fait repartir en avant. Au clavier : flèche ↓ ou S. À la souris : maintiens le bouton 🛑 FREIN. Lâche d’abord le gaz (plus de poing), puis freine progressivement ; les feux stop s’allument.', 'Freiner trop tard = obstacle, taxi ou feu rouge…', '🛑'],
  [null, 'Taxi qui s’arrête', 'Un taxi peut s’arrêter d’un coup pour prendre un client (feux de détresse orange). Reste à 2 secondes derrière lui : quand il passe un poteau, compte « un… deux… » avant de passer le même poteau.', 'Collision : −2 pts · rester collé 3 s : −1 pt', '🚕'],
  [null, 'Permis A : moto', 'Casque obligatoire (la police le vérifie). La moto accélère fort mais glisse vite : freine en douceur, surtout sous la pluie, et penche-toi dans les virages.', 'Sans casque au contrôle : −3 pts', '🏍️'],
  [null, 'Permis B : voiture', 'Le permis de base. Ceinture attachée avant de démarrer, respect des limitations et des priorités.', 'Sans ceinture au contrôle : −3 pts', '🚗'],
  [null, 'Permis C : camion', 'Véhicule lourd : 80 km/h maximum même sur une route à 90, freinage beaucoup plus long, virages larges. Il faut le permis B (niveau 2) pour commencer.', 'Excès au-dessus de 80 : −1 pt', '🚚'],
  [null, 'Permis D : bus', 'Tu transportes des passagers : démarre, freine et tourne en douceur. 80 km/h maximum. Il faut le permis B (niveau 2) pour commencer.', 'Excès au-dessus de 80 : −1 pt', '🚌'],
  [null, 'Voiture en panne', 'Un triangle rouge posé sur la route l’annonce. Ralentis, regarde si la voie d’à côté est libre et contourne largement : quelqu’un peut en sortir.', 'Percutée : −1 pt', '🚙'],
  [null, 'Nid-de-poule', 'Un trou dans la route. Ralentis et contourne-le si c’est possible sans danger : à pleine vitesse, il peut crever un pneu.', 'Pris dedans : −1 pt', '🕳️'],
  [null, 'Animal sur la route', 'Vache, chèvre, mouton… Un animal peut bouger à tout moment. Ralentis fort et contourne doucement.', 'Percuté : −2 pts', '🐄'],
  [null, 'Piéton qui traverse', 'Au passage piéton, le piéton est prioritaire : s’il traverse, tu t’arrêtes et tu attends qu’il soit passé.', 'Ne pas le laisser passer : −4 pts · le renverser : −6 pts', '🚶🏾‍♀️'],
  [null, 'Chauffard à contresens', 'Une voiture arrive en face sur ta voie. Ne panique pas : ralentis, serre l’autre côté au dernier moment et reste sur la route.', 'Accident : −2 pts'],
  [null, 'Chantier (cônes, barrières)', 'Une voie est fermée. Ralentis, change de voie à l’avance et contourne l’obstacle sans le toucher.', 'Obstacle percuté : −1 pt'],
  [{ type: 'bus_scolaire' }, 'Bus scolaire arrêté', 'Feux orange qui clignotent : des enfants montent ou descendent et peuvent surgir devant le bus. Passe à 30 km/h maximum, prêt·e à freiner.', 'Plus de 30 km/h : −2 pts'],
  [{ type: 'limite', valeur: 30, marche: true }, 'Marché au bord de la route', 'Étals, vendeuses, clients qui traversent sans prévenir : 30 km/h maximum et regarde les bas-côtés.', 'Excès de vitesse : −1 pt · piéton renversé : −6 pts'],
  [null, 'Ambulance (sirène)', 'Tu entends la sirène et tu la vois dans le rétro : serre-toi à droite et laisse-la passer. Ne freine pas brutalement devant elle.', 'La gêner : −2 pts', '🚑'],
  [null, 'Moto qui remonte la file', 'Une moto peut te doubler entre les files. Avant de te déporter, regarde ton rétroviseur.', 'Choc : −2 pts', '🛵'],
  [null, 'Rétroviseur', 'En haut de l’écran : ce qui arrive derrière toi (l’image est inversée, comme un vrai rétro). Touche M pour l’afficher ou le cacher.', 'Regarde-le avant de changer de voie', '🪞'],
  [{ type: 'peage' }, 'Péage', 'Route payante : arrête-toi complètement devant la barrière, tu paies (le tarif dépend du véhicule : moto 500 F, voiture 1 000 F, bus 2 000 F, camion 3 000 F), elle se lève, puis tu repars.', 'Passer sans s’arrêter : −4 pts'],
  [{ type: 'chaussee' }, 'Chaussée déformée', 'Route abîmée : des nids-de-poule sur les deux voies. Ralentis, regarde loin devant et passe à 30 km/h maximum ; les trous secouent la voiture.', 'Plus de 30 km/h sur la route abîmée : −1 pt (une seule fois)'],
  [null, 'Pont', 'Sur le pont, pas d’arrêt ni de dépassement risqué : garde ta voie, le vent et les parapets ne pardonnent pas.', 'Toucher le parapet : −2 pts', '🌉'],
  [null, 'Créneau', 'Arrête-toi à hauteur de la voiture de devant, passe la marche arrière, braque vers le trottoir en reculant, puis contre-braque pour te redresser. Touche N pour recommencer.', 'Chaque contact : −2 pts', '🅿️'],
]
$('#code').innerHTML = `<div class="feuille" role="dialog" aria-modal="true" aria-labelledby="titre-code">
  <h2 id="titre-code">📖 Code de la route du jeu</h2>
  <p>Ton permis commence à ${POINTS_PERMIS} points. Chaque faute en retire. Un tour complet = un examen :
  ${NIVEAUX.map((nv) => `${nv.icone} ${nv.nom} ≥ ${nv.reussite} pts`).join(' · ')}.</p>
  ${LECONS.map(([p, titre, texte, faute, icone]) => `<div class="lecon">
    ${p ? `<img alt="" src="${texturePanneau(p).image.toDataURL()}">` : `<span class="cones">${icone ?? (titre.startsWith('Chauffard') ? '🚘' : '🚧')}</span>`}
    <div><b>${titre}</b><p>${texte}</p><small>${faute}</small></div></div>`).join('')}
  <h3>Les bons réflexes</h3>
  <ul><li>Regarde loin devant : le moniteur annonce le prochain panneau en bleu, lis-le.</li>
  <li>Garde un œil sur le compteur : la limitation en cours est dans le rond rouge à côté.</li>
  <li>Attache ta ceinture avant de partir (3 doigts levés devant la caméra, bouton 🔓 Ceinture ou touche B). Au contrôle de police, arrête-toi : sans ceinture, −3 pts ; sans t’arrêter, −4 pts.</li>
  <li>Le bouton ⏱ Régulateur (ou V) garde la vitesse de la limitation pour toi. Freiner le coupe.</li>
  <li>Mains ouvertes = frein. Pour le STOP, garde les mains ouvertes jusqu’à 0 km/h.</li></ul>
  <button id="fermer-code">J’ai compris</button></div>`
/** Carte du permis virtuel, au format carte bancaire. Elle évolue avec la progression (catégories, statut, stats).
    C'est clairement une carte de jeu : aucun emblème officiel, mention « fictif » visible. */
const STATUTS = ['ÉLÈVE CONDUCTEUR', 'PERMIS DÉBUTANT', 'PERMIS INTERMÉDIAIRE', 'PERMIS CONFIRMÉ', 'PERMIS EXPERT']
const COULEURS_STATUT = ['#8a94a6', '#1f9d55', '#d4a017', '#e07a1f', '#c21a1a']
/** Statut affiché : la catégorie et le niveau les plus hauts obtenus. */
function statutPermis(permis) {
  let best = null
  for (const cat of CATS) { const r = rangCategorie(permis, cat); if (r && (!best || r > best.r)) best = { cat, r } }
  return best ? { texte: `PERMIS ${best.cat} · ${NIVEAUX[best.r - 1].nom.toUpperCase()}`, couleur: COULEURS_STATUT[best.r] } : { texte: STATUTS[0], couleur: COULEURS_STATUT[0] }
}
async function dessinerPermis(cv) {
  const permis = lirePermis(), st = lireStats(), g = cv.getContext('2d'), L = cv.width, H = cv.height
  const prenom = localStorage.getItem('mains-au-volant-prenom') || 'Pilote'
  const dates = CATS.flatMap((c) => NIVEAUX.map((nv) => permis.niveaux[c]?.[nv.id]?.date).filter(Boolean))
  const total = CATS.reduce((t, c) => t + rangCategorie(permis, c), 0), totalMax = CATS.length * NIVEAUX.length
  g.clearRect(0, 0, L, H)
  g.save(); g.beginPath(); g.roundRect(0, 0, L, H, 28); g.clip()
  const fond = g.createLinearGradient(0, 0, L, H); fond.addColorStop(0, '#fde8ef'); fond.addColorStop(0.5, '#f4f0fb'); fond.addColorStop(1, '#e2eefc')
  g.fillStyle = fond; g.fillRect(0, 0, L, H)
  g.strokeStyle = '#c9b6d822'; g.lineWidth = 1
  for (let k = 0; k < 32; k++) { g.beginPath(); for (let x = 0; x <= L; x += 8) g.lineTo(x, 120 + k * 16 + Math.sin(x / 38 + k * 0.6) * 12); g.stroke() }
  const bandeau = g.createLinearGradient(0, 0, L, 0); bandeau.addColorStop(0, '#13285c'); bandeau.addColorStop(1, '#2a4f9e')
  g.fillStyle = bandeau; g.fillRect(0, 0, L, 92)
  g.fillStyle = '#fff'; g.font = '800 30px system-ui'; g.fillText('PERMIS DE CONDUIRE VIRTUEL', 32, 46)
  g.font = '500 16px system-ui'; g.fillStyle = '#c8d6f5'; g.fillText('Auto-école « Mains au Volant » · carte de jeu', 32, 74)
  const statut = statutPermis(permis)
  g.font = '800 16px system-ui'; const ls = g.measureText(statut.texte).width + 32
  g.fillStyle = statut.couleur; g.beginPath(); g.roundRect(L - ls - 28, 30, ls, 34, 17); g.fill()
  g.fillStyle = '#fff'; g.fillText(statut.texte, L - ls - 12, 53)
  // Photo
  const px = 32, py = 116, pw = 190, ph = 240
  g.fillStyle = '#fff'; g.beginPath(); g.roundRect(px - 6, py - 6, pw + 12, ph + 12, 14); g.fill()
  if (permis.photo) {
    const im = new Image(); im.src = permis.photo
    await im.decode().catch(() => {})
    g.save(); g.beginPath(); g.roundRect(px, py, pw, ph, 10); g.clip(); g.drawImage(im, px, py, pw, ph); g.restore()
  } else {
    g.fillStyle = '#dfe4ec'; g.beginPath(); g.roundRect(px, py, pw, ph, 10); g.fill()
    g.fillStyle = '#aab3c2'; g.beginPath(); g.arc(px + pw / 2, py + 92, 46, 0, 7); g.fill()
    g.beginPath(); g.ellipse(px + pw / 2, py + ph, 86, 80, 0, Math.PI, 0); g.fill()
    g.fillStyle = '#6b7586'; g.font = '13px system-ui'; g.textAlign = 'center'; g.fillText('photo à la 1re réussite', px + pw / 2, py + ph - 12); g.textAlign = 'left'
  }
  const num = 'MAV-' + [...(prenom + (dates[0] ?? ''))].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7).toString(36).toUpperCase().padStart(7, '0').slice(0, 7)
  const champ = (n, etiquette, valeur, x, y, taille = 24) => {
    g.fillStyle = '#6b7586'; g.font = '600 13px system-ui'; g.fillText(`${n}. ${etiquette.toUpperCase()}`, x, y)
    g.fillStyle = '#13213f'; g.font = `700 ${taille}px system-ui`; g.fillText(valeur, x, y + taille + 4)
  }
  const cx = 256
  champ(1, 'Titulaire', prenom, cx, 128, 30)
  champ(2, 'N° de permis', total ? num : '— (aucune catégorie)', cx, 196, 20)
  champ(3, 'Délivré le', dates[0] ?? '—', cx + 300, 196, 20)
  // Progression globale
  g.fillStyle = '#6b7586'; g.font = '600 13px system-ui'; g.fillText('4. PROGRESSION', cx, 258)
  const bw = L - cx - 40
  g.fillStyle = '#d9dee8'; g.beginPath(); g.roundRect(cx, 268, bw, 14, 7); g.fill()
  if (total) { g.fillStyle = statut.couleur; g.beginPath(); g.roundRect(cx, 268, Math.max(14, (bw * total) / totalMax), 14, 7); g.fill() }
  g.fillStyle = '#13213f'; g.font = '600 15px system-ui'; g.fillText(`${total}/${totalMax} examens de catégorie validés`, cx, 304)
  // 9. Catégories : une ligne par véhicule, 4 pastilles de niveau
  g.fillStyle = '#6b7586'; g.font = '600 13px system-ui'; g.fillText('9. CATÉGORIES', 32, 392)
  CATS.forEach((cat, r) => {
    const v = VEHICULES[cat], y = 404 + r * 40, rang = rangCategorie(permis, cat), ouverte = categorieDebloquee(cat, permis.niveaux)
    g.fillStyle = r % 2 ? '#ffffff88' : '#ffffffcc'; g.beginPath(); g.roundRect(32, y, L - 64, 34, 8); g.fill()
    g.fillStyle = rang ? '#13285c' : '#9aa3b2'; g.beginPath(); g.roundRect(40, y + 4, 34, 26, 6); g.fill()
    g.fillStyle = '#fff'; g.font = '900 18px system-ui'; g.textAlign = 'center'; g.fillText(cat, 57, y + 24); g.textAlign = 'left'
    g.fillStyle = '#13213f'; g.font = '700 17px system-ui'; g.fillText(`${v.icone} ${v.nom}`, 86, y + 24)
    NIVEAUX.forEach((nv, k) => {
      const ok = permis.niveaux[cat]?.[nv.id], x = 260 + k * 150
      g.fillStyle = ok ? COULEURS_STATUT[k + 1] : '#d9dee8'; g.beginPath(); g.arc(x, y + 17, 8, 0, 7); g.fill()
      g.fillStyle = ok ? '#13213f' : '#9aa3b2'; g.font = `${ok ? 700 : 500} 13px system-ui`
      g.fillText(ok ? `${nv.nom} ${ok.points}/12` : nv.nom, x + 14, y + 22)
    })
    if (!ouverte) { g.fillStyle = '#6b7586'; g.font = 'italic 13px system-ui'; g.textAlign = 'right'; g.fillText('🔒 après le B niveau 2', L - 44, y + 22); g.textAlign = 'left' }
  })
  g.fillStyle = '#13213f'; g.font = '600 14px system-ui'
  g.fillText(`Examens réussis ${st.reussis}/${st.examens}  ·  ${st.km.toFixed(1).replace('.', ',')} km  ·  ${Math.round(st.minutes)} min  ·  ${st.fautes} fautes`, 32, H - 46)
  g.font = 'italic 30px "Snell Roundhand", "Brush Script MT", cursive'; g.fillStyle = '#1d3f8a'
  g.fillText(prenom, L - 40 - g.measureText(prenom).width, H - 44)
  g.strokeStyle = '#1d3f8a55'; g.lineWidth = 1; g.beginPath(); g.moveTo(L - 260, H - 38); g.lineTo(L - 36, H - 38); g.stroke()
  g.fillStyle = '#a3172f'; g.font = 'italic 12px system-ui'
  g.fillText('Document fictif, sans valeur légale : récompense du jeu « Mains au Volant ».', 32, H - 16)
  g.restore()
}

/** Bloc « Ta progression » de l'accueil. */
function afficherProgression() {
  const permis = lirePermis(), st = lireStats(), statut = statutPermis(permis)
  $('#progression').innerHTML = `<div class="ligne"><b>Ta progression</b><span>${statut.texte}</span></div>
    ${CATS.map((cat) => { const r = rangCategorie(permis, cat); return `<div class="cat-ligne"><span>${VEHICULES[cat].icone} ${cat}</span>
      <div class="barre-fond" role="progressbar" aria-valuemin="0" aria-valuemax="${NIVEAUX.length}" aria-valuenow="${r}" aria-label="Permis ${cat}">
      <div class="barre-plein" style="width:${(r / NIVEAUX.length) * 100}%;background:${COULEURS_STATUT[r]}"></div></div><small>${r}/${NIVEAUX.length}</small></div>` }).join('')}
    <small>Examens réussis ${st.reussis}/${st.examens} · ${st.km.toFixed(1).replace('.', ',')} km · ${Math.round(st.minutes)} min de conduite</small>`
}
afficherProgression()

$('#prenom').value = localStorage.getItem('mains-au-volant-prenom') || ''
$('#prenom').oninput = () => localStorage.setItem('mains-au-volant-prenom', $('#prenom').value.trim())
$('#ouvrir-permis').onclick = async () => { $('#permis').hidden = false; await dessinerPermis($('#carte-permis')); $('#fermer-permis').focus() }
$('#fermer-permis').onclick = () => { $('#permis').hidden = true; $('#ouvrir-permis').focus() }
$('#permis').onkeydown = (e) => e.key === 'Escape' && $('#fermer-permis').click()
$('#telecharger-permis').onclick = () => {
  const a = document.createElement('a'); a.download = 'permis-virtuel.png'; a.href = $('#carte-permis').toDataURL('image/png'); a.click()
}
$('#ouvrir-code').onclick = () => { $('#code').hidden = false; $('#fermer-code').focus() }
$('#fermer-code').onclick = () => { $('#code').hidden = true; $('#ouvrir-code').focus() }
$('#code').onkeydown = (e) => e.key === 'Escape' && $('#fermer-code').click()
$('#refaire-tuto').onclick = () => { localStorage.removeItem(CLE_TUTO); $('#refaire-tuto').textContent = '✓ Le tutoriel se lancera au prochain départ' }
$('#ouvrir-gestes').onclick = () => { $('#gestes').hidden = false; $('#fermer-gestes').focus({ preventScroll: true }) } // s'ouvre en haut de la liste
$('#fermer-gestes').onclick = () => { $('#gestes').hidden = true; $('#ouvrir-gestes').focus() }
$('#gestes').onkeydown = (e) => e.key === 'Escape' && $('#fermer-gestes').click()
$('#mode-auto').onchange = $('#mode-course').onchange = $('#mode-creneau').onchange = afficherNiveaux
// Le jeu à plusieurs a besoin de serveur.py (/salle) ; en ligne (site statique), on l'explique au lieu de le proposer.
const serveurSalles = fetch(api('adresse')).then((r) => r.ok && (r.headers.get('content-type') || '').includes('json')).catch(() => false) // un site statique renvoie une page HTML
serveurSalles.then((ok) => {
  const bloc = $('#distance-bloc') // absent si la course a déjà démarré (menu retiré)
  if (!ok && bloc) bloc.innerHTML = '<legend>🌐 Jouer à plusieurs</legend><p style="font-size:14px;margin:0">Le jeu à plusieurs (salle, invitation, départ commun) se lance en local sur le même Wi-Fi : <code>python3 serveur.py --reseau</code>.</p>'
})
// Lien d'invitation ?salle=CODE : on arrive directement dans le salon (avec ?joueurs=1 : directement en course, pour les tests).
if (params.has('joueurs')) demarrer(1, nettoyerCode(params.get('salle') || ''))
else if (params.get('salle')) serveurSalles.then((ok) => ok && ouvrirSalon(params.get('salle')))

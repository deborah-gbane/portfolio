// Moto, camion et bus détaillés, construits en géométrie (aucune marque réelle). Avant = +z.
// Même contrat que les autres modèles : userData.avant (roues qui braquent), userData.feuxStop, userData.corps (moto qui se penche).
import * as THREE from 'three'
import { cavalier, roueDetaillee, suivreRoues, ombreContact } from './realisme.js'

const std = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.5, ...o })
const M = {
  noir: std('#0d0d0f', { roughness: 0.75 }), satin: std('#17181b', { roughness: 0.4, metalness: 0.4 }), chrome: std('#d4d7da', { metalness: 1, roughness: 0.14 }), alu: std('#8d9196', { metalness: 0.9, roughness: 0.35 }),
  vitre: new THREE.MeshPhysicalMaterial({ color: '#070b0e', roughness: 0.04, clearcoat: 1, ior: 1.6 }), cuir: std('#121213', { roughness: 0.62 }), gomme: std('#0a0a0b', { roughness: 0.9 }),
}
const laque = (c) => new THREE.MeshPhysicalMaterial({ color: c, metalness: 0.35, roughness: 0.36, clearcoat: 1, clearcoatRoughness: 0.04 })
const lampe = (c, f = 1.2) => std(c, { emissive: c, emissiveIntensity: f, roughness: 0.25 })
const pose = (p, geo, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.castShadow = o.receiveShadow = true; p.add(o); return o }
const boite = (p, sx, sy, sz, x, y, z, m) => pose(p, new THREE.BoxGeometry(sx, sy, sz), m, x, y, z)
/** Boîte aux arêtes arrondies (x, y, z = tailles). */
function coffre(sx, sy, sz, r) {
  const f = new THREE.Shape(), a = sx / 2 - r, b = sy / 2 - r, R = 0.0001 + r * 0.6
  f.moveTo(-a + R, -b); f.lineTo(a - R, -b); f.quadraticCurveTo(a, -b, a, -b + R); f.lineTo(a, b - R); f.quadraticCurveTo(a, b, a - R, b); f.lineTo(-a + R, b); f.quadraticCurveTo(-a, b, -a, b - R); f.lineTo(-a, -b + R); f.quadraticCurveTo(-a, -b, -a + R, -b)
  return new THREE.ExtrudeGeometry(f, { depth: sz - 2 * r, bevelEnabled: true, bevelSize: r, bevelThickness: r, bevelSegments: 4, curveSegments: 5 }).translate(0, 0, -sz / 2 + r)
}
/** Volume extrudé sur la largeur à partir d'un profil latéral [z, y], arêtes arrondies. */
function profil(larg, pts, r) {
  const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(([z, y]) => new THREE.Vector2(z, y))), { depth: larg - 2 * r, bevelEnabled: true, bevelSize: r, bevelThickness: r, bevelOffset: -r, bevelSegments: 5 })
  return g.rotateY(-Math.PI / 2).translate(larg / 2 - r, 0, 0)
}
const courbe = (pts, r, n = 24) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), n, r, 10)
/** Panneau dessiné (côtés, portes arrière) : image sur un plan posé à 1 cm de la carrosserie. */
function dessin(larg, haut, peindre, o = {}) {
  const cv = document.createElement('canvas'); cv.width = 1024; cv.height = Math.round(1024 * haut / larg)
  const g = cv.getContext('2d'); g.scale(1024 / larg, 1024 / larg); peindre(g, larg, haut) // on dessine en mètres
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8
  return new THREE.MeshPhysicalMaterial({ map: t, roughness: 0.42, metalness: 0.1, clearcoat: 0.6, clearcoatRoughness: 0.1, transparent: true, alphaTest: 0.02, ...o })
}
const rect = (g, c, x, y, w, h, r = 0) => { g.fillStyle = c; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill() }
const texte = (g, t, x, y, h, c, align = 'center') => { g.fillStyle = c; g.font = `800 ${h}px Arial`; g.textAlign = align; g.textBaseline = 'middle'; g.fillText(t, x, y) }
const plaqueMat = dessin(0.52, 0.12, (g, w, h) => { rect(g, '#e9e9e2', 0, 0, w, h, 0.01); texte(g, '2709 LG 01', w / 2, h * 0.54, 0.085, '#161616') })
const reflecteur = dessin(2, 0.08, (g, w, h) => { for (let k = 0; k < 10; k++) rect(g, k % 2 ? '#f2f2f2' : '#c81414', k * 0.2, 0, 0.2, h) })

/* ---------- Moto : roadster, pilote humain casqué ---------- */
export function moto(couleur) {
  const g = new THREE.Group(), corps = new THREE.Group(); g.add(corps)
  const peint = laque(couleur), stop = lampe('#d20a12', 0.8), roues = []
  const roue = (z, large) => {
    const pivot = new THREE.Group(), w = new THREE.Group(); pivot.position.set(0, 0.315, z); pivot.add(w); corps.add(pivot); roues.push(w)
    pose(w, new THREE.TorusGeometry(0.25, large, 14, 44).rotateY(Math.PI / 2), M.gomme)
    for (const x of [-large * 0.5, large * 0.5]) pose(w, new THREE.TorusGeometry(0.197, 0.012, 8, 40).rotateY(Math.PI / 2), M.satin, x)
    pose(w, new THREE.CylinderGeometry(0.2, 0.2, large, 40, 1, true).rotateZ(Math.PI / 2), M.satin)
    for (let k = 0; k < 10; k++) { const a = (k / 5 | 0) * 0.16 + (k % 5) * Math.PI * 0.4; const r = pose(w, new THREE.BoxGeometry(0.02, 0.17, 0.022), M.satin, (k % 2 ? 1 : -1) * 0.012, Math.cos(a) * 0.115, Math.sin(a) * 0.115); r.rotation.x = a }
    pose(w, new THREE.CylinderGeometry(0.04, 0.04, 0.13, 18).rotateZ(Math.PI / 2), M.alu)
    for (const x of [-0.065, 0.065]) pose(w, new THREE.RingGeometry(0.07, 0.145, 40).rotateY(Math.PI / 2), std('#a5a9ad', { metalness: 1, roughness: 0.25, side: THREE.DoubleSide }), x)
    return pivot
  }
  const av = roue(0.74, 0.058); roue(-0.7, 0.082)
  // Fourche, tés, garde-boue ; bras oscillant, amortisseur, cadre tubulaire
  for (const x of [-0.1, 0.1]) { pose(corps, courbe([[x, 0.315, 0.74], [x, 0.66, 0.6]], 0.027, 4), M.satin); pose(corps, courbe([[x, 0.6, 0.625], [x, 1.0, 0.465]], 0.02, 4), M.chrome) }
  boite(corps, 0.27, 0.035, 0.07, 0, 0.98, 0.475, M.alu); boite(corps, 0.27, 0.03, 0.07, 0, 0.84, 0.53, M.satin)
  pose(corps, new THREE.TorusGeometry(0.325, 0.05, 6, 24, Math.PI * 0.62).rotateY(Math.PI / 2).scale(1.1, 1, 1), peint, 0, 0.32, 0.74, 0.35)
  for (const x of [-0.12, 0.12]) pose(corps, courbe([[x, 0.315, -0.7], [x, 0.36, -0.4], [x * 0.8, 0.42, -0.1]], 0.026, 10), M.alu)
  pose(corps, courbe([[0, 0.42, -0.25], [0, 0.72, -0.38]], 0.035, 4), std('#c9a21a', { roughness: 0.4 }))
  for (const x of [-1, 1]) { pose(corps, courbe([[0.05 * x, 0.92, 0.42], [0.16 * x, 0.78, 0.2], [0.17 * x, 0.6, -0.08], [0.12 * x, 0.4, -0.12]], 0.02), M.satin); pose(corps, courbe([[0.15 * x, 0.76, 0.05], [0.12 * x, 0.8, -0.3], [0.08 * x, 0.88, -0.66]], 0.015), M.satin) }
  // Moteur en V à ailettes, carters, radiateur, échappement
  pose(corps, coffre(0.3, 0.24, 0.42, 0.05), M.satin, 0, 0.4, 0.02)
  for (const x of [-0.16, 0.16]) pose(corps, new THREE.CylinderGeometry(0.095, 0.1, 0.04, 28).rotateZ(Math.PI / 2), M.alu, x, 0.4, x > 0 ? 0.08 : -0.02)
  for (const [z, inc] of [[0.2, 0.5], [0.0, -0.35]]) for (let k = 0; k < 7; k++) pose(corps, new THREE.CylinderGeometry(0.1 + (k % 2) * 0.018, 0.1 + (k % 2) * 0.018, 0.02, 20), k % 2 ? M.alu : M.satin, 0, 0.52 + k * 0.024 * Math.cos(inc), z + k * 0.024 * Math.sin(inc), inc)
  boite(corps, 0.28, 0.22, 0.04, 0, 0.62, 0.4, std('#1b1d20', { roughness: 0.6, metalness: 0.6 }))
  for (const x of [-0.06, 0.06]) pose(corps, courbe([[x, 0.6, 0.3], [x * 1.4, 0.45, 0.42], [x, 0.26, 0.3], [0.1, 0.22, 0], [0.15, 0.27, -0.25]], 0.023, 40), M.chrome)
  pose(corps, new THREE.CylinderGeometry(0.06, 0.05, 0.42, 24), M.alu, 0.19, 0.4, -0.5, Math.PI / 2 - 0.32); pose(corps, new THREE.CylinderGeometry(0.05, 0.061, 0.05, 24), M.noir, 0.19, 0.473, -0.72, Math.PI / 2 - 0.32)
  // Réservoir, caches, selle, coque arrière
  const res = pose(corps, new THREE.SphereGeometry(0.2, 36, 24), peint, 0, 0.86, 0.17, -0.1); res.scale.set(0.82, 0.72, 1.45)
  pose(corps, new THREE.CylinderGeometry(0.035, 0.035, 0.015, 20), M.chrome, 0, 1.005, 0.2)
  for (const x of [-1, 1]) { const f = pose(corps, new THREE.SphereGeometry(0.15, 24, 16), peint, x * 0.13, 0.74, 0.3, 0.3, x * 0.2); f.scale.set(0.32, 0.8, 1.15) }
  pose(corps, profil(0.25, [[0.02, 0.83], [-0.28, 0.79], [-0.5, 0.86], [-0.74, 0.93], [-0.74, 0.87], [-0.45, 0.76], [0.02, 0.74]], 0.028), M.cuir)
  pose(corps, profil(0.19, [[-0.3, 0.76], [-0.78, 0.89], [-0.9, 0.9], [-0.86, 0.82], [-0.5, 0.7], [-0.3, 0.68]], 0.03), peint)
  // Phare rond, compteur, guidon, rétroviseurs, clignotants
  pose(corps, new THREE.SphereGeometry(0.1, 28, 18), M.satin, 0, 0.9, 0.6).scale.z = 0.9
  pose(corps, new THREE.CircleGeometry(0.083, 32), lampe('#fff1d2', 1.8), 0, 0.9, 0.692); pose(corps, new THREE.TorusGeometry(0.085, 0.009, 8, 36), M.chrome, 0, 0.9, 0.69)
  pose(corps, coffre(0.13, 0.08, 0.04, 0.012), M.noir, 0, 1.04, 0.54, -0.7)
  pose(corps, courbe([[-0.36, 1.06, 0.34], [-0.2, 1.1, 0.44], [0, 1.05, 0.48], [0.2, 1.1, 0.44], [0.36, 1.06, 0.34]], 0.013, 30), M.satin)
  for (const x of [-1, 1]) {
    pose(corps, new THREE.CylinderGeometry(0.019, 0.019, 0.12, 14), M.gomme, x * 0.34, 1.065, 0.36, 0, 0, Math.PI / 2)
    pose(corps, courbe([[x * 0.25, 1.09, 0.42], [x * 0.3, 1.2, 0.46], [x * 0.35, 1.24, 0.46]], 0.006, 10), M.satin)
    const r = pose(corps, new THREE.SphereGeometry(0.05, 20, 14), M.satin, x * 0.37, 1.25, 0.46); r.scale.set(1.15, 0.8, 0.35); pose(corps, new THREE.CircleGeometry(0.044, 24), M.chrome, x * 0.37, 1.25, 0.441, 0, Math.PI)
    for (const z of [0.58, -0.82]) pose(corps, new THREE.SphereGeometry(0.022, 12, 10), lampe('#ff8a00', 0.5), x * 0.14, z > 0 ? 0.82 : 0.8, z)
    pose(corps, new THREE.CylinderGeometry(0.014, 0.014, 0.1, 10), M.alu, x * 0.2, 0.36, -0.13, 0, 0, Math.PI / 2)
  }
  boite(corps, 0.15, 0.035, 0.03, 0, 0.86, -0.9, stop)
  pose(corps, courbe([[0, 0.8, -0.82], [0, 0.6, -0.98]], 0.012, 4), M.noir); pose(corps, new THREE.PlaneGeometry(0.2, 0.13), plaqueMat, 0, 0.62, -0.985, 0.25, Math.PI)
  const pilote = cavalier(couleur); if (pilote) { corps.add(pilote); g.userData.pilote = pilote; g.userData.casque = pilote.userData.casque }
  g.add(ombreContact(0.75, 2.2)); Object.assign(g.userData, { avant: [av], feuxStop: [stop], corps }); suivreRoues(g, roues, 0.315)
  return g
}

function essieux(g, liste, rayon) { // [z, x, directrice, jumelée]
  const avant = [], roues = []
  for (const [z, x, dir, jum] of liste) for (const c of [-1, 1]) {
    const pivot = new THREE.Group(); pivot.position.set(c * x, rayon, z); g.add(pivot)
    for (const dx of jum ? [0, -0.3 * c] : [0]) { const w = roueDetaillee(rayon); w.position.x = dx; pivot.add(w); roues.push(w) }
    if (dir) avant.push(pivot)
  }
  g.userData.avant = avant; suivreRoues(g, roues, rayon)
}
/** Bloc optique arrière à LED : stop, clignotant, recul. */
function feuxArriere(g, x, y, z, stop, vertical = false) {
  const s = new THREE.Group(); s.position.set(x, y, z); if (vertical) s.rotation.z = Math.PI / 2; g.add(s)
  pose(s, coffre(0.52, 0.18, 0.07, 0.02), M.noir)
  const led = (cx, n, m) => { for (let k = 0; k < n; k++) for (const dy of [-0.035, 0.035]) pose(s, new THREE.SphereGeometry(0.024, 10, 8), m, cx + k * 0.052, dy, -0.032) }
  led(-0.22, 5, stop); led(0.06, 2, lampe('#ff8a00', 0.35)); led(0.18, 1, lampe('#f4f4f4', 0.2))
}

/* ---------- Camion porteur ---------- */
export function camion(couleur) {
  const g = new THREE.Group(), peint = laque(couleur), stop = lampe('#d20a12', 0.8), gris = std('#2b2d30', { roughness: 0.7 }); g.userData.feuxStop = [stop]
  for (const x of [-0.42, 0.42]) boite(g, 0.09, 0.24, 8.2, x, 0.82, -0.1, M.noir)
  // Cabine : volume arrondi, pare-brise, vitres, calandre, marchepieds
  pose(g, profil(2.4, [[2.3, 0.62], [4.25, 0.62], [4.34, 1.1], [4.3, 1.95], [4.02, 3.12], [3.75, 3.3], [2.3, 3.36]], 0.13), peint)
  pose(g, profil(2.14, [[4.315, 2.0], [4.07, 2.98], [4.0, 2.98], [4.2, 2.0]], 0.03), M.vitre)
  pose(g, profil(2.2, [[2.35, 3.3], [3.55, 3.3], [3.3, 3.62], [2.75, 3.98], [2.35, 4.04]], 0.12), peint)
  for (const c of [-1, 1]) {
    const v = pose(g, new THREE.PlaneGeometry(1, 1), dessin(1.6, 2.4, (k, w, h) => { // portière : joint, vitre, poignée
      k.strokeStyle = '#0009'; k.lineWidth = 0.014; k.beginPath(); k.roundRect(0.1, 0.06, 1.35, 2.2, 0.08); k.stroke(); rect(k, '#070a0d', 0.2, 0.14, 1.15, 0.86, 0.08); rect(k, '#2a3a46', 0.28, 0.2, 0.5, 0.3, 0.05); rect(k, '#101010', 0.16, 1.2, 0.2, 0.05, 0.02) }), c * 1.205, 1.95, 3.15, 0, c * Math.PI / 2)
    v.scale.set(c * 1.6, 2.4, 1); v.material.side = THREE.DoubleSide
    for (const y of [0.45, 0.72]) pose(g, coffre(0.22, 0.05, 0.6, 0.015), M.alu, c * 1.12, y, 3.95)
    pose(g, courbe([[c * 1.1, 2.95, 4.05], [c * 1.42, 3.0, 4.25], [c * 1.45, 2.6, 4.25]], 0.018), M.noir); pose(g, coffre(0.2, 0.46, 0.1, 0.035), M.noir, c * 1.45, 2.62, 4.25)
    pose(g, new THREE.CylinderGeometry(0.33, 0.33, 1.3, 32).rotateX(Math.PI / 2), M.chrome, c * 0.92, 0.88, 1.25); for (const z of [0.85, 1.65]) pose(g, new THREE.TorusGeometry(0.335, 0.015, 8, 36), M.noir, c * 0.92, 0.88, z)
    pose(g, coffre(0.46, 0.22, 0.08, 0.03), M.noir, c * 0.87, 0.95, 4.32); for (const dx of [-0.1, 0.1]) pose(g, new THREE.CircleGeometry(0.075, 24), lampe('#fff3da', 1.6), c * 0.87 + dx, 0.95, 4.363)
    feuxArriere(g, c * 0.88, 0.86, -4.22, stop)
    boite(g, 0.56, 0.5, 0.02, c * 0.9, 0.46, -4.08, M.gomme); boite(g, 0.03, 0.5, 1.6, c * 1.18, 0.72, 0.1, M.alu) // bavette, barre latérale
  }
  pose(g, coffre(1.5, 0.72, 0.06, 0.02), M.noir, 0, 1.55, 4.32); for (let k = 0; k < 6; k++) boite(g, 1.42, 0.03, 0.05, 0, 1.27 + k * 0.11, 4.36, M.alu)
  pose(g, coffre(2.36, 0.36, 0.3, 0.08), gris, 0, 0.66, 4.24)
  for (const x of [-0.8, -0.4, 0.4, 0.8]) pose(g, new THREE.SphereGeometry(0.035, 12, 8), lampe('#ffa21a', 1.2), x, 4.02, 2.72)
  // Caisse frigorifique : côtés à nervures et marque fictive, portes arrière avec crémones et charnières
  pose(g, coffre(2.5, 2.95, 6.15, 0.05), std('#e8e8e4', { roughness: 0.42, metalness: 0.15 }), 0, 2.55, -1.12)
  for (const y of [1.1, 4.0]) for (const x of [-1.24, 1.24]) boite(g, 0.05, 0.1, 6.15, x, y, -1.12, M.alu)
  for (const x of [-1.22, 1.22]) boite(g, 0.08, 2.95, 0.08, x, 2.55, -4.18, M.alu)
  const cote = dessin(6, 2.7, (k, w, h) => {
    for (let x = 0; x < w; x += 0.5) { rect(k, '#0001', x, 0, 0.02, h); rect(k, '#fff8', x + 0.02, 0, 0.02, h) }
    k.fillStyle = `#${new THREE.Color(couleur).getHexString()}`; k.beginPath(); k.moveTo(0, h); k.lineTo(0, h * 0.72); k.bezierCurveTo(2, h * 0.6, 3.4, h * 0.98, w, h * 0.66); k.lineTo(w, h); k.fill()
    texte(k, 'LAGUNE FRET', w / 2, h * 0.38, 0.62, '#17324d'); texte(k, 'Transport frais · Abidjan', w / 2, h * 0.58, 0.2, '#45586a')
    const gr = k.createLinearGradient(0, 0, 0, h); gr.addColorStop(0.7, '#6b452800'); gr.addColorStop(1, '#6b452855'); k.fillStyle = gr; k.fillRect(0, 0, w, h) })
  for (const c of [-1, 1]) { pose(g, new THREE.PlaneGeometry(6, 2.7), cote, c * 1.256, 2.55, -1.12, 0, c * Math.PI / 2); const r = pose(g, new THREE.PlaneGeometry(6, 0.07), reflecteur, c * 1.272, 1.12, -1.12, 0, c * Math.PI / 2); r.castShadow = false }
  pose(g, new THREE.PlaneGeometry(2.4, 2.85), dessin(2.4, 2.85, (k, w, h) => {
    rect(k, '#dfe0dc', 0, 0, w, h); for (const x of [0.03, 1.21]) { k.strokeStyle = '#1b1b1b'; k.lineWidth = 0.022; k.strokeRect(x, 0.03, 1.16, h - 0.06) }
    texte(k, 'LAGUNE FRET', w / 2, 0.62, 0.24, '#17324d'); texte(k, 'GARDEZ VOS DISTANCES', w / 2, h - 0.55, 0.11, '#b01818')
    const gr = k.createLinearGradient(0, 0, 0, h); gr.addColorStop(0.6, '#6b452800'); gr.addColorStop(1, '#6b452877'); k.fillStyle = gr; k.fillRect(0, 0, w, h) }), 0, 2.52, -4.202, 0, Math.PI)
  for (const x of [-0.75, -0.28, 0.28, 0.75]) { pose(g, new THREE.CylinderGeometry(0.018, 0.018, 2.75, 10), M.chrome, x, 2.52, -4.235); for (const y of [1.25, 2.1, 3.0, 3.8]) boite(g, 0.1, 0.05, 0.05, x, y, -4.225, M.alu); pose(g, new THREE.BoxGeometry(0.26, 0.035, 0.03), M.chrome, x + 0.1, 1.95, -4.255) }
  for (const c of [-1, 1]) for (const y of [1.4, 2.1, 2.9, 3.7]) boite(g, 0.2, 0.07, 0.04, c * 1.14, y, -4.22, M.alu)
  pose(g, new THREE.PlaneGeometry(2.3, 0.09), reflecteur, 0, 1.17, -4.24, 0, Math.PI)
  pose(g, coffre(2.3, 0.14, 0.12, 0.03), gris, 0, 0.58, -4.16); pose(g, new THREE.PlaneGeometry(0.52, 0.12), plaqueMat, 0, 0.83, -4.23, 0, Math.PI)
  boite(g, 1.5, 0.75, 0.5, 0, 3.55, 2.15, std('#d7dade', { roughness: 0.5 })) // groupe froid
  essieux(g, [[3.05, 1.02, true, false], [-2.2, 1.06, false, true], [-3.3, 1.06, false, true]], 0.5)
  for (const z of [3.05, -2.2, -3.3]) for (const c of [-1, 1]) pose(g, new THREE.TorusGeometry(0.6, 0.045, 6, 20, Math.PI).rotateY(Math.PI / 2).scale(6, 1, 1), M.noir, c * 1.0, 0.5, z)
  g.add(ombreContact(2.6, 8.9)); return g
}

/* ---------- Autobus ---------- */
export function autobus(couleur) {
  const g = new THREE.Group(), peint = laque(couleur), stop = lampe('#d20a12', 0.8); g.userData.feuxStop = [stop]
  const teinte = `#${new THREE.Color(couleur).getHexString()}`
  pose(g, profil(2.5, [[5.45, 0.42], [5.62, 0.8], [5.6, 2.2], [5.36, 3.1], [5.1, 3.22], [-5.35, 3.22], [-5.56, 3.0], [-5.6, 0.42]], 0.15), peint)
  pose(g, profil(2.3, [[5.625, 1.15], [5.6, 2.35], [5.42, 3.02], [5.3, 3.02], [5.3, 1.15]], 0.04), M.vitre)
  const cote = (portes) => dessin(10.6, 2.62, (k, w, h) => {
    rect(k, '#0a0d10', 0.15, 0.32, w - 0.3, 1.15, 0.1) // bandeau vitré continu
    for (let x = 0.3, q = 0; x < w - 1.2; x += 1.42, q++) { // vitres, montants, passagers et rideaux à contre-jour
      const gr = k.createLinearGradient(x, 0.4, x + 1.2, 1.4); gr.addColorStop(0, '#33454f'); gr.addColorStop(0.45, '#141b20'); gr.addColorStop(1, '#202c33'); k.fillStyle = gr; k.beginPath(); k.roundRect(x, 0.38, 1.32, 1.02, 0.07); k.fill()
      k.fillStyle = '#080a0c'; for (const dx of [0.4, 0.95]) if ((q * 3 + dx * 10) % 4 > 1) { k.beginPath(); k.arc(x + dx, 0.95, 0.11, 0, 7); k.fill(); k.fillRect(x + dx - 0.2, 1.08, 0.4, 0.32) }
      rect(k, '#5b6a73', x, 0.62, 1.32, 0.012)
    }
    k.fillStyle = '#f3f1ea'; k.beginPath(); k.moveTo(0, 1.72); k.bezierCurveTo(w * 0.35, 1.55, w * 0.6, 2.2, w, 1.75); k.lineTo(w, 1.98); k.bezierCurveTo(w * 0.6, 2.42, w * 0.35, 1.78, 0, 1.95); k.fill()
    texte(k, 'LAGUNE BUS', w * 0.5, 0.17, 0.2, '#f3f1ea'); k.strokeStyle = '#0006'; k.lineWidth = 0.012; for (let x = 1.4; x < w; x += 1.5) { k.strokeRect(x, 1.98, 1.5, 0.55) }
    if (portes) for (const x of [0.5, 4.9]) { rect(k, '#16181a', x, 0.2, 1.4, 2.36, 0.05); for (const d of [0.05, 0.72]) { rect(k, '#27343c', x + d, 0.27, 0.62, 2.16, 0.05); rect(k, '#e8c21a', x + d + 0.05, 0.9, 0.03, 0.9, 0.01) } }
    const s = k.createLinearGradient(0, 0, 0, h); s.addColorStop(0.75, '#5b3a2000'); s.addColorStop(1, '#5b3a2066'); k.fillStyle = s; k.fillRect(0, 1.5, w, h - 1.5) })
  for (const c of [-1, 1]) { pose(g, new THREE.PlaneGeometry(10.6, 2.62), cote(c < 0), c * 1.258, 1.8, 0, 0, c * Math.PI / 2); boite(g, 0.05, 0.16, 10.7, c * 1.235, 0.47, 0, M.noir) }
  // Arrière : lunette, girouette, grille moteur, optiques verticales, pare-chocs
  pose(g, new THREE.PlaneGeometry(2.24, 2.5), dessin(2.24, 2.5, (k, w, h) => {
    rect(k, '#0a0d10', 0.12, 0.28, w - 0.24, 0.9, 0.12); rect(k, '#26333b', 0.2, 0.34, w - 0.8, 0.36, 0.08); rect(k, '#101010', w / 2 - 0.42, 0.05, 0.84, 0.19, 0.03); texte(k, '19', w / 2, 0.152, 0.17, '#ffb52a')
    rect(k, '#15171a', 0.42, 1.5, w - 0.84, 0.62, 0.04); for (let y = 1.54; y < 2.1; y += 0.06) rect(k, '#3a3d41', 0.46, y, w - 0.92, 0.022)
    k.strokeStyle = '#0008'; k.lineWidth = 0.014; k.strokeRect(0.3, 1.3, w - 0.6, 0.95); texte(k, 'LAGUNE BUS', w / 2, 1.395, 0.12, '#f3f1ea')
    const s = k.createLinearGradient(0, 0, 0, h); s.addColorStop(0.5, '#5b3a2000'); s.addColorStop(1, '#5b3a2077'); k.fillStyle = s; k.fillRect(0, 1.2, w, h - 1.2) }), 0, 1.78, -5.61, 0, Math.PI)
  for (const c of [-1, 1]) {
    feuxArriere(g, c * 1.06, 1.35, -5.59, stop, true)
    pose(g, coffre(0.5, 0.2, 0.1, 0.04), M.noir, c * 0.88, 0.82, 5.59); for (const dx of [-0.12, 0.12]) pose(g, new THREE.CircleGeometry(0.075, 24), lampe('#fff3da', 1.6), c * 0.88 + dx, 0.82, 5.645)
    pose(g, courbe([[c * 1.0, 3.08, 5.35], [c * 1.3, 3.05, 5.85], [c * 1.34, 2.75, 5.95]], 0.025), M.noir); pose(g, coffre(0.2, 0.42, 0.12, 0.04), M.noir, c * 1.34, 2.55, 5.95)
  }
  pose(g, coffre(2.46, 0.3, 0.16, 0.06), M.noir, 0, 0.5, -5.6); pose(g, coffre(2.46, 0.34, 0.16, 0.06), M.noir, 0, 0.5, 5.58)
  pose(g, new THREE.PlaneGeometry(0.52, 0.12), plaqueMat, 0, 0.78, -5.625, 0, Math.PI)
  pose(g, new THREE.PlaneGeometry(1.7, 0.26), dessin(1.7, 0.26, (k, w, h) => { rect(k, '#0b0b0b', 0, 0, w, h); texte(k, '19  PLATEAU', w / 2, h / 2, 0.2, '#ffb52a') }, { emissive: '#ffb52a', emissiveIntensity: 0.15 }), 0, 2.9, 5.5, -0.28)
  // Toit : climatisation, trappes, caméra
  pose(g, coffre(1.75, 0.3, 2.6, 0.1), std('#d9dcdd', { roughness: 0.55 }), 0, 3.34, -0.6); for (let k = 0; k < 2; k++) pose(g, new THREE.CylinderGeometry(0.42, 0.42, 0.03, 36), M.noir, 0, 3.5, -1.2 + k * 1.2)
  for (const z of [2.6, -3.6]) pose(g, coffre(0.8, 0.08, 0.8, 0.03), std('#cfd3d4'), 0, 3.25, z)
  for (const z of [3.65, -3.15]) for (const c of [-1, 1]) { pose(g, new THREE.CircleGeometry(0.64, 36, 0, Math.PI), M.noir, c * 1.262, 0.5, z, 0, c * Math.PI / 2); boite(g, 0.02, 0.2, 1.28, c * 1.256, 0.42, z, M.noir) }
  essieux(g, [[3.65, 1.12, true, false], [-3.15, 1.12, false, true]], 0.5)
  g.add(ombreContact(2.6, 11.4)); return g
}

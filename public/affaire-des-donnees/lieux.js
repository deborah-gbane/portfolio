// Les cinq lieux de l'enquête, construits en formes simples. Le mur du fond est en z = -4 ; le devant reste ouvert pour la caméra.
import * as THREE from 'three'

const tl = new THREE.TextureLoader()
export const photo = (nom, rx, ry = rx, couleur = true) => { const t = tl.load(`textures/${nom}.webp`); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 8; if (couleur) t.colorSpace = THREE.SRGBColorSpace; return t }
export const toile = (w, h, dessin, rx, ry) => { const c = document.createElement('canvas'); c.width = w; c.height = h; dessin(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (rx) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry ?? rx) } return t }
export const mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.8, ...o })
export const lumineux = (color, force = 1) => new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(force) })
export const alea = (() => { let g = 7; return () => (g = (g * 16807) % 2147483647) / 2147483647 })()

const carreaux = (a, b, joint) => toile(256, 256, (g) => { for (const [x, y, c] of [[0, 0, a], [128, 0, b], [0, 128, b], [128, 128, a]]) { g.fillStyle = c; g.fillRect(x, y, 128, 128); for (let k = 0; k < 120; k++) { g.fillStyle = `rgba(${k % 2 ? 255 : 0},${k % 2 ? 255 : 0},${k % 2 ? 255 : 0},.035)`; g.fillRect(x + alea() * 120, y + alea() * 120, 8, 3) } } g.strokeStyle = joint; g.lineWidth = 3; for (const k of [0, 128, 256]) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k, 256); g.moveTo(0, k); g.lineTo(256, k); g.stroke() } }, 8, 6)
const bois = (base) => toile(512, 256, (g, w, h) => { g.fillStyle = base; g.fillRect(0, 0, w, h); for (let i = 0; i < 420; i++) { g.strokeStyle = `rgba(${alea() < 0.5 ? '20,10,4' : '170,115,70'},${alea() * 0.16})`; g.lineWidth = alea() * 2.5; const y = alea() * h; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(w * 0.3, y + alea() * 10 - 5, w * 0.6, y + alea() * 10 - 5, w, y); g.stroke() } })
export const enseigne = (texte, fond, encre, w = 1024, h = 160, taille = 104) => toile(w, h, (g) => { if (fond) { g.fillStyle = fond; g.fillRect(0, 0, w, h) } g.fillStyle = encre; g.font = `800 ${taille}px Sofia, "Arial Narrow", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(texte, w / 2, h / 2 + 6, w - 30) })
const ecranDonnees = () => toile(256, 160, (g) => { g.fillStyle = '#eef5ee'; g.fillRect(0, 0, 256, 160); for (let y = 0; y < 160; y += 14) { if (y % 28) { g.fillStyle = '#cfe3d3'; g.fillRect(0, y, 256, 14) } g.fillStyle = y === 70 ? '#cf2118' : '#38564a'; for (let x = 8; x < 240; x += 58) g.fillRect(x, y + 4, 24 + alea() * 24, 5) } })

/** Petit atelier : pose des objets dans la scène et retient les obstacles. */
export function atelier(scene) {
  const murs = []
  const poser = (geo, m, x, y, z, { ry = 0, rx = 0, rz = 0, dur = false, ombre = true, dans = scene } = {}) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.castShadow = ombre; o.receiveShadow = true; dans.add(o); if (dur) { const b = new THREE.Box3().setFromObject(o); murs.push([b.min.x, b.max.x, b.min.z, b.max.z]) } return o }
  const boite = (w, h, d, m, x, y, z, o) => poser(new THREE.BoxGeometry(w, h, d), m, x, y, z, o)
  const tube = (r1, r2, h, m, x, y, z, o) => poser(new THREE.CylinderGeometry(r1, r2, h, 24), m, x, y, z, o)
  const salle = (large, sol, mur, { plinthe = '#222', haut = 3.4, profond = 8 } = {}) => {
    boite(large + 2, 0.1, profond + 8, sol, 0, -0.05, 2, { ombre: false }); boite(large, haut, 0.1, mur, 0, haut / 2, -4.05, { ombre: false })
    for (const s of [-1, 1]) boite(0.1, haut, profond + 6, mur, s * (large / 2 + 0.05), haut / 2, 2.9, { ombre: false })
    boite(large, 0.12, 0.03, mat(plinthe), 0, 0.06, -3.98, { ombre: false })
  }
  const metal = mat('#2a2f31', { metalness: 0.6, roughness: 0.4 })
  /** Bureau avec ordinateur : le joueur vient devant (côté +z). */
  const bureau = (x, z, plateau, { w = 1.7, ecrans = 1, ry = 0 } = {}) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; scene.add(g); const d = { dans: g }
    boite(w, 0.05, 0.75, plateau, 0, 0.75, 0, d); boite(w - 0.1, 0.68, 0.04, plateau, 0, 0.39, 0.3, d); for (const s of [-1, 1]) boite(0.04, 0.73, 0.68, plateau, s * (w / 2 - 0.05), 0.37, 0, d)
    for (let k = 0; k < ecrans; k++) { const ex = (k - (ecrans - 1) / 2) * 0.62, r = -(k - (ecrans - 1) / 2) * 0.28; tube(0.1, 0.12, 0.02, metal, ex, 0.79, -0.12, d); boite(0.04, 0.16, 0.03, metal, ex, 0.87, -0.14, d); boite(0.56, 0.35, 0.03, metal, ex, 1.09, -0.12, { ...d, ry: r }); boite(0.52, 0.31, 0.004, new THREE.MeshBasicMaterial({ map: ecranDonnees() }), ex + Math.sin(r) * 0.018, 1.09, -0.12 + 0.018, { ...d, ry: r, ombre: false }) }
    boite(0.42, 0.02, 0.15, metal, 0, 0.785, 0.16, d)
    g.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(g); murs.push([b.min.x, b.max.x, b.min.z, b.max.z]); return g
  }
  const chaise = (x, z, m, ry = 0) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; scene.add(g); const d = { dans: g }; boite(0.46, 0.06, 0.44, m, 0, 0.45, 0, d); boite(0.46, 0.46, 0.05, m, 0, 0.74, -0.21, { ...d, rx: -0.12 }); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) tube(0.014, 0.014, 0.44, metal, a * 0.2, 0.22, b * 0.18, d); murs.push([x - 0.26, x + 0.26, z - 0.26, z + 0.26]) }
  const plante = (x, z) => {
    tube(0.2, 0.15, 0.36, mat('#b9c4bc'), x, 0.18, z, { dur: true }); const vert = mat('#2f6a3c', { side: THREE.DoubleSide, roughness: 0.55 })
    for (let k = 0; k < 13; k++) { const f = new THREE.PlaneGeometry(0.13, 0.95, 1, 7), p = f.attributes.position; for (let i = 0; i < p.count; i++) { const t = (p.getY(i) + 0.475) / 0.95; p.setXYZ(i, p.getX(i) * Math.sin(Math.PI * Math.min(0.97, t * 0.86 + 0.12)) * 1.3, t * 0.95 - t * t * 0.34, t * t * (0.42 + (k % 3) * 0.14)) } f.computeVertexNormals(); poser(f, vert, x, 0.34, z, { ry: k * 2.4 }) }
  }
  const panneau = (t, w, h, x, y, z, ry = 0, lum = false) => poser(new THREE.PlaneGeometry(w, h), lum ? new THREE.MeshBasicMaterial({ map: t, transparent: true }) : mat('#fff', { map: t, transparent: true }), x, y, z, { ry, ombre: false })
  const neon = (x, z, l = 1.6, c = '#f4fbff') => boite(l, 0.04, 0.16, lumineux(c, 1.6), x, 3.3, z, { ombre: false })
  return { poser, boite, tube, salle, bureau, chaise, plante, panneau, neon, murs, metal }
}
function eclairage(scene, { ciel, sol, force, cle, cleForce, de, vers = [0, 0, -1], points = [], angle = 0.9 }) {
  scene.add(new THREE.HemisphereLight(ciel, sol, force)); const l = new THREE.SpotLight(cle, cleForce, 30, angle, 0.6, 1.4); l.position.set(...de); l.target.position.set(...vers); l.castShadow = true; l.shadow.mapSize.set(2048, 2048); l.shadow.bias = -0.0006; l.shadow.normalBias = 0.02; scene.add(l, l.target)
  for (const [c, f, x, y, z, d = 9] of points) { const p = new THREE.PointLight(c, f, d, 1.7); p.position.set(x, y, z); scene.add(p) }
}

export const LIEUX = {
  banque(scene) {
    const a = atelier(scene), bo = mat('#fff', { map: bois('#7a4d2c'), roughness: 0.45 }), creme = mat('#cfc6ad', { roughness: 0.95 }), verre = new THREE.MeshPhysicalMaterial({ color: '#bfe0d8', transparent: true, opacity: 0.22, roughness: 0.05 })
    scene.background = new THREE.Color('#1b2a25'); a.salle(15, mat('#fff', { map: carreaux('#d9d3c3', '#c8c0ad', '#a39a86'), roughness: 0.28 }), creme, { plinthe: '#1f5a43' })
    a.boite(15, 0.9, 0.04, mat('#1f5a43'), 0, 2.72, -3.97, { ombre: false }); a.panneau(enseigne('BANQUE DU PALMIER', null, '#f5f1e4'), 4.6, 0.72, -1.2, 2.73, -3.94)
    // guichets
    a.boite(6.4, 1.08, 0.6, bo, -1.6, 0.54, -2.5, { dur: true }); a.boite(6.5, 0.05, 0.72, mat('#e9e7df', { roughness: 0.2 }), -1.6, 1.1, -2.5)
    for (const x of [-4.1, -2.5, -0.8, 0.9]) { a.boite(1.35, 0.85, 0.02, verre, x, 1.6, -2.4, { ombre: false }); a.boite(0.05, 1, 0.05, a.metal, x - 0.75, 1.62, -2.4) } a.boite(0.05, 1, 0.05, a.metal, 1.6, 1.62, -2.4)
    for (const x of [-3.5, 0]) { a.boite(0.5, 0.32, 0.03, a.metal, x, 1.36, -2.72); a.panneau(enseigne(x ? 'GUICHET 1' : 'GUICHET 2', '#1f5a43', '#fff', 512, 128, 84), 0.9, 0.22, x, 2.16, -2.38) }
    // file d'attente
    const rouge = mat('#8d1f1a', { roughness: 0.6 }), or = mat('#c6a35a', { metalness: 0.9, roughness: 0.25 })
    for (const x of [-4.4, -2.6, -0.8]) { a.tube(0.15, 0.17, 0.03, or, x, 0.015, -0.9); a.tube(0.022, 0.022, 0.95, or, x, 0.48, -0.9, { dur: true }); a.tube(0.04, 0.04, 0.05, or, x, 0.97, -0.9) }
    for (const x of [-3.5, -1.7]) a.poser(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([-0.88, -0.45, 0, 0.45, 0.88].map((k) => new THREE.Vector3(k, 0.62 + k * k * 0.36, 0))), 20, 0.02, 8), rouge, x, 0, -0.9)
    for (const z of [-2.9, -2.2, -1.5]) a.chaise(-6.9, z + 1, rouge, Math.PI / 2)
    a.boite(0.75, 1.75, 0.6, mat('#1f5a43', { roughness: 0.4 }), 3, 0.875, -3.6, { dur: true }); a.boite(0.5, 0.36, 0.02, lumineux('#bfe9d4'), 3, 1.3, -3.29, { ombre: false }); a.boite(0.5, 0.05, 0.16, a.metal, 3, 1.02, -3.25)
    a.plante(6.9, -3.4); a.plante(-6.9, -3.4); a.plante(1.95, -3.5); a.bureau(5.2, -2.2, bo, { w: 1.9 })
    a.boite(2.6, 0.02, 1.7, mat('#244f41', { roughness: 1 }), 5.2, 0.005, -0.9, { ombre: false })
    // grandes fenêtres à gauche : on voit la lumière au sol
    for (const z of [-2, 0.2]) a.boite(0.03, 1.8, 1.5, lumineux('#dff1ee', 1.15), -7.46, 1.7, z, { ombre: false })
    for (const x of [-4, 0, 4]) a.neon(x, -1)
    eclairage(scene, { ciel: '#f2f6ee', sol: '#7d6a4c', force: 1.15, cle: '#fff0d2', cleForce: 150, de: [-5, 6.4, 5], vers: [0.5, 0, -2], points: [['#ffdca8', 9, 5.2, 2.6, -1], ['#fff3dc', 6, -2, 2.8, -1.2]] })
    a.murs.push([-4.8, 1.6, -4, -2.8]); return { large: 15, murs: a.murs, depart: [-5.2, 1.6], gens: { kacou: [-0.4, 0.2, 0.2], grace: [-5.7, -1.5, 0.9], mariam: [3.6, -1.1, 0.35] }, ordi: [5.2, -1.35] }
  },

  telecom(scene) {
    const a = atelier(scene), noir = mat('#14191b', { metalness: 0.4, roughness: 0.5 }), grille = toile(128, 256, (g) => { g.fillStyle = '#0c1012'; g.fillRect(0, 0, 128, 256); for (let y = 6; y < 256; y += 16) { g.fillStyle = '#22292c'; g.fillRect(6, y, 116, 12); g.fillStyle = '#0a0d0e'; for (let x = 44; x < 116; x += 5) g.fillRect(x, y + 3, 2, 6) } })
    scene.background = new THREE.Color('#070c0d'); a.salle(14, mat('#fff', { map: carreaux('#39464a', '#33403f', '#1b2426'), roughness: 0.35 }), mat('#28403f', { map: photo('white_plaster_02', 5, 2) }), { plinthe: '#0d1314' })
    const baies = [[-5.6, -3.3], [-4.7, -3.3], [-3.8, -3.3], [-2.9, -3.3], [2.6, -3.3], [3.5, -3.3], [4.4, -3.3], [5.3, -3.3], [-6.1, -0.9], [-6.1, -0.05]], facade = mat('#fff', { map: grille, roughness: 0.5 }), n = baies.length * 60
    const diodes = new THREE.InstancedMesh(new THREE.BoxGeometry(0.022, 0.014, 0.006), new THREE.MeshBasicMaterial(), n), m4 = new THREE.Matrix4(), c = new THREE.Color(), etat = []; let i = 0
    for (const [x, z] of baies) { a.boite(0.84, 2.2, 0.8, noir, x, 1.1, z, { dur: true }); a.boite(0.74, 2.06, 0.02, facade, x, 1.1, z + 0.41, { ombre: false }); for (let k = 0; k < 60; k++) { m4.setPosition(x - 0.32 + (k % 4) * 0.045, 0.2 + Math.floor(k / 4) * 0.129, z + 0.425); diodes.setMatrixAt(i, m4); etat.push(alea()); diodes.setColorAt(i++, c.set('#1d8f5a')) } }
    scene.add(diodes); a.panneau(enseigne('LAGUNE TÉLÉCOM', null, '#ffb27a'), 3.2, 0.5, -0.15, 2.9, -3.95, 0, true)
    // mur d'écrans : la carte des antennes
    const carte = toile(1024, 400, (g) => { g.fillStyle = '#07201f'; g.fillRect(0, 0, 1024, 400); g.strokeStyle = '#17615a'; g.lineWidth = 2; for (let k = 0; k < 14; k++) { g.beginPath(); for (let x = 0; x <= 1024; x += 32) g.lineTo(x, 40 + k * 26 + Math.sin(x / 130 + k * 0.5) * 24); g.stroke() } g.font = '700 26px Instrument, sans-serif'; for (const [n, x, y] of [['A03', 190, 120], ['A07', 500, 190], ['A12', 820, 290]]) { for (const r of [62, 40, 18]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.strokeStyle = n === 'A12' ? '#ff6a4d' : '#5fe0b5'; g.lineWidth = 4; g.stroke() } g.fillStyle = '#eafff6'; g.fillText(n, x + 26, y - 20) } })
    a.boite(4, 1.62, 0.06, noir, -0.15, 1.7, -3.92); a.poser(new THREE.PlaneGeometry(3.86, 1.5), new THREE.MeshBasicMaterial({ map: carte }), -0.15, 1.7, -3.88, { ombre: false })
    a.bureau(-0.1, -1.7, noir, { w: 2.5, ecrans: 3 }); a.chaise(-5.2, 1.2, mat('#c5552f'), 1.2); for (const z of [-2.6, -1.9]) a.tube(0.03, 0.03, 13.6, a.metal, 0, 3.15, z, { rz: Math.PI / 2 })
    for (const x of [-4.2, 4.2]) a.neon(x, -1.4, 1.8, '#bfeeff')
    eclairage(scene, { ciel: '#9fd6dc', sol: '#152022', force: 0.75, cle: '#d4f3ff', cleForce: 105, de: [3, 6.2, 5], points: [['#5fe0b5', 7, -0.1, 1.7, -3], ['#ff9a5a', 5, 4.5, 2.2, 0.6], ['#5fb8ff', 6, -5, 2.2, 0]] })
    let t = 0; return { large: 14, murs: a.murs, depart: [-3.6, 1.8], gens: { ines: [1.9, -0.9, -0.2], kacou: [3.9, 0.3, -0.5] }, ordi: [-0.1, -0.8], anime(dt) { if ((t += dt) < 0.16) return; t = 0; for (let k = 0; k < 40; k++) { const q = Math.floor(Math.random() * n), e = etat[q]; diodes.setColorAt(q, c.set(Math.random() < 0.4 ? '#07110d' : e < 0.1 ? '#ff5a3a' : e < 0.25 ? '#ffc65a' : '#39e08c')) } diodes.instanceColor.needsUpdate = true } }
  },

  boutique(scene) {
    const a = atelier(scene), blanc = mat('#eef0ea', { roughness: 0.35 }), orange = mat('#c5552f', { roughness: 0.5 }), noir = mat('#101314', { roughness: 0.15 })
    scene.background = new THREE.Color('#141d22'); a.salle(14, mat('#fff', { map: carreaux('#cfd3cf', '#c6cbc6', '#9ea6a1'), roughness: 0.22 }), mat('#e9e5da', { roughness: 0.95 }), { plinthe: '#c5552f' })
    a.boite(6, 3.4, 0.04, orange, -2.4, 1.7, -3.96, { ombre: false }); a.panneau(enseigne('LAGUNE TÉLÉCOM', null, '#fff'), 3.6, 0.56, -2.4, 2.75, -3.92)
    for (const [k, x] of [-4.4, -2.4, -0.4].entries()) { a.boite(1.5, 1.02, 0.6, blanc, x, 0.51, -2.6, { dur: true }); a.boite(1.5, 0.2, 0.02, orange, x, 0.86, -2.29); a.boite(0.5, 0.33, 0.03, a.metal, x + 0.2, 1.3, -2.66); a.boite(0.04, 0.16, 0.04, a.metal, x + 0.2, 1.09, -2.66); a.panneau(enseigne(['LT-07', 'LT-11', 'LT-14'][k], '#f0ece2', '#8a3217', 256, 96, 70), 0.42, 0.16, x - 0.42, 1.11, -2.28) }
    a.boite(0.1, 0.1, 0.003, mat('#ffe27a'), -4.02, 1.22, -2.64, { ry: 0.1 }) // le papier avec le code de Serge
    for (const [x, z] of [[-4.6, 0.1], [1.9, -0.6]]) { a.boite(1.5, 0.86, 0.66, blanc, x, 0.43, z, { dur: true }); for (let k = 0; k < 5; k++) { a.boite(0.09, 0.012, 0.18, noir, x - 0.56 + k * 0.28, 0.885, z, { rx: 0.18 }); a.boite(0.078, 0.004, 0.16, lumineux(['#7fd6c4', '#ffb27a', '#9cc4ff', '#ffd98a', '#e79ab5'][k], 0.9), x - 0.56 + k * 0.28, 0.894, z, { rx: 0.18, ombre: false }) } }
    for (const [k, t] of ['NOUVELLE SIM', 'LAGUNE MONEY'].entries()) a.panneau(toile(400, 560, (g) => { g.fillStyle = k ? '#1c5f5a' : '#f2b04a'; g.fillRect(0, 0, 400, 560); g.fillStyle = k ? '#f2b04a' : '#1c5f5a'; g.beginPath(); k ? g.arc(200, 330, 130, 0, 7) : g.roundRect(95, 190, 210, 280, 26); g.fill(); g.fillStyle = '#fff'; g.font = '800 62px Sofia, sans-serif'; g.textAlign = 'center'; g.fillText(t, 200, 110, 370) }), 0.95, 1.33, 2 + k * 1.25, 1.95, -3.97)
    // sortie de service et lecteur de badges
    a.boite(1.05, 2.15, 0.06, mat('#5d6a69', { metalness: 0.3 }), 5.6, 1.08, -3.95); a.boite(0.03, 0.16, 0.05, a.metal, 5.2, 1.05, -3.88); a.panneau(enseigne('PERSONNEL', '#f0ece2', '#2a2f31', 512, 110, 80), 0.8, 0.17, 5.6, 2.32, -3.95)
    a.boite(0.2, 0.3, 0.06, noir, 4.72, 1.35, -3.94); a.boite(0.15, 0.1, 0.01, lumineux('#7ff0b4', 1.2), 4.72, 1.41, -3.905, { ombre: false })
    a.boite(0.03, 1.9, 2.4, lumineux('#1d3550', 1), 6.96, 1.6, -0.6, { ombre: false }); a.plante(6.5, -3.4); a.plante(0.85, -3.5); a.chaise(-6.4, 1.4, orange, 1.57); a.chaise(-6.4, 0.7, orange, 1.57)
    for (const x of [-4, 0, 4]) a.neon(x, -1.2)
    eclairage(scene, { ciel: '#f3f4ee', sol: '#8b7a66', force: 1.05, cle: '#fff6e4', cleForce: 135, de: [4, 6.4, 5], points: [['#ffb98a', 6, -2.4, 2.6, -2], ['#8fc0ff', 4, 6, 2, -0.5]] })
    a.murs.push([-5.15, 0.35, -4, -2.3]); return { large: 14, murs: a.murs, depart: [-2.6, 2.1], gens: { kacou: [0.3, 0.5, -0.3], serge: [-2.6, -1.5, 0.15], issa: [3.5, -1.9, 0.2] }, ordi: [4.75, -3.2] }
  },

  port(scene) {
    const a = atelier(scene), tole = (c) => toile(256, 128, (g) => { g.fillStyle = c; g.fillRect(0, 0, 256, 128); for (let x = 0; x < 256; x += 16) { g.fillStyle = 'rgba(0,0,0,.32)'; g.fillRect(x, 6, 5, 116); g.fillStyle = 'rgba(255,255,255,.14)'; g.fillRect(x + 8, 6, 3, 116) } for (let k = 0; k < 26; k++) { g.fillStyle = `rgba(90,40,15,${alea() * 0.35})`; g.fillRect(alea() * 256, alea() * 128, 3 + alea() * 9, 8 + alea() * 26) } })
    scene.background = toile(8, 256, (g) => { const d = g.createLinearGradient(0, 0, 0, 256); d.addColorStop(0, '#060d16'); d.addColorStop(0.55, '#12283a'); d.addColorStop(0.75, '#33475a'); d.addColorStop(1, '#0d1a22'); g.fillStyle = d; g.fillRect(0, 0, 8, 256) }); scene.fog = new THREE.Fog('#1b2f3e', 12, 70)
    a.boite(40, 0.1, 15, mat('#8d9390', { map: photo('concrete_pavement', 12, 4), roughness: 0.75 }), 0, -0.05, 2, { ombre: false }); a.boite(40, 0.35, 0.4, mat('#d9b23a', { roughness: 0.7 }), 0, 0.12, -5.3); a.boite(120, 0.02, 60, mat('#0a2230', { roughness: 0.18, metalness: 0.5 }), 0, -0.9, -36, { ombre: false })
    const cont = (c, x, y, z, ry = 0, w = 4.2) => a.boite(w, 2.2, 2, [mat(c), mat(c), mat(c), mat(c), mat('#fff', { map: tole(c), roughness: 0.6, metalness: 0.2 }), mat(c)], x, 1.1 + y, z, { ry, dur: !y })
    cont('#a8402a', -6.6, 0, -3.2); cont('#2d6a78', -6.2, 2.22, -3.3); cont('#c98f34', -2.2, 0, -3.6); cont('#3c7350', 7.6, 0, -3.1); cont('#a8402a', 7.9, 2.22, -3.2); cont('#2d6a78', -6.9, 4.44, -3.4)
    // l'antenne A12
    const px = 3.1, pz = -3.5, pied = 0.75, haut = 10.5; for (const [s, t] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const A = new THREE.Vector3(px + s * pied, 0, pz + t * pied), B = new THREE.Vector3(px + s * 0.14, haut, pz + t * 0.14), o = a.tube(0.04, 0.05, A.distanceTo(B), a.metal, 0, 0, 0); o.position.copy(A).lerp(B, 0.5); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize()) }
    const barre = (A, B) => { const o = a.tube(0.018, 0.018, A.distanceTo(B), a.metal, 0, 0, 0); o.position.copy(A).lerp(B, 0.5); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize()) }, coin = (k, y) => { const r = pied + (0.14 - pied) * y / haut, [s, t] = [[-1, 1], [1, 1], [1, -1], [-1, -1]][k % 4]; return new THREE.Vector3(px + s * r, y, pz + t * r) }
    for (let y = 0; y < haut - 1; y += 1.15) for (let k = 0; k < 4; k++) { barre(coin(k, y), coin(k + 1, y + 1.15)); barre(coin(k, y + 1.15), coin(k + 1, y + 1.15)) } a.murs.push([px - 0.95, px + 0.95, pz - 0.95, pz + 0.95])
    for (const r of [0, 2.1, 4.2]) a.boite(0.26, 1.2, 0.1, mat('#e6e9e6'), px + Math.sin(r) * 0.34, haut - 0.8, pz + Math.cos(r) * 0.34, { ry: r }); const feu = a.poser(new THREE.SphereGeometry(0.1, 16, 12), lumineux('#ff2a1a', 2), px, haut + 0.15, pz, { ombre: false }); a.panneau(enseigne('A12', '#e9c43b', '#14191b', 256, 128, 100), 0.7, 0.35, px, 1.7, pz + 0.72)
    // caisse avec l'ordinateur portable, lampadaires, lumières de l'autre rive
    const cb = mat('#fff', { map: bois('#8a6238') }); a.boite(1, 0.8, 0.7, cb, 0.7, 0.4, -1.9, { dur: true }); a.boite(0.36, 0.015, 0.25, a.metal, 0.7, 0.81, -1.85); a.boite(0.36, 0.24, 0.012, a.metal, 0.7, 0.93, -1.99, { rx: -0.2 }); a.poser(new THREE.PlaneGeometry(0.33, 0.21), new THREE.MeshBasicMaterial({ map: ecranDonnees() }), 0.7, 0.932, -1.98, { rx: -0.2, ombre: false }); a.boite(0.7, 0.55, 0.6, cb, -0.5, 0.28, -2.4, { ry: 0.3, dur: true })
    for (const x of [-4.1, 5.2]) { a.tube(0.05, 0.07, 4.6, a.metal, x, 2.3, -1.9, { dur: true }); a.boite(0.7, 0.07, 0.2, a.metal, x + 0.3, 4.6, -1.8); a.boite(0.5, 0.02, 0.15, lumineux('#ffe0a8', 2), x + 0.35, 4.555, -1.8, { ombre: false }) }
    for (let k = 0; k < 46; k++) a.boite(0.16, 0.16 + alea() * 0.5, 0.1, lumineux(alea() < 0.7 ? '#ffc97a' : '#a8dcff', 0.5 + alea()), -34 + k * 1.5 + alea(), 0.6 + alea() * 2.6, -52, { ombre: false }); for (let k = 0; k < 4; k++) a.tube(0.12, 0.14, 0.4, mat('#1e2426'), -8 + k * 5.2, 0.45, -5.3)
    eclairage(scene, { ciel: '#6f9ab8', sol: '#2a2a26', force: 0.8, cle: '#ffdca6', cleForce: 190, de: [-3.6, 7.5, 3.6], vers: [1, 0, -1.6], angle: 1.1, points: [['#ffcf8f', 16, -3.7, 4, -1.5, 12], ['#ffcf8f', 16, 5.5, 4, -1.5, 12], ['#bfeee0', 2, 0.7, 1.2, -1.4, 4]] })
    let t = 0; return { large: 17, murs: a.murs, depart: [-5.4, 1.4], gens: { ines: [2.2, -1.2, -0.35], kacou: [-2, -0.5, 0.35] }, ordi: [0.7, -1.2], anime(dt) { t += dt; feu.visible = t % 1.6 < 0.9 } }
  },

  commissariat(scene) {
    const a = atelier(scene), bo = mat('#fff', { map: bois('#5b3620'), roughness: 0.42 }), liege = toile(512, 320, (g, w, h) => { g.fillStyle = '#8c6239'; g.fillRect(0, 0, w, h); for (let i = 0; i < 7000; i++) { g.fillStyle = `rgba(${alea() < 0.5 ? '50,28,10' : '205,155,100'},.35)`; g.fillRect(alea() * w, alea() * h, 2, 2) } })
    scene.background = new THREE.Color('#0b1512'); a.salle(13, mat('#fff', { map: carreaux('#6f5a43', '#665239', '#3a2c1e'), roughness: 0.5 }), mat('#4f8270', { map: photo('white_plaster_02', 5, 2) }), { plinthe: '#1c120b' })
    a.boite(2.9, 1.6, 0.05, mat('#3a2415'), -2.6, 1.85, -3.95); a.boite(2.78, 1.48, 0.05, mat('#fff', { map: liege, roughness: 1 }), -2.6, 1.85, -3.93)
    const P = [['serge', -3.6, 2.25], ['herve', -2.6, 2.32], ['issa', -1.6, 2.22], ['mariam', -3.5, 1.5], ['ines', -1.7, 1.48]]; for (const [k, [n, x, y]] of P.entries()) { const t = tl.load(`img/${n}.webp`); t.colorSpace = THREE.SRGBColorSpace; t.repeat.set(0.21, 0.72); t.offset.set(0.02, 0.26); a.boite(0.36, 0.42, 0.01, mat('#eceadf'), x, y, -3.89, { rz: k % 2 ? 0.05 : -0.05 }); a.poser(new THREE.PlaneGeometry(0.31, 0.32), mat('#fff', { map: t }), x, y + 0.025, -3.882, { rz: k % 2 ? 0.05 : -0.05, ombre: false }) }
    const fil = (p, q) => { const A = new THREE.Vector3(p[1], p[2] + 0.18, -3.87), B = new THREE.Vector3(q[1], q[2] + 0.18, -3.87), o = a.tube(0.006, 0.006, A.distanceTo(B), mat('#d8251c'), 0, 0, 0); o.position.copy(A).lerp(B, 0.5); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize()) }; fil(P[0], P[1]); fil(P[1], P[2]); fil(P[1], P[3]); fil(P[1], P[4])
    a.bureau(-2.6, -2.5, bo, { w: 2.1 }); a.boite(0.4, 0.09, 0.3, mat('#e6ebe2'), -3.3, 0.82, -2.5, { ry: 0.2 })
    const vert = mat('#1d5a43', { roughness: 0.3, side: THREE.DoubleSide }), or = mat('#b08a45', { metalness: 0.9, roughness: 0.3 }); a.tube(0.09, 0.1, 0.025, or, -1.85, 0.79, -2.55); a.tube(0.011, 0.011, 0.4, or, -1.85, 0.98, -2.55); a.poser(new THREE.CylinderGeometry(0.06, 0.16, 0.14, 28, 1, true), vert, -1.85, 1.22, -2.55); a.poser(new THREE.SphereGeometry(0.035, 16, 12), lumineux('#fff0c8', 1.5), -1.85, 1.19, -2.55, { ombre: false })
    // mur d'identification : les trois suspects
    for (let k = 0; k < 6; k++) a.boite(4.6, 0.012, 0.01, mat(k % 2 ? '#22392f' : '#dfe8e0'), 3.2, 1.2 + k * 0.2, -3.985, { ombre: false }); a.panneau(enseigne('SALLE D’IDENTIFICATION', null, '#dfe8e0', 1024, 110, 72), 2.6, 0.28, 3.2, 2.62, -3.97)
    a.boite(0.8, 1.9, 0.5, mat('#4e5f5a', { metalness: 0.4, roughness: 0.5 }), -5.9, 0.95, -3.6, { dur: true }); for (let k = 0; k < 4; k++) a.boite(0.7, 0.4, 0.02, mat('#5b6f69', { metalness: 0.4, roughness: 0.45 }), -5.9, 0.3 + k * 0.45, -3.34); a.chaise(-5.6, -0.6, mat('#3a2a1c'), 1.4); a.plante(5.95, -3.4)
    eclairage(scene, { ciel: '#8fb5a8', sol: '#3a2c1e', force: 0.7, cle: '#cfe8dc', cleForce: 95, de: [-5, 6, 5], vers: [1, 0, -2], points: [['#ffbe78', 9, -1.85, 1.6, -1.9, 7], ['#ffd9a8', 13, 3.2, 3, -1.6, 8]] })
    return { large: 13, murs: a.murs, depart: [-4.4, 1.7], gens: { kacou: [-0.8, -1, -0.1], serge: [2, -3.1, 0], herve: [3.2, -3.1, 0], issa: [4.4, -3.1, 0] }, ordi: [-2.6, -1.65] }
  },
}

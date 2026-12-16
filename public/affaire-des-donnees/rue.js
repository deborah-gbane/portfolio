// La rue : une avenue commerçante avec ses portes, ses voitures et ses vendeuses. Les façades sont en z = -4.5, la chaussée devant.
import * as THREE from 'three'
import { GLTFLoader } from './vendor/GLTFLoader.js'
import { mergeGeometries } from './vendor/BufferGeometryUtils.js'
import { atelier, photo, toile, mat, lumineux, alea, enseigne } from './lieux.js'

const gl = new GLTFLoader(), tl = new THREE.TextureLoader(), memo = {}
const fichier = (n) => (memo[n] ??= gl.loadAsync(`rue/${n}.glb`).catch((e) => { delete memo[n]; throw e }))
const ciel = (n) => (memo[n] ??= tl.loadAsync(`rue/${n}.webp`).then((t) => { t.mapping = THREE.EquirectangularReflectionMapping; t.colorSpace = THREE.SRGBColorSpace; return t }).catch((e) => { delete memo[n]; throw e }))
const L = 46, FACE = -4.5
/** x de chaque porte. */
const PORTES = { commissariat: -17, banque: -7.5, boutique: 4.5, telecom: 13.5, port: 19.6 }

/** Regroupe les objets fixes par matière : beaucoup moins de travail pour le téléphone. */
function fusionner(scene, gardes) {
  const lots = new Map(), vieux = []; scene.updateMatrixWorld(true)
  scene.traverse((o) => { if (!o.isMesh || o.isInstancedMesh || gardes.has(o) || Array.isArray(o.material)) return; const c = o.material.uuid + o.castShadow, g = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(o.matrixWorld); (lots.get(c) ?? lots.set(c, { m: o.material, ombre: o.castShadow, geos: [] }).get(c)).geos.push(g); vieux.push(o) })
  for (const o of vieux) { o.removeFromParent(); o.geometry.dispose() }
  for (const { m, ombre, geos } of lots.values()) { const o = new THREE.Mesh(mergeGeometries(geos), m); o.castShadow = ombre; o.receiveShadow = true; scene.add(o); for (const g of geos) g.dispose() }
}

const PEINTURES = ['#b8bec2', '#f0efe9', '#27313a', '#7d1f1b', '#2e4a66', '#d8731f']
/** Une voiture prête à rouler. Avant = +x après rotation. */
export async function voiture(type, couleur) {
  const { scene } = await fichier(type), g = new THREE.Group(), lots = new Map(), roues = []; scene.updateMatrixWorld(true)
  const peint = new THREE.MeshPhysicalMaterial({ color: couleur, metalness: 0.35, roughness: 0.38, clearcoat: 1, clearcoatRoughness: 0.04 }), verre = new THREE.MeshStandardMaterial({ color: '#0d1416', roughness: 0.08, metalness: 0.6 })
  scene.traverse((o) => {
    if (!o.isMesh) return; let r = o; while (r && !/^Roue\d/.test(r.name)) r = r.parent
    if (r) return (roues[+r.name[4]] ??= { pos: r.getWorldPosition(new THREE.Vector3()), pieces: [] }).pieces.push(o)
    const n = o.material.name.replace(/\d+$/, ''), s = new THREE.BufferGeometry(); for (const k of ['position', 'normal']) s.setAttribute(k, o.geometry.attributes[k]); if (o.geometry.index) s.setIndex(o.geometry.index)
    ;(lots.get(n) ?? lots.set(n, { m: n === 'peinture' ? peint : n === 'verre' ? verre : o.material, geos: [] }).get(n)).geos.push((s.index ? s.toNonIndexed() : s.clone()).applyMatrix4(o.matrixWorld))
  })
  const corps = new THREE.Group(); corps.rotation.y = -Math.PI / 2; g.add(corps) // dans le fichier, l'avant regarde -z
  for (const { m, geos } of lots.values()) { const o = new THREE.Mesh(mergeGeometries(geos), m); o.castShadow = o.receiveShadow = true; corps.add(o) }
  const tournent = roues.map((r) => { const p = new THREE.Group(); p.position.copy(r.pos); for (const o of r.pieces) { const q = new THREE.Mesh(o.geometry, o.material); q.castShadow = true; p.add(q) } corps.add(p); return p })
  const boite = new THREE.Box3().setFromObject(corps), phare = lumineux('#fff3d0', 1.6), stop = lumineux('#ff2a1a', 1)
  return { g, roues: tournent, rayon: roues[0].pos.y, long: boite.max.x - boite.min.x, phare, stop }
}

const fenetre = (lampe) => toile(128, 192, (g) => {
  const d = g.createLinearGradient(0, 0, 128, 192); if (lampe) { d.addColorStop(0, '#ffdf9c'); d.addColorStop(1, '#d88f45') } else { d.addColorStop(0, '#6f8c96'); d.addColorStop(0.45, '#33474f'); d.addColorStop(0.5, '#52707b'); d.addColorStop(1, '#1d2a30') } g.fillStyle = d; g.fillRect(0, 0, 128, 192)
  g.fillStyle = lampe ? '#c9773055' : '#e9e2d244'; g.fillRect(0, 0, 34, 192); g.fillRect(98, 0, 30, 192)
})
/** Intérieur vu à travers la vitre : dessiné tout petit, donc flou comme derrière une vraie vitrine. */
const vitrine = (teinte, nuit) => toile(112, 56, (g, w, h) => {
  const d = g.createLinearGradient(0, 0, 0, h); d.addColorStop(0, nuit ? '#f3cf93' : '#8fa19d'); d.addColorStop(0.6, nuit ? '#b9814a' : '#54645f'); d.addColorStop(1, nuit ? '#5d3c20' : '#2b3533'); g.fillStyle = d; g.fillRect(0, 0, w, h)
  g.fillStyle = nuit ? '#fff3d2' : '#dfe9e4'; for (let x = 8; x < w; x += 26) g.fillRect(x, 5, 14, 2) // néons
  g.fillStyle = nuit ? '#8a5c33' : '#3f4f4b'; g.fillRect(4, 14, 30, 24); g.fillRect(76, 12, 30, 22); g.fillStyle = teinte; g.fillRect(0, 10, w, 2); g.fillRect(40, 32, 34, 18)
  for (let k = 0; k < 22; k++) { g.fillStyle = ['#c9b27a', '#a35d3d', '#d9d4c4', teinte][k % 4]; g.globalAlpha = 0.6; g.fillRect((k < 11 ? 5 : 77) + (k % 11) % 6 * 4.8, 15 + Math.floor((k % 11) / 6) * 10, 3, 7) }
  g.globalAlpha = 0.65; g.fillStyle = '#1a1512'; for (const [x, c] of [[50, '#2d3f5a'], [66, '#6a3a34']]) { g.fillStyle = '#2a1a12'; g.beginPath(); g.arc(x, 20, 2.3, 0, 7); g.fill(); g.fillStyle = c; g.beginPath(); g.ellipse(x, 29, 4, 7, 0, 0, 7); g.fill() }
  g.globalAlpha = 0.13; g.fillStyle = '#fff'; g.beginPath(); g.moveTo(34, 0); g.lineTo(58, 0); g.lineTo(26, h); g.lineTo(2, h); g.fill(); g.beginPath(); g.moveTo(82, 0); g.lineTo(90, 0); g.lineTo(58, h); g.lineTo(50, h); g.fill()
})
const crepi = (c) => toile(512, 512, (g, w, h) => { g.fillStyle = c; g.fillRect(0, 0, w, h); for (let k = 0; k < 5200; k++) { g.fillStyle = `rgba(${alea() < 0.5 ? '255,255,255' : '60,45,30'},${alea() * 0.07})`; g.fillRect(alea() * w, alea() * h, 3, 3) } for (let k = 0; k < 14; k++) { const x = alea() * w, l = 60 + alea() * 160, d = g.createLinearGradient(0, 0, 0, l); d.addColorStop(0, 'rgba(70,55,40,.16)'); d.addColorStop(1, 'rgba(70,55,40,0)'); g.fillStyle = d; g.fillRect(x, 0, 5 + alea() * 14, l) } })

/** vide : la rue de la poursuite, sans circulation, d'une longueur qui se répète bout à bout (83 m). */
export async function rue(scene, { heure = 'jour', vide = false } = {}) {
  const nuit = heure === 'nuit', soir = heure === 'soir', a = atelier(scene), gardes = new Set(), V = (x, y, z) => new THREE.Vector3(x, y, z)
  /* le ciel et la lumière */
  const photoCiel = nuit ? null : await ciel(heure).catch(() => null)
  scene.background = photoCiel ?? toile(8, 256, (g) => { const d = g.createLinearGradient(0, 0, 0, 256); for (const [k, c] of nuit ? [[0, '#050b14'], [0.5, '#152a3e'], [1, '#3d4a58']] : [[0, '#5d93c4'], [1, '#d7e4e6']]) d.addColorStop(k, c); g.fillStyle = d; g.fillRect(0, 0, 8, 256) })
  if (photoCiel) { scene.backgroundIntensity = soir ? 0.9 : 0.8; scene.backgroundRotation.y = soir ? 2.2 : 0.6 }
  const soleil = new THREE.DirectionalLight(nuit ? '#8fb0e0' : soir ? '#ffb56b' : '#fff0d4', nuit ? 0.5 : soir ? 2.6 : 3.2), cap = nuit ? V(5, 9, 8) : soir ? V(-11, 6.5, 9) : V(6, 12, 9)
  soleil.castShadow = true; const finesse = matchMedia('(pointer: coarse)').matches ? 1024 : 2048; soleil.shadow.mapSize.set(finesse, finesse); Object.assign(soleil.shadow.camera, { left: -13, right: 13, top: 12, bottom: -9, near: 1, far: 40 }); soleil.shadow.bias = -0.0005; soleil.shadow.normalBias = 0.03
  scene.add(soleil, soleil.target, new THREE.HemisphereLight(nuit ? '#3d5878' : soir ? '#f2c9a4' : '#cfe2f2', nuit ? '#241f1a' : '#8a7458', nuit ? 0.5 : 1.5)); scene.fog = new THREE.Fog(nuit ? '#101c28' : soir ? '#c9a78c' : '#b9c8cf', 30, 95)

  /* le sol */
  const beton = mat('#c2bbae', { map: photo('concrete_pavement', 26, 2.6), roughness: 0.9 }), bitume = mat('#8d8d8d', { map: photo('asphalt_04', 22, 4), roughness: 0.95 }), bordure = mat('#cfcabd'), blanc = mat('#e9e7df'), rouge = mat('#b3382a')
  const plan = (w, d, m, x, y, z) => a.poser(new THREE.PlaneGeometry(w, d), m, x, y, z, { rx: -Math.PI / 2, ombre: false })
  const long = vide ? 83 : L + 60, milieu = vide ? 2.2 : 0; plan(long, 5, beton, milieu, 0, -3); plan(long, 24, mat('#8f8778', { roughness: 1 }), milieu, -0.01, -17); plan(long, 13, bitume, milieu, -0.13, 5.9)
  for (let x = vide ? -39 : -L / 2 - 20; x < (vide ? 44 : L / 2 + 22); x += 1) a.boite(0.98, 0.16, 0.18, Math.round(x) % 2 && Math.abs(x - 19.5) > 4 ? rouge : bordure, x, -0.07, -0.55, { ombre: false })
  for (let x = -33; x < 34; x += 3.4) plan(1.7, 0.13, blanc, x, -0.122, 4.6)
  for (let k = 0; k < 8; k++) plan(0.45, 3.4, blanc, -2.6 + k * 0.85, -0.121, 2.4) // passage piéton
  const fer = mat('#4a4a46', { metalness: 0.5, roughness: 0.6 }); for (const x of [-12, 8.6]) a.poser(new THREE.CylinderGeometry(0.36, 0.36, 0.02, 28), fer, x, 0.005, -1.6, { ombre: false })

  /* les immeubles */
  const jourF = new THREE.MeshStandardMaterial({ map: fenetre(false), roughness: 0.12, metalness: 0.55 }), nuitF = new THREE.MeshBasicMaterial({ map: fenetre(true) }), cadre = mat('#e8e4d8'), bois = mat('#5d3b22'), clim = mat('#dcdcd4'), grille = mat('#23282a', { metalness: 0.5, roughness: 0.5 }), sombre = mat('#171d1f', { metalness: 0.4, roughness: 0.35 })
  const ventilo = new THREE.MeshStandardMaterial({ map: toile(64, 64, (g) => { g.fillStyle = '#c9c9c2'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#3a3f40'; g.beginPath(); g.arc(32, 32, 25, 0, 7); g.fill(); g.strokeStyle = '#8b908f'; g.lineWidth = 2; for (let r = 6; r < 26; r += 5) { g.beginPath(); g.arc(32, 32, r, 0, 7); g.stroke() } }) })
  const pleine = (w, h, d, m, x, y, z, o = {}) => a.boite(w, h, d, m, x, y, z, o)
  const barreaux = [] // tous les garde-corps en un seul objet
  function immeuble({ x, w, couleur, etages = 2, style = 0, porte = null, vitre = '#1f5a43', nom = null, fond, encre = '#fff', auvent = null, taille = 104 }) {
    const haut = 3.5 + etages * 2.95, mur = mat('#fff', { map: crepi(couleur), roughness: 0.95 }), bas = mat('#fff', { map: crepi(new THREE.Color(couleur).multiplyScalar(0.8).getStyle()), roughness: 0.95 }); mur.map.wrapS = mur.map.wrapT = THREE.RepeatWrapping
    pleine(w, haut - 0.5, 6, mur, x, haut / 2 + 0.25, FACE - 3); pleine(w + 0.06, 0.5, 6, bas, x, 0.25, FACE - 2.96); pleine(w + 0.3, 0.24, 6.3, cadre, x, haut + 0.1, FACE - 3); pleine(w + 0.2, 0.16, 0.2, cadre, x, 3.42, FACE)
    for (const s of [-1, 1]) pleine(0.34, haut, 0.14, bas, x + s * (w / 2 - 0.17), haut / 2, FACE + 0.03)
    // rez-de-chaussée : vitrines et porte
    const px = porte ?? x, larg = 1.5, vit = new THREE.MeshBasicMaterial({ map: vitrine(vitre, nuit || soir), color: new THREE.Color('#fff').multiplyScalar(nuit ? 0.72 : soir ? 0.95 : 0.85) })
    for (const [g, d] of [[x - w / 2 + 0.5, px - larg / 2 - 0.2], [px + larg / 2 + 0.2, x + w / 2 - 0.5]]) { const l = d - g; if (l < 0.8) continue; const m = (g + d) / 2; pleine(l, 2.1, 0.05, vit, m, 1.55, FACE + 0.03, { ombre: false }); for (const y of [0.48, 2.62]) pleine(l + 0.1, 0.09, 0.14, sombre, m, y, FACE + 0.05); const n = Math.max(1, Math.round(l / 1.7)); for (let k = 0; k <= n; k++) pleine(0.07, 2.2, 0.12, sombre, g + l * k / n, 1.55, FACE + 0.05) }
    pleine(larg + 0.2, 2.5, 0.12, sombre, px, 1.25, FACE + 0.02); for (const s of [-1, 1]) { pleine(larg / 2 - 0.08, 2.2, 0.04, vit, px + s * (larg / 4 + 0.005), 1.2, FACE + 0.1, { ombre: false }); pleine(0.03, 0.6, 0.05, cadre, px + s * 0.1, 1.15, FACE + 0.15) } pleine(larg + 0.5, 0.06, 0.7, cadre, px, 0.03, FACE + 0.35)
    if (nom) { const t = enseigne(nom, fond, encre, 1024, 132, taille), lw = Math.min(w - 0.9, 6.4); pleine(lw + 0.14, lw * 0.129 + 0.14, 0.2, sombre, x, 3.02, FACE + 0.15); a.poser(new THREE.PlaneGeometry(lw, lw * 0.129), new THREE.MeshBasicMaterial({ map: t, color: new THREE.Color('#fff').multiplyScalar(nuit || soir ? 1.15 : 1.05) }), x, 3.02, FACE + 0.26, { ombre: false }) }
    if (auvent) { const t = toile(256, 32, (g) => { for (let k = 0; k < 16; k++) { g.fillStyle = k % 2 ? auvent : '#f3eee0'; g.fillRect(k * 16, 0, 16, 32) } }), m = mat('#fff', { map: t, side: THREE.DoubleSide }); a.poser(new THREE.PlaneGeometry(w - 0.8, 1.25), m, x, 2.62, FACE + 0.62, { rx: -1.12 }); a.poser(new THREE.PlaneGeometry(w - 0.8, 0.2), m, x, 2.25, FACE + 1.18) }
    // étages
    for (let e = 0; e < etages; e++) {
      const y = 5.05 + e * 2.95, n = Math.max(2, Math.round(w / 2.3)), pas = w / n, balcon = style === 1 || (style === 2 && e === 0)
      for (let k = 0; k < n; k++) {
        const fx = x - w / 2 + pas * (k + 0.5), fh = balcon ? 2.1 : 1.45, fy = balcon ? y - 0.3 : y, allume = (nuit || soir) && alea() < (nuit ? 0.5 : 0.3)
        pleine(1.24, fh + 0.2, 0.1, cadre, fx, fy, FACE + 0.02); pleine(1.04, fh, 0.04, allume ? nuitF : jourF, fx, fy, FACE + 0.07, { ombre: false }); pleine(0.05, fh, 0.05, cadre, fx, fy, FACE + 0.1)
        if (!balcon) { pleine(1.4, 0.08, 0.26, cadre, fx, fy - fh / 2 - 0.12, FACE + 0.1); if (style === 0) for (const s of [-1, 1]) pleine(0.46, fh + 0.06, 0.05, bois, fx + s * 0.88, fy, FACE + 0.05) }
        if (alea() < 0.34 && pas > 1.9) { const cx = fx + pas / 2, cy = y - 0.62; if (cx < x + w / 2 - 0.5) { pleine(0.7, 0.5, 0.32, clim, cx, cy, FACE + 0.18); pleine(0.42, 0.42, 0.01, ventilo, cx - 0.08, cy, FACE + 0.345, { ombre: false }) } }
      }
      if (balcon) { pleine(w - 0.5, 0.14, 1.05, cadre, x, y - 1.42, FACE + 0.5); pleine(w - 0.5, 0.06, 0.06, grille, x, y - 0.42, FACE + 0.99); pleine(w - 0.5, 0.04, 0.04, grille, x, y - 1.28, FACE + 0.99); for (let b = x - w / 2 + 0.3; b < x + w / 2 - 0.25; b += 0.16) barreaux.push([b, y - 0.87, FACE + 0.99]) }
    }
    if (style !== 1) { const c = mat('#23292b'); a.tube(0.55, 0.55, 1.1, c, x + w / 4, haut + 0.75, FACE - 2) }
  }
  const bleu = '#2b4a7a'
  immeuble({ x: -26.5, w: 7, couleur: '#c9b391', etages: 3, style: 1, nom: 'PHARMACIE DE L’AVENUE', fond: '#f1f3ec', encre: '#1d7a45', vitre: '#1d7a45' })
  immeuble({ x: -17, w: 9.4, couleur: '#dcd6c4', etages: 1, style: 0, nom: 'COMMISSARIAT', fond: bleu, vitre: bleu })
  immeuble({ x: -7.5, w: 8.6, couleur: '#e7dcc0', etages: 2, style: 2, nom: 'BANQUE DU PALMIER', fond: '#1f5a43', encre: '#f5f1e4' })
  immeuble({ x: -0.6, w: 4.6, couleur: '#d99a6c', etages: 1, style: 1, nom: 'TISSUS ET PAGNES', fond: '#7a2f5c', vitre: '#a0456e', auvent: '#a0456e', taille: 92 })
  immeuble({ x: 4.5, w: 5, couleur: '#efe8d8', etages: 2, style: 0, nom: 'LAGUNE TÉLÉCOM', fond: '#c5552f', vitre: '#c5552f' })
  immeuble({ x: 13.5, w: 8.2, couleur: '#a9bfc0', etages: 3, style: 3, nom: 'LAGUNE TÉLÉCOM, LE SIÈGE', fond: '#1c4a4a', encre: '#ffb27a', vitre: '#1c4a4a', taille: 88 })
  immeuble({ x: 23.4, w: 6.4, couleur: '#d7b98a', etages: 2, style: 1, nom: 'GARAGE DU PLATEAU', fond: '#e0b33a', encre: '#1d1d1b', vitre: '#4d5a5e' })
  immeuble({ x: 31, w: 7, couleur: '#c58f72', etages: 2, style: 0, nom: 'BOULANGERIE', fond: '#8a4a24', vitre: '#8a4a24' })
  immeuble({ x: 39.5, w: 8.4, couleur: '#dcd0b2', etages: 3, style: 1, nom: 'HÔTEL DE LA LAGUNE', fond: '#2b4a7a', vitre: '#2b4a7a' }); immeuble({ x: -35, w: 8.4, couleur: '#c98f6a', etages: 2, style: 0, nom: 'LIBRAIRIE', fond: '#23303f', vitre: '#23303f' })
  const b = new THREE.InstancedMesh(new THREE.BoxGeometry(0.025, 0.86, 0.025), grille, barreaux.length), m4 = new THREE.Matrix4(); barreaux.forEach((p, k) => b.setMatrixAt(k, m4.setPosition(...p))); gardes.add(b)
  // derrière, la ville au loin
  const loin = [['#b9ab93', -33, 12], ['#a8b0ae', -24, 9], ['#c2b59e', -13, 15], ['#a59f94', -3.5, 11], ['#bdb6a6', 8.8, 17], ['#a7afb0', 18.5, 13], ['#bba88e', 28, 10], ['#b2b2aa', 37, 14]]
  for (const [c, x, h] of loin) { const t = toile(256, 256, (g) => { g.fillStyle = nuit ? new THREE.Color(c).multiplyScalar(0.12).getStyle() : c; g.fillRect(0, 0, 256, 256); for (let y = 14; y < 250; y += 30) for (let k = 12; k < 240; k += 28) { g.fillStyle = (nuit ? alea() < 0.4 : soir && alea() < 0.15) ? '#ffc877' : nuit ? '#0b1218' : '#5d6c72'; g.fillRect(k, y, 15, 17) } }); pleine(8, h, 4, nuit ? new THREE.MeshBasicMaterial({ map: t }) : mat('#fff', { map: t }), x, h / 2, -22, { ombre: false }) }
  // au bout de la rue, des murs de côté
  a.poser(new THREE.PlaneGeometry(90, 14), mat(nuit ? '#1a2126' : '#9a9282'), 0, 4, -27, { ombre: false })

  /* le trottoir : lampadaires, vendeuses, bancs */
  const poteau = mat('#2c3a38', { metalness: 0.4, roughness: 0.5 }), ampoule = lumineux('#ffdfa4', nuit || soir ? 2.4 : 0.9)
  for (const x of [-21.5, -11.9, 1.95, 8.2, 18]) { a.tube(0.05, 0.08, 4.8, poteau, x, 2.4, -0.85, { dur: true }); pleine(0.09, 0.09, 1.1, poteau, x, 4.8, -1.35); pleine(0.24, 0.07, 0.55, ampoule, x, 4.74, -1.75, { ombre: false }); if (nuit || soir) { const l = new THREE.PointLight('#ffcb85', nuit ? 12 : 8, 10, 1.7); l.position.set(x, 4.4, -1.8); scene.add(l) } }
  const parasol = (x, z, c) => { a.tube(0.025, 0.025, 2.2, poteau, x, 1.1, z); const g = new THREE.ConeGeometry(1.25, 0.42, 8, 1, true), m = mat(c, { side: THREE.DoubleSide, roughness: 0.9, flatShading: true }); a.poser(g, m, x, 2.3, z) }
  const planche = mat('#7d5534'), FRUITS = [['#e8892b', 0.055], ['#d9b52c', 0.06], ['#5f8f35', 0.07], ['#c23a26', 0.045]].map(([c, r]) => [mat(c, { roughness: 0.5 }), new THREE.SphereGeometry(r, 12, 9), r])
  const etal = (x, z, c) => {
    pleine(1.9, 0.06, 0.8, planche, x, 0.74, z); for (const [i, j] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) pleine(0.06, 0.72, 0.06, planche, x + i * 0.88, 0.36, z + j * 0.34); a.murs.push([x - 0.95, x + 0.95, z - 0.4, z + 0.4]); parasol(x + 0.2, z - 0.25, c)
    FRUITS.forEach(([m, g, r], k) => { const cx = x - 0.68 + k * 0.45; for (const [n, y] of [[3, 0], [2, 1], [1, 2]]) for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) a.poser(g, m, cx + (i - (n - 1) / 2) * r * 1.95, 0.77 + r + y * r * 1.45, z + (j - (n - 1) / 2) * r * 1.95, { ombre: false }) })
  }
  etal(-12.7, -3.6, '#d8731f'); etal(9.2, -3.6, '#2d7a6a')
  // kiosque de paiement mobile
  const jaune = mat('#f2b04a', { roughness: 0.6 }); pleine(1.2, 1, 0.8, jaune, 18.1, 0.5, -3.7, { dur: true }); pleine(1.3, 0.05, 0.9, sombre, 18.1, 1.02, -3.7); a.panneau(enseigne('LAGUNE MONEY', '#f2b04a', '#1c4a4a', 512, 128, 84), 1.1, 0.28, 18.1, 0.7, -3.29); parasol(18.1, -3.9, '#f2b04a')
  for (const x of [-3.9, 16]) { for (let k = 0; k < 3; k++) pleine(1.5, 0.04, 0.12, planche, x, 0.46, -4.05 + k * 0.15); for (const s of [-1, 1]) pleine(0.06, 0.45, 0.4, grille, x + s * 0.6, 0.22, -3.9); a.murs.push([x - 0.75, x + 0.75, -4.2, -3.6]) }
  for (const x of [-20.6, 6.8]) a.tube(0.2, 0.17, 0.7, mat('#2f6a4c'), x, 0.35, -4.1, { dur: true })
  // la station de taxis
  a.tube(0.035, 0.035, 2.6, poteau, 21.7, 1.3, -0.9, { dur: true }); pleine(0.8, 0.5, 0.05, mat('#e0b33a'), 21.7, 2.5, -0.9); a.panneau(enseigne('TAXIS', '#e0b33a', '#1d1d1b', 256, 150, 92), 0.74, 0.44, 21.7, 2.5, -0.87)
  fusionner(scene, gardes); scene.add(b)

  /* palmiers et voitures : arrivent quand ils sont chargés, la rue n'attend pas */
  const autos = [], palmes = [], oiseaux = []; let fini = false, temps = 0
  const suite = fichier('palmiers').then(({ scene: pal }) => {
    const m = { tronc: mat('#6d563f'), palme: new THREE.MeshStandardMaterial({ color: nuit ? '#3c5526' : '#5f7d33', side: THREE.DoubleSide, vertexColors: true, roughness: 0.8 }) }; if (fini) return
    for (const [k, x, z, e] of [[0, -22.5, -5, 1], [1, -12.05, -5.4, 1], [2, -3.1, -0.95, 0.9], [0, 8.45, -5.6, 1.05], [1, 19.6, -5.4, 0.95], [2, -14.6, -0.95, 0.92], [1, 27, -0.95, 1], [2, 17.1, -0.95, 0.92]]) { const o = pal.getObjectByName(`palmier${k}`).clone(); o.traverse((q) => { if (q.isMesh) { q.material = m[q.material.name.replace(/\d+$/, '')] ?? m.palme; q.castShadow = q.receiveShadow = true } }); o.position.set(x, 0, z); o.rotation.y = x; o.scale.setScalar(e); scene.add(o); palmes.push(o) }
  }).catch(() => {})
  a.murs.push([-3.25, -2.95, -1.1, -0.8], [-14.75, -14.45, -1.1, -0.8], [16.95, 17.25, -1.1, -0.8])
  const lampes = (v) => { if (!nuit && !soir) return; for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), v.phare); p.position.set(v.long / 2 - 0.05, 0.62, s * 0.6); const q = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), v.stop); q.position.set(-v.long / 2 + 0.05, 0.75, s * 0.6); v.g.add(p, q) } }
  const ajouter = (v, o) => { if (fini) return; lampes(v); v.g.position.set(o.x, -0.13, o.z); if (o.s < 0) v.g.rotation.y = Math.PI; scene.add(v.g); autos.push({ ...v, ...o }) }
  if (!vide) voiture('berline', '#d8731f').then((v) => { const t = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.16, 0.56), lumineux('#fff2c4', 1.1)); t.position.set(-0.1, new THREE.Box3().setFromObject(v.g).max.y + 0.07, 0); v.g.add(t); ajouter(v, { x: 19.6, z: 0.55, s: 1, vit: 0 }) }).catch(() => {})
  ;(vide ? [] : [['berline', 0, -16, 1, 7.5], ['minibus', 5, 14, 1, 6.4], ['suv', 2, 4, -1, 8.2], ['berline', 1, 27, -1, 7.2], ['suv', 3, -34, 1, 7]]).forEach(([t, c, x, s, vit]) => voiture(t, PEINTURES[c]).then((v) => ajouter(v, { x, z: s > 0 ? 3 : 6.2, s, vit })).catch(() => {}))

  // quelques oiseaux traversent la rue, le jour
  if (!nuit && !vide) {
    const aile = new THREE.BufferGeometry(); aile.setAttribute('position', new THREE.Float32BufferAttribute([0.09, 0, 0, -0.09, 0, 0, -0.07, 0, 0.36], 3))
    const plume = new THREE.MeshBasicMaterial({ color: '#f3f1ea', side: THREE.DoubleSide })
    for (let k = 0; k < 5; k++) { const g = new THREE.Group(), ailes = [1, -1].map((c) => { const m = new THREE.Mesh(aile, plume); m.scale.z = c; g.add(m); return m }); g.position.set(-26 - Math.abs(k - 2) * 0.9, 5.1 + (k % 3) * 0.28, -2.4 + k * 0.55); scene.add(g); oiseaux.push({ g, ailes, y: g.position.y, k }) }
  }

  const P = PORTES, depart = {}; for (const [id, x] of Object.entries(P)) depart[id] = [x + 0.7, -2.6]
  return {
    large: L, murs: a.murs, depart: depart.commissariat, departs: depart, zmin: -4.1, zmax: -0.75, vitesse: 3.1, camera: { y: 3.3, d: 11.5, regard: 1.9, cote: 5.5 }, portes: Object.fromEntries(Object.entries(P).map(([id, x]) => [id, [x, id === 'port' ? -1.1 : -3.75]])),
    gens: {}, finir() { fini = true }, suite, bitume, blanc, cible: soleil.target,
    anime(dt, moi) {
      temps += dt; palmes.forEach((o, k) => { o.rotation.z = Math.sin(temps * 0.9 + k * 1.7) * 0.014 + Math.sin(temps * 2.3 + k) * 0.005 })
      for (const { g, ailes, y, k } of oiseaux) { g.position.x += 3.4 * dt; if (g.position.x > 34) g.position.x -= 68; g.position.y = y + Math.sin(temps * 1.1 + k) * 0.2; ailes.forEach((m, i) => { m.rotation.x = (i ? 1 : -1) * Math.sin(temps * 11 + k) * 0.65 }) }
      soleil.target.position.set(moi.x, 0, -2); soleil.position.copy(soleil.target.position).add(cap)
      for (const v of autos) if (v.vit) { v.g.position.x += v.s * v.vit * dt; if (v.g.position.x * v.s > 40) v.g.position.x = -40 * v.s; for (const r of v.roues) r.rotation.x -= v.vit * dt / v.rayon }
    },
  }
}

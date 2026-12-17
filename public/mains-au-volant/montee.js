// Le conducteur : il marche jusqu'au véhicule, ouvre la portière, s'assoit au volant (ou enfourche la moto) et y reste.
// Repère du véhicule : avant = +z, gauche (côté conducteur) = +x, en mètres.
import * as THREE from 'three'
import { personnage, positions, pointer, poserCasque, DIMS } from './realisme.js'

export const PILOTES = [['Male_Adult_12', 'Yao'], ['Business_Female_01', 'Awa'], ['Male_Adult_04', 'Kofi'], ['Female_Party_02', 'Grâce', 'jupe'], ['Male_Adult_18', 'Moussa'], ['Female_Adult_03', 'Inès']]
export const VOITURES = [['concept', 'Coupé sport'], ['berline', 'Berline'], ['compacte', 'Compacte'], ['suv', '4×4'], ['minibus', 'Minibus']]

/* porte : contour [z, y] de la portière ; x : on ne coupe que ce qui est plus à gauche ; assise : hanches du conducteur une fois assis ;
   sol : hauteur du plancher (camion, bus : on grimpe) ; cam : départ et arrivée de la caméra, puis point regardé. */
const portiere = ({ zf, zt, zq, b, t }) => { const m = -(zt + zq) / 2 - 0.02; return [[-zf - 0.2, 0.34], [-zf - 0.18, b], [-zf - 0.1, b + 0.02], [-zt - 0.02, t - 0.08], [m, t - 0.06], [m, 0.34]] }
const auto = (type, assise, o = {}) => ({ porte: portiere(DIMS[type]), ceinture: DIMS[type].b + 0.01, x: DIMS[type].w - 0.29, xDur: DIMS[type].w - 0.05, large: DIMS[type].w, assise, recul: 0.2, cam: [[3.9, 1.5, 3.1], [3.1, 1.75, -2.6], [0.7, 0.95, -0.1]], ...o })
const PLACES = {
  concept: { ceinture: 0.86, tole: 1.13, xPorte: 0.94, /* juste derrière la garniture neuve (0,934) : ses garnitures d'origine, coupées en lambeaux, ne suivent pas */ porte: [[0.97, 0.4], [1.0, 0.88], [0.3, 1.09], [-0.5, 1.12], [-0.62, 0.9], [-0.6, 0.4]], x: 0.7, large: 1, assise: [0, 0.25, 0.54], bord: 0.6, recul: 0.46, volant: [0, 0.655, 0.94, 0.145, 0.355], oeil: [-0.66, 0.98, 0.9], vise: [0, 0.63, 0.4], /* trois places : on conduit au milieu */ bas: true, assiseP: [-0.43, 0.28, 0.26], cam: [[3.9, 1.4, 3.2], [3.0, 1.65, -2.5], [0.7, 0.8, 0]] },
  berline: auto('berline', [0.38, 0.58, 0.16]), compacte: auto('compacte', [0.36, 0.59, 0.18]), suv: auto('suv', [0.4, 0.82, 0.24]),
  minibus: auto('minibus', [0.42, 0.95, 1.24], { porte: [[1.2, 0.34], [1.24, 0.6], [1.5, 0.84], [1.95, 0.9], ...portiere(DIMS.minibus).slice(1)], cam: [[4.1, 1.6, 4.2], [3.5, 1.9, -1.9], [0.7, 1.2, 0.8]] }),
  C: { porte: [[3.85, 1.17], [3.85, 3.09], [2.5, 3.09], [2.5, 1.17]], x: 0.9, large: 1.2, assise: [0.6, 1.72, 2.95], sol: 1.2, vitre: [[3.75, 2.15], [3.75, 3.0], [2.6, 3.0], [2.6, 2.15]], cam: [[5.4, 1.9, 7.4], [4.9, 2.4, 0.4], [0.9, 1.7, 3.2]] },
  D: { porte: [[5.22, 0.5], [5.22, 2.95], [4.36, 2.95], [4.36, 0.5]], x: 0.9, large: 1.26, assise: [0.7, 1.5, 4.35], sol: 0.95, vitre: [[5.2, 1.5], [5.2, 2.6], [3.9, 2.6], [3.9, 1.5]], cam: [[5.4, 1.8, 9.0], [5.0, 2.2, 1.6], [0.9, 1.6, 4.6]] },
  DP: { porte: [[1.0, 0.55], [1.0, 2.9], [-0.4, 2.9], [-0.4, 0.55]], x: 0.9, large: 1.26, assise: [0.7, 1.5, 0.3], sol: 0.95, cam: [[5.2, 1.8, 4.6], [4.8, 2.1, -3.6], [0.9, 1.4, 0.3]] }, // passager du bus : par la porte du milieu
  A: { moto: true, assiseP: [0, 1.0, -0.6], large: 0.35, assise: [0, 0.93, -0.2], cam: [[3.0, 1.3, 2.4], [2.5, 1.5, -2.2], [0.2, 0.9, -0.05]] },
}

/* ---------- Portière : on coupe la carrosserie à la volée dans le shader (aucune pièce séparée dans les modèles) ---------- */
const doublure = new THREE.MeshStandardMaterial({ color: '#17181a', roughness: 0.9, side: THREE.BackSide })
function couper(mat, M, pl, dedans, id = '') { // id : permet deux découpes sur la même matière
  const m = mat.clone(), avant = mat.onBeforeCompile, cle = mat.customProgramCacheKey(), n = pl.porte.length
  m.onBeforeCompile = (s, r) => {
    avant.call(mat, s, r)
    Object.assign(s.uniforms, { ['uPorteM' + id]: { value: M }, ['uPorte' + id]: { value: pl.porte.map((p) => new THREE.Vector2(...p)) }, ['uPorteX' + id]: { value: new THREE.Vector2(pl.x ?? -9, pl.x2 ?? 9) } })
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform mat4 uPorteM' + id + '; varying vec3 vPorte' + id + ';').replace('#include <begin_vertex>', '#include <begin_vertex>\nvPorte' + id + ' = (uPorteM' + id + ' * vec4(position, 1.0)).xyz;')
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vPorte${id}; uniform vec2 uPorte${id}[${n}], uPorteX${id};
      bool dansPorte${id}() { bool d = false; vec2 p = vPorte${id}.zy, a = uPorte${id}[${n - 1}];
        for (int i = 0; i < ${n}; i++) { vec2 b = uPorte${id}[i]; if ((a.y > p.y) != (b.y > p.y) && p.x < (b.x - a.x) * (p.y - a.y) / (b.y - a.y) + a.x) d = !d; a = b; }
        return d && vPorte${id}.x > uPorteX${id}.x && vPorte${id}.x < uPorteX${id}.y; }`)
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>\nif (${dedans ? '!' : ''}dansPorte${id}()) discard;`)
  }
  m.customProgramCacheKey = () => `${cle}|porte${id}${n}${dedans}`
  return m
}
/* Finitions : la carrosserie des modèles est une feuille sans épaisseur. On relève sa forme le long de la découpe, puis on ajoute
   au battant une tranche peinte, une garniture et un cadre de vitre, et à la voiture un montant tout autour de l'ouverture. */
const garnitureMat = new THREE.MeshStandardMaterial({ color: '#33373d', roughness: 0.85, side: THREE.DoubleSide }), joint = new THREE.MeshStandardMaterial({ color: '#121315', roughness: 0.6, side: THREE.DoubleSide })
const EPAIS = 0.075, rayon = new THREE.Raycaster()
/** Points [z, y, x] de la tôle le long d'un contour, un tous les 5 cm. */
function relever(modele, pieces, contour, cote, pl) {
  const pts = [], zc = contour.reduce((a, q) => a + q[0], 0) / contour.length, yc = contour.reduce((a, q) => a + q[1], 0) / contour.length
  contour.forEach((a, k) => { const b = contour[(k + 1) % contour.length], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.05)); for (let i = 0; i < n; i++) pts.push([a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n]) })
  const dir = new THREE.Vector3(-cote, 0, 0).transformDirection(modele.matrixWorld)
  const xs = pts.map(([z, y]) => {
    rayon.set(modele.localToWorld(new THREE.Vector3(cote * 2.5, y + (yc - y) * 0.02, z + (zc - z) * 0.02)), dir)
    for (const h of rayon.intersectObjects(pieces, false)) { const x = 2.5 - h.distance; if (x <= (pl.tole ?? pl.large + 0.03) && x >= pl.x) return x }
    return null
  })
  return pts.map(([z, y], k) => { let x = xs[k]; for (let d = 1; x == null && d < pts.length; d++) x = xs[(k + d) % pts.length] ?? xs[(k - d + pts.length) % pts.length]; return [z, y, (x ?? pl.large) - 0.004] })
}
/** Ruban fermé entre deux contours de même longueur. */
function ruban(A, B, mat) {
  const n = A.length, pos = []
  for (let k = 0; k < n; k++) { const q = (k + 1) % n; pos.push(...A[k], ...B[k], ...A[q], ...A[q], ...B[k], ...B[q]) }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); return new THREE.Mesh(g, mat)
}
function finitions(modele, pl, cote, pieces, peinture) {
  const bas = Math.min(...pl.porte.map((q) => q[1])), haut = pl.ceinture ?? Math.max(...pl.porte.map((q) => q[1])) // ceinture : bas des vitres
  const V = (x) => ([z, y]) => [cote * x, y, z], tole = ([z, y, x]) => [cote * x, y, z], porte = new THREE.Group(), caisse = new THREE.Group()
  const plein = []; pl.porte.forEach((a, k) => { const b = pl.porte[(k + 1) % pl.porte.length]; if (a[1] <= haut) plein.push(a); if ((a[1] <= haut) !== (b[1] <= haut)) plein.push([a[0] + ((b[0] - a[0]) * (haut - a[1])) / (b[1] - a[1]), haut]) }) // la portière sans sa vitre
  const P = relever(modele, pieces, plein, cote, pl), dedans = Math.min(...P.map((q) => q[2])) - EPAIS
  const peint = peinture.clone(); peint.side = THREE.DoubleSide
  porte.add(ruban(P.map(tole), P.map(V(dedans)), peint))
  const forme = new THREE.Shape(plein.map(([z, y]) => new THREE.Vector2(z, y)))
  if (pl.vitre) { const zs = pl.porte.map((q) => q[0]), z0 = Math.min(...zs) + 0.07, z1 = Math.max(...zs) - 0.07; forme.holes.push(new THREE.Path(pl.vitre.map(([z, y]) => new THREE.Vector2(Math.min(z1, Math.max(z0, z)), y)))) }
  const panneau = new THREE.Mesh(new THREE.ShapeGeometry(forme), garnitureMat); panneau.applyMatrix4(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, 1, 0), new THREE.Vector3(-1, 0, 0)).setPosition(cote * dedans, 0, 0)); porte.add(panneau)
  const zs = plein.map((q) => q[0]), zm = (Math.min(...zs) + Math.max(...zs)) / 2, L = Math.max(...zs) - Math.min(...zs), yv = pl.vitre ? Math.min(...pl.vitre.map((q) => q[1])) : haut
  const boite = (sx, sy, sz, y, z, m) => { const o = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), m); o.position.set(cote * (dedans - sx / 2), y, z); porte.add(o) }
  boite(0.06, 0.05, L * 0.42, yv - 0.24, zm - L * 0.08, joint); boite(0.02, 0.03, 0.12, yv - 0.1, zm + L * 0.16, metal); boite(0.035, 0.12, L * 0.5, bas + 0.13, zm, joint) // accoudoir, poignée, vide-poche
  if (pl.ceinture) { // cadre de la vitre, le long du toit et du pare-brise
    const C = relever(modele, pieces, pl.porte, cote, pl).filter(([, y]) => y >= haut - 0.01)
    const debut = C.findIndex((q, k) => k && Math.hypot(q[0] - C[k - 1][0], q[1] - C[k - 1][1]) > 0.2), suite = debut > 0 ? [...C.slice(debut), ...C.slice(0, debut)] : C // points dans l'ordre, d'un bout à l'autre
    const tube = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(suite.map(([z, y, x]) => new THREE.Vector3(cote * (x - 0.012), y, z)), false, 'centripetal'), suite.length * 2, 0.016, 8), joint); porte.add(tube)
  }
  const O = relever(modele, pieces, pl.porte, cote, pl); caisse.add(ruban(O.map(tole), O.map((q) => V(q[2] - (q[1] > haut + 0.02 ? 0.04 : EPAIS + 0.03))(q)), peint)) // montant de la voiture
  for (const g of [porte, caisse]) g.traverse((o) => { if (o.isMesh) { o.receiveShadow = true; o.castShadow = g === porte } })
  return { porte, caisse }
}
/** Sépare la portière du reste. Renvoie le battant (groupe articulé sur sa charnière) et de quoi tout remettre comme avant. */
function ouvrable(modele, pl, cote = 1) { // cote : 1 = conducteur (gauche), -1 = passager (droite)
  const bande = (x) => (cote > 0 ? { ...pl, x } : { ...pl, x: -9, x2: -x })
  modele.updateMatrixWorld(true)
  const inv = modele.matrixWorld.clone().invert(), zs = pl.porte.map((p) => p[0]), ys = pl.porte.map((p) => p[1])
  const charniere = new THREE.Vector3(cote * pl.large * 0.93, 0, Math.max(...zs)), battant = new THREE.Group(); battant.position.copy(charniere)
  const zone = new THREE.Box3(new THREE.Vector3(cote > 0 ? pl.x : -3, Math.min(...ys), Math.min(...zs)), new THREE.Vector3(cote > 0 ? 3 : -pl.x, Math.max(...ys), Math.max(...zs)))
  const pieces = [], fixe = (o) => { for (; o && o !== modele; o = o.parent) if (o.userData.fixe) return true; return false }
  modele.traverse((o) => { if (o.isMesh && !o.isSkinnedMesh && !fixe(o) && new THREE.Box3().setFromBufferAttribute(o.geometry.attributes.position).applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld)).intersectsBox(zone)) pieces.push(o) })
  const ajoutes = [], refaire = [], peint = pieces.find((o) => ['peinture', 'Paint 1 Carmine'].includes(o.material.name) || o.material.clearcoat)?.material ?? new THREE.MeshStandardMaterial({ color: pl.teinte ?? '#1c1e21', roughness: 0.5 })
  const fini = ((modele.userData.finitions ??= {})[cote + pl.porte.join()] ??= finitions(modele, pl, cote, pieces, peint)) // relevé une seule fois par portière
  for (const o of pieces) {
    const M = new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld), mat = o.material, opaque = !mat.transparent || mat.alphaTest > 0
    const ici = pl.xDur && !['peinture', 'verre'].includes(mat.name) ? bande(pl.xDur) : bande(pl.x), surPorte = pl.xPorte && !mat.transparent ? bande(pl.xPorte) : ici // les sièges restent dans la voiture, seul le rétroviseur suit la portière
    const poser = (geo, m, parent) => { const p = new THREE.Mesh(geo, m); p.castShadow = opaque; p.receiveShadow = true; parent.add(p); return p }
    o.material = couper(mat, M, ici, false); refaire.push([o, mat])
    const b = poser(o.geometry, couper(mat, M, surPorte, true), battant); b.matrixAutoUpdate = false; b.matrix.makeTranslation(-charniere.x, 0, -charniere.z).multiply(M)
    if (opaque && mat.side === THREE.FrontSide && !o.userData.doublee) {
      const d = poser(o.geometry, couper(doublure, M, surPorte, true), battant); d.matrixAutoUpdate = false; d.matrix.copy(b.matrix)
      const i = poser(o.geometry, couper(doublure, M, ici, false), o.parent); i.position.copy(o.position); i.quaternion.copy(o.quaternion); i.scale.copy(o.scale); i.castShadow = false; ajoutes.push(i)
    }
  }
  fini.porte.position.set(-charniere.x, 0, -charniere.z); battant.add(fini.porte); modele.add(fini.caisse); ajoutes.push(fini.caisse)
  modele.add(battant); ajoutes.push(battant)
  return { battant, remettre() { for (const [o, m] of refaire) { o.material.dispose(); o.material = m } for (const o of ajoutes) o.removeFromParent() } }
}

/** Intérieur sombre de la carrosserie, montré seulement quand la caméra est dans la cabine. */
function interieur(modele, pl) {
  modele.updateMatrixWorld(true)
  const inv = modele.matrixWorld.clone().invert(), g = new THREE.Group(), [x, y, z] = pl.assise, zone = new THREE.Box3(new THREE.Vector3(-1.4, y - 0.4, z - 1.2), new THREE.Vector3(1.4, y + 1.4, z + 1.4))
  modele.traverse((o) => {
    if (!o.isMesh || o.isSkinnedMesh || o.material.transparent || o.material.side !== THREE.FrontSide) return
    const M = new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld), b = new THREE.Box3().setFromBufferAttribute(o.geometry.attributes.position).applyMatrix4(M)
    if (!b.intersectsBox(zone) || b.max.x - b.min.x < 1.5) return // seulement les grands volumes : caisse, toit
    const d = new THREE.Mesh(o.geometry, pl.vitre ? couper(doublure, M, { porte: pl.vitre, x: -9 }, false) : doublure); d.matrixAutoUpdate = false; d.matrix.copy(M); g.add(d)
  })
  g.visible = false; g.userData.fixe = true; modele.add(g); return g
}

/* ---------- Corps : positions assises calculées os par os, puis mélange ---------- */
const doux = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t) }
const memoire = (p) => p.os.map((o) => [o.quaternion.clone(), o.position.clone()])
function meler(p, a, b, t) { p.os.forEach((o, k) => { o.quaternion.slerpQuaternions(a[k][0], b[k][0], t); o.position.lerpVectors(a[k][1], b[k][1], t) }) }
const hanches = new THREE.Vector3()
/** Place le corps pour que ses hanches soient au point voulu du véhicule, tourné de `cap`. */
function asseoir(p, point, cap) {
  p.g.rotation.y = cap; p.g.position.set(0, 0, 0); p.g.updateMatrixWorld(true)
  p.hanche.getWorldPosition(hanches); p.g.parent.worldToLocal(hanches); p.g.position.copy(point).sub(hanches)
}

const noir = new THREE.MeshStandardMaterial({ color: '#1a1b1e', roughness: 0.75 }), cuir = new THREE.MeshStandardMaterial({ color: '#3b3f46', roughness: 0.8 })
function volantDe(x, y, z, r = 0.19) { const v = new THREE.Group(); v.position.set(x, y, z); v.rotation.x = 0.5; v.add(new THREE.Mesh(new THREE.TorusGeometry(r, 0.016, 10, 36), noir), new THREE.Mesh(new THREE.BoxGeometry(r * 1.9, 0.035, 0.02), noir), new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.055, 0.05, 20).rotateX(Math.PI / 2), noir)); return v }
const volantAuto = (type) => { const [x, y, z] = PLACES[type].assise; return [x, y + 0.34, Math.min(z + 0.46, -DIMS[type].zf - 0.52), 0.19, 0.5] } // centre, rayon, inclinaison
/** Voitures de Port-Lagune : leur caisse est fermée au niveau des vitres. On ouvre l'habitacle, on garnit les côtés, on pose tableau de bord et volant. */
function amenager(modele, type) {
  const D = DIMS[type], [x, y, z] = PLACES[type].assise, av = -D.zf - 0.02, ar = -D.zr + 0.12, pl = { porte: [[av, 0.22], [av, D.b + 0.09], [ar, D.b + 0.09], [ar, 0.22]], x: -D.w + 0.13, x2: D.w - 0.13 }
  modele.updateMatrixWorld(true); const inv = modele.matrixWorld.clone().invert(), caisses = []
  modele.traverse((o) => { if (!o.isMesh || o.isSkinnedMesh || o.material.transparent) return; const M = new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld), b = new THREE.Box3().setFromBufferAttribute(o.geometry.attributes.position).applyMatrix4(M); if (o.material.name === 'noir' || (b.max.x - b.min.x > 1.5 && b.max.z - b.min.z > 3 && b.max.y > D.b)) caisses.push([o, M]) })
  const garni = { ...pl, porte: [[av, 0.22], [av, D.t - 0.12], [z - 0.52, D.t - 0.12], [z - 0.52, 0.22]] } // le bloc noir du modèle monte jusqu'aux hanches et cachait les jambes : on l'ôte à l'avant, avec ses dossiers
  const flancs = { porte: [[av, 0.1], [av, D.b - 0.03], [z - 0.52, D.b - 0.03], [z - 0.52, 0.1]], x: -D.w - 0.1, x2: D.w + 0.1 } // ses côtés faisaient une plaque noire en travers des cuisses
  for (const [o, M] of caisses) { const zone = o.material.name === 'noir' ? garni : pl; if (o.material.name === 'noir') o.material = couper(o.material, M, flancs, false, 'F'); o.material = couper(o.material, M, zone, false, 'C'); const d = new THREE.Mesh(o.geometry, couper(o.material.name === 'noir' ? couper(doublure, M, flancs, false, 'F') : doublure, M, zone, false, 'C')); d.position.copy(o.position); d.quaternion.copy(o.quaternion); o.parent.add(d); o.userData.doublee = true /* sinon l'ouverture de la portière en remettait une, pas découpée */ }
  const g = new THREE.Group(), L = (D.w - 0.1) * 2, ty = D.b - 0.04 // dessus du tableau de bord
  const b = (sx, sy, sz, px, py, pz, m = noir, rx = 0) => { const o = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), m); o.position.set(px, py, pz); o.rotation.x = rx; o.receiveShadow = true; g.add(o); return o }
  b(L, 0.26, 0.5, 0, ty - 0.13, av - 0.2); b(L, ty - 0.3, 0.1, 0, ty / 2, av - 0.02); b(0.34, 0.05, 0.16, x, ty + 0.02, av - 0.42, noir, 0.25) // planche, tablier, casquette des compteurs
  b(0.24, 0.16, 0.02, 0, ty - 0.1, av - 0.46, new THREE.MeshStandardMaterial({ color: '#0a1a2a', emissive: '#2f7fb8', emissiveIntensity: 0.12 })) // écran central
  b(Math.min(0.2, 2 * (x - 0.25)), 0.12, 0.8, 0, y - 0.2, z + 0.3, cuir) // console basse, entre les sièges : elle ne doit pas manger les hanches
  g.add(fauteuil([x, y, z]), fauteuil([-x, y, z])); b(L, 0.03, av - ar, 0, 0.22, (av + ar) / 2); g.userData.fixe = true // console, plancher : ils ne partent pas avec la portière
  g.add(volantDe(...volantAuto(type))); modele.add(g)
}
const volantPoste = ([x, y, z]) => [x, y + 0.34, z + 0.48, 0.23, 0.8]
/** Siège : assise, dossier, appuie-tête. [x, y, z] = hanches de la personne assise. */
function fauteuil([x, y, z]) {
  const g = new THREE.Group()
  const b = (sx, sy, sz, dy, dz, rx = 0) => { const o = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), cuir); o.position.set(x, y + dy, z + dz); o.rotation.x = rx; o.receiveShadow = true; g.add(o) }
  b(0.48, 0.14, 0.52, -0.17, 0.08); b(0.46, 0.72, 0.12, 0.22, -0.26, -0.12); b(0.26, 0.2, 0.1, 0.68, -0.31, -0.12); b(0.3, 0.3, 0.3, -0.38, 0); g.userData.fixe = true
  return g
}
/** Sièges et volant du poste de conduite, pour le camion et le bus dont la cabine est vide. */
function poste([x, y, z], droite = [x, y, z]) {
  const g = new THREE.Group(); g.add(fauteuil([x, y, z]), fauteuil([-droite[0], droite[1], droite[2]])); g.userData.fixe = true
  const v = volantDe(...volantPoste([x, y, z])); v.rotation.x = 0.8; g.add(v)
  return g
}
/* ---------- Gestes : la main va vers un point (épaule et coude calculés), sangle de ceinture qui suit la main ---------- */
const g1 = new THREE.Vector3(), g2 = new THREE.Vector3(), g3 = new THREE.Vector3()
const COUDE = (c) => new THREE.Vector3(c === 'L' ? 0.5 : -0.5, -1, -0.1) // coude vers le bas et l'extérieur
function atteindre(p, c, cible, hote, coudeVers = COUDE(c)) { // cible : repère du véhicule
  const o = p.parNom, e = o[`${c}_UpperArm`], k = o[`${c}_Forearm`], m = o[`${c}_Hand`]
  e.updateWorldMatrix(true, true); const E = e.getWorldPosition(g1), K = k.getWorldPosition(g2), a = E.distanceTo(K), b = K.distanceTo(m.getWorldPosition(g3))
  const but = hote.localToWorld(cible.clone()), dir = but.clone().sub(E), d = Math.min(dir.length(), (a + b) * 0.995); dir.normalize()
  const pole = coudeVers.clone().transformDirection(hote.matrixWorld); pole.addScaledVector(dir, -pole.dot(dir)).normalize()
  const cos = Math.max(-1, Math.min(1, (a * a + d * d - b * b) / (2 * a * d))), coude = dir.clone().multiplyScalar(cos).addScaledVector(pole, Math.sqrt(1 - cos * cos))
  const E0 = E.clone(); pointer(e, k, coude.normalize()); pointer(k, m, but.sub(E0).normalize().multiplyScalar(d).add(E0).sub(k.getWorldPosition(new THREE.Vector3())).normalize())
}
const loinDansLaMain = (p, c, hote) => { const l = (n) => hote.worldToLocal(p.parNom[n].getWorldPosition(new THREE.Vector3())), m = l(`${c}_Hand`); return m.clone().addScaledVector(m.clone().sub(l(`${c}_Forearm`)).normalize(), 0.08) } // creux des doigts
/** Amène le creux de la main (pas le poignet) sur la cible. */
function saisir(p, c, cible, hote, coudeVers) { const poignet = cible.clone(); for (let k = 0; k < 4; k++) { atteindre(p, c, poignet, hote, coudeVers); poignet.add(cible).sub(loinDansLaMain(p, c, hote)) } }
const plis = new THREE.Quaternion(), axeZ = new THREE.Vector3(0, 0, 1)
function fermer(p, c) { for (const d of [1, 2, 3, 4]) for (const [n, a] of [[d, 0.55], [`${d}1`, 0.95], [`${d}2`, 0.6]]) p.parNom[`${c}_Finger${n}`]?.quaternion.multiply(plis.setFromAxisAngle(axeZ, a)) }
/** Les deux mains sur la jante, à 9 h 15. */
function tenirVolant(p, hote, [x, y, z, rayon, tilt]) {
  for (const c of ['L', 'R']) { const h = rayon * 0.2; fermer(p, c); saisir(p, c, new THREE.Vector3(x + (c === 'L' ? 1 : -1) * rayon * 0.98, y + h * Math.cos(tilt), z + h * Math.sin(tilt)), hote) }
}
const tissu = new THREE.MeshStandardMaterial({ color: '#26292e', roughness: 0.85, side: THREE.DoubleSide }), metal = new THREE.MeshStandardMaterial({ color: '#c9cdd2', metalness: 0.9, roughness: 0.25 })
const SEG = 32, LARGE = 0.024
/** Relief du buste vu selon `n` (repère de l'hôte) : pour chaque case (x, hauteur), le point du corps le plus en avant. La sangle s'y pose au lieu de flotter ou de traverser. */
function relief(p, hote, n, morceaux) {
  const h = new THREE.Vector3().crossVectors(n, new THREE.Vector3(1, 0, 0)).normalize(), PAS = 0.014, cases = new Map(), v = new THREE.Vector3(), inv = hote.matrixWorld.clone().invert()
  for (const o of p.peaux) {
    const { skinIndex: si, skinWeight: sw } = o.geometry.attributes, idx = o.geometry.index; if (!si || !idx) continue
    const M = new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld), pts = []
    for (let i = 0; i < si.count; i++) {
      let m = 0; for (let k = 1; k < 4; k++) if (sw.getComponent(i, k) > sw.getComponent(i, m)) m = k
      if (!morceaux.test(o.skeleton.bones[si.getComponent(i, m)].name)) { pts.push(null); continue }
      o.getVertexPosition(i, v).applyMatrix4(M); pts.push([v.x, v.dot(h), v.dot(n)])
    }
    for (let i = 0; i < idx.count; i += 3) {
      const a = pts[idx.getX(i)], b = pts[idx.getX(i + 1)], c = pts[idx.getX(i + 2)]; if (!a || !b || !c) continue
      const N = Math.min(12, 1 + Math.ceil(Math.max(Math.hypot(a[0] - b[0], a[1] - b[1]), Math.hypot(a[0] - c[0], a[1] - c[1]), Math.hypot(b[0] - c[0], b[1] - c[1])) / PAS))
      for (let e = 0; e <= N; e++) for (let f = 0; f <= N - e; f++) {
        const [w0, w1] = [e / N, f / N], w2 = 1 - w0 - w1, q = (k) => a[k] * w0 + b[k] * w1 + c[k] * w2, cle = `${Math.round(q(0) / PAS)},${Math.round(q(1) / PAS)}`, z = q(2)
        if (!(cases.get(cle) >= z)) cases.set(cle, z)
      }
    }
  }
  return { n, h, haut: (x, y) => cases.get(`${Math.round(x / PAS)},${Math.round(y / PAS)}`) ?? -Infinity }
}
/** Ruban tendu de A à B : chaque bord prend le plus court chemin par-dessus le corps, comme une vraie sangle. */
function sangle(parent) {
  const geo = new THREE.BufferGeometry(), pos = new THREE.BufferAttribute(new Float32Array((SEG + 1) * 6), 3), ind = []
  for (let k = 0; k < SEG; k++) { const a = k * 2; ind.push(a, a + 1, a + 2, a + 1, a + 3, a + 2) }
  geo.setAttribute('position', pos); geo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array((SEG + 1) * 6), 3)); geo.setIndex(ind)
  const m = new THREE.Mesh(geo, tissu); m.frustumCulled = false; m.castShadow = true; parent.add(m)
  m.tendre = (A, B, R) => {
    const a = [A.x, A.dot(R.h), A.dot(R.n)], b = [B.x, B.dot(R.h), B.dot(R.n)], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, tx = -(b[1] - a[1]) / L * LARGE, ty = (b[0] - a[0]) / L * LARGE
    for (const bord of [0, 1]) {
      const c = bord ? -1 : 1, P = []
      for (let k = 0; k <= SEG; k++) { const u = k / SEG, x = a[0] + (b[0] - a[0]) * u + tx * c, y = a[1] + (b[1] - a[1]) * u + ty * c; P.push([x, y, k === 0 ? a[2] : k === SEG ? b[2] : R.haut(x, y) + 0.009]) }
      const env = [0] // enveloppe supérieure : la sangle ne touche que les bosses
      for (let k = 1; k <= SEG; k++) { if (P[k][2] === -Infinity) continue; while (env.length > 1) { const [i, j] = env.slice(-2); if ((P[j][2] - P[i][2]) * (k - i) <= (P[k][2] - P[i][2]) * (j - i)) env.pop(); else break } env.push(k) }
      for (let e = 0; e < env.length - 1; e++) for (let k = env[e]; k <= env[e + 1]; k++) { const w = (k - env[e]) / (env[e + 1] - env[e]), z = P[env[e]][2] * (1 - w) + P[env[e + 1]][2] * w; pos.setXYZ(k * 2 + bord, P[k][0], P[k][1] * R.h.y + z * R.n.y, P[k][1] * R.h.z + z * R.n.z) }
    }
    pos.needsUpdate = true; geo.computeVertexNormals()
  }
  return m
}
const COUDE_DEVANT = new THREE.Vector3(-0.35, -0.8, 0.75), COUDE_BOUCLE = new THREE.Vector3(-1, -0.15, 0.15) // main à l'épaule opposée : coude devant la poitrine ; main à la boucle : coude écarté, pas dans le dossier
const VERS = (a, b, t) => new THREE.Vector3().lerpVectors(a, b, doux(t))
/** Prépare l'équipement d'un conducteur assis : ceinture (voiture, camion, bus). maj(t) joue le geste de 0 à DUREE_CEINTURE. */
export const DUREE_CEINTURE = 2.9
function ceinture(p, hote, assis, cote = 1) { // cote -1 : place de droite, tout en miroir
  const loc = (n) => hote.worldToLocal(p.parNom[n].getWorldPosition(new THREE.Vector3())), dec = (v, x, y, z) => v.clone().add(new THREE.Vector3(cote * x, y, z))
  p.g.updateMatrixWorld(true)
  const epaule = loc(cote > 0 ? 'L_UpperArm' : 'R_UpperArm'), cou = loc('Neck'), torse = loc('Spine2'), bassin = loc('Pelvis'), volant = loinDansLaMain(p, 'R', hote)
  const dos = cou.clone().sub(bassin).normalize(), devant = new THREE.Vector3(0, -dos.z, dos.y).normalize()
  const buste = relief(p, hote, devant, /Spine|Pelvis|Neck|Clavicle/), ventre = relief(p, hote, devant.clone().add(dos).normalize(), /Spine|Pelvis|Thigh/)
  const ancre = dec(epaule, 0.07, 0.17, -0.13), repos = dec(epaule, 0.13, -0.06, 0.06), boucle = dec(bassin, -0.2, 0.02, 0.07), hancheG = dec(bassin, 0.2, -0.07, -0.06)
  const g = new THREE.Group(); g.userData.fixe = true; hote.add(g)
  const haut = sangle(g), bas = sangle(g), languette = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.045, 0.014), metal), socle = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.09, 0.035), new THREE.MeshStandardMaterial({ color: '#b3161b', roughness: 0.5 }))
  socle.position.copy(boucle).add(new THREE.Vector3(0, -0.05, 0)); g.add(languette, socle)
  // trajet de la languette : devant l'épaule, devant la poitrine, puis la boucle
  const trajet = new THREE.CatmullRomCurve3([repos, dec(torse, 0.08, 0, 0).addScaledVector(devant, 0.25), dec(bassin, -0.1, 0.16, 0).addScaledVector(devant, 0.24), boucle])
  const paume = () => loinDansLaMain(p, 'R', hote) // la languette est dans les doigts, pas au poignet
  const r = { groupe: g,
    maj(t) { // 0-0,6 : la main va chercher la languette ; 0,75-1,8 : elle tire la sangle ; 1,8-2,1 : clic ; puis retour au volant
      const prise = doux(t / 0.6), tire = doux((t - 0.75) / 1.05), retour = doux((t - 2.1) / 0.7), geste = t > 0 && t < 2.8, but = trajet.getPoint(tire)
      meler(p, assis, assis, 0)
      let bout = t < 2.1 ? but : boucle
      if (geste) {
        const regarde = t < 1 ? 0.6 * prise * (1 - tire) : -0.35 * tire * (1 - retour), baisse = 0.45 * tire * (1 - retour), tete = p.parNom.Head
        tete.updateWorldMatrix(true, false); const q = tete.getWorldQuaternion(new THREE.Quaternion()), tour = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), regarde), axe = new THREE.Vector3(1, 0, 0).transformDirection(hote.matrixWorld); q.premultiply(new THREE.Quaternion().setFromAxisAngle(axe, baisse)).premultiply(tour); tete.quaternion.copy(tete.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(q))
        const main = t < 0.6 ? VERS(volant, repos, t / 0.6) : t < 2.1 ? but : VERS(boucle, volant, (t - 2.1) / 0.7)
        saisir(p, 'R', main, hote, t < 2.1 ? COUDE_DEVANT.clone().lerp(COUDE_BOUCLE, doux((tire - 0.35) / 0.65)).lerp(COUDE('R'), 1 - prise) : COUDE_BOUCLE.clone().lerp(COUDE('R'), retour))
        if (t < 2.1) bout = VERS(VERS(repos, paume(), (t - 0.55) / 0.15), boucle, (t - 1.9) / 0.2)
      }
      haut.tendre(ancre, bout, buste); bas.tendre(hancheG, bout, ventre); languette.position.copy(bout)
    },
    set visible(v) { g.visible = v } }
  r.visible = false
  return r
}
/** Casque de moto : les deux mains le descendent sur la tête. */
export const DUREE_CASQUE = 2
function casqueAnime(p, hote, assis, casque) {
  const haut = casque.groupe.position.clone(), loc = (n) => hote.worldToLocal(p.parNom[n].getWorldPosition(new THREE.Vector3())), mains = { L: loc('L_Hand'), R: loc('R_Hand') }
  return (t) => {
    const monte = doux(t / 0.6), descend = doux((t - 0.6) / 0.6), retour = doux((t - 1.3) / 0.6)
    casque.groupe.position.copy(haut).add(new THREE.Vector3(0, 0.34 * (1 - descend) - 0.35 * (1 - monte), 0.12 * (1 - descend) + 0.3 * (1 - monte)))
    meler(p, assis, assis, 0)
    if (t < 1.9) for (const c of ['L', 'R']) { const prise = casque.groupe.position.clone().add(new THREE.Vector3(c === 'L' ? 0.16 : -0.16, -0.05, 0)); atteindre(p, c, t < 1.3 ? VERS(mains[c], prise, t / 0.35) : VERS(prise, mains[c], retour), hote) }
  }
}

const ARRET = 0.42 // distance entre le corps et la carrosserie
/** Installe quelqu'un dans `modele`. `place` : type de voiture, ou catégorie A, C, D. Renvoie { maj(dt, cam), fini, passer(), sortir() } ou null.
    Avec `passager` (un personnage déjà debout dans la scène), il vient de là où il est et monte à droite (moto : derrière). */
export function monter(modele, place, nom, couleur = '#9c0f0f', passager = null) {
  const pl = (passager && PLACES[`${place}P`]) || PLACES[place], p = pl && (passager ?? personnage(nom)); if (!p) return null
  const cote = passager ? -1 : 1
  const hote = modele.userData.corps ?? modele // la moto se penche avec son pilote
  modele.updateMatrixWorld(true); if (passager) hote.attach(p.g); else hote.add(p.g); modele.updateMatrixWorld(true)
  if (passager) { /* la cabine est déjà prête */ } else if (pl.sol) modele.add(poste(pl.assise, PLACES[`${place}P`]?.assise)); else if (DIMS[place]) amenager(modele, place)
  if (!passager) modele.traverse((o) => { if (o.isMesh && o.material.name === 'verre') { o.material = o.material.clone(); o.material.opacity = 0.42 } }) // on voit qui conduit
  const vitres = []; modele.traverse((o) => { if (o.isMesh && o.material.name === 'verre') vitres.push(o) })
  p.g.updateMatrixWorld(true); const cheville = Math.min(...['L_Foot', 'R_Foot'].map((n) => p.parNom[n].getWorldPosition(new THREE.Vector3()).y)) - p.g.getWorldPosition(new THREE.Vector3()).y
  const debout = memoire(p), V = (a) => new THREE.Vector3(...a), miroir = ([x, y, z]) => V([cote * x, y, z]), siege = passager && pl.assiseP ? V(pl.assiseP) : miroir(pl.assise)
  const pose = (n) => { positions(p, n, pl.recul); const m = memoire(p); return m }
  let assis = pose(pl.moto ? (passager ? 'motoP' : 'moto') : `${passager ? 'passager' : 'volant'}${pl.bas ? 'Bas' : ''}`); const bord = pose(pl.moto ? (passager ? 'enjambeP' : 'enjambe') : 'bord'), rentre = pl.moto ? null : pose('rentre')
  if (!pl.sol && !pl.moto) { // grandes tailles et coiffures hautes : on baisse le siège pour rester sous le toit
    meler(p, assis, assis, 0); asseoir(p, siege, 0); p.g.updateMatrixWorld(true)
    const haut = modele.worldToLocal(p.tete.getWorldPosition(new THREE.Vector3())).y + (['Male_Adult_04', 'Female_Party_02'].includes(nom) ? 0.27 : 0.2)
    siege.y -= Math.max(0, haut - ((DIMS[place]?.t ?? 1.1) - 0.06))
  }
  if (!pl.moto) { meler(p, assis, assis, 0); asseoir(p, siege, 0); p.g.updateMatrixWorld(true); if (!passager) tenirVolant(p, hote, pl.volant ?? (pl.sol ? volantPoste(pl.assise) : volantAuto(place))); assis = memoire(p) }
  p.os.forEach((o, k) => { o.quaternion.copy(debout[k][0]); o.position.copy(debout[k][1]) })
  let porte = pl.moto ? null : ouvrable(modele, pl, cote)
  const zArr = pl.moto ? -0.15 : Math.min(...pl.porte.map((q) => q[0])), zAv = pl.moto ? 0 : Math.max(...pl.porte.map((q) => q[0]))
  const x = cote * (pl.large + ARRET), zPoignee = pl.moto ? zArr : zArr - 0.12
  const depart = passager ? p.g.position.clone().setY(0) : V([x, 0, zPoignee - 3.2]), poignee = V([x, 0, zPoignee]), capMarche = Math.atan2(x - depart.x, zPoignee - depart.z), capPorte = pl.moto ? 0 : -cote * Math.PI / 2
  const tourner = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k, capDepart = p.g.rotation.y // par le plus court
  const entree = V([x, 0, pl.moto ? zArr : Math.max(siege.z + 0.1, zArr + 0.35)])
  // Enchaînement (secondes) : marche, ouverture, pas devant le siège, (montée), assis au bord, pivote, portière fermée
  const T = pl.moto ? { marche: 2.3, ouvre: 0.1, pas: 0.1, grimpe: 0, bord: 0.6, pivote: 0.7, ferme: 0.5 } : { marche: 2.3, ouvre: 0.8, pas: 0.55, grimpe: pl.sol ? 1.3 : 0, bord: 0.75, pivote: 1.2, ferme: 0.7 }
  T.marche = depart.distanceTo(poignee) / 1.39
  const fins = {}; let somme = 0; for (const k in T) fins[k] = somme += T[k]
  const part = (k, t) => Math.min(1, Math.max(0, (t - fins[k] + T[k]) / (T[k] || 1)))
  let t = 0, fige = null, sens = 1
  const regard = miroir(pl.cam[2]), ca = miroir(pl.cam[0]), cb = miroir(pl.cam[1]), va = new THREE.Vector3()
  const bordSiege = pl.moto ? V([cote * 0.22, siege.y + 0.1, siege.z - 0.05]) : V([cote * (pl.bord ?? Math.min(pl.large - 0.12, Math.abs(siege.x) + 0.3)), siege.y + 0.03, siege.z])
  const pied = new THREE.Vector3(), poserPieds = () => { // en s'asseyant, les semelles restent sur le sol au lieu de s'y enfoncer
    p.g.updateMatrixWorld(true); const y = Math.min(...['L_Foot', 'R_Foot'].map((n) => modele.worldToLocal(p.parNom[n].getWorldPosition(pied)).y)), sol = (pl.sol ?? 0) + cheville
    if (y < sol) p.g.position.y += sol - y
  }
  const installer = () => {
    p.fige = true; p.bras = null; meler(p, assis, assis, 0); asseoir(p, siege, 0); porte?.remettre(); r.fini = true
    if (passager) { // le passager boucle sa ceinture (ou met son casque) sans gros plan
      if (pl.moto) r.equipement = poserCasque(p, hote, couleur); else { r.equipement = ceinture(p, hote, assis, cote); r.equipement.maj(99); r.equipement.visible = true }
      return
    }
    for (const o of vitres) o.material.opacity = 0.62
    if (pl.moto) { const c = poserCasque(p, hote, couleur), geste = casqueAnime(p, hote, assis, c); c.visible = false; if (nom === 'Male_Adult_04') c.groupe.scale.setScalar(1.14) // coiffure haute
      r.equipement = { duree: DUREE_CASQUE, maj: geste, set visible(v) { c.visible = v } } }
    else { const c = ceinture(p, hote, assis); r.equipement = { duree: DUREE_CEINTURE, maj: c.maj, set visible(v) { c.visible = v } }; garniture = pl.sol ? interieur(modele, pl) : null }
  }
  let garniture = null
  const r = { fini: false, dehors: false, pilote: p, duree: somme, passer() { if (!r.fini) installer() },
    /** Le passager descend : le même mouvement, joué à l'envers jusqu'à la portière refermée (`dehors`). */
    sortir() { r.equipement.visible = false; r.equipement.groupe.removeFromParent(); porte = pl.moto ? null : ouvrable(modele, pl, cote); r.fini = false; sens = -1; t = somme; fige ??= { pose: debout, pos: entree.clone().setY(1), cap: capPorte } },
    /** Geste de la ceinture ou du casque, filmé de près. `t` en secondes. */
    equiper(t, cam) {
      modele.updateMatrixWorld(true); r.equipement.visible = true; r.equipement.maj(t); if (garniture) garniture.visible = true
      for (const o of vitres) o.visible = false // pas de reflet du pare-brise entre la caméra et le conducteur
      const k = doux(t / r.equipement.duree), [x0, y0, z0] = [siege.x, siege.y, siege.z]
      const a = pl.moto ? [0.9 - 0.3 * k, 1.65, 1.5] : pl.oeil ?? [x0 - 0.86 + 0.06 * k, y0 + 0.68, z0 + 0.5], b = pl.moto ? [0, 1.42, 0] : pl.vise ?? [x0, y0 + 0.37, z0 + 0.06]
      cam.position.copy(modele.localToWorld(V(a))); cam.lookAt(modele.localToWorld(V(b)))
    },
    finEquiper(mis) { if (!r.equipement) return; r.equipement.maj(99); r.equipement.visible = mis; if (garniture) garniture.visible = false; for (const o of vitres) o.visible = true },
    maj(dt, cam) {
      if (r.fini) return
      t += dt * sens; p.fige = t >= fins.grimpe
      const m = part('marche', t), o = part('ouvre', t), s = part('pas', t), gr = part('grimpe', t), b = part('bord', t), pv = part('pivote', t), f = part('ferme', t)
      if (t < fins.marche && sens < 0) { porte?.remettre(); p.bras = null; p.anime('attente'); r.dehors = true; return }
      if (t < fins.marche) { p.g.position.lerpVectors(depart, poignee, m); p.g.rotation.y = tourner(capDepart, capMarche, doux(t * 3)); p.bras = null; p.anime('marche', 1.02) }
      else if (t < fins.pas) { // face à la portière, la main sur la poignée, puis un pas devant le siège
        p.g.rotation.y = tourner(sens > 0 ? capMarche : capPorte, capPorte, doux(o * 2.2))
        p.bras = !pl.moto && o > 0.15 && o < 0.8 ? new THREE.Vector3(-0.75 * cote, -0.25, 0.6).normalize().transformDirection(modele.matrixWorld) : null
        p.g.position.lerpVectors(poignee, entree, doux(s)); p.anime(s > 0 && s < 1 ? 'marche' : 'attente', 1)
      } else {
        p.bras = null
        if (pl.sol && t < fins.grimpe) { // camion, bus : deux marches, puis debout dans la cabine
          p.anime('marche', 0.9); p.g.rotation.y = capPorte
          p.g.position.set(x + (bordSiege.x - x) * doux(gr), pl.sol * (gr < 0.5 ? doux(gr * 2) * 0.5 : 0.5 + doux(gr * 2 - 1) * 0.5), entree.z)
        } else {
          if (!fige) { fige = { pose: memoire(p), pos: p.hanche.getWorldPosition(new THREE.Vector3()), cap: p.g.rotation.y }; modele.worldToLocal(fige.pos) }
          const capBord = pl.moto ? 0 : 0.95 * cote // assis de côté, les jambes encore dehors
          if (pv <= 0) { meler(p, fige.pose, bord, doux(b)); va.lerpVectors(fige.pos, bordSiege, doux(b)); if (pl.moto) va.y += 0.06 * Math.sin(Math.PI * b); asseoir(p, va, fige.cap + (capBord - fige.cap) * doux(b)); if (!pl.moto) poserPieds() }
          else { // il lève les genoux, glisse sur le siège en tournant, puis allonge les jambes : les pieds passent par l'ouverture, pas dans la tôle
            if (pl.moto) meler(p, bord, assis, doux(pv)); else if (pv < 0.6) meler(p, bord, rentre, doux(pv / 0.35)); else meler(p, rentre, assis, doux((pv - 0.6) / 0.4))
            asseoir(p, va.lerpVectors(bordSiege, siege, doux(pl.moto ? pv : (pv - 0.2) / 0.5)), capBord * (1 - doux(pl.moto ? pv : (pv - 0.3) / 0.5)))
          }
        }
      }
      if (porte) porte.battant.rotation.y = -cote * 1.12 * doux((o - 0.35) / 0.65) * (1 - Math.pow(doux(f * 1.35), 1.5))
      if (cam) {
        const k = doux(t / somme); modele.updateMatrixWorld()
        cam.position.copy(modele.localToWorld(va.lerpVectors(ca, cb, k))); cam.lookAt(modele.localToWorld(va.copy(regard)))
      }
      if (sens > 0 && t >= somme + 0.35) installer()
    } }
  r.maj(0, null)
  return r
}

// Rendu réaliste : matières photo, ciels photo, voitures et personnages. Crédits : realiste/CREDITS.txt
import * as THREE from 'three'
import { GLTFLoader } from './vendor/GLTFLoader.js'
import { mergeGeometries } from './vendor/BufferGeometryUtils.js'
import { clone as cloner } from './vendor/SkeletonUtils.js'

const R = new URL('./realiste/', import.meta.url).href
export const nuit = { value: 0 }, mouille = { value: 0 }
const tl = new THREE.TextureLoader(), gl = new GLTFLoader()

/* ---------- Matières au sol et murs : la texture suit le monde, pas besoin d'UV ---------- */
const MOYENNE = { asphalt_04: [0.24, 0.225, 0.212], leafy_grass: [0.319, 0.236, 0.106], red_laterite_soil_stones: [0.131, 0.05, 0.028], aerial_beach_01: [0.282, 0.238, 0.195], white_plaster_02: [0.273, 0.248, 0.199], concrete_pavement: [0.216, 0.179, 0.136] }
const textures = {}
// Sols et murs : téléchargés après la voiture et la personne choisies, pour que le menu les montre vite
let faits = 0; const taches = []
const tache = (p) => { taches.push(p.then(() => { faits++ }, (e) => { faits++; console.warn('Modèle non chargé, dessin simple à la place :', e?.message ?? e) })) }
let finChoix; const apresChoix = new Promise((ok) => (finChoix = ok))
function imageDifferee(url) {
  const t = new THREE.Texture()
  tache(apresChoix.then(() => tl.loadAsync(url)).then((x) => { t.image = x.image; t.needsUpdate = true }))
  return t
}
function texture(nom, couleur) {
  return (textures[nom] ??= Object.assign(imageDifferee(`${R}textures/${nom}.webp`), { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, anisotropy: 8, colorSpace: couleur ? THREE.SRGBColorSpace : THREE.NoColorSpace }))
}
const BRUIT = `
  float hB(vec2 p) { p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 7.13); }
  float nB(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hB(i), hB(i + vec2(1, 0)), f.x), mix(hB(i + vec2(0, 1)), hB(i + vec2(1, 1)), f.x), f.y); }
  float fB(vec2 p) { return nB(p) * 0.5 + nB(p * 2.1 + 7.0) * 0.3 + nB(p * 4.7 + 3.0) * 0.2; }
`
/** genre : 'sol' | 'route' (traces de roues, attribut aLat) | 'peinture' (marquage usé) | 'accotement' (bord fondu) | 'mur' (façades) */
export function matiere(genre, nom, couleur, { echelle = 0.25, teinte = 0.6, rugosite = 1, relief = 1, demi = 7, ...reste } = {}) {
  const mur = genre === 'mur', m = new THREE.MeshStandardMaterial({ color: couleur, map: texture(nom, true), roughness: rugosite, ...reste })
  if (!mur) { const grain = nom === 'concrete_pavement' ? 'asphalt_04' : nom; m.normalMap = texture(`${grain}_n`); m.normalScale.setScalar(relief); m.roughnessMap = texture(`${grain}_r`) } // le béton n'a que sa couleur
  if (genre === 'accotement') { m.transparent = true; m.depthWrite = false }
  const moy = MOYENNE[nom], lat = genre === 'route' || genre === 'accotement'
  m.customProgramCacheKey = () => `${genre}-${nom}-${echelle}-${teinte}`
  m.onBeforeCompile = (s) => {
    s.uniforms.uMouille = mouille
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vMonde;${lat ? 'attribute float aLat; varying float vLat;' : ''}`)
      .replace('#include <project_vertex>', `#include <project_vertex>
        { vec4 pm = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          pm = instanceMatrix * pm;
        #endif
        vMonde = (modelMatrix * pm).xyz; vMapUv = vMonde.xz * ${echelle.toFixed(4)}; ${lat ? 'vLat = aLat;' : ''} ${mur ? '' : 'vNormalMapUv = vMapUv; vRoughnessMapUv = vMapUv;'} }`)
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vMonde; uniform float uMouille; float gTrace = 0.0, gFlaque = 0.0;${lat ? 'varying float vLat;' : ''}${BRUIT}`)
      .replace('#include <map_fragment>', `
        const vec3 moy = vec3(${moy.join(',')});
        ${mur ? `vec3 nw = abs(normalize(cross(dFdx(vMonde), dFdy(vMonde)))); vec2 uvm = nw.y > 0.6 ? vMonde.xz : (nw.x > nw.z ? vMonde.zy : vMonde.xy); uvm *= ${echelle.toFixed(4)};` : 'vec2 uvm = vMapUv;'}
        vec3 tex = texture2D(map, uvm).rgb;
        float lum = dot(tex, vec3(0.3, 0.6, 0.1)) / dot(moy, vec3(0.3, 0.6, 0.1));
        vec3 base = mix(tex, lum * diffuse, ${teinte.toFixed(3)});
        float grand = fB(vMonde.xz * 0.05), moyen = fB(vMonde.xz * 0.35);
        ${genre === 'sol' ? 'base *= 0.7 + 0.6 * grand; base *= 0.85 + 0.3 * moyen; base = mix(base, base * vec3(1.25, 1.05, 0.7), smoothstep(0.5, 0.75, fB(vMonde.xz * 0.02 + 9.0)) * 0.7);' : ''}
        ${genre === 'route' ? `
          base *= 0.62 + 0.25 * grand;
          float voie = abs(abs(vLat) - ${(demi / 2).toFixed(2)});
          gTrace = exp(-pow((voie - 0.85) / 0.36, 2.0)) * (0.6 + 0.6 * moyen);
          base *= 1.0 - 0.28 * gTrace; base *= 1.0 - 0.25 * exp(-pow(voie / 0.3, 2.0)) * smoothstep(0.35, 0.7, moyen);
          float piece = step(0.83, hB(floor(vec2(vMonde.x * 0.16, vMonde.z * 0.11)))); base *= 1.0 - 0.22 * piece * step(0.3, moyen);
          float fi = abs(fB(vMonde.xz * 0.55) - 0.5); base *= 1.0 - 0.3 * (1.0 - smoothstep(0.0, 0.006, fi)) * smoothstep(0.56, 0.66, grand);
          float bord = smoothstep(${(demi - 0.9).toFixed(2)}, ${(demi + 0.1).toFixed(2)}, abs(vLat) + (moyen - 0.5) * 1.1); base = mix(base, vec3(0.24, 0.12, 0.065) * (0.6 + 0.8 * moyen), bord * 0.75);` : ''}
        ${genre === 'peinture' ? 'float us = smoothstep(0.1, 0.42, moyen + (lum - 1.0) * 0.22); base = mix(tex * 1.1, diffuse * (0.75 + 0.25 * lum), us * 0.92);' : ''}
        ${genre === 'accotement' ? `base *= 0.75 + 0.5 * moyen; diffuseColor.a *= 1.0 - smoothstep(${(demi + 1.6).toFixed(2)}, ${(demi + 4.6).toFixed(2)}, abs(vLat) + (fB(vMonde.xz * 0.22) - 0.5) * 3.4 + (moyen - 0.5) * 1.2);` : ''}
        ${mur ? 'float bas = smoothstep(1.3, 0.0, vMonde.y + (moyen - 0.5) * 0.9); base *= 0.9 + 0.2 * fB(uvm * 1.3); base = mix(base, vec3(0.2, 0.11, 0.065), bas * 0.5 * (1.0 - step(0.6, nw.y)));' : ''}
        ${genre === 'route' || genre === 'peinture' ? 'gFlaque = uMouille * smoothstep(0.5, 0.62, fB(vMonde.xz * 0.16 + 4.0) + gTrace * 0.06); base *= 1.0 - 0.45 * uMouille;' : 'base *= 1.0 - 0.3 * uMouille;'}
        diffuseColor.rgb = base;`)
      .replace('#include <roughnessmap_fragment>', mur ? 'float roughnessFactor = roughness;' : `float roughnessFactor = roughness * texture2D(roughnessMap, vRoughnessMapUv).g;
        roughnessFactor -= 0.13 * gTrace; roughnessFactor = mix(roughnessFactor, ${genre === 'route' || genre === 'peinture' ? '0.32' : '0.7 * roughnessFactor'}, uMouille); roughnessFactor = clamp(mix(roughnessFactor, 0.04, gFlaque), 0.04, 1.0);`)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = normalize(mix(normal, nonPerturbedNormal, gFlaque * 0.95));')
  }
  return m
}

/* ---------- Ciels photo (soleil déjà tourné au bon endroit) ---------- */
export const CIELS = {
  jour: { horizon: '#8f9bb0', cap: 2.15, haut: 47.9, force: 1.7 },
  soir: { horizon: '#989b90', cap: 0.4, haut: 13, force: 1.5 },
  pluie: { horizon: '#787c82', cap: 0.95, haut: 45, force: 1.5 },
}
const ciels = {}
export const chargerCiel = (nom) => (ciels[nom] ??= tl.loadAsync(`${R}ciels/${nom}.webp`).then((t) => { t.mapping = THREE.EquirectangularReflectionMapping; t.colorSpace = THREE.SRGBColorSpace; return t }))

/* ---------- Voitures ---------- */
export const DIMS = { // mêmes cotes que les carrosseries d'origine : demi-longueur, demi-largeur, nez, coffre ; joints ; vitres
  berline: { l: 4.6, w: 0.91, e: 2.72, r: 0.33, b: 0.93, t: 1.44, nez: 0.68, coffre: 0.98, zf: -1.02, zt: -0.32, zq: 0.95, zr: 1.68 },
  compacte: { l: 4.0, w: 0.87, e: 2.5, r: 0.31, b: 0.92, t: 1.48, nez: 0.68, coffre: 0.95, zf: -0.98, zt: -0.35, zq: 1.45, zr: 1.88 },
  suv: { l: 4.75, w: 0.97, e: 2.85, r: 0.39, b: 1.12, t: 1.78, nez: 0.9, coffre: 1.12, zf: -0.95, zt: -0.4, zq: 1.85, zr: 2.24 },
  minibus: { l: 5.2, w: 0.98, e: 3.1, r: 0.35, b: 1.12, t: 2.2, nez: 0.85, coffre: 1.1, zf: -2.15, zt: -1.45, zq: 2.4, zr: 2.53 },
}
const gabarits = {}
/** Peinture vernie : joints de portes, plis de tôle, calandre, phares et feux dessinés selon la forme (shader de Port-Lagune). */
function peinture(T, couleur, bande, stop) {
  const m = new THREE.MeshPhysicalMaterial({ name: 'peinture', color: couleur, clearcoat: 1, clearcoatRoughness: 0.03, metalness: 0.45, roughness: 0.36 })
  const mil = (T.zt + T.zq) / 2 + 0.02, v = (...a) => `vec${a.length}(${a.map((x) => x.toFixed(4)).join(',')})`
  const C = `const vec3 portes = ${v(T.zf + 0.2, mil, Math.min(T.zq + 0.25, T.e / 2 - T.r))}; const float ceinture = ${T.b.toFixed(4)}; const vec4 dims = ${v(T.l / 2, T.w, T.nez, T.coffre)}; const vec2 pavillon = ${v(T.zf, T.zr)};`
  m.customProgramCacheKey = () => `peinture-${T.l}`
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uBande: { value: new THREE.Color(bande ?? '#000') }, uABande: { value: bande ? 1 : 0 }, uStop: stop, uNuit: nuit })
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 pV; varying vec3 nV;').replace('#include <begin_vertex>', '#include <begin_vertex>\npV = position; nV = normal;')
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 pV; varying vec3 nV; uniform vec3 uBande; uniform float uABande, uStop, uNuit; ${C}
      float gLisse = 1.0, gBordure = 0.0, gOpt = 0.0, gNoir = 0.0, gPli = 0.0, gNerv = 0.0; vec3 gEm = vec3(0.0);
      float cadre(vec2 q, vec2 a, vec2 b, float r) { vec2 d = abs(q - (a + b) * 0.5) - (b - a) * 0.5 + r; return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - r; }
      float plein(float d, float f) { return 1.0 - smoothstep(-f, f, d); }`)
      .replace('#include <map_fragment>', `
      { vec3 p = pV, nl = normalize(nV), f = fwidth(pV) * 0.7 + 0.0008;
        float cote = smoothstep(0.55, 0.8, abs(nl.x)), ax = abs(p.x), fx = max(f.x, f.z);
        vec3 dz = abs(vec3(p.z) - portes - (p.y - 0.6) * 0.06);
        float joint = (1.0 - smoothstep(0.004, 0.006 + f.z, min(dz.x, min(dz.y, dz.z)))) * step(0.34, p.y) * step(p.y, ceinture + 0.02) * cote;
        float dans = step(portes.x, p.z) * step(p.z, portes.z), dessus = smoothstep(0.5, 0.8, nl.y);
        joint = max(joint, dans * cote * (1.0 - smoothstep(0.004, 0.006 + f.y, abs(p.y - 0.34))));
        joint = max(joint, step(p.z, pavillon.x + 0.02) * dessus * (1.0 - smoothstep(0.004, 0.006 + f.x, abs(ax - dims.y * 0.78))));
        joint = max(joint, step(pavillon.y, p.z) * dessus * (1.0 - smoothstep(0.004, 0.006 + f.x, abs(ax - dims.y * 0.76))));
        float poignee = dans * cote * max(plein(cadre(p.zy, vec2(portes.y - 0.23, ceinture - 0.15), vec2(portes.y - 0.06, ceinture - 0.115), 0.015), f.y), plein(cadre(p.zy, vec2(portes.z - 0.3, ceinture - 0.15), vec2(portes.z - 0.13, ceinture - 0.115), 0.015), f.y));
        float av = step(p.z, -dims.x + 0.75) * step(p.y, dims.z + 0.02), ar = step(dims.x - 0.6, p.z);
        float tour = ax + (dims.x - abs(p.z)) * 0.85 * step(0.75, ax / dims.y), yn = p.y - dims.z, yc = p.y - dims.w;
        float leve = 0.05 * smoothstep(0.5, 1.2, tour);
        float phare = av * plein(cadre(vec2(tour, yn - leve), vec2(dims.y * 0.5, -0.235), vec2(dims.y + 0.3, -0.115), 0.035), f.y + fx * 0.3);
        float del = phare * max(plein(abs(yn + 0.135 - leve) - 0.009, f.y), plein(min(length(vec2(tour - dims.y * 0.64, yn + 0.185)), length(vec2(tour - dims.y * 0.8, yn + 0.183))) - 0.03, f.y));
        float calandre = av * plein(cadre(vec2(ax, yn), vec2(-dims.y * 0.46, -0.25), vec2(dims.y * 0.46, -0.11), 0.03), f.y);
        float bouche = av * plein(cadre(vec2(ax, p.y), vec2(-dims.y * 0.62, 0.23), vec2(dims.y * 0.62, 0.36), 0.04), f.y);
        float anti = av * plein(length(vec2(ax - dims.y * 0.8, (p.y - 0.31) * 1.2)) - 0.05, f.y);
        float feu = ar * plein(cadre(vec2(tour, yc), vec2(dims.y * 0.56, -0.255), vec2(dims.y + 0.25, -0.115), 0.03), f.y + fx * 0.3);
        float barre = ar * plein(cadre(vec2(ax, yc), vec2(-0.1, -0.2), vec2(dims.y * 0.6, -0.185), 0.005), f.y);
        float nid = max(step(0.5, fract(p.y * 34.0)), step(0.82, fract(p.x * 22.0)));
        vec3 c = mix(diffuseColor.rgb, uBande, uABande * step(abs(p.y - (ceinture - 0.22)), 0.09) * cote);
        gNoir = max(max(1.0 - smoothstep(0.275, 0.285, p.y), ar * step(p.y, 0.36)), max(bouche, anti));
        gBordure = step(abs(p.z - (pavillon.x + pavillon.y) * 0.5), (pavillon.y - pavillon.x) * 0.5) * cote * (1.0 - smoothstep(0.018, 0.02 + f.y, abs(p.y - ceinture + 0.012)));
        c = mix(c, vec3(0.012), max(joint, gNoir)); c = mix(c, vec3(0.02) + 0.05 * nid, max(calandre, bouche * 0.7));
        c = mix(c, vec3(0.55), gBordure * 0.9); c = mix(c, c * 0.35, poignee);
        c = mix(c, vec3(0.05, 0.055, 0.06) + 0.1 * step(0.75, fract(tour * 30.0)), phare); c = mix(c, vec3(0.22, 0.004, 0.004), feu);
        gOpt = max(phare, feu); gNoir = max(gNoir, calandre); gLisse = (1.0 - gNoir) * (1.0 - gOpt);
        float y1 = p.y - (ceinture - 0.1 + p.z * 0.012), y2 = p.y - (0.5 - p.z * 0.02);
        gPli = cote * dans * (-0.3 * exp(-pow(y1 / 0.022, 2.0)) + 0.22 * exp(-pow(y2 / 0.035, 2.0)));
        gNerv = step(p.z, pavillon.x) * dessus * 0.16 * exp(-pow((ax - dims.y * 0.42 - 0.1 * (p.z + dims.x)) / 0.03, 2.0)) * sign(p.x);
        float grille = 0.35 + 0.65 * step(abs(fract((yc + 0.255) * 14.0) - 0.5), 0.22);
        gEm = vec3(1.0, 0.93, 0.8) * del * (1.2 + 5.0 * uNuit) + vec3(1.0, 0.03, 0.01) * (feu * grille * (0.12 + 0.55 * uNuit + 0.9 * max(0.0, uStop - 0.8)) + barre * (0.2 + 1.2 * uNuit + max(0.0, uStop - 0.8)));
        diffuseColor.rgb = c; }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(mix(roughness, 0.75, gNoir), 0.06, gOpt);')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = mix(metalness * gLisse, 0.9, gBordure);')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = normalize(normal + (viewMatrix * vec4(0.0, gPli, 0.0, 0.0)).xyz + normalize(dFdx(vViewPosition) + 1e-6) * 0.0 + vec3(gNerv, 0.0, 0.0));')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += gEm;')
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.clearcoat *= gLisse;')
  }
  return m
}
const verre = new THREE.MeshPhysicalMaterial({ name: 'verre', color: '#05080a', roughness: 0.03, metalness: 0, transparent: true, opacity: 0.82, specularIntensity: 1, ior: 1.7, side: THREE.DoubleSide })
const plaque = new THREE.MeshStandardMaterial({ color: '#dcdcd4', roughness: 0.5 })
const ombreMat = (() => { // ombre de contact douce sous la voiture
  const cv = document.createElement('canvas'); cv.width = 64; cv.height = 128
  const g = cv.getContext('2d'); g.filter = 'blur(9px)'; g.fillStyle = '#000'; g.fillRect(14, 14, 36, 100)
  return new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, opacity: 0.75, depthWrite: false })
})()

/** Regroupe par matière les pièces fixes : une carrosserie = quelques appels de dessin. */
function preparer(nom, scene) {
  scene.updateMatrixWorld(true)
  const lots = new Map(), roues = []
  scene.traverse((o) => {
    if (!o.isMesh) return
    let r = o; while (r && !/^Roue\d/.test(r.name)) r = r.parent
    if (r) { const k = Number(r.name[4]); (roues[k] ??= { pos: r.getWorldPosition(new THREE.Vector3()), pieces: [] }).pieces.push([o.geometry, o.material]); return }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', o.geometry.attributes.position); g.setAttribute('normal', o.geometry.attributes.normal); if (o.geometry.index) g.setIndex(o.geometry.index)
    const nomMat = (o.material.name = o.material.name.replace(/\d+$/, ''))
    if (!lots.has(nomMat)) lots.set(nomMat, { mat: o.material, geos: [] })
    lots.get(nomMat).geos.push((g.index ? g.toNonIndexed() : g.clone()).applyMatrix4(o.matrixWorld))
  })
  gabarits[nom] = { corps: [...lots.values()].map(({ mat, geos }) => [mergeGeometries(geos), mat]), roues }
}
function preparerConcept(scene) {
  scene.updateMatrixWorld(true)
  const corps = [], roues = []
  scene.traverse((o) => {
    if (!o.isMesh) return
    let r = o; while (r && !/^(Roue\d|Corps)/.test(r.name)) r = r.parent
    if (r.name.startsWith('Corps')) corps.push([o.geometry, o.material])
    else (roues[Number(r.name[4])] ??= { pos: r.getWorldPosition(new THREE.Vector3()), pieces: [] }).pieces.push([o.geometry, o.material])
  })
  for (const k of [0, 1]) roues[k] = { pos: scene.getObjectByName(`Roue${k}`).getWorldPosition(new THREE.Vector3()), pieces: roues[k + 2].pieces } // roues avant : seulement leur place dans le fichier (outils/alleger.mjs)
  gabarits.concept = { corps, roues }
}
const vehicules = []
/** Voiture réaliste, avant = +z. Expose userData.avant (roues qui braquent) et userData.feuxStop, comme les modèles d'origine. */
export function voiture(type, couleur, { bande = null } = {}) {
  const gab = gabarits[type]; if (!gab) return null
  const g = new THREE.Group(), corps = new THREE.Group(); corps.rotation.y = Math.PI; g.add(corps)
  const stop = { value: 0.8 }, feuxStop = [{ set emissiveIntensity(v) { stop.value = v } }]
  let peint
  for (const [geo, mat] of gab.corps) {
    let m = mat
    if (type === 'concept') {
      if (mat.name === 'Paint 1 Carmine') m = new THREE.MeshPhysicalMaterial({ color: couleur, metalness: 0.55, roughness: 0.34, clearcoat: 1, clearcoatRoughness: 0.03 })
      else if (mat.name === 'Glass') m = verre
      else if (mat.name === 'License') m = plaque
      else if (mat.name === 'Brakelight') { m = mat.clone(); const base = mat.emissiveIntensity; feuxStop.push({ set emissiveIntensity(v) { m.emissiveIntensity = base * (v > 1 ? 1.6 : 0.35) } }) }
    } else if (mat.name === 'peinture') m = peint ??= peinture(DIMS[type], couleur, bande, stop)
    else if (mat.name === 'verre') m = verre
    const o = new THREE.Mesh(geo, m); o.castShadow = m !== verre; o.receiveShadow = true; corps.add(o)
  }
  const avant = [], roues = []
  for (const r of gab.roues) {
    const pivot = new THREE.Group(), axe = new THREE.Group(); pivot.position.set(-r.pos.x, r.pos.y, -r.pos.z); axe.rotation.y = Math.PI
    const tourne = new THREE.Group(); axe.add(tourne); pivot.add(axe)
    for (const [geo, mat] of r.pieces) { const o = new THREE.Mesh(geo, mat); o.castShadow = o.receiveShadow = true; tourne.add(o) }
    g.add(pivot); roues.push(tourne); if (r.pos.z < 0) avant.push(pivot)
  }
  const D = DIMS[type] ?? { l: 4.5, w: 1 }
  const ombre = new THREE.Mesh(new THREE.PlaneGeometry(D.w * 2 + 1.1, D.l + 1.1), ombreMat); ombre.rotation.x = -Math.PI / 2; ombre.position.y = 0.06; g.add(ombre)
  Object.assign(g.userData, { avant, feuxStop, roues, rayon: gab.roues[0].pos.y, toit: D.t ?? 1.15, long: D.l, large: D.w })
  suivreRoues(g, roues, g.userData.rayon)
  return g
}
/** Les roues tournent selon la distance parcourue par le véhicule. */
export function suivreRoues(g, roues, rayon) { Object.assign(g.userData, { roues, rayon }); vehicules.push({ g, x: 0, z: 0, pret: false }) }
/** Roue détaillée (pneu + jante) à la taille voulue, pour camion et bus. */
export function roueDetaillee(rayon) {
  const g = new THREE.Group(), r = gabarits.suv?.roues[0], e = rayon / DIMS.suv.r
  if (r) for (const [geo, mat] of r.pieces) { const o = new THREE.Mesh(geo, mat); o.scale.set(e * 1.15, e, e); o.castShadow = true; g.add(o) }
  return g
}
export function ombreContact(large, long) { const o = new THREE.Mesh(new THREE.PlaneGeometry(large + 1, long + 1), ombreMat); o.rotation.x = -Math.PI / 2; o.position.y = 0.06; return o }
/** Casque intégral, posé sur la tête d'un corps déjà assis ; les cheveux volumineux disparaissent dessous. */
export function poserCasque(p, parent, couleur) {
  p.g.updateMatrixWorld(true); const t = parent.worldToLocal(p.tete.getWorldPosition(new THREE.Vector3()))
  const casque = new THREE.Group(); casque.position.copy(t).add(new THREE.Vector3(0, 0.085, 0.03)); parent.add(casque)
  const coque = new THREE.Mesh(new THREE.SphereGeometry(0.158, 40, 28).scale(0.93, 1.02, 1.1), new THREE.MeshPhysicalMaterial({ color: couleur, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.04 })); coque.castShadow = true
  const visiere = new THREE.Mesh(new THREE.SphereGeometry(0.1605, 36, 14, Math.PI * 0.12, Math.PI * 0.76, 1.12, 0.62).scale(0.93, 1.02, 1.1), new THREE.MeshPhysicalMaterial({ color: '#06080a', roughness: 0.04, clearcoat: 1 }))
  const bande = new THREE.Mesh(new THREE.TorusGeometry(0.159, 0.006, 8, 48).rotateY(Math.PI / 2).scale(1, 1.02, 1.1), new THREE.MeshStandardMaterial({ color: '#f1f1ee', roughness: 0.4 }))
  casque.add(coque, visiere, bande)
  const cheveux = p.peaux.filter((o) => o.material.name === 'cheveux')
  return { groupe: casque, get visible() { return casque.visible }, set visible(v) { casque.visible = v; for (const o of cheveux) o.userData.cache = v } }
}
/** Pilote de moto des autres conducteurs : immobile (c'est la moto qui se penche). */
export function cavalier(couleur) {
  const p = personnage('Male_Adult_12'); if (!p) return null
  const g = new THREE.Group(); g.add(p.g); p.fige = true; positions(p, 'moto')
  p.g.updateMatrixWorld(true); const b = p.hanche.getWorldPosition(new THREE.Vector3()); p.g.position.set(0, 0.93 - b.y, -0.2 - b.z)
  g.userData.casque = poserCasque(p, g, couleur); g.userData.pilote = p; return g
}

/* ---------- Personnages ---------- */
const FEMMES = ['Female_Adult_03', 'Business_Female_01', 'Female_Party_02'], HOMMES = ['Male_Adult_12', 'Male_Adult_04', 'Male_Adult_18', 'Construction_Male_03']
export const PASSANTS = [FEMMES[0], HOMMES[0], FEMMES[1], HOMMES[1], FEMMES[2], HOMMES[2], HOMMES[3]]
const modeles = {}, clips = {}, persos = []
async function preparerPerso(nom, gltf) {
  const habits = []
  gltf.scene.traverse((o) => {
    if (!o.isMesh) return
    let t; habits.push(new Promise((ok) => { t = tl.load(`${R}persos/${o.material.name}.webp`, ok, undefined, ok) })); t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.anisotropy = 4
    const tete = o.material.name.endsWith('head'), ajour = o.material.name.endsWith('opacity')
    o.material = new THREE.MeshStandardMaterial({ name: ajour ? 'cheveux' : '', map: t, roughness: tete ? 0.55 : 0.82, ...(ajour ? { alphaTest: 0.4, side: THREE.DoubleSide } : {}) })
    if (ajour) { // mèches : éclairées comme la tête qu'elles recouvrent (normales vers l'extérieur, des deux côtés), sinon le soleil bas y dessine des rayures claires
      o.geometry.computeBoundingBox(); const centre = o.geometry.boundingBox.getCenter(new THREE.Vector3()), P = o.geometry.attributes.position, n = new Float32Array(P.count * 3), v = new THREE.Vector3()
      for (let i = 0; i < P.count; i++) v.fromBufferAttribute(P, i).sub(centre).normalize().toArray(n, i * 3)
      o.geometry.setAttribute('normal', new THREE.BufferAttribute(n, 3)); o.material.roughness = 1
      o.material.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0', '1.0')) }
    }
    if (tete) o.material.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(1.0, roughnessFactor, smoothstep(0.04, 0.16, dot(diffuseColor.rgb, vec3(0.333))));') } // les cheveux du crâne ne brillent pas comme la peau
  })
  await Promise.all(habits)
  modeles[nom] = gltf.scene
  if (gltf.animations.length) clips[nom.includes('Female') ? 'f' : 'm'] = Object.fromEntries(gltf.animations.map((a) => { a.tracks = a.tracks.filter((t) => t.name.startsWith('Bip01')); return [a.name, a] }))
}
/** Un corps animé, tourné vers +z. `anime('marche', 1)` change de mouvement ; `bras` = direction à pointer avec le bras droit, ou null. */
export function personnage(nom) {
  if (!modeles[nom]) return null
  const g = new THREE.Group(), corps = cloner(modeles[nom]); corps.rotation.y = Math.PI; g.add(corps)
  const mixer = new THREE.AnimationMixer(corps), jeu = clips[nom.includes('Female') ? 'f' : 'm'], actions = {}
  const peaux = [], os = [], parNom = {}; let epaule, coude, poignet
  corps.traverse((o) => {
    if (o.isMesh) { o.castShadow = o.receiveShadow = true; o.frustumCulled = false; peaux.push(o) }
    if (/R_UpperArm$/.test(o.name)) epaule = o; if (/R_Forearm$/.test(o.name)) coude = o; if (/R_Hand$/.test(o.name)) poignet = o
    if (o.isBone) { os.push(o); parNom[o.name.replace(/^Bip01_?/, '')] = o }
  })
  const p = { g, os, parNom, parle: false, machoire: parNom.MJaw, hanche: parNom.Pelvis, tete: parNom.Head, fige: false, bras: null, courant: '', peaux, mixer, epaule, coude, poignet,
    anime(etat, vitesse = 1) {
      const a = (actions[etat] ??= mixer.clipAction(jeu[etat])); a.timeScale = vitesse
      if (p.courant === etat) return
      a.reset().play(); if (p.courant) actions[p.courant].crossFadeTo(a, 0.25); p.courant = etat
    } }
  p.anime('attente'); mixer.update(Math.random() * 10) // chacun son rythme
  persos.push(p)
  return p
}
const va = new THREE.Vector3(), vb = new THREE.Vector3(), qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), qc = new THREE.Quaternion()
export function pointer(os, enfant, dir) { // oriente un os pour que son enfant soit dans la direction voulue (repère du monde)
  os.updateWorldMatrix(true, true); os.getWorldPosition(va); enfant.getWorldPosition(vb); vb.sub(va).normalize()
  qa.setFromUnitVectors(vb, dir); os.getWorldQuaternion(qb); os.parent.getWorldQuaternion(qc).invert(); os.quaternion.copy(qc.multiply(qa).multiply(qb))
}
/* Positions du corps, en directions d'os (x vers l'extérieur, y haut, z devant) */
const POSITIONS = {
  moto: { dos: [0.42, 0.5, 0.5, 0.25], cuisse: [0.28, -0.3, 0.9], mollet: [0.02, -0.86, -0.52], pied: [0, -0.25, 1], bras: [0.42, -0.62, 0.72], avantBras: [-0.12, -0.28, 0.95] },
  volant: { dos: [-0.3, -0.28, -0.2, 0.05], cuisse: [0.16, 0.16, 0.98], mollet: [0.02, -0.72, 0.7], pied: [0.05, 0.35, 0.95], bras: [0.22, -0.72, 0.66], avantBras: [-0.14, 0.3, 0.94] },
  passager: { dos: [-0.3, -0.28, -0.2, 0.05], cuisse: [0.14, 0.12, 0.98], mollet: [0.02, -0.85, 0.5], pied: [0.05, -0.05, 0.98], bras: [0.16, -0.9, 0.36], avantBras: [-0.22, -0.2, 0.95] },
  motoP: { dos: [0.15, 0.2, 0.25, 0.15], cuisse: [0.42, -0.1, 0.9], mollet: [0.02, -0.9, -0.3], pied: [0, -0.2, 1], bras: [0.3, -0.75, 0.6], avantBras: [-0.35, -0.2, 0.9] },
  bord: { dos: [0.3, 0.3, 0.25, 0.1], cuisse: [0.14, -0.08, 1], mollet: [0.02, -0.98, 0.15], pied: [0.05, -0.3, 0.95], bras: [0.35, -0.9, 0.2], avantBras: [0.1, -0.75, 0.65] },
  rentre: { dos: [0.34, 0.34, 0.28, 0.12], cuisse: [0.1, 0.62, 0.8], mollet: [0.02, -0.8, 0.45], pied: [0.05, 0.05, 1], bras: [0.3, -0.85, 0.35], avantBras: [-0.05, -0.2, 0.95] }, // genoux levés : les pieds passent au-dessus du bas de caisse
  enjambe: { dos: [0.55, 0.6, 0.6, 0.3], cuisse: [0.1, -1, 0.1], mollet: [0, -1, -0.05], pied: [0.05, -0.3, 0.95], bras: [0.3, -0.7, 0.7], avantBras: [-0.1, -0.4, 0.9], R: { cuisse: [0.8, -0.1, -0.6], mollet: [0.45, -0.35, -0.8], pied: [0.2, -0.5, -0.3] } },
  enjambeP: { dos: [0.55, 0.6, 0.6, 0.3], cuisse: [0.1, -1, 0.1], mollet: [0, -1, -0.05], pied: [0.05, -0.3, 0.95], bras: [0.3, -0.7, 0.7], avantBras: [-0.1, -0.4, 0.9], L: { cuisse: [0.8, -0.1, -0.6], mollet: [0.45, -0.35, -0.8], pied: [0.2, -0.5, -0.3] } }, // le passager monte par la droite
}
for (const n of ['volant', 'passager']) POSITIONS[`${n}Bas`] = { ...POSITIONS[n], cuisse: [0.14, 0.42, 0.9], mollet: [0.02, -0.66, 0.75] } // coupé : assis bas, genoux hauts, au-dessus du bord du siège
/** Met le corps dans une position (il doit être sans rotation dans son parent direct pour le calcul). `recul` couche le dossier. */
export function positions(p, nom, recul = 0.3) {
  const P = POSITIONS[nom], o = p.parNom, parent = p.g.parent, pos = p.g.position.clone(), rot = p.g.rotation.y
  p.g.removeFromParent(); p.g.position.set(0, 0, 0); p.g.rotation.y = 0; p.g.updateMatrixWorld(true)
  const tete = o.Head.getWorldQuaternion(new THREE.Quaternion()), d = ([x, y, z]) => new THREE.Vector3(x, y, z).normalize(), plier = (a, b, v) => o[a] && o[b] && pointer(o[a], o[b], d(v)), couche = /^(volant|passager)/.test(nom), k = couche ? recul / 0.3 : 1
  const cou = ['Spine', 'Spine1', 'Spine2', 'Neck', 'Head']; P.dos.forEach((z, i) => plier(cou[i], cou[i + 1], [0, 1, z * (i < 3 ? k : 1)]))
  if (couche) { o.Neck.updateWorldMatrix(true, false); o.Head.quaternion.copy(o.Neck.getWorldQuaternion(qc).invert().multiply(tete)) } // dos couché, mais la tête reste droite
  for (const c of ['L', 'R']) {
    const x = Math.sign(o[`${c}_Thigh`].getWorldPosition(new THREE.Vector3()).x), q = { ...P, ...P[c] }, v = (n) => [x * q[n][0], q[n][1], q[n][2]]
    plier(`${c}_Thigh`, `${c}_Calf`, v('cuisse')); plier(`${c}_Calf`, `${c}_Foot`, v('mollet')); plier(`${c}_Foot`, `${c}_Toe0`, v('pied'))
    plier(`${c}_UpperArm`, `${c}_Forearm`, v('bras')); plier(`${c}_Forearm`, `${c}_Hand`, v('avantBras'))
  }
  parent?.add(p.g); p.g.position.copy(pos); p.g.rotation.y = rot; p.g.updateMatrixWorld(true)
}
/** Quand la personne parle, sa mâchoire s'ouvre et se ferme. */
const ouvre = new THREE.Quaternion(), axeBouche = new THREE.Vector3(0, 0, 1)
function bouche(p) {
  const m = p.machoire; if (!m || !(p.parle || p.parlait)) return
  if (!p.parlait) p.machoire0 = m.quaternion.clone()
  const t = performance.now() / 1000, a = p.parle ? 0.16 * Math.max(0, Math.sin(t * 17) * 0.6 + Math.sin(t * 10.3) * 0.5) : 0
  m.quaternion.copy(p.machoire0).multiply(ouvre.setFromAxisAngle(axeBouche, a)); p.parlait = p.parle
}
const visible = (o) => { while (o) { if (!o.visible) return false; o = o.parent } return true }
/** À chaque image : anime les personnages proches, fait tourner les roues selon la distance parcourue. */
export function majRealisme(dt, cam) {
  for (const p of persos) {
    if (!p.g.parent) continue
    p.g.getWorldPosition(va); const d = va.distanceTo(cam.position), loin = d > 170
    for (const o of p.peaux) { o.visible = !loin && !o.userData.cache; o.castShadow = d < 45 && o.material.name !== 'cheveux' }  // l'ombre des mèches rayait le crâne
    if (loin || d > 90 || !visible(p.g)) continue
    if (!p.fige) p.mixer.update(dt) // figé : assis au volant ou passager
    bouche(p)
    if (p.bras && !p.fige) { const dir = p.bras.clone(); pointer(p.epaule, p.coude, dir); pointer(p.coude, p.poignet, dir) }
  }
  for (const v of vehicules) {
    const { x, z } = v.g.position, dx = x - v.x, dz = z - v.z; v.x = x; v.z = z
    if (!v.pret) { v.pret = true; continue }
    const avance = dx * Math.sin(v.g.rotation.y) + dz * Math.cos(v.g.rotation.y)
    if (Math.abs(avance) > 1e-4 && Math.abs(avance) < 5) for (const r of v.g.userData.roues) r.rotation.x -= avance / v.g.userData.rayon
  }
}

/* ---------- Végétation ---------- */
/** Feuillage en petites cartes découpées, éclairé comme une boule : un vrai houppier au lieu d'un polyèdre. */
function carteFeuilles() {
  const cv = document.createElement('canvas'); cv.width = cv.height = 256; const g = cv.getContext('2d')
  let s = 7; const al = () => ((s = (s * 16807) % 2147483647) / 2147483647)
  for (let k = 0; k < 150; k++) {
    const a = al() * 6.283, r = Math.sqrt(al()) * 100, x = 128 + Math.cos(a) * r, y = 128 + Math.sin(a) * r, l = 13 + al() * 12, c = 120 + al() * 135
    g.save(); g.translate(x, y); g.rotate(al() * 6.283); g.fillStyle = `rgb(${c},${c},${c})`; g.beginPath(); g.ellipse(0, 0, l, l * 0.36, 0, 0, 6.283); g.fill(); g.restore()
  }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t
}
function geoFeuillage(nb, taille) {
  const pos = [], nor = [], uv = [], v = new THREE.Vector3(), q = new THREE.Quaternion(), e = new THREE.Euler()
  let s = 11; const al = () => ((s = (s * 16807) % 2147483647) / 2147483647)
  for (let k = 0; k < nb; k++) {
    const y = al() * 1.7 - 0.7, a = al() * 6.283, r = Math.sqrt(Math.max(0, 1 - y * y)), p = 0.6 + 0.4 * Math.sqrt(al()), bosse = 0.85 + 0.2 * Math.sin(a * 3 + y * 4)
    const c = new THREE.Vector3(Math.cos(a) * r * p * bosse, y * p, Math.sin(a) * r * p * bosse), n = c.clone().setY(c.y + 0.35).normalize()
    q.setFromEuler(e.set(al() * 6.283, al() * 6.283, al() * 6.283)); const t = taille * (0.7 + al() * 0.6)
    for (const [x, w] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) { v.set(x * t, w * t, 0).applyQuaternion(q).add(c); pos.push(v.x, v.y, v.z); nor.push(n.x, n.y, n.z); uv.push(x / 2 + 0.5, w / 2 + 0.5) }
  }
  const g = new THREE.BufferGeometry(); for (const [n, a, t] of [['position', pos, 3], ['normal', nor, 3], ['uv', uv, 2]]) g.setAttribute(n, new THREE.Float32BufferAttribute(a, t)); return g
}
const sansRetournement = (m) => { // les deux faces d'une feuille reçoivent la même lumière
  m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;') }
  m.customProgramCacheKey = () => 'feuillage'; return m
}
const feuilles = sansRetournement(new THREE.MeshStandardMaterial({ map: carteFeuilles(), alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.75 }))
const ecorce = matiere('mur', 'white_plaster_02', '#5a4330', { echelle: 0.9, teinte: 1, rugosite: 0.95 })
const mInst = new THREE.Matrix4(), cInst = new THREE.Color()
function semer(scene, geo, mat, poses) { // poses : [Vector3, rotation y, Vector3 échelle, couleur?]
  const im = new THREE.InstancedMesh(geo, mat, poses.length)
  poses.forEach(([p, ry, e, c], k) => { im.setMatrixAt(k, mInst.compose(p, qa.setFromAxisAngle(vb.set(0, 1, 0), ry), e)); if (c) im.setColorAt(k, cInst.set(c)) })
  im.castShadow = im.receiveShadow = true; im.frustumCulled = false; im.userData.vegetal = true; scene.add(im); return im
}
export function planter(scene, { arbres, buissons, palmiers }, recolor = {}) {
  const teinte = (c, k) => cInst.set(recolor[c] ?? c).offsetHSL(((k * 7) % 5 - 2) * 0.008, 0.04, ((k * 3) % 5 - 2) * 0.015).getHex()
  semer(scene, geoFeuillage(170, 0.3), feuilles, arbres.map((a, k) => [a.p, k * 1.7, a.e, teinte(a.c, k)]))
  semer(scene, new THREE.CylinderGeometry(0.55, 1, 1, 9).translate(0, 0.5, 0), ecorce, arbres.map((a, k) => [a.p.clone().setY(0), k, new THREE.Vector3(0.28, a.p.y, 0.28)]))
  semer(scene, geoFeuillage(55, 0.36), feuilles, buissons.map((a, k) => [a.p, k * 2.3, a.e, teinte(a.c, k)]))
  planterPalmiers(scene, palmiers)
}
const matPalme = sansRetournement(new THREE.MeshStandardMaterial({ color: '#5f7d33', vertexColors: true, side: THREE.DoubleSide, roughness: 0.8 }))
export function planterPalmiers(scene, palmiers) {
  const pal = gabarits.palmiers; if (!pal) return false
  for (let v = 0; v < 3; v++) {
    const ici = palmiers.filter((_, k) => k % 3 === v).map((a, k) => [a.p, k * 2.1 + v, new THREE.Vector3().setScalar(a.e)]); if (!ici.length) continue
    pal[v].forEach(([geo, nom]) => semer(scene, geo, nom === 'tronc' ? ecorce : matPalme, ici))
  }
  return true
}

/* ---------- Chargement ---------- */
const glb = (f) => new Promise((ok, non) => gl.load(R + f, ok, undefined, non))
export const avancement = () => faits / taches.length
const demandes = {}
/** Charge un modèle (une seule fois) ; le résultat ne rejette jamais : sans lui, un dessin simple le remplace. */
export function demander(nom) {
  return (demandes[nom] ??= (nom === 'concept' ? glb('voitures/concept/concept.gltf').then((g) => preparerConcept(g.scene))
    : DIMS[nom] ? glb(`voitures/${nom}.glb`).then((g) => preparer(nom, g.scene)) : glb(`persos/${nom}.glb`).then((g) => preparerPerso(nom, g)))
    .catch((e) => console.warn('Modèle non chargé, dessin simple à la place :', e?.message ?? e)))
}
export const disponible = (nom) => !!(gabarits[nom] || (modeles[nom] && clips[nom.includes('Female') ? 'f' : 'm']))
const GENS = [...FEMMES, ...HOMMES, 'Police_Male_01']
let choix = {}; try { choix = JSON.parse(localStorage.getItem('mains-au-volant-garage')) ?? {} } catch { /* premier passage */ }
const maVoiture = choix.voiture === 'concept' || DIMS[choix.voiture] ? choix.voiture : 'berline', maPersonne = GENS.includes(choix.pilote) ? choix.pilote : HOMMES[0]
/** La voiture et la personne choisies (les mouvements sont dans le premier corps de chaque liste). */
export const choixPret = Promise.all([maVoiture, maPersonne, maPersonne.includes('Female') ? FEMMES[0] : HOMMES[0]].map(demander))
for (const nom of [maVoiture, maPersonne]) tache(demander(nom))
choixPret.then(finChoix)
for (const nom of [...Object.keys(DIMS), ...GENS]) if (nom !== maVoiture && nom !== maPersonne) tache(choixPret.then(() => demander(nom)))
tache(choixPret.then(() => glb('palmiers.glb')).then((g) => { gabarits.palmiers = [0, 1, 2].map((v) => { const r = []; g.scene.getObjectByName(`palmier${v}_loin`).traverse((o) => { if (o.isMesh) r.push([o.geometry, o.material.name.replace(/\d+$/, '')]) }); return r }) }))
/** Tout ce qu'il faut pour jouer ; le coupé, plus lourd, n'attend que s'il est choisi. */
export const modelesPrets = choixPret.then(() => Promise.all(taches))

/* ---------- Fenêtres d'immeuble : une rangée avec cadres, rideaux et quelques climatiseurs ---------- */
export const fenetres = [0, 1, 2].map((v) => {
  const cv = document.createElement('canvas'), rug = document.createElement('canvas'), lum = document.createElement('canvas'); cv.width = rug.width = lum.width = 512; cv.height = rug.height = lum.height = 96
  const e = lum.getContext('2d'); e.fillRect(0, 0, 512, 96)
  const g = cv.getContext('2d'), h = rug.getContext('2d'); g.fillStyle = '#b9b2a4'; g.fillRect(0, 0, 512, 96); h.fillStyle = '#e8e8e8'; h.fillRect(0, 0, 512, 96)
  for (let k = 0; k < 4; k++) {
    const x = 14 + k * 128, porte = (k + v) % 4 === 1
    g.fillStyle = '#e9e4d8'; g.fillRect(x - 6, 4, 112, 92); g.fillStyle = '#141c22'; g.fillRect(x, 10, 100, porte ? 86 : 70); h.fillStyle = '#101010'; h.fillRect(x, 10, 100, porte ? 86 : 70)
    if ((k * 3 + v) % 3) { g.fillStyle = ['#6b5a48', '#4d5a5c', '#7a6a5a'][(k + v) % 3]; g.fillRect(x, 10, 26 + ((k * 17 + v * 11) % 30), porte ? 86 : 70); for (let f = 0; f < 50; f += 6) { g.fillStyle = '#0003'; g.fillRect(x + f, 10, 2, 86) } }
    if ((k * 5 + v * 2) % 3 === 0) { e.fillStyle = ['#ffc46b', '#ffe2b0', '#cfe0ff'][(k + v) % 3]; e.fillRect(x, 10, 48, porte ? 86 : 70); e.fillRect(x + 53, 10, 47, porte ? 86 : 70) }
    g.fillStyle = '#e9e4d8'; g.fillRect(x + 48, 10, 5, 86); if (!porte) g.fillRect(x, 80, 100, 6)
  }
  const t = new THREE.CanvasTexture(cv), u = new THREE.CanvasTexture(rug); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8
  return new THREE.MeshStandardMaterial({ map: t, roughnessMap: u, roughness: 0.9, metalness: 0.1, emissive: '#ffffff', emissiveMap: Object.assign(new THREE.CanvasTexture(lum), { colorSpace: THREE.SRGBColorSpace }), emissiveIntensity: 0 })
})

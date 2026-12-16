// La course-poursuite : trois voies, des obstacles, et des panneaux où il faut lire une donnée en courant.
import * as THREE from 'three'
import { rue, voiture } from './rue.js'
import { QUESTIONS, rangee } from './donnees4.js'
import { mat, lumineux, toile, enseigne } from './lieux.js'

const VOIES = [1.1, 3.6, 6.1], SOL = -0.13, TRONCON = 83

/** Les deux façons de poursuivre : à pied (on saute) ou au volant (on a un turbo). Distances en mètres, écart = distance au fuyard. */
export const MODES = {
  pied: { DEPART: 24, PRIS: 2.4, PERDU: 40, VITESSE: 7.4, GAGNE: 0.5, RANG: 12, PANNEAUX: [85, 190], LIRE: 34, CHOC: 5, DEMI: 0.35, CROISE: -4.5, recul: 6.3, haut: 3.25 },
  volant: { DEPART: 46, PRIS: 5.5, PERDU: 75, VITESSE: 21, GAGNE: 0.8, RANG: 25, PANNEAUX: [270, 600, 930], LIRE: 68, CHOC: 7, DEMI: 2, CROISE: -8, recul: 9.5, haut: 4.1 },
}

export async function lancerPoursuite(M, { corps = 'fuyard', heure = 'soir', mode = 'pied', dire, distance, finir, muet, turbos = () => {} }) {
  const { DEPART, PRIS, PERDU, VITESSE, GAGNE, RANG, PANNEAUX, LIRE, CHOC, DEMI, CROISE, recul, haut: hauteur } = MODES[mode], auto = mode === 'volant'
  const { r, cam, personnage, reflets } = M, scene = new THREE.Scene(), clip = THREE.AnimationClip.parse(await (await fetch('persos/course.json')).json())
  let [lieu, moi, lui, ...agents] = await Promise.all([rue(scene, { heure, vide: true }), ...(auto ? [] : ['moi', corps, 'kacou', 'kacou']).map((i) => personnage(i, undefined, [clip]))])
  await lieu.suite
  scene.environment = reflets; scene.environmentIntensity = heure === 'nuit' ? 0.7 : 0.5; scene.fog.near = 34; scene.fog.far = auto ? 84 : 70

  /* la rue : deux tronçons des deux côtés, qui passent devant chacun leur tour */
  const decor = scene.children.filter((o) => !o.isLight && o !== lieu.cible), lampes = scene.children.filter((o) => o.isPointLight), troncons = [0, 1].map((k) => {
    const t = new THREE.Group(), face = new THREE.Group(); face.rotation.y = Math.PI; face.position.set(4.4, 0, 9.5)
    for (const o of decor) { t.add(o.clone()); if (o.material !== lieu.bitume && o.material !== lieu.blanc) face.add(o.clone()) }
    t.add(face); t.position.x = k * TRONCON; scene.add(t); return t
  }); for (const o of decor) o.removeFromParent()

  /* les coureurs */
  if (!auto) for (const p of [moi, lui, ...agents]) { p.anime('course', p === lui ? 1.2 : 1.12); p.g.rotation.y = Math.PI / 2; p.maj(Math.random()); scene.add(p.g) }
  /* les voitures de police, avec leur gyrophare */
  const bleu = lumineux('#3d7bff', 2.2), rougeG = lumineux('#ff3a2e', 2.2), eteint = mat('#20262b'), lueur = [new THREE.PointLight('#3d7bff', 0, 16, 1.4), new THREE.PointLight('#ff3a2e', 0, 16, 1.4)]; scene.add(...lueur)
  const equiper = async (dx) => {
    const v = await voiture('berline', '#eef1f2'), b = new THREE.Box3().setFromObject(v.g), feux = [-0.28, 0.28].map((z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.13, 0.5), eteint); m.position.set(-0.1, b.max.y + 0.06, z); v.g.add(m); return m })
    const nom = new THREE.MeshBasicMaterial({ map: enseigne('POLICE', '#1d3f7a', '#ffffff', 512, 128, 104) }); for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.36), nom); p.position.set(-0.1, 0.72, s * (b.max.z + 0.015)); if (s < 0) p.rotation.y = Math.PI; v.g.add(p) }
    const dos = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 0.29), nom); dos.position.set(-v.long / 2 - 0.03, 0.78, 0); dos.rotation.y = -Math.PI / 2; v.g.add(dos)
    for (const s of [-1, 1]) { const f = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.13, 0.26), v.stop); f.position.set(-v.long / 2 + 0.02, 0.8, s * 0.74); v.g.add(f) }
    scene.add(v.g); return { ...v, dx, feux }
  }
  const police = await Promise.all((auto ? [0, 9, -8] : [7, -9]).map(equiper))
  if (auto) {
    const pilote = (v) => ({ ...v, anime() {}, maj(dt) { for (const q of v.roues) q.rotation.x -= VITESSE * dt / v.rayon } }), v = await voiture('suv', '#a3161a')
    for (const s of [-1, 1]) { const f = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.14, 0.34), v.stop); f.position.set(-v.long / 2 - 0.02, 0.8, s * 0.6); v.g.add(f) }
    scene.add(v.g); moi = pilote(police.shift()); lui = pilote(v)
  }
  const gyros = auto ? [moi, ...police] : police
  /* la nuit, l'hélicoptère éclaire le fuyard */
  let projecteur = null; if (heure === 'nuit') { const cone = new THREE.Mesh(new THREE.ConeGeometry(2.6, 16, 28, 1, true).translate(0, 8, 0), new THREE.MeshBasicMaterial({ color: '#cfe2ff', transparent: true, opacity: 0.1, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false })), rond = new THREE.Mesh(new THREE.CircleGeometry(2.6, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#cfe2ff', transparent: true, opacity: 0.2, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })), l = new THREE.PointLight('#dbe8ff', 30, 12, 1.4); l.position.y = 4.5; rond.position.y = 0.03; projecteur = new THREE.Group(); projecteur.add(cone, rond, l); scene.add(projecteur) }

  /* les obstacles, pris dans une réserve puis réutilisés */
  const carton = mat('#b98a55', { roughness: 0.95 }), scotch = mat('#8a6238'), raye = mat('#fff', { map: toile(256, 32, (g) => { for (let k = -1; k < 10; k++) { g.fillStyle = k % 2 ? '#d6332a' : '#f4f1e8'; g.beginPath(); g.moveTo(k * 30, 32); g.lineTo(k * 30 + 30, 32); g.lineTo(k * 30 + 46, 0); g.lineTo(k * 30 + 16, 0); g.fill() } }) }), fer = mat('#3a4043', { metalness: 0.5, roughness: 0.5 }), bois = mat('#7d5534'), fruits = [mat('#e8892b', { roughness: 0.5 }), mat('#5f8f35', { roughness: 0.5 })]
  const bloc = (g, w, h, d, m, x, y, z) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; g.add(o); return o }
  const FAIRE = {
    carton: () => { const g = new THREE.Group(); for (const [x, y, z, w, a] of [[0, 0.22, -0.45, 0.7, 0.1], [0.05, 0.22, 0.4, 0.66, -0.2], [0, 0.6, -0.1, 0.5, 0.5]]) { bloc(g, w, w * 0.62, w, carton, x, y, z).rotation.y = a; bloc(g, w * 1.01, w * 0.63, 0.07, scotch, x, y, z).rotation.y = a } return { g, haut: 0.8, long: 0.5 } },
    barriere: () => { const g = new THREE.Group(); bloc(g, 0.06, 0.26, 1.9, raye, 0, 0.66, 0).rotation.y = Math.PI; for (const z of [-0.8, 0.8]) { bloc(g, 0.5, 0.05, 0.07, fer, 0, 0.03, z); bloc(g, 0.05, 0.6, 0.05, fer, 0, 0.32, z) } return { g, haut: 0.8, long: 0.25 } },
    charrette: () => { const g = new THREE.Group(); bloc(g, 1.5, 0.12, 1.2, bois, 0, 0.75, 0); for (const z of [-0.6, 0.6]) { bloc(g, 1.5, 0.3, 0.05, bois, 0, 0.92, z); const w = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.05, 8, 22), fer); w.position.set(0, 0.4, z * 1.1); g.add(w) } for (let k = 0; k < 18; k++) { const o = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), fruits[k % 2]); o.position.set(-0.55 + (k % 6) * 0.22, 0.93 + (k % 5) * 0.03, -0.38 + Math.floor(k / 6) * 0.38); o.castShadow = true; g.add(o) } return { g, haut: 9, long: 0.95 } },
  }
  const reserve = { carton: [], barriere: [], charrette: [], auto: [], billet: [] }, poses = []
  for (const t of Object.keys(FAIRE)) for (let k = 0; k < 5; k++) reserve[t].push(FAIRE[t]())
  for (const [t, c] of [['berline', '#b8bec2'], ['suv', '#7d1f1b'], ['berline', '#2e4a66'], ['suv', '#27313a']]) { const v = await voiture(t, c); v.g.rotation.y = Math.PI; for (const s of [-1, 1]) { const f = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), v.phare); f.position.set(v.long / 2 - 0.05, 0.62, s * 0.6); v.g.add(f) } reserve.auto.push({ ...v, haut: 9, long: v.long / 2, vit: CROISE }) }
  const papier = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, map: enseigne('10 000 F', '#2f8f62', '#f4fff2', 256, 128, 56) }); for (let k = 0; k < 8; k++) { const g = new THREE.Group(), m = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.31), papier); m.position.y = 1; g.add(m); reserve.billet.push({ g, long: 0.5, haut: 0 }) }
  for (const l of Object.values(reserve)) for (const o of l) { o.g.visible = false; scene.add(o.g) }
  const poser = (type, x, voie) => { const o = reserve[type].pop(); if (!o) return; o.g.visible = true; o.g.position.set(x, SOL, VOIES[voie]); o.g.rotation.set(0, o.vit ? Math.PI : 0, 0); poses.push({ ...o, o, type, voie, vu: false }) }

  /* les panneaux : une question de data, trois réponses, une par voie */
  const melange = (l) => [...l].map((x) => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map((x) => x[1])
  const portiques = melange(QUESTIONS).slice(0, PANNEAUX.length).map((Q, k) => {
    const g = new THREE.Group(), choix = melange(Q.choix); for (const z of [-0.25, 7.45]) bloc(g, 0.12, 4.1, 0.12, fer, 0, 2, z); bloc(g, 0.14, 0.14, 7.8, fer, 0, 4.05, 3.6)
    choix.forEach(([t], v) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 0.95), new THREE.MeshBasicMaterial({ map: enseigne(t, '#10352b', '#ffe3b8', 512, 212, 118) })); p.position.set(-0.1, 3.35, VOIES[v]); p.rotation.y = -Math.PI / 2; g.add(p) })
    g.position.set(PANNEAUX[k], SOL, 0); scene.add(g); return { x: PANNEAUX[k], Q, reponses: choix.map((c) => c[0]), bonne: choix.findIndex((c) => c[1]), dit: false, fini: false, g }
  })

  /* l'état de la course */
  let x = 0, z = VOIES[1], y = 0, vy = 0, voie = 1, voieLui = 1, ecart = DEPART, sonne = 0, secousse = 0, rang = 30, n = 0, dernier = 0, temps = 0, fin = null, billets = 0, sirene = null, lent = 1, turbo = 0, reste = 3, jette = 6, temps2 = -1, champ = 0, tout = false, elan = 0
  const regard = new THREE.Vector3(), bouger = (d) => { voie = Math.max(0, Math.min(2, voie + d)) }, sauter = () => { if (fin) return; if (!auto) { if (y === 0) vy = 5.4 } else if (reste && !turbo) { reste--; turbo = 1.7; turbos(reste) } }
  const touche = (e) => { const f = { ArrowLeft: () => bouger(-1), KeyA: () => bouger(-1), ArrowRight: () => bouger(1), KeyD: () => bouger(1), ArrowUp: sauter, KeyW: sauter, Space: sauter }[e.code]; if (!f || e.target.closest?.('button') && e.code === 'Space') return; e.preventDefault(); if (!e.repeat) f() }
  let doigt = null; const bas = (e) => { doigt = [e.clientX, e.clientY] }, haut = (e) => { if (!doigt) return; const dx = e.clientX - doigt[0], dy = e.clientY - doigt[1], b = r.domElement.getBoundingClientRect(), p = (e.clientX - b.left) / b.width; doigt = null; if (dy < -28 && -dy > Math.abs(dx)) return sauter(); if (Math.abs(dx) > 28) return bouger(Math.sign(dx)); p < 0.36 ? bouger(-1) : p > 0.64 ? bouger(1) : sauter() }
  addEventListener('keydown', touche); r.domElement.addEventListener('pointerdown', bas); r.domElement.addEventListener('pointerup', haut)
  try { if (!muet()) { const a = new AudioContext(), o = a.createOscillator(), g = a.createGain(); o.type = 'triangle'; g.gain.value = 0.035; o.connect(g).connect(a.destination); o.start(); sirene = { a, o } } } catch { /* pas de son : la course continue */ }

  /** La musique : une basse et une grosse caisse, plus rapides et plus fortes quand on se rapproche. */
  const note = (f, force, duree, forme, chute = f) => { const { a } = sirene, o = a.createOscillator(), g = a.createGain(), t = a.currentTime; o.type = forme; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(chute, t + duree); g.gain.setValueAtTime(force, t); g.gain.exponentialRampToValueAtTime(0.0001, t + duree); o.connect(g).connect(a.destination); o.start(t); o.stop(t + duree) }
  let mesure = 0; const musique = (dt) => { if (!sirene || fin) return; const pres = 1 - Math.min(1, ecart / PERDU); mesure += dt * (4.2 + pres * 2.2); const k = Math.floor(mesure); if (k === temps2) return; temps2 = k; if (k % 2 === 0) note(130, 0.2 + pres * 0.1, 0.16, 'sine', 42); note([55, 55, 65.4, 55, 73.4, 55, 65.4, 49][k % 8], 0.05 + pres * 0.05, 0.14, 'sawtooth'); if (pres > 0.65 && k % 4 === 2) note(440, 0.03, 0.12, 'square') }
  const arreter = () => { removeEventListener('keydown', touche); r.domElement.removeEventListener('pointerdown', bas); r.domElement.removeEventListener('pointerup', haut); sirene?.a.close().catch(() => {}); sirene = null; r.setAnimationLoop(null); lieu.finir(); scene.traverse((o) => { if (o.isMesh && !o.isSkinnedMesh) o.geometry.dispose() }) }
  const conclure = (pris) => { fin = { pris, t: 0 }; if (pris) { for (const p of [lui, moi, ...agents]) p.anime('attente'); for (const p of poses) p.g.visible = false; for (const p of portiques) p.fini = true } }

  function image(ms) {
    const brut = Math.min(0.05, (ms - dernier) / 1000 || 0.016); dernier = ms; temps += brut
    const proche = portiques.find((p) => !p.fini && p.x - x < LIRE); lent += ((proche ? (auto ? 0.42 : 0.55) : 1) - lent) * Math.min(1, brut * 5) // on ralentit pour laisser le temps de lire
    const dt = brut * lent; sonne = Math.max(0, sonne - dt); secousse = Math.max(0, secousse - brut)
    turbo = Math.max(0, turbo - dt); musique(brut)
    const v = fin?.pris ? (auto ? Math.max(0, VITESSE * (1 - fin.t * 1.4)) : 0) : VITESSE * (sonne ? 0.5 : turbo ? 1.35 : 1); x += v * dt; if (fin?.pris && auto) ecart = Math.max(PRIS - 0.4, ecart)
    if (fin) { fin.t += brut; if (!fin.pris) ecart += 5 * dt; if (fin.t > 2.4) { arreter(); return finir({ pris: fin.pris, temps, billets }) } } else {
      ecart -= (GAGNE + (turbo ? 3 : 0)) * dt
      // presque pris : il repart de plus belle, une seule fois
      if (!tout && !proche && ecart < PRIS + (auto ? 8 : 4)) { tout = true; elan = 1.6; if (auto) turbos(++reste); dire('alerte', auto ? 'Il accélère ! Un turbo de plus pour toi !' : 'Il accélère ! Ne lâche rien !') }
      if (elan > 0) { elan -= dt; ecart += (auto ? 6 : 3.5) * dt }
      if (ecart <= PRIS) { conclure(true); distance(0) } else if (ecart >= PERDU) conclure(false)
      else distance(Math.max(0, ecart), temps)
    }

    /* le joueur */
    z += (VOIES[voie] - z) * Math.min(1, dt * 10); if (vy || y) { y += vy * dt; vy -= 14 * dt; if (y <= 0) y = vy = 0 }
    moi.g.position.set(x, SOL + y, z); moi.g.rotation.y = (auto ? 0 : Math.PI / 2) - (VOIES[voie] - z) * (auto ? 0.12 : 0.28) + (auto && sonne ? Math.sin(temps * 22) * 0.12 : 0); moi.g.visible = auto || !sonne || Math.floor(temps * 14) % 2 === 0

    /* le décor avance */
    for (const t of troncons) while (t.position.x + 43.7 < x - 12) t.position.x += TRONCON * 2
    for (const l of lampes) while (l.position.x < x - 12) l.position.x += TRONCON
    while (rang < x + 72) { if (!PANNEAUX.some((p) => Math.abs(p - rang) < (auto ? 34 : 17))) { const R = rangee(Math.random, n++); R.pris.forEach((t, k) => t && poser(t, rang, k)); if (R.billet != null) poser('billet', rang, R.billet); } rang += RANG }
    // le fuyard jette des cartons derrière lui
    if (!fin && (jette -= dt) < 0) { jette = 4 + Math.random() * 3; const xl = x + ecart - DEMI - 1.5; if (ecart > (auto ? 20 : 12) && !PANNEAUX.some((p) => Math.abs(p - xl) < 20) && !poses.some((p) => p.type !== 'billet' && Math.abs(p.g.position.x - xl) < RANG * 0.45)) { poser('carton', xl, voieLui); if (!proche) dire('alerte', 'Il jette des cartons !') } }
    /* le fuyard change de voie devant les obstacles */
    const xl = x + ecart, devant = poses.filter((p) => p.type !== 'billet' && p.g.position.x > xl - 0.5 && p.g.position.x < xl + (auto ? 20 : 7)); if (devant.some((p) => p.voie === voieLui)) { const l = [0, 1, 2].filter((k) => !devant.some((p) => p.voie === k)); if (l.length) voieLui = l.sort((a, b) => Math.abs(a - voieLui) - Math.abs(b - voieLui))[0] }
    lui.g.position.set(xl, SOL, lui.g.position.z + (VOIES[voieLui] - (lui.g.position.z || VOIES[1])) * Math.min(1, dt * 6))
    if (auto) lui.g.rotation.y = fin?.pris ? Math.min(1, fin.t * 1.1) * 2.1 : -(VOIES[voieLui] - lui.g.position.z) * 0.1; else if (fin?.pris) lui.g.rotation.y += (-Math.PI / 2 - lui.g.rotation.y) * Math.min(1, brut * 5) // il se retourne : c'est fini
    agents.forEach((p, k) => { const but = fin?.pris ? [xl + (k ? 0.9 : -0.2), lui.g.position.z + (k ? 1 : -1.1)] : [x + (k ? -1.6 : 3.2), k ? 7.55 : -0.05]; p.g.position.x += (but[0] - p.g.position.x) * (p.g.position.x ? Math.min(1, brut * 6) : 1); p.g.position.z += (but[1] - p.g.position.z) * Math.min(1, brut * 4); p.g.position.y = SOL; if (fin?.pris) p.g.rotation.y = Math.atan2(xl - p.g.position.x, lui.g.position.z - p.g.position.z) })
    if (!(auto && fin?.pris && !v)) for (const p of [moi, lui, ...agents]) p.maj(p === moi && y ? dt * 0.35 : dt)

    /* la police : gyrophares et sirène */
    const tic = Math.floor(temps * 7) % 2; gyros.forEach((c, k) => { if (c !== moi) c.g.position.set(x + c.dx + Math.sin(temps * 0.7 + k * 2) * 1.5, SOL, 8.75); c.feux[0].material = tic ? bleu : eteint; c.feux[1].material = tic ? eteint : rougeG; if (c !== moi) for (const q of c.roues) q.rotation.x -= v * dt / c.rayon }); projecteur?.position.set(lui.g.position.x + Math.sin(temps * 1.3) * 0.5, SOL, lui.g.position.z + Math.sin(temps * 1.7) * 0.4); lueur[0].intensity = tic ? 26 : 0; lueur[1].intensity = tic ? 0 : 26; lueur.forEach((l) => l.position.set(x + 6, 2.2, 8)); if (sirene) sirene.o.frequency.setTargetAtTime(Math.floor(temps * 1.7) % 2 ? 560 : 430, sirene.a.currentTime, 0.02)

    /* obstacles et billets */
    for (let i = poses.length - 1; i >= 0; i--) {
      const p = poses[i]; if (p.vit) { p.g.position.x += p.vit * dt; for (const q of p.roues) q.rotation.x += p.vit * dt / p.rayon } if (p.type === 'billet') p.g.rotation.y = temps * 3
      if (p.choc != null) { p.g.position.z += p.cote * (p.vit ? 7 : 4) * dt; if (p.vit) p.g.rotation.y = Math.PI - p.cote * 0.35; else { p.g.position.x += 7 * dt; p.g.position.y = Math.max(SOL, p.g.position.y + p.choc * dt); p.choc -= 12 * dt; p.g.rotation.x += 5 * p.cote * dt } } // renversé, ou la voiture qui braque
      const dx = p.g.position.x - x
      if (!p.vu && !fin && Math.abs(dx) < p.long + DEMI && Math.abs(VOIES[p.voie] - z) < 1.15) {
        if (p.type === 'billet') { p.vu = true; p.g.visible = false; billets++; ecart -= 1 } else if (y < p.haut - 0.35) { p.vu = true; if (!sonne) { sonne = 0.9; secousse = 0.35; ecart += CHOC; p.choc = 5; p.cote = p.voie === 0 ? -1 : p.voie === 2 ? 1 : VOIES[1] > z ? 1 : -1; dire('faux', p.type === 'auto' ? 'Attention aux voitures !' : p.haut < 2 && !auto ? 'Saute par-dessus !' : 'Évite-le !') } }
      }
      if (dx < -9) { p.o.g.visible = false; reserve[p.type].push(p.o); poses.splice(i, 1) }
    }
    for (const p of portiques) {
      if (!p.dit && p.x - x < LIRE) { p.dit = true; dire('question', p.Q.q, p.reponses) }
      if (!p.fini && x > p.x) { p.fini = true; const bon = voie === p.bonne; if (!fin) ecart += bon ? -CHOC : CHOC * 0.8; dire(bon ? 'juste' : 'faux', `${bon ? 'Bien vu !' : 'Mauvaise piste.'} ${p.Q.dit}`) }
      p.g.visible = !fin?.pris && p.x > x - 10
    }

    lieu.anime(dt, moi.g.position)
    const etroit = cam.aspect < 0.8, s = secousse * 0.5; champ += ((turbo ? 14 : 0) - champ) * Math.min(1, brut * 5); const fov = etroit ? 64 : auto ? 48 : 42; if (Math.abs(cam.fov - fov - champ) > 0.05) { cam.fov = fov + champ; cam.updateProjectionMatrix() } cam.position.set(x - recul * (etroit ? 1.12 : 1) + Math.random() * s, hauteur + y * 0.25 + Math.random() * s, 3.6 + (z - 3.6) * 0.72); regard.set(x + 7, etroit ? 1.2 : 0.95, 3.6 + (z - 3.6) * 0.6); cam.lookAt(regard)
    r.render(scene, cam)
  }
  r.compile(scene, cam); r.setAnimationLoop(image)
  return { arreter, bouger, sauter, get etat() { return { auto, reste, x, voie, ecart, y, poses, portiques, sonne, fin } } }
}

/**
 * Sons du jeu, fabriqués en direct avec Web Audio (aucun fichier à télécharger).
 * Le navigateur n'autorise le son qu'après un clic : demarrerSon() est appelé au clic sur « Jouer ».
 */
navigator.mediaDevices?.enumerateDevices?.().catch(() => {}) // réveille le son de l'ordinateur en avance, sans rien demander : sinon le premier AudioContext fige la page
let ac = null, sortie = null, moteur = null, pluie = null, sirene = null, motoSon = null
export const son = { actif: localStorage.getItem('mains-au-volant-son') !== 'off' }

export function demarrerSon() {
  if (ac) return
  try { ac = new AudioContext() } catch { return }
  sortie = ac.createGain(); sortie.gain.value = son.actif ? 0.6 : 0; sortie.connect(ac.destination)
  // Moteur : deux dents de scie légèrement désaccordées + filtre, le régime suit la vitesse
  const g = ac.createGain(); g.gain.value = 0
  const filtre = ac.createBiquadFilter(); filtre.type = 'lowpass'; filtre.frequency.value = 600
  const o1 = ac.createOscillator(), o2 = ac.createOscillator()
  o1.type = 'sawtooth'; o2.type = 'sawtooth'; o1.frequency.value = 40; o2.frequency.value = 40.7
  o1.connect(filtre); o2.connect(filtre); filtre.connect(g); g.connect(sortie); o1.start(); o2.start()
  moteur = { g, o1, o2, filtre }
}

export function basculerSon() {
  son.actif = !son.actif
  localStorage.setItem('mains-au-volant-son', son.actif ? 'on' : 'off')
  if (sortie) sortie.gain.setTargetAtTime(son.actif ? 0.6 : 0, ac.currentTime, 0.05)
  if (!son.actif) taire()
  return son.actif
}

/** Régime moteur : kmh et gaz (0-1). Moto plus aiguë, camion et bus plus graves. */
export function majMoteur(kmh, gaz, cat = 'B') {
  if (!moteur) return
  const base = { A: 70, B: 42, C: 30, D: 32 }[cat] ?? 42
  const rapport = kmh % 30 // changement de vitesse tous les 30 km/h
  const f = base + rapport * 2.2 + Math.min(kmh, 130) * 0.35
  const t = ac.currentTime
  moteur.o1.frequency.setTargetAtTime(f, t, 0.08); moteur.o2.frequency.setTargetAtTime(f * 1.018, t, 0.08)
  moteur.filtre.frequency.setTargetAtTime(400 + gaz * 900 + kmh * 4, t, 0.1)
  moteur.g.gain.setTargetAtTime(0.05 + gaz * 0.08, t, 0.1)
}

let pneus = null
/** Freinage : souffle des pneus (bruit filtré) selon la force du frein (0-1) et la vitesse. */
export function majFreinSon(frein, kmh) {
  if (!ac) return
  if (!pneus) {
    const tampon = ac.createBuffer(1, ac.sampleRate, ac.sampleRate), d = tampon.getChannelData(0)
    for (let k = 0; k < d.length; k++) d[k] = Math.random() * 2 - 1
    const src = ac.createBufferSource(); src.buffer = tampon; src.loop = true
    const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 900; f.Q.value = 0.8
    const g = ac.createGain(); g.gain.value = 0
    src.connect(f); f.connect(g); g.connect(sortie); src.start()
    pneus = { g, f }
  }
  const t = ac.currentTime, fort = frein * Math.min(kmh / 50, 1) // à l'arrêt, plus de bruit
  pneus.f.frequency.setTargetAtTime(700 + fort * 1500, t, 0.1) // freinage fort : plus aigu, ça crisse
  pneus.g.gain.setTargetAtTime(fort * 0.12, t, 0.08)
}

function bip(freq, duree, { type = 'square', volume = 0.15, glisse = null, debut = 0 } = {}) {
  if (!ac) return
  const t = ac.currentTime + debut, o = ac.createOscillator(), g = ac.createGain()
  o.type = type; o.frequency.setValueAtTime(freq, t)
  if (glisse) o.frequency.linearRampToValueAtTime(glisse, t + duree)
  g.gain.setValueAtTime(volume, t); g.gain.exponentialRampToValueAtTime(0.001, t + duree)
  o.connect(g); g.connect(sortie); o.start(t); o.stop(t + duree + 0.02)
}
/** Tic-tac du clignotant. */
export const clignotant = () => bip(1800, 0.03, { type: 'square', volume: 0.05 })
/** Sifflet du policier : deux coups. */
export const sifflet = () => { bip(2900, 0.25, { type: 'sine', volume: 0.2, glisse: 3100 }); bip(2900, 0.5, { type: 'sine', volume: 0.2, glisse: 3200, debut: 0.35 }) }
/** Klaxon du taxi : deux notes ensemble. */
export const klaxon = () => { bip(415, 0.45, { type: 'sawtooth', volume: 0.08 }); bip(523, 0.45, { type: 'sawtooth', volume: 0.08 }) }
/** Flash du radar, choc. */
export const declic = () => bip(1200, 0.08, { type: 'triangle', volume: 0.15 })
export const choc = () => bip(90, 0.35, { type: 'sawtooth', volume: 0.3, glisse: 40 })

/** Bruit blanc filtré (pluie), en boucle. */
export function majPluieSon(on) {
  if (!ac) return
  if (on && !pluie) {
    const tampon = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate), d = tampon.getChannelData(0)
    for (let k = 0; k < d.length; k++) d[k] = Math.random() * 2 - 1
    const src = ac.createBufferSource(); src.buffer = tampon; src.loop = true
    const f = ac.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 1200
    const g = ac.createGain(); g.gain.value = 0.07
    src.connect(f); f.connect(g); g.connect(sortie); src.start()
    pluie = src
  } else if (!on && pluie) { pluie.stop(); pluie = null }
}

/** Sirène d'ambulance (deux tons) : volume selon la distance (m), arrêt à null. */
export function majSirene(distance) {
  if (!ac) return
  if (distance == null) { if (sirene) { sirene.o.stop(); sirene = null } return }
  if (!sirene) {
    const o = ac.createOscillator(), g = ac.createGain(); o.type = 'triangle'; g.gain.value = 0
    o.connect(g); g.connect(sortie); o.start(); sirene = { o, g }
  }
  const t = ac.currentTime
  sirene.o.frequency.setTargetAtTime(Math.floor(t * 1.4) % 2 ? 660 : 880, t, 0.01)
  sirene.g.gain.setTargetAtTime(Math.max(0, 0.16 - distance / 500), t, 0.1)
}

/** Moto qui remonte la file : moteur aigu qui monte quand elle approche. */
export function majMotoSon(distance) {
  if (!ac) return
  if (distance == null) { if (motoSon) { motoSon.o.stop(); motoSon = null } return }
  if (!motoSon) {
    const o = ac.createOscillator(), g = ac.createGain(); o.type = 'sawtooth'; g.gain.value = 0
    o.connect(g); g.connect(sortie); o.start(); motoSon = { o, g }
  }
  const t = ac.currentTime
  motoSon.o.frequency.setTargetAtTime(140 + Math.max(0, 40 - Math.abs(distance)) * 3, t, 0.05)
  motoSon.g.gain.setTargetAtTime(Math.max(0, 0.07 - Math.abs(distance) / 700), t, 0.05)
}

/** Pause : tout se tait, voix comprises. */
export function pauseSon(on) { if (on) taire(); if (ac) on ? ac.suspend() : ac.resume() }

/* ---------- Bruits de la route : pneus sur le bitume, vent, voitures croisées, ville ---------- */
let route = null
function souffle(tampon, type, freq, q = 0.7) {
  const src = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); src.buffer = tampon; src.loop = true
  f.type = type; f.frequency.value = freq; f.Q.value = q; g.gain.value = 0
  src.connect(f); f.connect(g); g.connect(sortie); src.start(0, Math.random() * 2); return { f, g }
}
/** kmh ; surPiste : bitume ou terre ; trafic : [{ d (m), v (m/s) }] des voitures proches ; ville : 0 à 1 (gens, marché). */
export function majRoute({ kmh, surPiste, trafic, ville }) {
  if (!ac) return
  if (!route) {
    const b = ac.createBuffer(1, ac.sampleRate * 3, ac.sampleRate), d = b.getChannelData(0); for (let k = 0; k < d.length; k++) d[k] = Math.random() * 2 - 1
    route = { pneus: souffle(b, 'lowpass', 300), graviers: souffle(b, 'bandpass', 700, 1.2), vent: souffle(b, 'bandpass', 1600, 0.4), croise: souffle(b, 'bandpass', 480, 0.6), foule: souffle(b, 'bandpass', 420, 2.5), klaxon: ac.currentTime + 6 }
  }
  const t = ac.currentTime, r = Math.min(kmh / 90, 1.3), regler = (s, v, f) => { s.g.gain.setTargetAtTime(v, t, 0.12); if (f) s.f.frequency.setTargetAtTime(f, t, 0.12) }
  regler(route.pneus, 0.34 * Math.sqrt(r) * (surPiste ? 1 : 0.6), 160 + r * 420)
  regler(route.graviers, surPiste ? 0 : Math.min(0.3, r * 0.8) * (0.6 + Math.random() * 0.8)) // terre et cailloux : irrégulier
  regler(route.vent, 0.07 * r * r, 900 + r * 900)
  const pres = trafic.reduce((m, o) => { const f = Math.max(0, 1 - o.d / 35) ** 2 * Math.min(1, 0.25 + o.v / 14); return f > m.f ? { f, v: o.v } : m }, { f: 0, v: 0 })
  regler(route.croise, 0.4 * pres.f, 320 + pres.v * 25)
  regler(route.foule, ville * (0.07 + 0.04 * Math.sin(t * 2.3) * Math.sin(t * 5.1)), 380 + 90 * Math.sin(t * 3.7))
  if (t > route.klaxon) { // au loin, quelqu'un klaxonne
    route.klaxon = t + 8 + Math.random() * 14; const f = 340 + Math.random() * 160, volume = 0.012 + ville * 0.02
    for (let k = 0; k < 1 + Math.floor(Math.random() * 2); k++) { bip(f, 0.22, { type: 'sawtooth', volume, debut: k * 0.32 }); bip(f * 1.26, 0.22, { type: 'sawtooth', volume, debut: k * 0.32 }) }
  }
}
/** Portière qui claque. */
export const portiere = () => { bip(95, 0.16, { type: 'triangle', volume: 0.4, glisse: 45 }); bip(1500, 0.03, { volume: 0.04 }) }

/* ---------- Voix : synthèse vocale du navigateur, en français, avec sous-titre ---------- */
const FEMININES = /am[ée]lie|audrey|aur[ée]lie|marie|virginie|flo|sandy|shelley|grandma|hortense|julie|denise|caroline|google/i, MASCULINES = /thomas|jacques|eddy|reed|rocko|grandpa|paul|henri|nicolas|claude|daniel/i
let file = [], enCours = null
function choisirVoix(femme, rang) {
  const fr = (globalThis.speechSynthesis?.getVoices() ?? []).filter((v) => v.lang.startsWith('fr')), bonnes = fr.filter((v) => (femme ? FEMININES : MASCULINES).test(v.name))
  return bonnes.length ? bonnes[rang % bonnes.length] : fr[0]
}
/** `qui` : { nom, femme, rang (voix différente par personne), perso (sa bouche bouge) }. `presse` : coupe la parole aux autres. */
export function dire(qui, texte, { presse = false } = {}) {
  if (presse) taire(); else if (file.length > 2) return // trop de monde parle : on laisse passer
  file.push({ qui, texte }); if (!enCours) suivante()
}
export function taire() { file = []; const e = enCours; enCours = null; if (e) { clearTimeout(e.fin); if (e.qui.perso) e.qui.perso.parle = false } globalThis.speechSynthesis?.cancel(); sousTitre('') }
const sousTitre = (t) => { const el = document.querySelector('#dialogue'); if (el) { el.textContent = t; el.hidden = !t } }
function suivante() {
  const e = (enCours = file.shift() ?? null); if (!e) return sousTitre('')
  const { qui, texte } = e, duree = 900 + texte.length * 68, finir = () => { if (enCours !== e) return; clearTimeout(e.fin); if (qui.perso) qui.perso.parle = false; suivante() }
  sousTitre(`${qui.nom} : ${texte}`); if (qui.perso) qui.perso.parle = true
  const voix = son.actif && choisirVoix(qui.femme, qui.rang ?? 0)
  e.fin = setTimeout(finir, voix ? duree * 2 : duree) // sans voix, ou si le navigateur oublie de dire qu'il a fini
  if (!voix) return
  const u = (e.u = new SpeechSynthesisUtterance(texte)) // gardé dans `e` : sinon Chrome peut l'oublier avant la fin
  u.voice = voix; u.lang = voix.lang; u.rate = 1.08; u.pitch = qui.femme && !FEMININES.test(voix.name) ? 1.5 : !qui.femme && !MASCULINES.test(voix.name) ? 0.7 : 0.92 + ((qui.rang ?? 0) % 3) * 0.08
  u.onend = u.onerror = finir; speechSynthesis.speak(u)
}

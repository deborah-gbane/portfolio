/**
 * Sons du jeu, fabriqués en direct avec Web Audio (aucun fichier à télécharger).
 * Le navigateur n'autorise le son qu'après un clic : demarrerSon() est appelé au clic sur « Jouer ».
 */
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

/** Voix du moniteur (synthèse vocale du navigateur, en français). Coupée avec le son. Une phrase remplace la précédente. */
let derniereVoix = ''
export function dire(texte) {
  if (!son.actif || !('speechSynthesis' in window) || !texte || texte === derniereVoix) return
  derniereVoix = texte
  const propre = texte.replace(/[\p{Extended_Pictographic}\u{FE0F}\u{200D}]/gu, '').replace(/\(.*?\)/g, '').replace(/\s+/g, ' ').trim() // sans émojis ni parenthèses
  if (!propre) return
  speechSynthesis.cancel()
  const u = new SpeechSynthesisUtterance(propre); u.lang = 'fr-FR'; u.rate = 1.08
  speechSynthesis.speak(u)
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

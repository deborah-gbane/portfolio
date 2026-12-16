// Les personnages parlent avec la voix française de l'appareil ; leur bouche suit. Sans voix, la bouche bouge le temps de lire.
export const GENS = {
  kacou: ['Commandant Kacou', 'police économique', 'm', 0.8, 0.98], mariam: ['Mariam Koné', 'sécurité, Banque du Palmier', 'f', 1.05, 1.04], ines: ['Inès Bamba', 'réseau, Lagune Télécom', 'f', 1.22, 1.08],
  serge: ['Serge Yao', 'boutique du Plateau', 'm', 1.15, 1.08], herve: ['Hervé Dago', 'superviseur du Plateau', 'm', 0.95, 1.02], issa: ['Issa Traoré', 'gardien de nuit', 'm', 0.65, 0.92], grace: ['Grâce Amani', 'couturière, cliente de la banque', 'f', 1.15, 0.98], awa: ['Awa Diomandé', 'vendeuse de poisson', 'f', 0.92, 1],
}
const synthese = globalThis.speechSynthesis
const HOMMES = /thomas|jacques|eddy|reed|rocko|grandpa|nicolas|paul|henri|claude|daniel|alain|remy|rémy|male\b/i, FEMMES = /audrey|am[eé]lie|aur[eé]lie|marie|flo|shelley|sandy|grandma|hortense|julie|denise|virginie|eloise|vivienne|google|female/i
const NATURELLES = /premium|enhanced|natural|neural|am[eé]lior|google|thomas|audrey|aur[eé]lie|denise|henri/i
function voixPour(genre) {
  const l = (synthese?.getVoices() ?? []).filter((v) => /^fr/i.test(v.lang)), bon = genre === 'm' ? HOMMES : FEMMES, pas = genre === 'm' ? FEMMES : HOMMES
  const note = (v) => (bon.test(v.name) ? 4 : pas.test(v.name) ? -4 : 0) + (NATURELLES.test(v.name) ? 2 : 0) + (/FR/.test(v.lang) ? 1 : 0)
  return l.sort((a, b) => note(b) - note(a))[0]
}
// iPhone : la voix ne marche ensuite que si elle a démarré une première fois pendant un vrai toucher
addEventListener('click', () => { if (son && synthese && !synthese.speaking) { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; synthese.speak(u) } }, { once: true, capture: true })
synthese?.getVoices() // certains navigateurs ne les chargent qu'à la première demande
let son = localStorage.getItem('affaire-voix') !== 'non', tour = 0, bouche = null
export const sonActif = () => son
export function reglerSon(v) { son = v; localStorage.setItem('affaire-voix', v ? 'oui' : 'non'); if (!v) taire() }
// bouche : un portrait (planche de 4 images) ou, en 3D, une fonction qui ouvre la mâchoire
const image = (n) => { if (typeof bouche === 'function') bouche(n); else if (bouche) bouche.style.backgroundPositionX = `${n * 100 / 3}%` }
export function taire() { tour++; synthese?.cancel(); image(0) }
setInterval(() => { if (!bouche?.dataset || bouche.dataset.parle) return; image(3); setTimeout(() => bouche?.dataset && !bouche.dataset.parle && image(0), 130) }, 3700)

/** Résout à la fin du texte. */
export async function parler(element, qui, texte) {
  taire(); const moi = tour, [, , genre, pitch, rate] = GENS[qui]
  bouche = element; if (element.dataset) { element.style.backgroundImage = `url(img/${qui}.webp)`; element.dataset.parle = 1 }
  const bat = setInterval(() => { if (moi !== tour || element.isConnected === false) return clearInterval(bat); image([1, 2, 1, 0, 2, 1][Math.floor(Math.random() * 6)]) }, 105)
  const attendre = (ms) => new Promise((r) => setTimeout(r, ms))
  for (const phrase of texte.match(/[^.!?…]+[.!?…]*[ »]*/g) ?? [texte]) {
    if (moi !== tour) break
    const v = son && voixPour(genre)
    if (!v) { await attendre(phrase.length * 48); continue }
    await new Promise((fin) => {
      const u = new SpeechSynthesisUtterance(phrase.replace(/LT-(\d+)/g, 'L T $1').replace(/\bSIM\b/g, 'sim')); Object.assign(u, { voice: v, lang: v.lang, pitch, rate }); globalThis.__phrase = u // gardée : sinon Chrome peut l'oublier et ne jamais dire « fini »
      u.onend = u.onerror = fin; setTimeout(fin, 2500 + phrase.length * 130); synthese.speak(u)
    })
  }
  clearInterval(bat); if (moi === tour) { if (element.dataset) delete element.dataset.parle; image(0) }
}

/** Petits sons de l'enquête, fabriqués sur place : 'pose' (épingle), 'ote', 'faux', 'juste'. */
let audio = null
export function jouerSon(nom) {
  if (!son) return
  try {
    audio ??= new AudioContext(); if (audio.state !== 'running') audio.resume().catch(() => {})
    for (const [f, quand, duree, force, forme] of { pose: [[720, 0, 0.05, 0.12, 'square'], [190, 0.012, 0.09, 0.25, 'sine']], ote: [[300, 0, 0.07, 0.12, 'sine']], faux: [[170, 0, 0.16, 0.22, 'triangle'], [128, 0.13, 0.26, 0.22, 'triangle']], juste: [[523, 0, 0.3, 0.14, 'triangle'], [659, 0.1, 0.3, 0.14, 'triangle'], [784, 0.2, 0.6, 0.16, 'triangle']] }[nom]) {
      const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + quand; o.type = forme; o.frequency.value = f; g.gain.setValueAtTime(force, t); g.gain.exponentialRampToValueAtTime(0.0001, t + duree); o.connect(g).connect(audio.destination); o.start(t); o.stop(t + duree)
    }
  } catch { /* pas de son : le jeu continue */ }
}

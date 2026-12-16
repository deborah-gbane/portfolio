// Toutes les données de l'enquête : inventées, mais toujours les mêmes (graine fixe).
// Le test (test.mjs) vérifie que chaque étape n'a qu'une seule solution.
let graine = 20260301
const hasard = () => { graine = (graine + 0x6d2b79f5) | 0; let t = Math.imul(graine ^ (graine >>> 15), 1 | graine); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
const entre = (a, b) => Math.floor(a + hasard() * (b - a + 1))
const choix = (l) => l[entre(0, l.length - 1)]
const h = (heures, min = 0) => heures * 60 + min

export const JOURS = Array.from({ length: 14 }, (_, k) => k + 1) // du 1er au 14 mars 2026
export const NUITS_VOL = [3, 5, 8, 11, 13]
export const heure = (m) => `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`
export const jour = (d) => `${['sam.', 'dim.', 'lun.', 'mar.', 'mer.', 'jeu.', 'ven.'][d % 7]} ${d} mars`
export const argent = (n) => n.toLocaleString('fr-FR').replace(/\s/g, ' ') + ' F'

/* ---------- Banque : clients et opérations ---------- */
// [nom, métier, montant habituel, heures habituelles, opérations par quinzaine]
const PROFILS = [
  ['Grâce Amani', 'couturière', 22000, [9, 18], 15], ['Joël Assi', 'professeur', 30000, [12, 20], 14], ['Fatou Diabaté', 'pharmacienne', 48000, [10, 20], 16],
  ['Marcel Gnagne', 'retraité', 18000, [8, 12], 12], ['Nadège Loba', 'comptable', 35000, [12, 21], 15],
  ['Adjoua Brou', 'grossiste au marché de nuit', 640000, [1, 4], 9], ['Imprimerie Zokou', 'entreprise', 420000, [9, 16], 14], ['Moussa Keita', 'chauffeur de taxi', 9000, [0, 5], 16],
  ['Clarisse Tano', 'infirmière de nuit', 14000, [1, 6], 14], ['Boulangerie Sika', 'boulangerie', 85000, [3, 7], 14], ['Yves Ahoua', 'ingénieur', 55000, [11, 21], 14],
  ['Salimata Koné', 'coiffeuse', 16000, [9, 19], 16], ['Éric N’Dri', 'électricien', 25000, [8, 19], 15], ['Garage Béni', 'garage', 130000, [8, 18], 14],
  ['Rosine Aka', 'étudiante', 6000, [10, 23], 18], ['Ibrahim Sylla', 'tailleur', 20000, [9, 20], 14], ['Pâtisserie Lila', 'pâtisserie', 60000, [7, 17], 14],
  ['Denis Kacou', 'pêcheur', 28000, [5, 11], 13], ['Awa Fofana', 'restauratrice', 70000, [10, 22], 16], ['Luc Yapi', 'mécanicien', 45000, [13, 22], 11],
]
const tel = () => `09 ${[0, 0, 0, 0].map(() => String(entre(10, 99))).join(' ')}` // 09 : préfixe non attribué, aucun vrai numéro
export const CLIENTS = PROFILS.map(([nom, metier, habitude, heures, n], id) => ({ id, nom, metier, habitude, heures, n, tel: tel() }))
const VICTIMES = [0, 1, 2, 3, 4], VOLS = [[0, h(3, 12), 485000], [2, h(2, 47), 920000], [3, h(3, 38), 610000], [1, h(3, 5), 540000], [4, h(2, 58), 775000]]

export const OPERATIONS = []
for (const c of CLIENTS) for (let k = 0; k < c.n; k++) {
  const type = c.habitude > 300000 || hasard() < 0.35 ? 'Virement vers Lagune Money' : choix(['Paiement', 'Retrait', 'Paiement'])
  OPERATIONS.push({ d: entre(1, 14), m: h(entre(c.heures[0], c.heures[1] - 1), entre(0, 59)), client: c.id, type, montant: Math.round(c.habitude * (0.5 + hasard() * 1.1) / 500) * 500 })
}
// Grosses sommes tout à fait normales, de jour : salaires, loyer, achat
OPERATIONS.push({ d: 2, m: h(10, 4), client: 6, type: 'Paiement', montant: 1850000 }, { d: 5, m: h(14, 22), client: 10, type: 'Paiement', montant: 900000 }, { d: 9, m: h(11, 41), client: 13, type: 'Paiement', montant: 1120000 }, { d: 6, m: h(16, 8), client: 2, type: 'Paiement', montant: 350000 })
VOLS.forEach(([client, m, montant], k) => OPERATIONS.push({ d: NUITS_VOL[k], m, client, type: 'Virement vers Lagune Money', montant, vol: true }))
OPERATIONS.sort((a, b) => a.d - b.d || a.m - b.m).forEach((o, k) => { o.id = 'B' + String(1001 + k) })
export const TOTAL_VOLE = VOLS.reduce((s, v) => s + v[2], 0)

/* ---------- Télécom : changements de carte SIM ---------- */
const BOUTIQUES = { 'Plateau': ['LT-07', 'LT-11', 'LT-14'], 'Marché central': ['LT-21', 'LT-22', 'LT-25'], 'Gare Nord': ['LT-31', 'LT-34'] }
const MOTIFS = ['carte perdue', 'téléphone volé', 'carte abîmée', 'passage à la 4G']
const brut = (t) => '+225' + t.replaceAll(' ', '') // l'opérateur n'écrit pas les numéros comme la banque
export const SIM = []
const sim = (d, m, numero, motif, boutique, code, plus) => SIM.push({ d: d % 7 === 1 ? d + 1 : d, m, // boutiques fermées le dimanche
   numero, motif, boutique, code, ...plus })
for (let k = 0; k < 58; k++) { const b = choix(Object.keys(BOUTIQUES)); sim(entre(1, 14), h(entre(8, 17), entre(0, 55)), brut(tel()), choix(MOTIFS), b, choix(BOUTIQUES[b])) }
const SOIRS = [[0, h(19, 24)], [2, h(19, 41)], [3, h(19, 18)], [1, h(20, 2)], [4, h(19, 33)]]
SOIRS.forEach(([c, m], k) => {
  sim(NUITS_VOL[k] - 1, m, brut(CLIENTS[c].tel), 'carte perdue', 'Plateau', 'LT-07', { vol: true })
  const b = choix(['Marché central', 'Gare Nord']); sim(NUITS_VOL[k], h(9 + k % 3, entre(5, 50)), brut(CLIENTS[c].tel), 'plus de réseau', b, choix(BOUTIQUES[b])) // la victime récupère sa ligne le matin
})
sim(2, h(10, 12), brut(CLIENTS[3].tel), 'passage à la 4G', 'Gare Nord', 'LT-31'); sim(2, h(15, 36), brut(CLIENTS[4].tel), 'carte abîmée', 'Marché central', 'LT-22')
for (const [c, d] of [[5, 6], [10, 4], [14, 9], [18, 12]]) sim(d, h(entre(9, 16), entre(0, 55)), brut(CLIENTS[c].tel), choix(MOTIFS), 'Plateau', choix(['LT-11', 'LT-14']))
SIM.sort((a, b) => a.d - b.d || a.m - b.m).forEach((s, k) => { s.id = 'T' + String(301 + k) })
export const CHANGEMENTS = SIM.filter((s) => s.vol)

/** Rapproche un numéro de l'opérateur d'un client de la banque, selon le nettoyage choisi. */
export function rapprocher(numero, { espaces, indicatif }) {
  const a = indicatif ? numero.replace(/^\+225/, '') : numero
  return CLIENTS.find((c) => (espaces ? c.tel.replaceAll(' ', '') : c.tel) === a)
}

/* ---------- Boutique du Plateau : entrées et sorties (badges) ---------- */
export const EQUIPE = [
  { id: 'serge', nom: 'Serge Yao', role: 'agent, code LT-07' }, { id: 'aminata', nom: 'Aminata Cissé', role: 'agente, code LT-11' }, { id: 'paul', nom: 'Paul Kouadio', role: 'agent, code LT-14' },
  { id: 'herve', nom: 'Hervé Dago', role: 'superviseur' }, { id: 'rokia', nom: 'Rokia Sanogo', role: 'entretien' }, { id: 'issa', nom: 'Issa Traoré', role: 'gardien de nuit' },
]
const SOIRS_VOL = NUITS_VOL.map((d) => d - 1)
export const BADGES = []
for (const d of JOURS) {
  const dimanche = d % 7 === 1, entree = (id, a, b) => BADGES.push({ d, id, a, b })
  if (!dimanche) {
    for (const id of ['serge', 'aminata', 'paul']) if (!(id === 'paul' && d % 5 === 0) && !(id === 'aminata' && d === 9)) entree(id, h(7, entre(40, 58)), h(17, entre(31, 56)))
    entree('herve', h(8, entre(5, 40)), SOIRS_VOL.includes(d) ? h(20, entre(12, 40)) : d === 6 ? h(19, 50) : h(18, entre(2, 25)))
    entree('rokia', h(17, entre(35, 50)), [2, 10].includes(d) ? h(20, entre(5, 20)) : h(19, entre(0, 10)))
  }
  entree('issa', h(18, entre(0, 20)), h(24))
}
export const PRESENTS = EQUIPE.filter((p) => CHANGEMENTS.every((c) => BADGES.some((b) => b.id === p.id && b.d === c.d && b.a <= c.m && b.b >= c.m))).map((p) => p.id)

/* ---------- Antennes : qui est là, la nuit, entre 2 h 30 et 4 h ? ---------- */
export const PREPAYE = '09 47 12 86 30'
export const ANTENNES = { A03: 'Gare Nord', A07: 'Marché central', A12: 'Port' }
export const SIGNAUX = []
const signal = (d, a, numero, m = h(2, 30) + entre(0, 88)) => SIGNAUX.push({ d, m, antenne: a, numero })
const DOCKER = tel(), BOULANGER = tel(), AMBULANCE = tel()
for (const d of JOURS) {
  signal(d, 'A12', DOCKER); if (d !== 6) signal(d, 'A12', BOULANGER); if (d % 2 || d === 8) signal(d, d % 3 ? 'A12' : 'A07', AMBULANCE)
}
NUITS_VOL.forEach((d, k) => signal(d, 'A12', PREPAYE, VOLS[k][1] - 4))
for (let k = 0; k < 34; k++) { const n = tel(), a = choix(Object.keys(ANTENNES)); for (const d of JOURS) if (hasard() < 0.25) signal(d, a, n) }
SIGNAUX.sort((a, b) => a.d - b.d || a.m - b.m).forEach((s, k) => { s.id = 'A' + String(501 + k) })
/** Compte, pour chaque numéro, le nombre de nuits différentes où il est vu. */
export function compter(antenne, nuits) {
  const vus = new Map()
  for (const s of SIGNAUX) if ((!antenne || s.antenne === antenne) && nuits.includes(s.d)) vus.set(s.numero, (vus.get(s.numero) ?? new Set()).add(s.d))
  return [...vus].map(([numero, d]) => ({ numero, n: d.size })).sort((a, b) => b.n - a.n || a.numero.localeCompare(b.numero))
}
export const NUITS_CALMES = JOURS.filter((d) => !NUITS_VOL.includes(d))

/* ---------- Trajets : le téléphone prépayé et les suspects, quartier par quartier ---------- */
export const QUARTIERS = ['Gare Nord', 'Marché', 'Plateau', 'Lagune', 'Port']
// [heure de début, quartier] : on y reste jusqu'au suivant
export const TRAJETS = {
  2: { serge: [[6, 0], [8, 2], [18, 0]], herve: [[6, 3], [8, 2], [21, 4]], issa: [[6, 2], [7, 4], [18, 2]] },
  6: { serge: [[6, 0], [8, 2], [12, 1], [14, 2], [18, 0]], herve: [[6, 3], [8, 2], [13, 3], [15, 2], [20, 3]], issa: [[6, 2], [7, 4], [18, 2]] },
  8: { serge: [[6, 0], [13, 1], [17, 0]], herve: [[6, 4], [10, 3], [16, 1], [19, 3]], issa: [[6, 2], [7, 4], [18, 2]] },
  12: { serge: [[6, 0], [8, 2], [18, 1], [21, 0]], herve: [[6, 3], [8, 2], [12, 1], [14, 2], [21, 4]], issa: [[6, 2], [7, 4], [18, 2]] },
}
export const TRACES = { 2: [9, 16, 19, 22], 6: [10, 14, 17, 21], 8: [7, 12, 17, 20], 12: [9, 13, 19, 23] } // heures où le prépayé s'allume
export const ou = (d, id, hh) => TRAJETS[d][id].filter(([a]) => a <= hh).at(-1)[1]

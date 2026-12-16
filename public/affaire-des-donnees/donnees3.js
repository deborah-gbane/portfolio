// Données inventées de la formation et des deux affaires avancées (banque : l'argent qui tourne ; télécom : le quartier sans réseau).
import { outils } from './donnees2.js'

/* ---------- Formation : les ventes d'un jour de marché ---------- */
export const VENTES = [[8, 'Awa', 'Poisson fumé', 4000], [9, 'Salimata', 'Tomates', 1500], [10, 'Awa', 'Poisson frais', 3500], [11, 'Rokia', 'Pagne de fête', 90000], [11, 'Salimata', 'Bananes', 2000], [14, 'Awa', 'Poisson frais', 5000], [15, 'Salimata', 'Oignons', 2500], [16, 'Awa', 'Crevettes', 6000], [17, 'Salimata', 'Tomates', 3000]].map(([h, qui, produit, montant], id) => ({ id, h, qui, produit, montant }))
export const moyenne = (l) => Math.round(l.reduce((x, y) => x + y, 0) / l.length), milieu = (l) => [...l].sort((a, b) => a - b)[l.length >> 1]

/* ---------- Affaire 4, étape 1 : le fichier sale ---------- */
const L = (ref, d, client, montant, sale, pourquoi) => ({ ref, d, client, montant, sale, pourquoi })
export const VIREMENTS_SALES = [
  L('V-101', '2 mars', 'Kora Transport', 1200000), L('V-102', '2 mars', 'Atelier Bleu', 450000), L('V-103', '3 mars', 'Pharmacie Étoile', 380000), L('V-103', '3 mars', 'Pharmacie Étoile', 380000, 'doublon'),
  L('V-104', '4 mars', 'Boulangerie Sika', 150000), L('V-105', '4 mars', 'Boulangerie Sika', 150000), L('V-106', '5 mars', 'Garage Nima', 720000), L('V-107', '6 mars', 'Ciment Sud', 2400000),
  L('V-108', '37 mars', 'Librairie Océan', 95000, 'date'), L('V-109', '9 mars', 'Librairie Océan', 95000), L('V-110', '10 mars', 'Hôtel Lagune', 860000000, 'zéros'), L('V-111', '10 mars', 'Hôtel Lagune', 860000),
  L('V-112', '11 mars', 'Kora Transport', 1100000), L('V-113', '12 mars', '', 300000, 'vide'), L('V-114', '12 mars', 'Pressing Net', 300000), L('V-115', '13 mars', 'Garage Nima', 640000), L('V-115', '13 mars', 'Garage Nima', 640000, 'doublon'),
].map((v, id) => ({ ...v, id }))
export const total = (l) => l.reduce((x, v) => x + v.montant, 0)
export const OFFICIEL = total(VIREMENTS_SALES.filter((v) => !v.sale)), SALES = VIREMENTS_SALES.filter((v) => v.sale).length

/* ---------- Étape 2 : suivre l'argent. x et y en % du dessin ---------- */
export const COMPTES = { sable: ['Sable d’Or', 50, 12], kora: ['Kora Transport', 84, 30], lobe: ['Mme Lobé', 80, 72], bleu: ['Atelier Bleu', 34, 62], nima: ['Garage Nima', 13, 30], ciment: ['Ciment Sud', 14, 80], pharma: ['Pharmacie Étoile', 54, 42], livreur: ['Livreur Express', 60, 90], sika: ['Boulangerie Sika', 36, 90], hotel: ['Hôtel Lagune', 90, 92] }
// de, vers, jour de mars, montant
export const FLUX = [['sable', 'kora', 3, 9600000], ['kora', 'lobe', 5, 9300000], ['lobe', 'bleu', 6, 9000000], ['bleu', 'sable', 9, 8700000],
  ['sable', 'nima', 12, 2400000], ['nima', 'ciment', 4, 3100000], ['ciment', 'sable', 2, 2800000], ['kora', 'nima', 10, 1500000], ['lobe', 'hotel', 14, 1200000], ['hotel', 'bleu', 16, 1600000],
  ['pharma', 'livreur', 3, 140000], ['livreur', 'sika', 4, 90000], ['sika', 'pharma', 7, 120000], ['pharma', 'kora', 8, 350000], ['bleu', 'pharma', 11, 410000], ['ciment', 'sika', 13, 260000], ['hotel', 'livreur', 5, 180000], ['sika', 'bleu', 6, 75000], ['lobe', 'pharma', 9, 220000]]
export const BOUCLE = ['sable', 'kora', 'lobe', 'bleu']
export const virement = (a, b) => FLUX.find(([x, y]) => x === a && y === b)
/** Une boucle est suspecte si l'argent avance dans le temps (en partant du premier virement) et garde presque toute sa valeur. */
export function jugerBoucle(l) {
  const f = l.map((a, k) => virement(a, l[(k + 1) % l.length])); if (f.some((x) => !x)) return 'ouverte'
  const k0 = f.reduce((m, x, k) => (x[2] < f[m][2] ? k : m), 0), g = [...f.slice(k0), ...f.slice(0, k0)]
  if (g.some((x) => x[3] < 1000000)) return 'petite'
  if (g.some((x, k) => k && x[2] < g[k - 1][2])) return 'temps'
  return g.at(-1)[3] / g[0][3] > 0.8 ? 'juste' : 'temps'
}

/* ---------- Étape 3 : les dépôts juste sous la limite ---------- */
export const LIMITE = 1000000, AGENCES_DEPOT = ['Plateau', 'Marché', 'Gare Nord', 'Lagune', 'Port']
export const DEPOTS = AGENCES_DEPOT.flatMap((agence, k) => {
  const { h, entre } = outils(8100 + k), l = Array.from({ length: 150 }, () => Math.min(1990000, Math.round((60000 + (h() + h() + h()) / 3 * 1250000 * (0.75 + k * 0.06)) / 5000) * 5000))
  if (agence === 'Marché') for (let i = 0; i < 34; i++) l.push(500000) // frais de scolarité : un pic, mais normal
  if (agence === 'Lagune') for (let i = 0; i < 38; i++) l.push(entre(190, 199) * 5000)
  return l.map((montant) => ({ agence, montant }))
})
export const FAUTIVE = 'Lagune'
/** Compte les dépôts par tranche de `pas` francs. */
export function tranches(agence, pas) { const t = Array.from({ length: 2000000 / pas }, (_, k) => ({ de: k * pas, a: (k + 1) * pas, n: 0 })); for (const d of DEPOTS) if (d.agence === agence) t[Math.floor(d.montant / pas)].n++; return t }

/* ---------- Affaire 5, étape 1 : quatre semaines de trafic ---------- */
export const ANTENNES5 = { A21: 'Gare Nord', A22: 'Marché', A23: 'Plateau', A24: 'Lagune', A25: 'Port' }, FETE = 10, PANNE = { antenne: 'A25', jour: 18 } // 1er mars = dimanche
export const TRAFIC = Object.fromEntries(Object.keys(ANTENNES5).map((a, k) => { const { h } = outils(900 + k), base = 620 + k * 90; return [a, Array.from({ length: 28 }, (_, i) => { const j = i + 1, dim = i % 7 === 0, sam = i % 7 === 6; return Math.round(base * (dim ? 0.48 : sam ? 0.8 : 1) * (j === FETE ? 0.55 : 1) * (a === PANNE.antenne && j >= PANNE.jour ? 0.42 : 1) * (0.95 + h() * 0.1)) })] }))
export const jourSemaine = (j) => ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'][(j - 1) % 7]

/* ---------- Étape 2 : vrai lien, ou hasard ? 60 jours ---------- */
export const CAUSES = { pluie: ['Pluie', 'mm'], parapluies: ['Parapluies vendus', ''], chaleur: ['Température', '°C'], matchs: ['Spectateurs au stade', ''] }
export const JOURNEES = (() => { const { h, entre } = outils(5367); return Array.from({ length: 60 }, (_, k) => { const pluie = k % 5 < 2 ? 0 : entre(4, 60), parapluies = Math.round((pluie ? 14 + pluie * 1.5 : 4) + h() * 34); return { pluie, parapluies, chaleur: Math.round(260 + h() * 80) / 10, matchs: entre(2, 40) * 100, coupures: Math.round(2 + pluie * 0.62 + (h() + h()) * 13) } }) })()
export function lien(l, x, y = 'coupures') { const n = l.length, mx = l.reduce((s, d) => s + d[x], 0) / n, my = l.reduce((s, d) => s + d[y], 0) / n; let a = 0, b = 0, c = 0; for (const d of l) { a += (d[x] - mx) * (d[y] - my); b += (d[x] - mx) ** 2; c += (d[y] - my) ** 2 } return b && c ? a / Math.sqrt(b * c) : 0 }
export const SECS = JOURNEES.filter((d) => d.pluie === 0)

/* ---------- Étape 3 : trois antennes pour soixante maisons. Carte de 100 sur 64 ---------- */
export const MAISONS = (() => { const { h } = outils(3003), l = []; for (const [cx, cy, n, e] of [[20, 18, 20, 9], [76, 20, 18, 8.5], [56, 50, 16, 8]]) for (let k = 0; k < n; k++) { const a = h() * 6.283, r = Math.sqrt(h()) * e; l.push([cx + Math.cos(a) * r * 1.2, cy + Math.sin(a) * r]) } return [...l, [8, 56], [94, 55], [47, 8], [28, 45], [93, 5], [44, 30]] })()
export const RAYON = 14, BUT = 80
export const couvertes = (antennes) => MAISONS.filter(([x, y]) => antennes.some((a) => a && Math.hypot(a[0] - x, a[1] - y) <= RAYON))

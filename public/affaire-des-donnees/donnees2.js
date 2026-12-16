// Données inventées des affaires 2 (prêts) et 3 (télécom). Toujours les mêmes à chaque partie.
const generateur = (g) => () => (g = (g * 16807) % 2147483647) / 2147483647
export const outils = (graine) => { const h = generateur(graine), entre = (a, b) => a + Math.floor(h() * (b - a + 1)), choix = (l) => l[Math.floor(h() * l.length)]; return { h, entre, choix, numero: () => `09 ${[0, 0, 0, 0].map(() => entre(10, 99)).join(' ')}` } }

/* ---------- Affaire 2, étape 1 : huit demandes de prêt ---------- */
const mois = (montant, duree) => Math.round(montant * 1.08 / duree / 1000) * 1000
export const DEMANDES = [
  ['Kader Ouattara', 'fonctionnaire', 450, 450, 40, 1200, 24, '2 prêts, tous remboursés', true, ''],
  ['Estelle Kouadio', 'cadre dans une grande société', 1400, 1380, 410, 3000, 24, '3 prêts, tous remboursés', false, 'Estelle gagne très bien sa vie, mais elle rembourse déjà 410 000 F par mois. Avec ce prêt, plus du tiers de son revenu y passe.'],
  ['Grâce Amani', 'couturière', 180, 210, 0, 600, 12, 'premier prêt', true, ''],
  ['Moussa Cissé', 'import-export', 900, 240, 0, 2000, 24, 'premier prêt', false, 'Moussa déclare 900 000 F par mois, mais son compte n’en reçoit que 240 000. On juge sur ce qui arrive vraiment, pas sur ce qui est écrit.'],
  ['Awa Diomandé', 'vendeuse de poisson', 150, 165, 15, 300, 12, '4 petits prêts, tous remboursés', true, ''],
  ['Franck N’Guessan', 'chauffeur', 300, 290, 60, 1500, 18, '1 prêt remboursé', false, 'Franck paie déjà une moto. Avec ce prêt, la moitié de son argent partirait en remboursements. On ne l’aide pas, on le noie.'],
  ['Béatrice Aka', 'infirmière', 320, 320, 30, 900, 18, '2 prêts, dont 1 jamais fini de payer', false, 'Les chiffres de Béatrice sont bons, mais relis son historique : un prêt n’a jamais été fini de payer.'],
  ['Yao Kouamé', 'planteur', 260, 255, 0, 800, 12, '1 prêt remboursé, avec 5 jours de retard', true, ''],
].map(([nom, metier, declare, recu, encours, montant, duree, passe, bon, pourquoi]) => ({ nom, metier, declare: declare * 1000, recu: recu * 1000, encours: encours * 1000, montant: montant * 1000, duree, mensualite: mois(montant * 1000, duree), passe, bon, pourquoi: pourquoi || `${nom} peut rembourser sans se priver : moins d’un tiers de son argent, et un passé correct. Tu refuses un bon client.` }))
/** Part du revenu qui partirait en remboursements, en %. */
export const part = (d, { dettes, recu }) => Math.round((d.mensualite + (dettes ? d.encours : 0)) / (recu ? d.recu : d.declare) * 100)

/* ---------- Étape 2 : 200 anciens prêts, puis 100 nouveaux ---------- */
const prets = (n, graine) => { const { h, entre } = outils(graine); return Array.from({ length: n }, () => { const taux = entre(6, 64), retards = Math.min(5, Math.floor(h() * h() * 7)), risque = 0.02 + (taux > 34 ? 0.16 + (taux - 34) * 0.008 : 0) + (retards > 1 ? 0.14 + retards * 0.04 : retards * 0.02); return { taux, retards, jeu: h(), rembourse: h() > risque } }) }
export const ANCIENS = prets(200, 4286), NOUVEAUX = prets(100, 977)
export const GAIN = 60000, PERTE = 300000
export function bilan(l, tauxMax, retardsMax) {
  const r = { oui: 0, perdus: 0, rates: 0 }; for (const p of l) if (p.taux <= tauxMax && p.retards <= retardsMax) p.rembourse ? r.oui++ : r.perdus++; else if (p.rembourse) r.rates++
  return { ...r, gain: r.oui * GAIN - r.perdus * PERTE }
}
export const OBJECTIF = 1800000

/* ---------- Étape 3 : 240 réponses de la machine ---------- */
const { h, entre, choix, numero } = outils(60638)
const AGENCES = { Plateau: 'Agence 11', Marché: 'Agence 24', 'Gare Nord': 'Agence 35', Lagune: 'Agence 42', Port: 'Agence 58' }, QUARTIERS = Object.keys(AGENCES)
export const REPONSES = Array.from({ length: 240 }, (_, k) => {
  const quartier = QUARTIERS[k % 5], metier = choix(['Salarié', 'Commerçant', 'Artisan', 'Planteur']), age = choix(['18 à 29 ans', '30 à 49 ans', '50 ans et plus']), genre = ['Femme', 'Homme'][(k >> 1) % 2]
  const taux = metier === 'Artisan' ? entre(18, 52) : metier === 'Salarié' ? entre(8, 36) : entre(12, 42), retards = h() < (age === '18 à 29 ans' ? 0.36 : 0.12) ? entre(1, 3) : 0, solide = taux <= 33 && !retards
  return { quartier, agence: AGENCES[quartier], metier, age, genre, taux, retards, solide, accepte: solide && !(quartier === 'Port' && h() < 0.8) && h() > 0.05 }
})
export const COLONNES = { metier: 'Métier', age: 'Âge', genre: 'Femme ou homme', quartier: 'Quartier', agence: 'Agence du compte' }, INJUSTES = ['quartier', 'agence']
/** Part de « oui » pour chaque valeur d'une colonne. */
export function acceptation(colonne, solides) {
  const g = new Map(); for (const r of REPONSES) if (!solides || r.solide) { const x = g.get(r[colonne]) ?? g.set(r[colonne], { nom: r[colonne], n: 0, oui: 0 }).get(r[colonne]); x.n++; if (r.accepte) x.oui++ }
  return [...g.values()].map((x) => ({ ...x, pct: Math.round(x.oui / x.n * 100) })).sort((a, b) => b.pct - a.pct)
}

/* ---------- Affaire 3, étape 1 : une soirée d'appels ---------- */
export const APPELS = [], PIEGES = [numero(), numero(), numero()]
const appel = (de, vers, duree) => APPELS.push({ m: entre(18 * 60, 22 * 60 - 1), de, vers, duree }), gens = Array.from({ length: 90 }, numero)
export const CENTRE = numero(), LIVREUR = numero(), INQUIET = numero()
PIEGES.forEach((p, k) => { const debut = k * 27; for (let i = 0; i < 31 + k * 3; i++) appel(p, gens[(debut + i) % 90], entre(1, 2)) })
for (let i = 0; i < 38; i++) appel(CENTRE, gens[(i * 2 + 5) % 90], entre(70, 260))
for (let i = 0; i < 29; i++) appel(LIVREUR, gens[(i % 17) * 3], entre(14, 48))
const proche = numero(); for (let i = 0; i < 24; i++) appel(INQUIET, proche, entre(1, 3))
for (let i = 0; i < 170; i++) appel(choix(gens), choix(gens), h() < 0.12 ? entre(2, 8) : entre(25, 620))
APPELS.sort((a, b) => a.m - b.m)
/** Regroupe les appels par numéro : qui appelle (« de ») ou qui est appelé (« vers »). */
export function regrouper(cle) {
  const autre = cle === 'de' ? 'vers' : 'de', g = new Map(); for (const a of APPELS) (g.get(a[cle]) ?? g.set(a[cle], []).get(a[cle])).push(a)
  return [...g].map(([num, l]) => { const d = l.map((a) => a.duree).sort((x, y) => x - y); return { numero: num, n: l.length, gens: new Set(l.map((a) => a[autre])).size, duree: d[d.length >> 1] } }).sort((a, b) => b.n - a.n)
}

/* ---------- Étape 2 : qui va partir ? 40 abonnés, 6 mois de recharges ---------- */
const PRENOMS = 'Abel Nadège Koffi Salimata Didier Ramatou Cyrille Mireille Bakary Solange Parfait Aminata Éric Viviane Lassina Odile Germain Fanta Roland Clarisse Issouf Pélagie Martial Korotoumou Blaise Hortense Drissa Sandrine Arsène Maïmouna Landry Edwige Souleymane Prisca Anselme Djeneba Wilfried Nathalie Zoumana Carine'.split(' ')
const NOMS = 'Tanoh Coulibaly Gnagne Bamba Zadi Sylla Ehui Kassi Fofana Assi'.split(' ')
const arrondi = (x) => Math.max(200, Math.round(x / 100) * 100)
export const ABONNES = PRENOMS.map((p, k) => {
  const type = k % 5 === 2 ? 'part' : ['stable', 'petit', 'creux', 'stable', 'monte', 'plaint', 'stable'][(k * 3 + Math.floor(k / 5)) % 7], base = type === 'petit' ? entre(6, 13) * 100 : type === 'part' ? entre(45, 130) * 100 : entre(30, 120) * 100, f = () => 0.93 + h() * 0.14, creux = entre(1, 4)
  const formes = { stable: () => 1, petit: () => 1, creux: (i) => (i === creux ? 0.22 : 1), monte: (i) => 0.75 + i * 0.1, plaint: (i) => 0.9 + i * 0.04, part: (i) => [1, 1, 0.86, 0.66, 0.46, 0.3][i] }
  return { nom: `${p} ${NOMS[(k * 3 + (k >> 3)) % 10]}`, part: type === 'part', type, mois: Array.from({ length: 6 }, (_, i) => arrondi(base * formes[type](i) * f())), plaintes: type === 'plaint' ? entre(2, 4) : type === 'part' ? entre(0, 2) : entre(0, 1) }
})
export const PARTANTS = ABONNES.filter((a) => a.part).length
export const CALCULS = { total: ['Total des 6 mois', (a) => a.mois.reduce((x, y) => x + y)], dernier: ['Dernier mois', (a) => a.mois[5]], pente: ['Dernier mois comparé au premier', (a) => Math.round(a.mois[5] / a.mois[0] * 100)] }

/* ---------- Étape 3 : le bonus a-t-il servi ? ---------- */
export const CLIENTS_BONUS = []
for (const [anciennete, avec, sans, taux] of [['Plus de 3 ans', 240, 40, 0.9], ['1 à 3 ans', 80, 80, 0.7], ['Moins d’un an', 30, 130, 0.4]]) for (const [bonus, n] of [[true, avec], [false, sans]]) for (let k = 0; k < n; k++) CLIENTS_BONUS.push({ anciennete, bonus, ville: ['Port', 'Plateau', 'Gare Nord'][k % 3], genre: ['Femme', 'Homme'][(k >> 1) % 2], reste: Math.floor((k + 1) * taux + 1e-9) > Math.floor(k * taux + 1e-9) })
export function comparerBonus(colonne) {
  const g = new Map(); for (const c of CLIENTS_BONUS) { const nom = colonne ? c[colonne] : 'Tous les clients', x = g.get(nom) ?? g.set(nom, { nom, avec: [0, 0], sans: [0, 0] }).get(nom), t = x[c.bonus ? 'avec' : 'sans']; t[0]++; if (c.reste) t[1]++ }
  return [...g.values()].map((x) => ({ ...x, pAvec: Math.round(x.avec[1] / x.avec[0] * 100), pSans: Math.round(x.sans[1] / x.sans[0] * 100) }))
}

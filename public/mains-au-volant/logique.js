// Logique du jeu, sans 3D ni webcam : circuit, physique de dérive, gestes.
// Copie fidèle de piste.py, physique.py, gestes.py (règles) et vision.py (commandes). Testée par test.mjs.

/* ---------- Circuit ---------- */
export const DEMI_LARGEUR = 7
const POINTS_CONTROLE = [
  [0, 0], [0, 120], [30, 190], [100, 210], [150, 170], [140, 110], [190, 70],
  [260, 90], [300, 30], [270, -60], [190, -90], [120, -50], [60, -110], [10, -80],
]

/** Les routes au choix. Toujours 14 points : les panneaux, le péage et le pont se placent en part du tour. `paysage` : voir PAYSAGES (main.js) ; null = celui du permis choisi. */
export const CIRCUITS = [
  { id: 'lagune', nom: '🪪 Route du permis', resume: 'Abidjan en voiture ; le paysage change avec le permis', paysage: null, points: POINTS_CONTROLE },
  { id: 'corniche', nom: '🏖️ Corniche de Bassam', resume: 'grandes courbes au bord de la mer', paysage: 'D',
    points: [[0, 0], [-5, 110], [25, 200], [95, 235], [170, 215], [235, 235], [310, 205], [335, 130], [300, 60], [320, -20], [270, -95], [180, -110], [95, -95], [20, -85]] },
  { id: 'montagne', nom: '⛰️ Montagnes de Man', resume: 'virages serrés', paysage: 'C',
    points: [[0, 0], [0, 100], [-30, 180], [20, 245], [90, 215], [105, 140], [160, 100], [225, 135], [290, 105], [280, 25], [215, -15], [200, -90], [120, -125], [30, -90]] },
  { id: 'savane', nom: '🌾 Piste de Korhogo', resume: 'longues lignes droites, cases rondes', paysage: 'A',
    points: [[0, 0], [0, 130], [15, 240], [85, 290], [165, 265], [190, 180], [175, 100], [235, 45], [320, 30], [345, -50], [285, -115], [195, -100], [110, -120], [25, -100]] },
  { id: 'foret', nom: '🌳 Forêt de Taï', resume: 'grands arbres et brume', paysage: 'F',
    points: [[0, 0], [10, 110], [-20, 190], [35, 255], [115, 240], [150, 175], [215, 190], [290, 170], [300, 90], [235, 50], [225, -25], [170, -90], [90, -70], [20, -95]] },
]

/** Courbe fermée (Catmull-Rom) passant par tous les points de contrôle. */
export function echantillonner(controle = POINTS_CONTROLE, parSegment = 40) {
  const n = controle.length
  const pts = []
  for (let i = 0; i < n; i++) {
    const [p0, p1, p2, p3] = [-1, 0, 1, 2].map((k) => controle[(i + k + n) % n])
    for (let s = 0; s < parSegment; s++) {
      const t = s / parSegment
      pts.push([0, 1].map((c) => 0.5 * (2 * p1[c] + (-p0[c] + p2[c]) * t
        + (2 * p0[c] - 5 * p1[c] + 4 * p2[c] - p3[c]) * t ** 2 + (-p0[c] + 3 * p1[c] - 3 * p2[c] + p3[c]) * t ** 3)))
    }
  }
  return pts
}

export class Piste {
  constructor(controle) {
    this.points = echantillonner(controle)
    this.n = this.points.length
    // Vecteur unitaire vers la droite de la piste, en chaque point.
    this.normales = this.points.map((_, i) => {
      const a = this.points[(i - 1 + this.n) % this.n], b = this.points[(i + 1) % this.n]
      const tx = b[0] - a[0], tz = b[1] - a[1], l = Math.hypot(tx, tz)
      return [tz / l, -tx / l]
    })
  }
  /** [indice du point le plus proche, distance au centre de la piste] */
  plusProche(x, z) {
    let meilleur = 0, dMin = Infinity
    for (let i = 0; i < this.n; i++) {
      const d = Math.hypot(this.points[i][0] - x, this.points[i][1] - z)
      if (d < dMin) { dMin = d; meilleur = i }
    }
    return [meilleur, dMin]
  }
  capDepart() {
    const [a, b] = [this.points[0], this.points[1]]
    return Math.atan2(b[0] - a[0], b[1] - a[1])
  }
}

/** Un tour compte si on passe la ligne après être passé par les 4 quarts du circuit. */
export class CompteTours {
  constructor(n) { this.n = n; this.quarts = new Set(); this.tours = 0; this.dernier = 0 }
  maj(i) {
    this.quarts.add(Math.floor((i * 4) / this.n))
    const franchi = this.dernier > this.n * 0.9 && i < this.n * 0.1
    this.dernier = i
    if (franchi && this.quarts.size === 4) { this.tours++; this.quarts = new Set([0]); return true }
    return false
  }
}

/* ---------- Physique de dérive ---------- */
const PUISSANCE = 26, NITRO = 1.7, FREINAGE = 32, TRAINEE = 0.0035, ROULEMENT = 1.2, EMPATTEMENT = 2.6
const BRAQUAGE_MAX = (32 * Math.PI) / 180
const ADHERENCE = 9, ADHERENCE_FREIN_MAIN = 1.2, ADHERENCE_HORS_PISTE = 3, V_MAX_HORS_PISTE = 18
export const RESERVE_NITRO_S = 4

export const nouvelleVoiture = (x = 0, z = 0, cap = 0) => ({ x, z, cap, vx: 0, vz: 0, rapport: 'D', nitro: RESERVE_NITRO_S })
export const avant = (v) => [Math.sin(v.cap), Math.cos(v.cap)]
export const vLong = (v) => { const [ax, az] = avant(v); return v.vx * ax + v.vz * az }
export const vLat = (v) => { const [ax, az] = avant(v); return v.vx * az - v.vz * ax }
export const vitesse = (v) => Math.hypot(v.vx, v.vz)

/** Avance la voiture de dt secondes (modifie v). Voir physique.py pour l'explication des 4 étapes. */
/**
 * Catégories du permis. Chaque véhicule a sa conduite : coefficients appliqués à la physique de la voiture,
 * vitesse maximale autorisée pour lui (camion, bus), équipement vérifié par la police.
 */
export const VEHICULES = {
  A: { lettre: 'A', nom: 'Moto', icone: '🏍️', puissance: 1.35, freinage: 0.85, adherence: 0.8, braquage: 1.25, empattement: 0.6,
    rayon: 0.7, limiteMax: Infinity, equipement: 'casque', conseil: 'Moto : casque obligatoire, freine en douceur (elle glisse vite sous la pluie).' },
  B: { lettre: 'B', nom: 'Voiture', icone: '🚗', puissance: 1, freinage: 1, adherence: 1, braquage: 1, empattement: 1,
    rayon: 1.1, limiteMax: Infinity, equipement: 'ceinture', conseil: 'Voiture : ceinture attachée avant de démarrer.' },
  C: { lettre: 'C', nom: 'Camion', icone: '🚚', puissance: 0.5, freinage: 0.55, adherence: 0.85, braquage: 0.75, empattement: 2.2,
    rayon: 1.6, limiteMax: 80, equipement: 'ceinture', conseil: 'Camion : 80 km/h maximum, il freine sur une longue distance. Anticipe !' },
  D: { lettre: 'D', nom: 'Bus', icone: '🚌', puissance: 0.55, freinage: 0.6, adherence: 0.85, braquage: 0.75, empattement: 2.4,
    rayon: 1.5, limiteMax: 80, equipement: 'ceinture', conseil: 'Bus : tu transportes des passagers. Freine et tourne en douceur, 80 km/h maximum.' },
}
/** Catégories accessibles : toutes, tout de suite (on peut essayer la moto, le camion ou le bus sans passer le B). */
export const categorieDebloquee = (lettre) => lettre in VEHICULES

/** mouille : 1 sur route sèche ; <1 sous la pluie (moins d'adhérence, freinage plus long). veh : coefficients du véhicule. */
export function pas(v, volant, gaz, frein, freinMain, nitro, surPiste, dt, mouille = 1, veh = VEHICULES.B) {
  let vl = vLong(v), vlat = vLat(v)
  const sens = v.rapport === 'D' ? 1 : -0.45
  const boost = nitro && v.nitro > 0 && gaz > 0 ? NITRO : 1
  v.nitro = boost > 1 ? Math.max(0, v.nitro - dt) : Math.min(RESERVE_NITRO_S, v.nitro + dt * 0.25)
  vl += sens * gaz * PUISSANCE * veh.puissance * boost * dt
  const f = frein * FREINAGE * veh.freinage * (0.4 + 0.6 * mouille) * dt
  vl = vl > 0 ? Math.max(0, vl - f) : Math.min(0, vl + f)
  vl -= (TRAINEE * vl * Math.abs(vl) + ROULEMENT * Math.sign(vl) * (Math.abs(vl) > 0.1 ? 1 : 0)) * dt
  if (Math.abs(vl) < 0.1 && gaz === 0) vl = 0
  if (!surPiste) vl = Math.max(-V_MAX_HORS_PISTE, Math.min(V_MAX_HORS_PISTE, vl))

  // 1. Vitesse remise dans les axes actuels.
  let [ax, az] = avant(v)
  v.vx = ax * vl + az * vlat; v.vz = az * vl - ax * vlat
  // 2. Rotation : bicyclette, braquage réduit à haute vitesse, transfert de masse.
  const braquage = (volant * BRAQUAGE_MAX * veh.braquage) / (1 + Math.abs(vl) / 45)
  let lacet = (vl / (EMPATTEMENT * veh.empattement)) * Math.tan(braquage) * (1 + 0.35 * frein - 0.2 * gaz)
  if (freinMain) lacet *= 1.5
  v.cap += lacet * dt
  // 3. Le cap a tourné, pas la vitesse : la différence devient de la glisse.
  vl = vLong(v); vlat = vLat(v)
  if (freinMain) vl *= 1 - 0.6 * dt
  // 4. L'adhérence mange la glisse.
  let grip = freinMain ? ADHERENCE_FREIN_MAIN : ADHERENCE
  if (!surPiste) grip = Math.min(grip, ADHERENCE_HORS_PISTE)
  vlat *= Math.exp(-grip * mouille * veh.adherence * dt);
  [ax, az] = avant(v)
  v.vx = ax * vl + az * vlat; v.vz = az * vl - ax * vlat
  v.x += v.vx * dt; v.z += v.vz * dt
  return v
}

/** Conduite douce (mains, écran tactile) : le geste choisit une vitesse (moitié = vMax / 2, plein = vMax) et la voiture y va tranquillement,
    avec la même poussée (4,5 m/s²) quelle que soit la puissance du moteur. */
export const gazDoux = (gaz, kmh, vMax, puissance) => Math.min(1, 4.5 / (PUISSANCE * puissance)) * Math.max(0, Math.min(1, (gaz * vMax - kmh) / 10))

/* ---------- Gestes (21 points MediaPipe, y vers le bas) ---------- */
const DOIGTS = [[8, 6], [12, 10], [16, 14], [20, 18]]

export function parRegles(p) {
  const d = (a, b) => Math.hypot(p[a][0] - p[b][0], p[a][1] - p[b][1])
  const echelle = d(0, 9) || 1e-6
  const tendus = DOIGTS.map(([bout, art]) => d(bout, 0) > d(art, 0) * 1.1)
  const pouce = d(4, 5) > 0.75 * echelle && d(4, 0) > d(3, 0)
  const n = tendus.filter(Boolean).length
  if (n === 0 && pouce) {
    const dy = (p[4][1] - p[2][1]) / echelle
    return dy < -0.5 ? 'pouce_haut' : dy > 0.5 ? 'pouce_bas' : 'aucun'
  }
  if (n === 0) return 'poing'
  if (n === 4 || (n === 3 && tendus[3])) return 'ouverte' // petit doigt vu mais un autre doigt mal détecté : c'est quand même une main ouverte (frein)
  if (tendus[0] && tendus[1] && tendus[2] && !tendus[3]) return 'trois'
  if (tendus[0] && tendus[1] && !tendus[2] && !tendus[3]) return 'deux'
  return 'aucun'
}

/** Vote sur les 5 dernières prédictions de chaque main : un geste ne clignote pas. */
export class Classifieur {
  /** reconnaitre : points → geste (les règles par défaut, ou le modèle entraîné par le joueur). */
  constructor(reconnaitre = parRegles) { this.votes = new Map(); this.reconnaitre = reconnaitre }
  reinitialiser() { this.votes.clear() }
  predire(emplacement, points) {
    const v = this.votes.get(emplacement) ?? []
    v.push(this.reconnaitre(points))
    if (v.length > 5) v.shift()
    this.votes.set(emplacement, v)
    const compte = {}
    for (const g of v) compte[g] = (compte[g] ?? 0) + 1
    return Object.entries(compte).sort((a, b) => b[1] - a[1])[0][0]
  }
}

/** 1 joueur : toutes les mains. 2 joueurs : moitié gauche de l'image = J1, moitié droite = J2. */
export function repartir(mains, joueurs) {
  if (joueurs === 1) return [mains]
  return [mains.filter((m) => m[0][0] < 0.5), mains.filter((m) => m[0][0] >= 0.5)]
}

export const ANGLE_MAX_VOLANT = 45
export const commandesVides = () => ({ volant: 0, gaz: 0, frein: 0, freinMain: false, nitro: false, rapport: null, mains: 0, gestes: [] })

/** Gestes + positions -> commandes brutes. mains : listes de 21 points, triées de gauche à droite. */
export function calculerCommandes(mains, gestes) {
  const c = { ...commandesVides(), mains: mains.length, gestes }
  if (!mains.length) return c
  let angle
  if (mains.length >= 2) {
    const [g, d] = [mains[0], mains[mains.length - 1]]
    angle = (Math.atan2(d[0][1] - g[0][1], d[0][0] - g[0][0]) * 180) / Math.PI // volant : ligne entre les poignets
  } else {
    const p = mains[0]
    angle = (Math.atan2(p[9][0] - p[0][0], p[0][1] - p[9][1]) * 180) / Math.PI // une main penchée
  }
  c.volant = Math.max(-1, Math.min(1, angle / ANGLE_MAX_VOLANT))
  const n = mains.length
  const nb = (g) => gestes.filter((x) => x === g).length
  c.gaz = gestes.includes('ouverte') ? 0 : Math.min(1, nb('poing') / 2) // un seul poing = moitié, même si l'autre main n'est pas vue
  // 2 mains ouvertes = freinage fort ; 1 ouverte sur 2 = ralentir doucement ; une seule main visible et ouverte = frein
  c.frein = nb('ouverte') === 0 ? 0 : nb('ouverte') >= 2 || n === 1 ? 1 : 0.35
  c.freinMain = gestes.includes('deux')
  c.nitro = gestes.includes('trois')
  if (gestes.every((g) => g === 'pouce_haut')) c.rapport = 'D'
  else if (gestes.every((g) => g === 'pouce_bas')) c.rapport = 'R'
  return c
}

/* ---------- Auto-école : panneaux, obstacles, moniteur ---------- */

/** Virage en un point : variation du cap de la piste (radians, > 0 = virage à droite). */
export function courbure(piste, i, portee = 8) {
  const cap = (k) => {
    const a = piste.points[(k + piste.n) % piste.n], b = piste.points[(k + 1 + piste.n) % piste.n]
    return Math.atan2(b[0] - a[0], b[1] - a[1])
  }
  let d = cap(i + portee) - cap(i - portee)
  while (d > Math.PI) d -= 2 * Math.PI
  while (d < -Math.PI) d += 2 * Math.PI
  return d
}

/** Indice le plus droit autour d'une cible (pour poser un STOP ou un passage piéton hors virage). */
function lePlusDroit(piste, cible, rayon = 25) {
  let meilleur = cible
  for (let k = cible - rayon; k <= cible + rayon; k++) {
    const i = (k + piste.n) % piste.n
    if (Math.abs(courbure(piste, i)) < Math.abs(courbure(piste, meilleur))) meilleur = i
  }
  return meilleur
}

/**
 * Les 4 niveaux de formation, du débutant à l'expert : plus de panneaux, plus de chantiers,
 * une voiture plus puissante et un moniteur plus sévère. Tous sont ouverts.
 */
export const NIVEAUX = [
  { id: 'debutant', controles: 2, nom: 'Débutant', icone: '🟢', puissance: 0.22, limiteur: 60, tolerance: 10, obstacles: 2, reussite: 6,
    panneaux: ['limite', 'virage', 'ralentisseur', 'police', 'giratoire', 'feu'], chauffard: { vitesse: 8, lateral: 1.2 },
    resume: 'Limitations, virages, feux tricolores, ralentisseur, police. Un chauffard lent.' },
  { id: 'intermediaire', controles: 3, nom: 'Intermédiaire', icone: '🟡', puissance: 0.3, limiteur: 80, tolerance: 5, obstacles: 3, reussite: 8,
    panneaux: ['limite', 'virage', 'ralentisseur', 'police', 'giratoire', 'stop', 'pieton', 'radar', 'feu', 'travaux'], chauffard: { vitesse: 11, lateral: 2 },
    resume: '+ STOP, passage piéton, radar, travaux.' },
  { id: 'confirme', controles: 4, nom: 'Confirmé', icone: '🟠', puissance: 0.4, limiteur: 100, tolerance: 5, obstacles: 5, reussite: 9,
    panneaux: ['limite', 'virage', 'ralentisseur', 'police', 'giratoire', 'stop', 'pieton', 'radar', 'feu', 'travaux', 'cedez', 'ecole', 'infos'], chauffard: { vitesse: 14, lateral: 3 },
    resume: '+ Cédez le passage, zone école, panneaux de danger.' },
  { id: 'expert', controles: 4, nom: 'Expert', icone: '🔴', puissance: 0.55, limiteur: 130, tolerance: 0, obstacles: 6, reussite: 10,
    panneaux: ['limite', 'virage', 'ralentisseur', 'police', 'giratoire', 'stop', 'pieton', 'radar', 'feu', 'travaux', 'cedez', 'ecole', 'infos'], chauffard: { vitesse: 18, lateral: 4.5 },
    resume: 'Tout le code, chantiers partout, chauffard agressif, aucune tolérance.' },
]

/** Panneaux et obstacles du niveau, toujours au même endroit (le parcours de formation est fixe). */
/** Péage puis pont sur la rivière (mêmes endroits à tous les niveaux : le décor est construit avant le choix du niveau). */
export function pontPeage(piste) {
  const n = piste.n, peage = lePlusDroit(piste, Math.round(n * 0.26), 2)
  return { peage, debut: (peage + 6) % n, fin: (peage + 28) % n }
}
/** Tarif du péage selon la catégorie (francs CFA, tarifs du jeu). */
export const TARIFS_PEAGE = { A: 500, B: 1000, C: 3000, D: 2000 }
/** Ponts qu'on monte : [{ debut, nb (points), haut (m) }]. Le pont de la rivière, puis un viaduc sur la portion la plus droite sans feu, passage, marché ni contrôle. */
export function ponts(piste) {
  if (piste.ponts) return piste.ponts
  const n = piste.n, pas = (i) => { const a = piste.points[i % n], b = piste.points[(i + 1) % n]; return Math.hypot(a[0] - b[0], a[1] - b[1]) }, pp = pontPeage(piste)
  piste.ponts = [{ debut: pp.debut, nb: (pp.fin - pp.debut + n) % n, haut: 2 }] // provisoire : genererParcours en a besoin
  const rp = rondPoint(piste), pris = new Uint8Array(n), prendre = (i, avant, apres) => { for (let k = -avant; k <= apres; k++) pris[(i + k + n) % n] = 1 }
  prendre(0, 12, 14); prendre(pp.peage, 30, 34); prendre(rp.i, 32, 8)
  piste.points.forEach(([x, z], i) => { if (Math.hypot(x - rp.cx, z - rp.cz) < rp.rayonExt + 8) pris[i] = 1 }) // l'anneau reste au sol
  for (const nv of NIVEAUX) {
    const pc = genererParcours(piste, nv), village = pc.panneaux.filter((p) => p.pietons).map((p) => p.i)
    if (village.length) prendre(Math.min(...village), 18, Math.max(...village) - Math.min(...village) + 12)
    for (const p of pc.panneaux) { if (p.marche) prendre(p.i, 8, 32); else if (['feu', 'stop', 'pieton', 'cedez', 'ralentisseur', 'bus_scolaire', 'radar'].includes(p.type)) prendre(p.i, 8, 8) }
    prendre(pc.panneaux.find((p) => p.type === 'police')?.i ?? 0, 8, 14)
    for (const o of pc.obstacles.filter((x) => x.abime)) prendre(o.i, 4, 4)
  }
  let choix = null
  for (let i = 0; i < n; i++) {
    let m = 0, nb = 0, c = 0
    for (; m < 110 && !pris[(i + nb) % n]; nb++) { m += pas(i + nb); c = Math.max(c, Math.abs(courbure(piste, i + nb))) }
    if (m >= 60 && (!choix || c - m / 300 < choix.c)) choix = { debut: i, nb, c: c - m / 300, m }
  }
  if (choix) piste.ponts.push({ debut: choix.debut, nb: choix.nb, haut: choix.m * 0.045, viaduc: true }) // pente maximale : 14 %
  return piste.ponts
}
const surPont = (piste, i, marge = 0) => (piste.ponts ?? []).some((p) => p.viaduc && (i - p.debut + marge + piste.n) % piste.n < p.nb + 2 * marge)
/** Hauteur de la route (m) au point i (i peut être entre deux points). */
export function hauteurRoute(piste, i) {
  for (const p of ponts(piste)) { const u = ((i - p.debut + piste.n) % piste.n) / p.nb; if (u < 1) return p.haut * 0.5 * (1 - Math.cos(2 * Math.PI * u)) }
  return 0
}
/** Hauteur du sol à un endroit quelconque : celle du tablier si on est dessus, 0 sinon. */
export function hauteurEn(piste, x, z, demi = DEMI_LARGEUR + 4.15) {
  let d2 = Infinity, u = 0, l = 0, hors = true
  const { points: P, n } = piste
  for (const p of ponts(piste)) for (let k = 0; k < p.nb; k++) {
    const a = P[(p.debut + k) % n], b = P[(p.debut + k + 1) % n], tx = b[0] - a[0], tz = b[1] - a[1], L2 = tx * tx + tz * tz, f = ((x - a[0]) * tx + (z - a[1]) * tz) / L2, g = Math.max(0, Math.min(1, f))
    const ex = x - a[0] - tx * g, ez = z - a[1] - tz * g, e = ex * ex + ez * ez
    if (e < d2) { d2 = e; u = p.debut + k + g; l = e; hors = (k === 0 && f < 0) || (k === p.nb - 1 && f > 1) }
  }
  return hors || l > demi * demi ? 0 : hauteurRoute(piste, u)
}
/** Pente dans la direction `cap` (0,1 = 10 % de montée). */
export function penteEn(piste, x, z, cap) { const a = Math.sin(cap), b = Math.cos(cap); return (hauteurEn(piste, x + a, z + b) - hauteurEn(piste, x - a, z - b)) / 2 }

/** Route abîmée : nids-de-poule en quinconce à contourner (à tous les niveaux). */
export function routeAbimee(piste) {
  const n = piste.n, debut = Math.round(n * 0.42)
  return Array.from({ length: 7 }, (_, k) => ({ i: (debut + 6 + k * 4) % n, lat: [3.2, -3.2, 1.2, 3.6, -2.4, 0.6, 3.2][k], rayon: RAYONS_OBSTACLES.nid, type: 'nid', abime: true }))
}

export function genererParcours(piste, niveau = NIVEAUX.at(-1)) {
  const n = piste.n
  const a = (t) => niveau.panneaux.includes(t)
  const stop = lePlusDroit(piste, Math.round(n * 0.3))
  const pieton = lePlusDroit(piste, Math.round(n * 0.55))
  const cedez = lePlusDroit(piste, Math.round(n * 0.15))
  const ecole = lePlusDroit(piste, Math.round(n * 0.42), 10)
  const panneaux = [
    { type: 'limite', i: 2, valeur: 50 },
    a('stop') && { type: 'stop', i: stop },
    a('pieton') && { type: 'pieton', i: pieton },
    a('cedez') && { type: 'cedez', i: cedez },
    a('ecole') && { type: 'limite', i: ecole, valeur: 30, ecole: true },
    a('ecole') && { type: 'limite', i: ecole + Math.round(n * 0.06), valeur: 50 },
    { type: 'limite', i: lePlusDroit(piste, Math.round(n * 0.68)), valeur: 90 },
    a('radar') && { type: 'radar', i: lePlusDroit(piste, Math.round(n * 0.68), 8) + 14 },
    a('radar') && { type: 'radar', i: Math.round(n * 0.06) },
    { type: 'limite', i: lePlusDroit(piste, Math.round(n * 0.9)), valeur: 50 },
  ].filter(Boolean)
  const pp = pontPeage(piste), trous = routeAbimee(piste)
  // Pose un panneau à l'endroit le plus droit près de f·n, décalé s'il y a déjà un panneau tout près.
  const placer = (type, f, extra = {}) => {
    let i = lePlusDroit(piste, Math.round(n * f), 10)
    while (panneaux.some((p) => Math.abs(p.i - i) < 12)) i = (i + 6) % n
    panneaux.push({ type, i, ...extra })
    return i
  }
  // Feux tricolores : 3 sur le circuit, chacun décalé dans son cycle (ils ne passent pas au rouge en même temps).
  // Rond-point (virage le plus serré) : panneau, puis feu tricolore à l'entrée
  const rp = rondPoint(piste)
  if (a('giratoire')) panneaux.push({ type: 'giratoire', i: (rp.entree - 14 + n) % n })
  const feux = a('feu') ? [rp.entree / n, 0.22, 0.6].map((f, k) => (k === 0 ? (panneaux.push({ type: 'feu', i: rp.entree, decalage: 0, rondPoint: true }), rp.entree) : placer('feu', f, { decalage: k * 5, passage: k === 1 }))) : []
  const dos = a('ralentisseur') ? placer('ralentisseur', 0.6) : -1e9
  const police = a('police') ? placer('police', 0.09) : -1e9 // tôt dans le tour : on le croise vite
  if (a('infos')) {
    placer('glissant', 0.24); placer('animaux', 0.36); placer('depassement_interdit', 0.1); placer('priorite_droite', 0.95)
  }
  panneaux.push({ type: 'peage', i: pp.peage }, { type: 'chaussee', i: (trous[0].i - 6 + n) % n }) // après les feux : ils gardent leur place
  // Virages dangereux : un panneau 30 points avant chaque virage serré, pas deux trop proches.
  let dernier = -1e9
  for (let i = 0; i < n && a('virage'); i++) {
    const c = courbure(piste, i)
    if (Math.abs(c) > 0.55 && i - dernier > 70) {
      const ou = (i - 30 + n) % n
      if (!panneaux.some((p) => Math.abs(p.i - ou) < 12)) panneaux.push({ type: c > 0 ? 'virage_droite' : 'virage_gauche', i: ou })
      dernier = i
    }
  }
  // (après les virages, pour ne pas leur prendre la place) Traversée de village (ligne droite après le rond-point) : limite à 50, puis deux passages piétons protégés par des feux (les piétons passent au rouge).
  const passages = a('feu') ? [placer('limite', 0.86, { valeur: 50 }), placer('feu', 0.89, { decalage: 2, pietons: true }), placer('feu', 0.93, { decalage: 7, pietons: true })].slice(1) : []
  // Marché au bord de la route (zone à 30, piétons qui traversent) et bus scolaire arrêté
  const marche = placer('limite', 0.14, { valeur: 30, marche: true })
  placer('limite', 0.2, { valeur: 50 })
  const bus = placer('bus_scolaire', 0.52)
  panneaux.sort((a, b) => a.i - b.i)
  // Obstacles : chantier sur une voie (cônes), à éviter en changeant de voie. Jamais près d'un STOP ou d'un passage piéton.
  const obstacles = [...trous] // la route abîmée d'abord : les chantiers gardent leurs distances avec les trous
  const interdits = [marche, marche + 10, marche + 20, bus, a('stop') && stop, a('pieton') && pieton, a('cedez') && cedez, ...feux, ...passages, dos].filter((x) => x !== false)
  const typeDe = (k) => (TYPES_OBSTACLES.includes(niveau.typeObstacles) ? niveau.typeObstacles : TYPES_OBSTACLES[k % TYPES_OBSTACLES.length])
  ;[0.2, 0.62, 0.78, 0.5, 0.85, 0.12, 0.42, 0.33, 0.7, 0.93, 0.26, 0.56, 0.66, 0.89, 0.38, 0.97, 0.46, 0.74, 0.08, 0.16, 0.3, 0.52, 0.81, 0.6, 0.03, 0.14, 0.29, 0.4, 0.54, 0.71, 0.77, 0.9, 0.99, ...Array.from({ length: 140 }, (_, q) => q / 140)].forEach((f, k) => { // puis tout le tour si la place manque
    if (obstacles.length - trous.length >= niveau.obstacles) return
    const i = lePlusDroit(piste, Math.round(n * f), k < 33 ? 15 : 2) // secours : position presque exacte
    if (Math.abs(police - i) < 30) return
    if ((i > pp.peage - 10 && i < pp.fin + 4) || surPont(piste, i, 8)) return // péage et ponts : pas de chantier
    if (interdits.some((s) => Math.abs(s - i) < 20) || obstacles.some((o) => Math.abs(o.i - i) < 16)) return
    const type = typeDe(obstacles.length - trous.length) // rotation régulière des types, même si des places sont sautées
    obstacles.push({ i, lat: k % 2 ? 3.2 : -3.2, rayon: RAYONS_OBSTACLES[type], type })
  })
  // Panneau « travaux » 25 points avant chaque chantier, si la place est libre.
  if (a('travaux')) for (const o of obstacles.filter((x) => !trous.includes(x))) {
    const i = (o.i - 25 + n) % n
    if (!panneaux.some((p) => Math.abs(p.i - i) < 10)) panneaux.push({ type: 'travaux', i })
  }
  panneaux.sort((x, y) => x.i - y.i)
  // Autres contrôles de police, répartis sur le reste du tour : loin des feux, des STOP, du péage, des chantiers et les uns des autres.
  const ecart = (x, y) => Math.min((x - y + n) % n, (y - x + n) % n), polices = [police]
  const libre = (i) => !(i > pp.peage - 20 && i < pp.fin + 6) && !surPont(piste, i, 10) && !obstacles.some((o) => ecart(o.i, i) < 14)
    && !panneaux.some((p) => ecart(p.i, i) < (['feu', 'stop', 'pieton', 'cedez', 'ralentisseur', 'bus_scolaire'].includes(p.type) || p.marche ? 17 : 6))
  for (let k = 1; a('police') && k < (niveau.controles ?? 1); k++) { // à chaque fois, la place libre la plus éloignée des contrôles déjà posés
    const loin = (i) => Math.min(...polices.map((p) => ecart(p, i)))
    const i = Array.from({ length: n }, (_, q) => q).filter(libre).reduce((m, q) => (m < 0 || loin(q) > loin(m) ? q : m), -1)
    if (i < 0 || loin(i) < n * 0.1) break
    panneaux.push({ type: 'police', i }); polices.push(i)
  }
  panneaux.sort((x, y) => x.i - y.i)
  // Ambulance et moto qui remonte la file : déclenchées quand tu passes à ces endroits
  const depasseurs = [{ type: 'moto', declenche: Math.round(n * 0.36) }, { type: 'ambulance', declenche: Math.round(n * 0.56) }]
  return { panneaux, obstacles, depasseurs, marche: { debut: marche, fin: (marche + 26) % n }, pont: pp }
}

export const positionObstacle = (piste, o) => [piste.points[o.i][0] + piste.normales[o.i][0] * o.lat, piste.points[o.i][1] + piste.normales[o.i][1] * o.lat]

/** Obstacle touché par la voiture (rayon voiture ≈ 1,2 m), sinon null. */
export function obstacleTouche(piste, obstacles, x, z) {
  return obstacles.find((o) => { const [ox, oz] = positionObstacle(piste, o); return Math.hypot(ox - x, oz - z) < o.rayon + 1.2 }) ?? null
}

export const EXPLICATIONS = {
  limite: (p) => p.ecole ? 'Zone école : 30 km/h, des enfants peuvent traverser.' : p.marche ? 'Marché au bord de la route : 30 km/h, des piétons traversent sans regarder. Prêt·e à freiner.' : `Limitation à ${p.valeur} km/h : ne dépasse pas cette vitesse jusqu'au prochain panneau.`,
  giratoire: () => 'Rond-point : ralentis (30 km/h max à l’entrée), respecte le feu et laisse passer ceux qui tournent déjà.',
  police: () => 'Contrôle de police : arrête-toi complètement près du policier. Il vérifie ta ceinture (ou ton casque à moto).',
  feu: () => 'Feu tricolore : rouge = arrêt avant la ligne. Orange = arrête-toi si tu peux le faire sans danger.',
  ralentisseur: () => 'Ralentisseur (dos d’âne) : passe à 30 km/h maximum, sinon ça secoue.',
  travaux: () => 'Travaux : chantier plus loin, une voie est fermée. Ralentis et prépare-toi à contourner.',
  glissant: () => 'Chaussée glissante : freine doucement et tourne sans à-coups.',
  animaux: () => 'Passage d’animaux : un animal peut surgir. Ralentis et regarde les bas-côtés.',
  depassement_interdit: () => 'Dépassement interdit : reste derrière les autres voitures, ne mords pas la voie d’en face.',
  priorite_droite: () => 'Intersection : priorité aux véhicules venant de ta droite. Ralentis et regarde à droite.',
  radar: () => 'Contrôle radar : vérifie ton compteur, le radar flashe au-dessus de la limite.',
  cedez: () => 'Cédez le passage : ralentis fort (20 km/h max) et regarde à gauche et à droite.',
  stop: () => 'STOP : arrêt complet obligatoire avant la ligne blanche, même si personne ne vient.',
  pieton: () => 'Passage piéton : ralentis (30 km/h max) et sois prête à t’arrêter.',
  virage_droite: () => 'Virage dangereux à droite : ralentis avant le virage, pas dedans.',
  virage_gauche: () => 'Virage dangereux à gauche : ralentis avant le virage, pas dedans.',
  peage: () => 'Péage : arrête-toi à la barrière pour payer, elle se lève, puis repars. Ensuite, le pont.',
  chaussee: () => 'Chaussée déformée : des nids-de-poule sur les deux voies. Ralentis à 30 km/h maximum : les trous secouent mais ne coûtent rien si tu roules doucement.',
  bus_scolaire: () => 'Bus scolaire arrêté : des enfants peuvent surgir devant le bus. Passe à 30 km/h maximum, en t’écartant.',
}

export const POINTS_PERMIS = 12
export const MAX_OBSTACLES = 8 // la place restante une fois le pont et la route abîmée posés
/** Obstacles réels de la route, pour apprendre à les anticiper. */
export const TYPES_OBSTACLES = ['cones', 'voiture_panne', 'nid', 'barriere', 'vache']
export const RAYONS_OBSTACLES = { cones: 2, barriere: 2, voiture_panne: 2.4, nid: 1.2, vache: 1.6 }
export const FAUTES_OBSTACLES = {
  cones: 'Cônes de chantier percutés : contourne-les',
  barriere: 'Barrière de chantier percutée : contourne-la',
  voiture_panne: 'Voiture en panne percutée : regarde loin devant',
  nid: 'Nid-de-poule pris à pleine vitesse : ralentis et contourne',
  vache: 'Animal percuté : ralentis dès que tu le vois',
}
export const CONSEILS_OBSTACLES = {
  cones: 'Chantier devant : vérifie que la voie d’à côté est libre, puis contourne les cônes.',
  barriere: 'Barrière : la voie est fermée. Change de voie tôt, sans coup de volant.',
  voiture_panne: 'Voiture en panne (triangle rouge) : ralentis, contourne-la largement.',
  nid: 'Nid-de-poule : ralentis et évite-le, il peut abîmer un pneu.',
  vache: 'Animal sur la route : ralentis fort, il peut bouger. Ne klaxonne pas, contourne doucement.',
}
/** Le piéton du passage piéton : cycle de 24 s (attend à gauche, traverse, attend à droite, revient). */
export function latPieton(t) {
  const c = ((t % 24) + 24) % 24, bord = DEMI_LARGEUR + 1.5
  if (c < 5) return -bord
  if (c < 12) return -bord + (2 * bord * (c - 5)) / 7
  if (c < 17) return bord
  return bord - (2 * bord * (c - 17)) / 7
}
export const pietonSurLaRoute = (t) => Math.abs(latPieton(t)) < DEMI_LARGEUR
/** Piéton d'un passage protégé par un feu : il traverse pendant que le feu des voitures est rouge (9,2 → 13,8 s),
 *  un rouge sur deux dans un sens puis dans l'autre (cycle de 28 s). sens = 1 ou −1 : côté de départ. */
export function latPietonFeu(t, sens = 1) {
  const c = ((t % 28) + 28) % 28, bord = DEMI_LARGEUR + 1.5, aller = (u) => -bord + 2 * bord * Math.min(1, Math.max(0, u))
  const lat = c < 14 ? aller((c - 9.2) / 4.6) : -aller((c - 23.2) / 4.6)
  return sens * lat
}
/** Piéton du marché : il attend au bord, traverse vite (duree s) une fois par periode, puis revient au tour suivant. */
export function latTraversee(t, { periode = 30, debut = 0, duree = 5, sens = 1 } = {}) {
  const c = (((t - debut) % (2 * periode)) + 2 * periode) % (2 * periode), bord = DEMI_LARGEUR + 1.5
  const aller = (u) => -bord + 2 * bord * Math.min(1, Math.max(0, u))
  return sens * (c < periode ? aller(c / duree) : -aller((c - periode) / duree))
}
export const surLaRoute = (lat) => Math.abs(lat) < DEMI_LARGEUR

/**
 * Véhicule qui arrive de derrière et te double par la gauche, déclenché à un endroit du circuit :
 *  - ambulance (sirène) : serre-toi à droite. Si tu restes au milieu, elle est bloquée derrière toi → faute.
 *  - moto qui remonte la file : elle passe tout près à ta gauche. Ne te déporte pas (regarde le rétro).
 * maj() renvoie 'choc', 'gene' (une fois), 'proche' (elle arrive) ou null.
 */
export class Depasseur {
  constructor(piste, type, declenche) {
    this.piste = piste; this.type = type; this.declenche = declenche
    let L = 0
    for (let i = 0; i < piste.n; i++) { const a = piste.points[i], b = piste.points[(i + 1) % piste.n]; L += Math.hypot(a[0] - b[0], a[1] - b[1]) }
    this.ecart = L / piste.n
    this.actif = false; this.s = 0; this.lat = 0; this.v = 0; this.precedent = null; this.tempsGene = 0; this.fauteFaite = false; this.choque = false
  }
  apparaitre(i, latJoueur, vitesse) {
    const n = this.piste.n
    this.s = (i - 22 + n) % n; this.actif = true; this.tempsGene = 0; this.fauteFaite = false; this.choque = false
    this.lat = this.type === 'ambulance' ? -3.5 : Math.max(-DEMI_LARGEUR + 1, latJoueur - 2.4)
    this.v = vitesse + 6
  }
  position() { return Taxi.prototype.position.call(this) }
  maj({ x, z, i, lat, vitesse, calme = false, libre = Infinity }, dt) {
    const n = this.piste.n, prec = this.precedent ?? i
    this.precedent = i
    if (!this.actif) {
      if (prec < this.declenche && i >= this.declenche && i - prec < 20) this.apparaitre(i, lat, vitesse)
      return null
    }
    const derriere = (i - this.s + n) % n, estDerriere = derriere < n / 2, dist = estDerriere ? derriere * this.ecart : -((this.s - i + n) % n) * this.ecart
    let vCible = Math.max(14, vitesse + (this.type === 'moto' ? 11 : 8))
    let evt = estDerriere && dist < 50 ? 'proche' : null
    if (this.type === 'ambulance' && estDerriere && dist < 40 && lat < 1.2) {
      if (dist < 12) vCible = Math.min(vCible, vitesse) // bloquée derrière toi
      this.tempsGene += dt
      if (this.tempsGene > 4 && !this.fauteFaite) { this.fauteFaite = true; evt = 'gene' }
    }
    this.v = versVitesse(this.v, Math.min(vCible, vitessePourArret(libre)), libre < Infinity ? 14 : 8, 5, dt)
    this.s = (this.s + (this.v * dt) / this.ecart) % n
    if (!estDerriere && -dist > 70) { this.actif = false; return null } // partie loin devant
    const [ax, az] = this.position()
    if (!this.choque && !calme && Math.hypot(ax - x, az - z) < (this.type === 'moto' ? 1.6 : 2.4)) { this.choque = true; return 'choc' }
    return evt
  }
}

/** Voiture de police qui te prend en chasse : elle te rattrape, reste derrière toi, s'arrête quand tu t'arrêtes, puis reste garée quand c'est fini. */
export const VITESSE_POLICE = 42 // m/s (151 km/h)
export class Poursuite extends Depasseur {
  constructor(piste, ecartArret = 9) { super(piste, 'police', -1); this.ecartArret = ecartArret; this.lat = 3; this.phase = 'chasse'; this.duree = 0 }
  lancer(i, vitesse) { this.s = (i - 25 + this.piste.n) % this.piste.n; this.v = vitesse; this.lat = 0; this.actif = true; this.phase = 'chasse'; this.duree = 0 }
  finir() { this.phase = 'garee' }
  /** Distance (m) qui la sépare du joueur ; négative si elle est devant. */
  retard(i) { const n = this.piste.n, d = (i - this.s + n) % n; return (d < n / 2 ? d : d - n) * this.ecart }
  /** Renvoie 'seme' quand tu l'as distancée, sinon null. */
  maj({ i, lat, vitesse, libre = Infinity }, dt) {
    if (!this.actif) return null
    const d = this.retard(i)
    if (this.phase === 'garee') { this.v = 0; if (Math.abs(d) > 90) this.actif = false; return null }
    this.duree += dt
    if (d > 220) { this.actif = false; return 'seme' }
    if (d < -12) this.s = (i - 25 + this.piste.n) % this.piste.n // dépassée en reculant ou en se replaçant : elle revient derrière
    const reste = d - this.ecartArret
    const cible = Math.max(0, Math.min(VITESSE_POLICE, reste > 0 ? Math.min(vitesse + 12, vitesse + reste * 0.6) : vitesse + reste * 2))
    this.v = versVitesse(this.v, Math.min(cible, vitessePourArret(libre)), 30, 12, dt)
    this.s = (this.s + Math.min(this.v * dt, Math.max(0, reste + 3)) / this.ecart) % this.piste.n // jamais dans ton coffre
    const voie = reste > 12 ? 0 : Math.max(-4, Math.min(4, lat)) // au milieu pour doubler les autres, puis dans ta voie
    this.lat += Math.max(-3 * dt, Math.min(3 * dt, voie - this.lat))
    return null
  }
}

/* ---------- Les personnes sur la route : personne ne traverse une voiture, aucune voiture ne traverse quelqu'un ---------- */
const MARGE_PIETON = 2 // mètres laissés entre le pare-chocs et la personne
/** Distance (m) entre le pare-chocs et la personne la plus proche dans le couloir du véhicule `ia`, en suivant la route ; Infinity si la voie est libre. gens : { i, lat }. */
export function devantPersonne(gens, ia, demiLong, demiLarge) {
  const { points, n } = ia.piste, sens = ia instanceof Chauffard ? -1 : 1, k = Math.floor(ia.s) % n, a = points[k], b = points[(k + 1) % n], pas = Math.hypot(a[0] - b[0], a[1] - b[1]) // les points sont plus serrés dans les virages
  let d = Infinity
  for (const g of gens) {
    const u = (((g.i - ia.s) * sens) % n + n) % n
    if (u < n / 2 && Math.abs(g.lat - ia.lat) < demiLarge + 0.7) d = Math.min(d, Math.max(0, u * pas - demiLong))
  }
  return d
}
/** Vitesse maximale (m/s) pour pouvoir s'arrêter avant la personne. */
export const vitessePourArret = (libre) => Math.sqrt(2 * 7 * Math.max(0, libre - MARGE_PIETON))
const versVitesse = (v, cible, freine, accelere, dt) => v + Math.max(-freine * dt, Math.min(accelere * dt, cible - v))
/** Place que prend un véhicule pour un piéton : sa caisse, plus la distance qu'il lui faut pour s'arrêter. */
export function emprise([x, z, cap], demiLong, demiLarge, v = 0) {
  const a = v > 0.3 ? (v * v) / 14 + MARGE_PIETON : 0
  return { x: x + Math.sin(cap) * a / 2, z: z + Math.cos(cap) * a / 2, dl: demiLong + a / 2, dp: demiLarge, angle: cap }
}

/* ---------- Les véhicules de l'ordinateur entre eux : ils se suivent, s'écartent, et ne se traversent jamais ---------- */
export const TAILLE_IA = { voiture: [2.25, 0.95], police: [2.3, 1], ambulance: [2.7, 1.1], moto: [1.1, 0.45] } // demi-longueur, demi-largeur
const taille = (o) => o.taille ?? TAILLE_IA[o.type] ?? TAILLE_IA.voiture
const sensDe = (o) => (o instanceof Chauffard ? -1 : 1)
/** Voisins à moins de 70 m devant, ou à côté : { o, jeu (m entre les pare-chocs, négatif à côté), face, large (écart latéral nécessaire) }. */
function voisinsDevant(ia, voisins) {
  const { points, n } = ia.piste, sens = sensDe(ia), [dl, dp] = taille(ia), k = Math.floor(ia.s) % n, a = points[k], b = points[(k + 1) % n], pas = Math.hypot(a[0] - b[0], a[1] - b[1]), res = []
  for (const o of voisins) {
    if (o === ia || !o.actif) continue
    const [dl2, dp2] = taille(o), u = (((o.s - ia.s) * sens + n * 1.5) % n) - n / 2, jeu = Math.abs(u) * pas - dl - dl2
    if (jeu < 70 && (u >= 0 || jeu < 1)) res.push({ o, jeu, devant: u >= 0, face: !o.fixe && sensDe(o) !== sens, large: dp + dp2 })
  }
  return res
}
/** Deux caisses { x, z, dl, dp, angle } se touchent-elles ? (axes séparateurs) */
function seTouchent(a, b) {
  const dx = b.x - a.x, dz = b.z - a.z, axes = (q) => [[Math.sin(q.angle), Math.cos(q.angle)], [Math.cos(q.angle), -Math.sin(q.angle)]]
  const demi = (q, [ux, uz]) => { const [l, t] = axes(q); return q.dl * Math.abs(l[0] * ux + l[1] * uz) + q.dp * Math.abs(t[0] * ux + t[1] * uz) }
  return [...axes(a), ...axes(b)].every((u) => Math.abs(dx * u[0] + dz * u[1]) < demi(a, u) + demi(b, u))
}
/** Fait avancer un véhicule de l'ordinateur : il freine pour les gens et pour celui qu'il suit, s'écarte de ce qui arrive en face
 *  ou bouche sa voie et, quoi qu'il arrive, sa caisse n'entre jamais dans une personne ni dans une autre voiture. */
export function avancerIA(ia, gens, voisins, joueur, dt) {
  const [dl, dp] = taille(ia), caisse = (o) => { if (!o.fixe) return emprise(o.position(), ...taille(o)); const { points: P, normales: N } = ia.piste; return { x: P[o.s][0] + N[o.s][0] * o.lat, z: P[o.s][1] + N[o.s][1] * o.lat, dl: o.taille[0], dp: o.taille[1], angle: Math.atan2(N[o.s][0], N[o.s][1]) } }
  const pres = ia.actif ? voisinsDevant(ia, voisins) : []
  const touche = () => {
    const c = caisse(ia)
    return gens.some((g) => collisionDecor([c], g.x, g.z, 0.3)) || voisins.some((o) => { if (o === ia || !o.actif) return false; const b = caisse(o); return Math.abs(b.x - c.x) + Math.abs(b.z - c.z) < 12 && seTouchent(c, b) })
  }
  let libre = devantPersonne(gens, ia, dl, dp)
  for (const { o, jeu, devant, face, large } of pres) if (devant && Math.abs(o.lat - ia.lat) < large + 0.2) libre = Math.min(libre, Math.max(0, jeu) + (face ? 0 : (o.v * o.v) / 14)) // celui d'en face se rapproche, celui qu'on suit s'éloigne
  const { s, lat, actif } = ia, deja = actif && touche(), r = ia.maj({ ...joueur, libre }, dt)
  if (!ia.actif) return r
  if (!actif) { ia.voie = ia.lat; if (touche()) { ia.actif = false; ia.attente = 1; return null } return r } // il allait apparaître sur quelqu'un : un peu plus tard
  // Le taxi, l'ambulance et la moto reviennent dans leur voie ; le chauffard et la police choisissent la leur dans maj().
  const voulu = ia instanceof Chauffard || ia.type === 'police' ? ia.lat : (ia.voie ??= ia.lat), double = ia instanceof Depasseur
  const tous = pres.filter(({ o, jeu, devant, face }) => jeu < 0 || (devant && (o.fixe || (face ? ia instanceof Chauffard : double && o.v < ia.v + 1))))
  const premier = Math.min(...tous.map((q) => Math.max(0, q.jeu))), genants = tous.filter((q) => q.jeu < premier + 12) // le plus proche d'abord : le suivant, on verra après
  const passe = (c) => Math.abs(c) <= DEMI_LARGEUR - 1 && genants.every(({ o, large }) => Math.abs(o.lat - c) >= large + 0.35)
  const but = [voulu, ...genants.flatMap(({ o, large }) => [o.lat - large - 0.4, o.lat + large + 0.4])].filter(passe).sort((a, b) => Math.abs(a - voulu) - Math.abs(b - voulu) || a - b)[0] ?? lat
  const ecart = Math.min(4, 1 + ia.v * 0.4) * dt
  if (but !== ia.lat || genants.length) ia.lat = lat + Math.max(-ecart, Math.min(ecart, but - lat))
  if (deja || !touche()) return r
  ia.lat = lat
  if (!touche() && ia.v > 0.1) return r // d'abord sans le pas de côté
  const n = ia.piste.n; ia.v = 0; ia.s = (s - (sensDe(ia) * 0.6 * dt) / ia.ecart + n) % n // collé au pare-chocs : il recule doucement pour se dégager
  if (touche()) ia.s = s
  return r
}

/* ---------- Passagers ---------- */
const NOMS_ARRETS = ['La gare routière', 'Le maquis', 'La pharmacie', 'Le stade', 'La lagune', 'Le lycée']
/** Arrêts pour prendre des passagers : bien répartis sur le tour, loin des feux, des passages, des chantiers et du pont. `libre(i)` : le bas-côté est dégagé. */
export function choisirArrets(piste, parcours, nombre = 5, libre = () => true) {
  const n = piste.n, ecart = (a, b) => Math.min((a - b + n) % n, (b - a + n) % n), pp = parcours.pont ?? pontPeage(piste), arrets = []
  let virage = 0.3
  const convient = (i) => !(i > pp.peage - 12 && i < pp.fin + 5) && !surPont(piste, i, 8) && Math.abs(courbure(piste, i)) < virage
    && parcours.panneaux.every((p) => ecart(p.i, i) >= (['feu', 'stop', 'pieton', 'cedez', 'ralentisseur', 'bus_scolaire', 'police'].includes(p.type) ? 9 : 2))
    && parcours.obstacles.every((o) => ecart(o.i, i) >= 7) && arrets.every((a) => ecart(a.i, i) >= n * 0.09) && libre(i)
  for (let k = 0; k < 2 * nombre; k++) {
    if (k >= nombre && arrets.length >= 3) break
    if (k === nombre) virage = 0.6 // route toute en virages : on accepte un virage doux
    const vise = Math.round(n * (0.05 + k / nombre)), pas = Array.from({ length: n }, (_, q) => (q % 2 ? -1 : 1) * Math.ceil(q / 2))
    const d = pas.find((q) => convient((vise + q + n) % n)); if (d !== undefined) arrets.push({ i: (vise + d + n) % n, nom: NOMS_ARRETS[arrets.length % NOMS_ARRETS.length] })
  }
  return arrets
}
/** Prix d'une course en francs CFA : prise en charge + distance, pourboire si le trajet s'est fait sans faute. */
export const prixCourse = (metres, sansFaute) => 500 + Math.round(metres / 100) * 100 + (sansFaute ? 500 : 0)

/** Chauffard au choix sur l'accueil (null = pas de chauffard). */
export const CHAUFFARDS = {
  aucun: null, lent: { vitesse: 8, lateral: 1.2 }, normal: { vitesse: 12, lateral: 2.2 },
  rapide: { vitesse: 16, lateral: 3.5 }, fou: { vitesse: 22, lateral: 5.5 },
}

/**
 * Le moniteur d'auto-école : suit la voiture, explique le prochain panneau, note les fautes.
 * Points retirés (inspirés du permis à points) : STOP grillé 4, excès de vitesse 1, passage piéton 2, obstacle 1, sortie de route 1.
 */
export class Moniteur {
  constructor(parcours, n, tolerance = 5, veh = VEHICULES.B) {
    this.parcours = parcours; this.n = n; this.tolerance = tolerance; this.veh = veh
    this.points = POINTS_PERMIS; this.fautes = []
    this.precedent = null; this.arreteAuStop = false; this.tempsExces = 0; this.enExces = false
    this.etaitSurPiste = true; this.obstacleTouche = null
  }

  limiteA(i) {
    const limites = this.parcours.panneaux.filter((p) => p.type === 'limite')
    const avant = limites.filter((p) => p.i <= i)
    // avant le 1er panneau : celle du tour précédent ; camion et bus plafonnés (80 km/h)
    return Math.min((avant.length ? avant.at(-1) : limites.at(-1)).valeur, this.veh.limiteMax)
  }

  /** Prochain panneau dans les `portee` points à venir (pour le conseil du moniteur). */
  prochainPanneau(i, portee = 45) {
    let meilleur = null, dMin = Infinity
    for (const p of this.parcours.panneaux) {
      const d = (p.i - i + this.n) % this.n
      if (d <= portee && d < dMin) { dMin = d; meilleur = p }
    }
    return meilleur
  }

  faute(texte, retrait) {
    this.points = Math.max(0, this.points - retrait)
    const f = { texte, retrait }
    this.fautes.push(f)
    return f
  }

  /** etat : { i, kmh, surPiste, obstacle } ; renvoie les nouvelles fautes de cette image. */
  maj({ i, kmh, surPiste, obstacle, t = 0, accident = false, decor = false, pieton = false, ceinture = true, chocTaxi = false, tropPres = false }, dt) {
    const nouvelles = []
    const prec = this.precedent ?? i
    this.precedent = i
    const franchit = (s) => prec < s && i >= s && i - prec < 20 // on passe la ligne en avançant

    // Vitesse : plus de 1,5 s au-dessus de la limite (+5 km/h de tolérance) = une faute, puis on attend de redescendre.
    const limite = this.limiteA(i)
    if (kmh > limite + this.tolerance) {
      this.tempsExces += dt
      if (this.tempsExces > 1.5 && !this.enExces) {
        this.enExces = true
        nouvelles.push(this.faute(`Excès de vitesse : ${Math.round(kmh)} km/h pour ${limite}`, 1))
      }
    } else { this.tempsExces = 0; this.enExces = false }

    for (const p of this.parcours.panneaux) {
      if (p.type === 'stop') {
        const d = (p.i - i + this.n) % this.n
        if (d <= 20 && kmh < 3) this.arreteAuStop = true // arrêt dans les 20 points avant la ligne
        if (franchit(p.i)) {
          if (!this.arreteAuStop) nouvelles.push(this.faute('STOP non respecté : il fallait t’arrêter complètement', 4))
          this.arreteAuStop = false
        }
      }
      if (p.type === 'giratoire' && franchit((p.i + 14) % this.n) && kmh > 30) {
        nouvelles.push(this.faute(`Entrée dans le rond-point à ${Math.round(kmh)} km/h : 30 maximum`, 2))
      }
      if (p.type === 'police') {
        const d = (p.i - i + this.n) % this.n
        if (d <= 25 && kmh < 3) this.arretePolice = true
        if (franchit(p.i)) {
          if (!this.arretePolice) nouvelles.push(this.faute('Refus de s’arrêter au contrôle de police', 4))
          else if (!ceinture) nouvelles.push(this.faute(`Contrôle de police : ${this.veh.equipement} non ${this.veh.equipement === 'casque' ? 'mis' : 'attachée'} !`, 3))
          else this.controle = 'ok' // lu (et remis à null) par le jeu pour féliciter
          this.arretePolice = false
        }
      }
      if (p.type === 'peage') {
        const d = (p.i - i + this.n) % this.n
        if (d <= 12 && kmh < 3) this.arretePeage = true
        if (franchit(p.i)) {
          if (!this.arretePeage) nouvelles.push(this.faute('Péage passé sans s’arrêter pour payer', 4))
          this.arretePeage = false
        }
      }
      if (p.type === 'feu' && franchit(p.i) && etatFeu(t + (p.decalage ?? 0)) === 'rouge') {
        nouvelles.push(this.faute('Feu rouge grillé', 4))
      }
      if (p.type === 'ralentisseur' && franchit(p.i) && kmh > 30) {
        nouvelles.push(this.faute(`Ralentisseur pris à ${Math.round(kmh)} km/h : 30 maximum`, 1))
      }
      if (p.type === 'radar' && franchit(p.i) && kmh > limite + this.tolerance) {
        nouvelles.push(this.faute(`📸 Flashé par le radar : ${Math.round(kmh)} km/h pour ${limite}`, 2))
      }
      if (p.type === 'bus_scolaire' && franchit(p.i) && kmh > 30) {
        nouvelles.push(this.faute(`Bus scolaire dépassé à ${Math.round(kmh)} km/h : 30 maximum (enfants)`, 2))
      }
      if (p.type === 'cedez' && franchit(p.i) && kmh > 20) {
        nouvelles.push(this.faute(`Cédez le passage à ${Math.round(kmh)} km/h : 20 maximum`, 2))
      }
      if (p.type === 'pieton' && franchit(p.i) && pietonSurLaRoute(t)) {
        nouvelles.push(this.faute('Piéton sur le passage : tu devais le laisser traverser', 4))
      } else if (p.type === 'pieton' && franchit(p.i) && kmh > 30) {
        nouvelles.push(this.faute(`Passage piéton à ${Math.round(kmh)} km/h : 30 maximum`, 2))
      }
    }

    if (chocTaxi) nouvelles.push(this.faute('Collision avec le taxi : garde tes distances (2 secondes)', 2))
    // Distance de sécurité : plus de 3 s collé au taxi = une faute, puis on attend de reprendre ses distances
    this.tempsColle = tropPres ? (this.tempsColle ?? 0) + dt : 0
    if (this.tempsColle > 3 && !this.dejaColle) { this.dejaColle = true; nouvelles.push(this.faute('Distance de sécurité non respectée', 1)) }
    if (!tropPres) this.dejaColle = false
    if (accident) nouvelles.push(this.faute('Accident avec le chauffard : il fallait l’esquiver', 2))
    if (this.etaitSurPiste && !surPiste) nouvelles.push(this.faute('Sortie de route', 1))
    this.etaitSurPiste = surPiste
    if (decor && !this.decorTouche) nouvelles.push(this.faute('Choc contre le décor : reste sur la route', 2))
    this.decorTouche = decor
    // Route abîmée : les trous couvrent toute la largeur, on ne peut pas tous les éviter. La règle est de RALENTIR :
    // une seule faute par passage, et seulement au-dessus de 30 km/h.
    if (obstacle?.abime) {
      if (obstacle !== this.obstacleTouche && kmh > 30 && !(t - (this.tAbime ?? -1e9) < 15)) { this.tAbime = t; nouvelles.push(this.faute('Route abîmée : il fallait ralentir (30 km/h max)', 1)) }
    } else if (obstacle && obstacle !== this.obstacleTouche) nouvelles.push(this.faute(FAUTES_OBSTACLES[obstacle.type] ?? 'Obstacle percuté', obstacle.type === 'vache' ? 2 : 1))
    if (pieton && !this.pietonTouche) nouvelles.push(this.faute('Piéton renversé ! Il fallait t’arrêter', 6))
    this.pietonTouche = pieton
    this.obstacleTouche = obstacle // la même collision ne compte qu'une fois
    return nouvelles
  }
}

/** Feu tricolore : cycle de 14 s, identique pour tous les feux. */
export function etatFeu(t) {
  const c = ((t % 14) + 14) % 14
  return c < 7 ? 'vert' : c < 9 ? 'orange' : 'rouge'
}

/** Décalage latéral signé d'un point par rapport au centre de la route (>0 du côté des normales). */
export function decalageLateral(piste, i, x, z) {
  const [px, pz] = piste.points[i], [nx, nz] = piste.normales[i]
  return (x - px) * nx + (z - pz) * nz
}

/**
 * Le chauffard : une voiture qui arrive en face, à contresens, et se rabat sur ta trajectoire.
 * Il se verrouille sur toi à 20 m : un écart au dernier moment permet de l'esquiver.
 */
export class Chauffard {
  constructor(piste, { vitesse, lateral }, hasard = Math.random) {
    this.piste = piste; this.vitesse = vitesse; this.lateral = lateral; this.hasard = hasard
    let L = 0
    for (let i = 0; i < piste.n; i++) { const a = piste.points[i], b = piste.points[(i + 1) % piste.n]; L += Math.hypot(a[0] - b[0], a[1] - b[1]) }
    this.ecart = L / piste.n // mètres entre deux points de la piste
    this.actif = false; this.attente = 4; this.s = 0; this.lat = 0; this.distMin = Infinity
  }

  apparaitre(iJoueur) {
    this.s = (iJoueur + 110 + this.hasard() * 60) % this.piste.n
    this.lat = (this.hasard() < 0.5 ? -1 : 1) * DEMI_LARGEUR * 0.5
    this.actif = true; this.distMin = Infinity; this.v = this.vitesse
  }

  /** Position [x, z] et cap (il roule dans le sens inverse de la piste). */
  position() {
    const { points, normales, n } = this.piste
    const k = Math.floor(this.s) % n, f = this.s - Math.floor(this.s), k2 = (k + 1) % n
    const cx = points[k][0] + (points[k2][0] - points[k][0]) * f, cz = points[k][1] + (points[k2][1] - points[k][1]) * f
    const cap = Math.atan2(points[k2][0] - points[k][0], points[k2][1] - points[k][1]) + Math.PI
    return [cx + normales[k][0] * this.lat, cz + normales[k][1] * this.lat, cap]
  }

  /** joueur : { x, z, i }. calme : contrôle de police en cours, il reste dans sa voie. Renvoie 'choc', 'esquive' ou null. */
  maj({ x, z, i, calme = false, libre = Infinity }, dt) { // libre : mètres avant la personne la plus proche devant lui
    const n = this.piste.n
    if (!this.actif) { this.attente -= dt; if (this.attente <= 0) this.apparaitre(i); return null }
    this.v = versVitesse(this.v ?? this.vitesse, Math.min(this.vitesse, vitessePourArret(libre)), 14, 4, dt)
    this.s = (this.s - (this.v * dt) / this.ecart + n) % n
    const devant = (this.s - i + n) % n // en points, devant le joueur
    if (devant > 10 && devant < 45) { // il vise ta trajectoire, puis ne corrige plus
      const cible = calme ? -DEMI_LARGEUR * 0.5 : decalageLateral(this.piste, i, x, z)
      const pasMax = this.lateral * dt
      this.lat += Math.max(-pasMax, Math.min(pasMax, cible - this.lat))
    }
    this.lat = Math.max(-DEMI_LARGEUR + 1, Math.min(DEMI_LARGEUR - 1, this.lat))
    const [cx, cz] = this.position()
    const d = Math.hypot(cx - x, cz - z)
    this.distMin = Math.min(this.distMin, d)
    if (d < 2.6 && !calme) { this.actif = false; this.attente = 4; return 'choc' }
    if (devant > n / 2 && n - devant > 8) { // passé derrière toi
      this.actif = false; this.attente = 2 + this.hasard() * 3
      return this.distMin < 8 ? 'esquive' : null
    }
    return null
  }
}

/**
 * Collision avec le décor (arbres, maisons, poteaux). solides : { x, z, r } (cercle)
 * ou { x, z, dl, dp, angle } (boîte : demi-longueur le long de `angle`, demi-profondeur en travers).
 * Renvoie la normale de sortie et l'enfoncement, ou null.
 */
export function collisionDecor(solides, x, z, rayon = 1.1) {
  for (const s of solides) {
    const dx = x - s.x, dz = z - s.z
    if (Math.abs(dx) > 12 || Math.abs(dz) > 12) continue
    if (s.r != null) {
      const d = Math.hypot(dx, dz)
      if (d < s.r + rayon) return { nx: d ? dx / d : 1, nz: d ? dz / d : 0, enfoncement: s.r + rayon - d }
    } else {
      const ca = Math.cos(s.angle), sa = Math.sin(s.angle) // axe « long » = (sa, ca), axe « travers » = (ca, -sa)
      const u = dx * sa + dz * ca, w = dx * ca - dz * sa
      const cu = Math.max(-s.dl, Math.min(s.dl, u)), cw = Math.max(-s.dp, Math.min(s.dp, w))
      const eu = u - cu, ew = w - cw, d = Math.hypot(eu, ew)
      if (d < rayon) {
        if (d > 1e-6) return { nx: (eu * sa + ew * ca) / d, nz: (eu * ca - ew * sa) / d, enfoncement: rayon - d }
        // centre dans la boîte : sortir par le côté le plus proche
        const su = s.dl - Math.abs(u), sw = s.dp - Math.abs(w)
        return su < sw ? { nx: Math.sign(u) * sa, nz: Math.sign(u) * ca, enfoncement: su + rayon } : { nx: Math.sign(w) * ca, nz: -Math.sign(w) * sa, enfoncement: sw + rayon }
      }
    }
  }
  return null
}

/** Rond-point posé sur le virage le plus serré : centre, rayon de l'îlot, entrée (indice). */
export function rondPoint(piste) {
  const n = piste.n
  let i = 0
  for (let k = 0; k < n; k++) if (Math.abs(courbure(piste, k, 12)) > Math.abs(courbure(piste, i, 12))) i = k
  const [A, B, C] = [-12, 0, 12].map((d) => piste.points[(i + d + n) % n])
  const d = 2 * (A[0] * (B[1] - C[1]) + B[0] * (C[1] - A[1]) + C[0] * (A[1] - B[1]))
  const sq = (p) => p[0] ** 2 + p[1] ** 2
  const cx = (sq(A) * (B[1] - C[1]) + sq(B) * (C[1] - A[1]) + sq(C) * (A[1] - B[1])) / d
  const cz = (sq(A) * (C[0] - B[0]) + sq(B) * (A[0] - C[0]) + sq(C) * (B[0] - A[0])) / d
  const R = Math.hypot(cx - B[0], cz - B[1])
  return { i, cx, cz, rayonIle: Math.max(4, R - DEMI_LARGEUR - 2), rayonExt: R + DEMI_LARGEUR, entree: (i - 24 + n) % n }
}

/**
 * Taxi devant toi, dans le même sens. De temps en temps il s'arrête net pour prendre un client :
 * il faut freiner à temps et garder ses distances (règle des 2 secondes).
 */
export class Taxi {
  constructor(piste, hasard = Math.random) {
    this.piste = piste; this.hasard = hasard
    let L = 0
    for (let i = 0; i < piste.n; i++) { const a = piste.points[i], b = piste.points[(i + 1) % piste.n]; L += Math.hypot(a[0] - b[0], a[1] - b[1]) }
    this.ecart = L / piste.n
    this.actif = false; this.attente = 2; this.s = 0; this.lat = 0; this.v = 0; this.vCroisiere = 11
    this.etat = 'roule'; this.minuteur = 0
    this.arrets = [] // [{ i, decalage }] feux, [{ i, peage: true }] péage : le taxi s'y arrête comme toi
    this.paye = -1; this.guichet = 0
  }
  /** Vitesse permise par le prochain feu (orange ou rouge) ou péage devant le taxi (m/s). */
  vitesseArret(t, dt) {
    const n = this.piste.n
    for (const a of this.arrets) {
      const d = (a.i - this.s + n) % n // en points avant la ligne
      if (d > 15) continue
      if (a.peage) {
        if (this.paye === a.i) continue
        if (d < 1.5 && this.v < 0.5) { this.guichet += dt; if (this.guichet > 2) { this.paye = a.i; this.guichet = 0 } } // il paie 2 s
        return Math.max(0, (d - 1) * this.ecart * 0.8)
      }
      if (d > 0.3 && etatFeu(t + (a.decalage ?? 0)) !== 'vert') return Math.max(0, (d - 1) * this.ecart * 0.8)
    }
    return Infinity
  }
  apparaitre(iJoueur) {
    this.s = (iJoueur + 30 + this.hasard() * 20) % this.piste.n
    this.lat = 3; this.vCroisiere = 9 + this.hasard() * 4; this.v = this.vCroisiere // voie de droite
    this.actif = true; this.etat = 'roule'; this.minuteur = 3 + this.hasard() * 4
  }
  position() {
    const { points, normales, n } = this.piste
    const k = Math.floor(this.s) % n, f = this.s - Math.floor(this.s), k2 = (k + 1) % n
    const cx = points[k][0] + (points[k2][0] - points[k][0]) * f, cz = points[k][1] + (points[k2][1] - points[k][1]) * f
    return [cx + normales[k][0] * this.lat, cz + normales[k][1] * this.lat, Math.atan2(points[k2][0] - points[k][0], points[k2][1] - points[k][1])]
  }
  /** joueur : { x, z, i, vitesse (m/s) }. Renvoie 'choc', 'trop_pres', 'freine' (il pile devant toi) ou null. */
  maj({ x, z, i, vitesse, t = 0, libre = Infinity }, dt) {
    const n = this.piste.n
    if (!this.actif) { this.attente -= dt; if (this.attente <= 0) this.apparaitre(i); return null }
    this.minuteur -= dt
    if (this.etat === 'roule' && this.minuteur <= 0) { this.etat = 'arret'; this.minuteur = 4 } // un client lui fait signe
    else if (this.etat === 'arret' && this.minuteur <= 0) { this.etat = 'roule'; this.minuteur = 6 + this.hasard() * 6 }
    const cible = this.etat === 'arret' ? 0 : Math.min(this.vCroisiere, (this.vArret = Math.min(this.vitesseArret(t, dt), vitessePourArret(libre))))
    this.v += Math.max(-(libre < Infinity ? 14 : 9) * dt, Math.min(3 * dt, cible - this.v)) // freinage brutal, redémarrage doux
    this.s = (this.s + (this.v * dt) / this.ecart) % n
    const devant = (this.s - i + n) % n // en points devant le joueur
    if (devant > n / 2 && n - devant > 20) { this.actif = false; this.attente = 3; return null } // doublé et loin derrière
    const [tx, tz] = this.position()
    if (Math.hypot(tx - x, tz - z) < 2.8) {
      const r = this.etat === 'arret' || vitesse > this.v + 1 ? 'choc' : null
      if (r) { this.s = (this.s + 3) % n; return r } // le taxi est poussé
    }
    const distance = devant < n / 2 ? devant * this.ecart : Infinity
    if ((this.etat === 'arret' || this.vArret < 3) && distance < 40) return 'freine' // client, feu rouge ou péage
    if (distance < Math.max(6, vitesse * 1.5) && vitesse > 3) return 'trop_pres' // moins de 1,5 s derrière lui
    return null
  }
}

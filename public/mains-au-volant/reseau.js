/**
 * Petit réseau de neurones (perceptron multicouche) entraîné dans le navigateur sur TES gestes.
 * Entrée : les 21 points d'une main (MediaPipe), normalisés → 42 nombres.
 * Couche cachée ReLU, sortie softmax (une probabilité par geste), descente de gradient par mini-lots.
 * Aucune dépendance : tout est écrit ici pour qu'on puisse lire comment ça marche.
 */

export const GESTES_IA = ['aucun', 'poing', 'ouverte', 'deux', 'trois', 'pouce_haut', 'pouce_bas']
export const NOMS_GESTES = {
  aucun: '✋ main de profil / rien', poing: '✊ poing (gaz)', ouverte: '🖐 main ouverte (frein)', deux: '✌️ deux doigts (frein à main)',
  trois: '🤟 trois doigts (nitro)', pouce_haut: '👍 pouce en haut (marche avant)', pouce_bas: '👎 pouce en bas (marche arrière)',
}

/** Points de la main → 42 nombres : poignet à l'origine, taille de la main ramenée à 1 (la distance à la caméra ne compte plus). */
export function normaliser(points) {
  const [x0, y0] = points[0]
  const echelle = Math.hypot(points[9][0] - x0, points[9][1] - y0) || 1e-6
  const v = new Float32Array(42)
  points.forEach((p, k) => { v[2 * k] = (p[0] - x0) / echelle; v[2 * k + 1] = (p[1] - y0) / echelle })
  return v
}

/** Générateur pseudo-aléatoire reproductible (mêmes poids de départ à chaque essai). */
export const hasardGraine = (graine = 42) => () => ((graine = (graine * 1664525 + 1013904223) >>> 0) / 2 ** 32)

export class ReseauGestes {
  constructor(entrees = 42, cachees = 32, classes = GESTES_IA, hasard = hasardGraine()) {
    this.classes = classes; this.entrees = entrees; this.cachees = cachees
    const k = classes.length
    const init = (n, fanIn) => Float32Array.from({ length: n }, () => (hasard() * 2 - 1) * Math.sqrt(6 / fanIn)) // He/Glorot
    this.W1 = init(entrees * cachees, entrees); this.b1 = new Float32Array(cachees)
    this.W2 = init(cachees * k, cachees); this.b2 = new Float32Array(k)
  }

  /** Propagation avant : renvoie { h (couche cachée), p (probabilités) }. */
  avant(x) {
    const { entrees: E, cachees: H, W1, b1, W2, b2 } = this, K = this.classes.length
    const h = new Float32Array(H)
    for (let j = 0; j < H; j++) { let s = b1[j]; for (let i = 0; i < E; i++) s += x[i] * W1[i * H + j]; h[j] = s > 0 ? s : 0 }
    const z = new Float32Array(K)
    for (let c = 0; c < K; c++) { let s = b2[c]; for (let j = 0; j < H; j++) s += h[j] * W2[j * K + c]; z[c] = s }
    const m = Math.max(...z); let somme = 0
    for (let c = 0; c < K; c++) { z[c] = Math.exp(z[c] - m); somme += z[c] }
    for (let c = 0; c < K; c++) z[c] /= somme
    return { h, p: z }
  }

  predire(x) {
    const { p } = this.avant(x)
    let c = 0; for (let k = 1; k < p.length; k++) if (p[k] > p[c]) c = k
    return { geste: this.classes[c], confiance: p[c], probas: p }
  }

  /** Une époque de descente de gradient (entropie croisée), mini-lots mélangés. Renvoie la perte moyenne. */
  epoque(X, Y, { taux = 0.05, lot = 16, hasard = Math.random } = {}) {
    const { entrees: E, cachees: H, W1, b1, W2, b2 } = this, K = this.classes.length
    const ordre = X.map((_, i) => i)
    for (let i = ordre.length - 1; i > 0; i--) { const j = Math.floor(hasard() * (i + 1)); [ordre[i], ordre[j]] = [ordre[j], ordre[i]] }
    let perte = 0
    for (let d = 0; d < ordre.length; d += lot) {
      const idx = ordre.slice(d, d + lot)
      const gW1 = new Float32Array(W1.length), gb1 = new Float32Array(H), gW2 = new Float32Array(W2.length), gb2 = new Float32Array(K)
      for (const n of idx) {
        const x = X[n], y = Y[n], { h, p } = this.avant(x)
        perte -= Math.log(p[y] + 1e-9)
        const dz = Float32Array.from(p); dz[y] -= 1 // dérivée softmax + entropie croisée
        const dh = new Float32Array(H)
        for (let j = 0; j < H; j++) {
          for (let c = 0; c < K; c++) { gW2[j * K + c] += h[j] * dz[c]; dh[j] += W2[j * K + c] * dz[c] }
          if (h[j] <= 0) dh[j] = 0 // ReLU
        }
        for (let c = 0; c < K; c++) gb2[c] += dz[c]
        for (let i = 0; i < E; i++) if (x[i]) for (let j = 0; j < H; j++) gW1[i * H + j] += x[i] * dh[j]
        for (let j = 0; j < H; j++) gb1[j] += dh[j]
      }
      const f = taux / idx.length
      for (let q = 0; q < W1.length; q++) W1[q] -= f * gW1[q]
      for (let q = 0; q < W2.length; q++) W2[q] -= f * gW2[q]
      for (let q = 0; q < H; q++) b1[q] -= f * gb1[q]
      for (let q = 0; q < K; q++) b2[q] -= f * gb2[q]
    }
    return perte / X.length
  }

  versJSON() { return { classes: this.classes, entrees: this.entrees, cachees: this.cachees, W1: [...this.W1], b1: [...this.b1], W2: [...this.W2], b2: [...this.b2] } }
  static depuisJSON(o) {
    const r = new ReseauGestes(o.entrees, o.cachees, o.classes)
    r.W1 = Float32Array.from(o.W1); r.b1 = Float32Array.from(o.b1); r.W2 = Float32Array.from(o.W2); r.b2 = Float32Array.from(o.b2)
    return r
  }
}

/** Sépare les exemples : 80 % pour apprendre, 20 % pour vérifier sur des gestes que le réseau n'a jamais vus. */
export function separer(exemples, part = 0.2, hasard = hasardGraine(7)) {
  const melange = [...exemples].sort(() => hasard() - 0.5)
  const nVal = Math.max(1, Math.round(melange.length * part))
  return { validation: melange.slice(0, nVal), apprentissage: melange.slice(nVal) }
}

/** Précision et matrice de confusion (lignes = vrai geste, colonnes = geste prédit). */
export function evaluer(reseau, exemples) {
  const K = reseau.classes.length, M = Array.from({ length: K }, () => new Array(K).fill(0))
  let bons = 0
  for (const { x, y } of exemples) { const c = reseau.classes.indexOf(reseau.predire(x).geste); M[y][c]++; if (c === y) bons++ }
  return { precision: exemples.length ? bons / exemples.length : 0, matrice: M }
}

// Les règles : décider si la personne est concentrée. Ni caméra ni page ici, donc testable avec node.
/** état -> délai avant l'alerte (en secondes), message affiché et dit, nom dans le bilan */
export const REGLES = {
  telephone: { delai: 1.5, dit: 'Pose ton téléphone.', nom: 'Téléphone' },
  yeux: { delai: 1.5, dit: 'Tes yeux se ferment. Fais une pause.', nom: 'Yeux fermés' },
  ailleurs: { delai: 3, dit: 'Regarde ton écran.', nom: 'Regard ailleurs' },
  absent: { delai: 5, dit: 'Reviens à ton bureau.', nom: 'Absence' },
}
export const CALIBRAGE = 3, RAPPEL = 8
const MEMOIRE = 1 // le détecteur rate parfois une image. Plus court que le délai du téléphone : une seule erreur ne déclenche rien

/** Points du visage MediaPipe : coin, 2 en haut, coin, 2 en bas. */
export const OEILS = [[33, 160, 158, 133, 153, 144], [362, 385, 387, 263, 373, 380]]

/** p : points du visage en pixels. Rend [ouverture des yeux, gauche-droite, haut-bas]. */
export function mesurer(p) {
  const d = (a, b) => Math.hypot(p[a].x - p[b].x, p[a].y - p[b].y)
  return [
    OEILS.reduce((s, [a, b, c, e, f, g]) => s + (d(b, g) + d(c, f)) / (2 * d(a, e)), 0) / 2,
    (p[1].x - p[234].x) / (p[454].x - p[234].x || 1), // le nez entre les deux joues
    (p[1].y - p[10].y) / (p[152].y - p[10].y || 1), // le nez entre le front et le menton
  ]
}

const mediane = (l) => l.sort((a, b) => a - b)[l.length >> 1]
const zero = () => Object.fromEntries(Object.keys(REGLES).map((k) => [k, 0]))

export class Suivi {
  temps = { concentre: 0, ...zero() }
  alertes = zero()
  #essais = []; #debut = null; #dernier = null; #telephone = -99; #cause = null; #depuis = 0; #rappel = -99
  repere = null // les mesures quand la personne regarde son écran

  recalibrer() { this.repere = this.#debut = this.#dernier = null; this.#essais = [] }

  #trouver(t, m) {
    if (t - this.#telephone < MEMOIRE) return 'telephone'
    if (!m) return 'absent'
    const [o, c, h] = this.repere
    if (Math.abs(m[1] - c) > 0.17 || Math.abs(m[2] - h) > 0.1) return 'ailleurs' // avant les yeux : de profil, ils paraissent fermés
    return m[0] < 0.65 * o ? 'yeux' : null
  }

  /** t en secondes. Rend { etat, message } : etat vaut calibrage, concentre, attention ou une clé de REGLES. */
  maj(t, mesures, telephone = false) {
    if (!this.repere) {
      if (mesures) {
        this.#debut ??= t; this.#essais.push(mesures)
        if (t - this.#debut >= CALIBRAGE) this.repere = [0, 1, 2].map((k) => mediane(this.#essais.map((e) => e[k]))) // la médiane ignore les clignements
      }
      return { etat: 'calibrage' }
    }
    const dt = Math.min(1, t - (this.#dernier ?? t)); this.#dernier = t // au-delà d'une seconde, l'ordinateur était en veille
    if (telephone) this.#telephone = t
    const cause = this.#trouver(t, mesures)
    if (cause !== this.#cause) { this.#cause = cause; this.#depuis = t; this.#rappel = -99 }
    const confirmee = cause && t - this.#depuis >= REGLES[cause].delai
    this.temps[confirmee ? cause : 'concentre'] += dt
    if (!confirmee) return { etat: cause ? 'attention' : 'concentre' }
    if (t - this.#rappel < RAPPEL) return { etat: cause }
    if (this.#rappel < 0) this.alertes[cause]++
    this.#rappel = t
    return { etat: cause, message: REGLES[cause].dit }
  }

  get score() { const total = Object.values(this.temps).reduce((a, b) => a + b); return total ? Math.round(100 * this.temps.concentre / total) : 100 }
}

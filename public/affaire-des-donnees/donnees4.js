// Données de la course-poursuite : les questions des panneaux et le tirage des obstacles.
/** q : question, choix : [texte du panneau, bonne réponse ?], dit : l'explication. */
export const QUESTIONS = [
  { q: 'Son téléphone touche trois antennes. Suis la plus récente !', choix: [['21 h 04'], ['21 h 11', true], ['20 h 58']], dit: '21 h 11 : la donnée la plus récente dit où il est maintenant.' },
  { q: 'Il court vers l’antenne où le signal monte. Laquelle ?', choix: [['88 → 61'], ['30 → 72', true], ['45 → 44']], dit: 'De 30 à 72 : on suit la tendance, pas le plus grand nombre de départ.' },
  { q: 'Un de ces paiements ne ressemble pas aux autres. Lequel ?', choix: [['2 000 F'], ['1 500 F'], ['950 000 F', true]], dit: '950 000 F : une valeur qui sort des habitudes est une anomalie.' },
  { q: 'Trois témoins. Lequel est le plus sûr ?', choix: [['1 sur 2'], ['9 sur 10', true], ['3 sur 5']], dit: '9 sur 10, c’est 90 %. 3 sur 5, c’est seulement 60 %.' },
  { q: 'Une de ces dates est impossible. Passe dessous !', choix: [['28/02'], ['31/04', true], ['30/06']], dit: 'Avril n’a que 30 jours : le 31/04 est une erreur à nettoyer.' },
  { q: 'Ventes : 2, 3, 3, 4, 90. Quelle est la valeur du milieu ?', choix: [['20'], ['3', true], ['90']], dit: '3 : la valeur du milieu résiste au 90, la moyenne non.' },
]

/** Une rangée d'obstacles : toujours une issue, soit une voie libre, soit un saut. */
export function rangee(hasard, n) {
  const pris = [null, null, null], libre = Math.floor(hasard() * 3), combien = hasard() < Math.min(0.65, 0.25 + n * 0.03) ? 2 : 1, autres = [0, 1, 2].filter((v) => v !== libre)
  if (hasard() < 0.5) autres.reverse()
  for (const v of autres.slice(0, combien)) pris[v] = ['carton', 'barriere', 'charrette', 'auto'][Math.floor(hasard() * 4)]
  return { pris, libre, billet: hasard() < 0.6 ? libre : null }
}

/**
 * Quiz du code de la route, en 4 niveaux comme le permis : 8 questions, 6 bonnes réponses pour débloquer le suivant.
 * Une question : { niveau, panneau? (dessiné par le jeu), question, bonne, mauvaises[3], explication }.
 */
export const QUESTIONS = [
  // Débutant : limitations, virages, feux, ralentisseur, police, rond-point
  { niveau: 0, panneau: { type: 'limite', valeur: 50 }, question: 'Que veut dire ce panneau ?', bonne: 'Vitesse limitée à 50 km/h', mauvaises: ['Vitesse conseillée de 50 km/h', 'Distance de 50 m avant un danger', 'Vitesse minimale de 50 km/h'], explication: 'Le cercle rouge = interdiction : on ne dépasse pas 50 km/h jusqu’au prochain panneau.' },
  { niveau: 0, panneau: { type: 'virage_droite' }, question: 'Que t’annonce ce panneau ?', bonne: 'Un virage dangereux à droite', mauvaises: ['Une route qui tourne à gauche', 'Obligation de tourner à droite', 'Une sortie à droite'], explication: 'Triangle rouge = danger. On ralentit AVANT le virage, pas dedans.' },
  { niveau: 0, panneau: { type: 'giratoire' }, question: 'À l’entrée d’un rond-point, tu dois…', bonne: 'Ralentir et céder le passage à ceux qui tournent déjà', mauvaises: ['Accélérer pour t’insérer', 'Klaxonner pour prévenir', 'Avoir la priorité sur ceux qui tournent'], explication: 'Ceux qui sont déjà dans l’anneau sont prioritaires. Dans le jeu : 30 km/h maximum à l’entrée.' },
  { niveau: 0, panneau: { type: 'ralentisseur' }, question: 'À quelle vitesse passer un ralentisseur (dos d’âne) ?', bonne: '30 km/h maximum', mauvaises: ['50 km/h', 'Le plus vite possible', 'À l’arrêt complet'], explication: 'Au-dessus de 30 km/h, ça secoue fort et ça abîme la voiture.' },
  { niveau: 0, question: 'Le feu passe à l’orange et tu es loin de la ligne. Tu…', bonne: 'T’arrêtes avant la ligne', mauvaises: ['Accélères pour passer', 'Continues normalement', 'Klaxonnes'], explication: 'L’orange veut dire « arrête-toi », sauf si tu es trop près pour freiner sans danger.' },
  { niveau: 0, question: 'Le feu est rouge, des piétons traversent devant toi. Tu…', bonne: 'Restes arrêté·e derrière la ligne blanche', mauvaises: ['Avances doucement entre eux', 'Klaxonnes pour qu’ils se pressent', 'Passes si personne ne vient en face'], explication: 'Rouge = arrêt. Les piétons traversent pendant ton rouge.' },
  { niveau: 0, panneau: { type: 'police' }, question: 'Un policier te fait signe de t’arrêter. Que vérifie-t-il d’abord dans le jeu ?', bonne: 'Ta ceinture (ou ton casque à moto)', mauvaises: ['Ta radio', 'Tes phares', 'La couleur de ta voiture'], explication: 'Sans ceinture ou sans casque : −3 points, et tu ne repars qu’une fois attaché·e.' },
  { niveau: 0, question: 'Comment freiner avec les mains dans le jeu ?', bonne: 'Ouvrir les mains (2 mains = freinage fort)', mauvaises: ['Fermer les poings', 'Lever les pouces', 'Retirer les mains'], explication: 'Poing = gaz, mains ouvertes = frein, pas de main = roue libre.' },
  { niveau: 0, question: 'Un taxi devant toi s’arrête souvent. Quelle distance garder ?', bonne: 'Au moins 2 secondes', mauvaises: ['Une demi-seconde', 'Un mètre', 'Aucune, il va repartir'], explication: 'Quand il passe un poteau, compte « un… deux… » avant de passer le même poteau.' },
  // Intermédiaire : STOP, passage piéton, radar, travaux, marché, bus scolaire
  { niveau: 1, panneau: { type: 'stop' }, question: 'Au panneau STOP, tu dois…', bonne: 'Marquer un arrêt complet avant la ligne', mauvaises: ['Ralentir à 20 km/h', 'T’arrêter seulement si quelqu’un vient', 'Klaxonner et passer'], explication: 'Arrêt complet obligatoire, même si la route est vide. Sinon −4 points.' },
  { niveau: 1, panneau: { type: 'pieton' }, question: 'Un piéton s’engage sur le passage. Tu…', bonne: 'T’arrêtes et le laisses traverser', mauvaises: ['Passes avant lui', 'Le contournes', 'Fais un appel de phares'], explication: 'Le piéton qui traverse ou s’apprête à traverser est prioritaire.' },
  { niveau: 1, panneau: { type: 'radar' }, question: 'Que t’annonce ce panneau ?', bonne: 'Un contrôle de vitesse automatique', mauvaises: ['Une caméra de surveillance du trafic', 'Un péage', 'Un photographe touristique'], explication: 'Vérifie ton compteur : le radar flashe au-dessus de la limite.' },
  { niveau: 1, panneau: { type: 'travaux' }, question: 'Ce panneau annonce…', bonne: 'Des travaux : une voie peut être fermée', mauvaises: ['Une route fermée définitivement', 'Une zone de pique-nique', 'Un garage'], explication: 'Ralentis et prépare-toi à contourner le chantier.' },
  { niveau: 1, panneau: { type: 'limite', valeur: 30, marche: true }, question: 'Tu traverses un marché au bord de la route. Le bon réflexe ?', bonne: 'Rouler à 30 km/h, prêt·e à freiner', mauvaises: ['Klaxonner en continu', 'Garder 50 km/h si personne n’est sur la route', 'Rouler au milieu pour éviter les étals'], explication: 'Des piétons traversent sans regarder : vitesse basse et pied prêt à freiner.' },
  { niveau: 1, panneau: { type: 'bus_scolaire' }, question: 'Un bus scolaire est arrêté au bord de la route. Tu…', bonne: 'Passes à 30 km/h maximum en t’écartant', mauvaises: ['Accélères pour le dépasser vite', 'Klaxonnes pour prévenir les enfants', 'Passes normalement'], explication: 'Un enfant peut surgir devant le bus.' },
  { niveau: 1, question: 'Tu entends une sirène et vois une ambulance dans ton rétroviseur. Tu…', bonne: 'Te serres à droite pour la laisser passer', mauvaises: ['Accélères devant elle', 'Freines fort au milieu de la route', 'Changes de voie vers la gauche'], explication: 'Facilite le passage des véhicules prioritaires, sans freinage brusque.' },
  { niveau: 1, question: 'Une moto remonte la file à ta gauche. Tu…', bonne: 'Gardes ta trajectoire sans te déporter', mauvaises: ['Te décales à gauche pour la bloquer', 'Freines d’un coup', 'Ouvres ta portière'], explication: 'Regarde ton rétro avant tout écart : une moto arrive vite et passe près.' },
  // Confirmé : cédez le passage, zone école, panneaux de danger
  { niveau: 2, panneau: { type: 'cedez' }, question: 'Que veut dire ce panneau ?', bonne: 'Cédez le passage', mauvaises: ['Stop obligatoire', 'Route prioritaire', 'Sens interdit'], explication: 'Ralentis fort (20 km/h max dans le jeu) et laisse passer ceux de la route principale.' },
  { niveau: 2, panneau: { type: 'limite', valeur: 30, ecole: true }, question: 'Zone école : quelle vitesse ?', bonne: '30 km/h', mauvaises: ['50 km/h', '20 km/h seulement aux heures de classe', 'Aucune limite'], explication: 'Des enfants peuvent traverser à tout moment.' },
  { niveau: 2, panneau: { type: 'glissant' }, question: 'Ce panneau annonce…', bonne: 'Une chaussée glissante', mauvaises: ['Une route en lacets', 'Une voiture en panne', 'Un parking'], explication: 'Freine doucement et tourne sans à-coups.' },
  { niveau: 2, panneau: { type: 'animaux' }, question: 'Ce panneau annonce…', bonne: 'Un passage d’animaux', mauvaises: ['Une ferme à visiter', 'Un zoo', 'Une interdiction aux animaux'], explication: 'Un animal peut surgir : ralentis et regarde les bas-côtés.' },
  { niveau: 2, panneau: { type: 'depassement_interdit' }, question: 'Que veut dire ce panneau ?', bonne: 'Dépassement interdit', mauvaises: ['Route à double sens', 'Voie réservée aux voitures', 'Interdit aux voitures rouges'], explication: 'Reste derrière les autres véhicules jusqu’à la fin de l’interdiction.' },
  { niveau: 2, panneau: { type: 'priorite_droite' }, question: 'À cette intersection, qui est prioritaire ?', bonne: 'Les véhicules qui viennent de ta droite', mauvaises: ['Toi, tu es sur la grande route', 'Ceux qui viennent de gauche', 'Le plus rapide'], explication: 'Priorité à droite : ralentis et regarde à droite.' },
  { niveau: 2, question: 'Sous la pluie, ta distance de freinage…', bonne: 'Est plus longue : freine plus tôt', mauvaises: ['Est la même', 'Est plus courte', 'Ne dépend que des pneus neufs'], explication: 'Moins d’adhérence = plus de mètres pour s’arrêter.' },
  // Expert : cas pièges
  { niveau: 3, question: 'Un camion ou un bus (permis C, D) freine…', bonne: 'Sur une distance plus longue qu’une voiture', mauvaises: ['Plus court, il est plus lourd', 'Pareil qu’une voiture', 'Seulement avec le frein à main'], explication: 'Plus de masse = plus d’élan. Anticipe davantage.' },
  { niveau: 3, question: 'Une voiture en panne avec un triangle rouge sur ta voie. Tu…', bonne: 'Ralentis et la contournes largement', mauvaises: ['Passes à côté sans ralentir', 'T’arrêtes derrière et attends', 'Klaxonnes'], explication: 'Le triangle est posé avant : il t’annonce le danger en avance.' },
  { niveau: 3, question: 'Une vache traverse la route. Tu…', bonne: 'Ralentis fort et la contournes doucement', mauvaises: ['Klaxonnes pour la faire partir', 'Gardes ta vitesse', 'Passes en rasant'], explication: 'Un animal peut bouger d’un coup : ne le surprends pas.' },
  { niveau: 3, question: 'Combien de points a le permis dans le jeu au départ d’un examen ?', bonne: '12 points', mauvaises: ['6 points', '20 points', '100 points'], explication: 'Chaque faute retire des points ; il faut garder assez de points pour réussir.' },
  { niveau: 3, question: 'Faire un créneau, c’est…', bonne: 'Se garer en marche arrière entre deux voitures', mauvaises: ['Doubler deux voitures', 'Faire demi-tour', 'S’arrêter au feu'], explication: 'On recule en braquant vers le trottoir, puis on redresse.' },
  { niveau: 3, question: 'Avant de changer de voie, tu dois d’abord…', bonne: 'Regarder ton rétroviseur et mettre le clignotant', mauvaises: ['Accélérer', 'Klaxonner', 'Freiner fort'], explication: 'Une moto ou une ambulance peut arriver derrière toi.' },
]

export const CLE_QUIZ = 'mains-au-volant-quiz'
export const QUESTIONS_PAR_QUIZ = 8, REUSSITE_QUIZ = 6

export function lireQuiz(stockage) {
  try { return { debloque: 0, meilleurs: {}, ...JSON.parse(stockage.getItem(CLE_QUIZ)) } } catch { return { debloque: 0, meilleurs: {} } }
}

/** Tire 8 questions pour un niveau : surtout de ce niveau, complétées par les niveaux d'avant ; réponses mélangées. */
export function tirerQuiz(niveau, hasard = Math.random) {
  const melange = (l) => l.map((x) => [hasard(), x]).sort((a, b) => a[0] - b[0]).map((x) => x[1])
  const ici = melange(QUESTIONS.filter((q) => q.niveau === niveau)), avant = melange(QUESTIONS.filter((q) => q.niveau < niveau))
  return [...ici, ...avant].slice(0, QUESTIONS_PAR_QUIZ).map((q) => ({ ...q, choix: melange([q.bonne, ...q.mauvaises]) }))
}

/** Enregistre un résultat ; renvoie true si le niveau suivant vient de se débloquer. */
export function noterQuiz(stockage, niveau, bonnes, nbNiveaux = 4) {
  const etat = lireQuiz(stockage)
  etat.meilleurs[niveau] = Math.max(etat.meilleurs[niveau] ?? 0, bonnes)
  const debloque = bonnes >= REUSSITE_QUIZ && etat.debloque === niveau && niveau < nbNiveaux - 1
  if (debloque) etat.debloque = niveau + 1
  stockage.setItem(CLE_QUIZ, JSON.stringify(etat))
  return debloque
}

// La formation : six petits exercices pour apprendre à lire un tableau. Aucune erreur ne coûte de points.
import { argent } from './donnees.js'
import { VENTES, moyenne, milieu } from './donnees3.js'
import { el, segments, tableau } from './outils.js'

function exercices(zone, { gagner, rater }) {
  let n = 0, vue = 'tout', groupe = 'ligne'; const carte = el('div.exercice', { 'aria-live': 'polite' }), place = el('div')
  const non = (t) => rater(0, 'kacou', t), par = (q) => VENTES.filter((v) => v.qui === q).reduce((s, v) => s + v.montant, 0)
  const reussi = (t) => { n++; if (n === EX.length) return gagner(); peindre(t) }
  const choix = (l) => el('div.rang', {}, l.map(([t, r]) => el('button', { type: 'button', onclick: () => (r === true ? reussi(t) : non(r)) }, t)))
  const touche = (bon, dit) => (v) => (bon(v) ? reussi() : non(dit(v)))
  const EX = [
    { mot: 'Lire', quoi: 'Une ligne raconte une vente : l’heure, la vendeuse, le produit, le montant. Touche la ligne des crevettes vendues par Awa.', ligne: touche((v) => v.produit === 'Crevettes', (v) => `Cette ligne, c’est ${v.qui} qui vend : ${v.produit}. Lis la colonne « Produit » et cherche « Crevettes ».`) },
    { mot: 'Trier', quoi: 'Touche le titre « Montant » deux fois : le plus grand passe en haut. Puis touche la ligne de la plus grosse vente.', ligne: touche((v) => v.montant === 90000, (v) => `${argent(v.montant)}, ce n’est pas la plus grosse. Trie par montant : la plus grosse sera tout en haut.`) },
    { mot: 'Filtrer', quoi: 'Filtrer, c’est cacher ce qui ne t’intéresse pas. Garde seulement l’après-midi, et compte les lignes. Combien de ventes après midi ?', outil: () => segments([['tout', 'Toute la journée'], ['matin', 'Le matin'], ['soir', 'Après midi']], vue, (v) => { vue = v; lignes() }), reponses: [['3', 'Choisis « Après midi », puis regarde le nombre de lignes, en haut du tableau.'], ['4', true], ['9', 'Neuf, c’est toute la journée. Choisis « Après midi » pour cacher les ventes du matin.']] },
    { mot: 'Regrouper', quoi: 'Regrouper, c’est additionner toutes les lignes d’une même personne. Regroupe par vendeuse. Combien Awa a-t-elle vendu en tout ?', outil: () => segments([['ligne', 'Vente par vente'], ['qui', 'Par vendeuse']], groupe, (v) => { groupe = v; lignes() }), reponses: [[argent(6000), 'Ça, c’est une seule de ses ventes. Choisis « Par vendeuse » pour les additionner toutes.'], [argent(par('Awa')), true], [argent(90000), 'Ça, c’est la vente de Rokia. Choisis « Par vendeuse » et lis la ligne d’Awa.']] },
    { mot: 'Se méfier', quoi: `La moyenne des ventes est de ${argent(moyenne(VENTES.map((v) => v.montant)))}. La vente du milieu est de ${argent(milieu(VENTES.map((v) => v.montant)))}. Au marché, à quoi ressemble une vente normale ?`, reponses: [[`Environ ${argent(13000)}`, 'Regarde : aucune vente n’est proche de 13 000 F. Un seul pagne à 90 000 F a tiré la moyenne vers le haut.'], [`Environ ${argent(3500)}`, true]] },
    { mot: 'Douter', quoi: 'Rokia n’a qu’une seule vente dans ce tableau : 90 000 F. Peut-on dire que Rokia gagne plus que les autres, tous les jours ?', reponses: [['Oui, c’est écrit', 'C’est écrit pour un seul jour, et une seule vente. Demain, peut-être qu’il n’y en aura aucune.'], ['Non, elle gagne moins', 'On n’en sait rien non plus. Une seule ligne ne permet pas de conclure, ni dans un sens, ni dans l’autre.'], ['On ne peut pas savoir', true]] },
  ]
  const brut = tableau([['Heure', (v) => `${v.h} h`, (v) => v.h], ['Vendeuse', (v) => v.qui], ['Produit', (v) => v.produit], ['Montant', (v) => argent(v.montant), (v) => v.montant, 'n']], { voir: (v) => EX[n]?.ligne?.(v), fichier: 'marche_du_jour.csv' })
  const groupes = tableau([['Vendeuse', (g) => g.qui], ['Ventes', (g) => g.n, (g) => g.n, 'n'], ['Total', (g) => argent(g.t), (g) => g.t, 'n']], { fichier: 'par_vendeuse.csv' })
  function lignes() {
    if (groupe === 'qui') { place.replaceChildren(groupes.e); return groupes.montrer(['Awa', 'Salimata', 'Rokia'].map((qui) => ({ qui, n: VENTES.filter((v) => v.qui === qui).length, t: par(qui) }))) }
    place.replaceChildren(brut.e); brut.montrer(VENTES.filter((v) => vue === 'tout' || (vue === 'soir') === (v.h >= 12)))
  }
  function peindre() { const E = EX[n]; vue = 'tout'; groupe = 'ligne'; carte.replaceChildren(el('p.etape', {}, `Exercice ${n + 1} sur ${EX.length}`), el('h3', {}, E.mot), el('p', {}, E.quoi), ...(E.outil ? [E.outil()] : []), ...(E.reponses ? [choix(E.reponses)] : [])); lignes() }
  zone.append(carte, place); peindre()
}

export const ETAPES = [
  { lieu3d: 'commissariat', heure: 'jour', guide: 'kacou', titre: 'Ton premier jour', objectif: 'Apprends les gestes de base avec un petit tableau de neuf lignes.', monter: exercices, places: { kacou: [-0.8, -1, -0.1], awa: [-12.4, -2.6, 0.3] },
    rue: { awa: ['C’est ton premier jour ? Moi, je vends du poisson. Le commandant t’attend, au commissariat, juste à côté.'] },
    intro: [['kacou', 'Bienvenue. Ici, on ne court pas après les voleurs : on les trouve dans les fichiers. Je t’ai préparé un petit tableau, les ventes d’un jour de marché. Va à l’ordinateur.']],
    consigne: 'Prends ton temps. Ici, une erreur ne coûte rien.',
    indices: [['kacou', 'Un tableau se lit comme un cahier : une ligne, c’est un événement ; une colonne, c’est une information.'], ['kacou', 'Les boutons au-dessus du tableau changent ce que tu vois. Essaie-les tous, tu ne peux rien casser.']],
    bravo: 'Tu sais lire des données', preuve: ['Lire, trier, filtrer, regrouper : avec ces quatre gestes, tu peux déjà résoudre beaucoup d’enquêtes.', 'Et tu sais qu’une moyenne peut mentir : une seule très grosse vente suffit à la fausser.'],
    technique: 'les bases de l’analyse de données. La valeur du milieu s’appelle la médiane : elle résiste aux valeurs extrêmes.', fin: ['kacou', 'Parfait. Une vraie affaire t’attend.'] },
]

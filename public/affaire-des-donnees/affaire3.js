// Affaire 3 : ils vont partir (l'opérateur : appels pièges, clients qui partent, promotion inutile)
import { heure, argent } from './donnees.js'
import * as D from './donnees2.js'
import { el, svg, petit, segments, tableau, panier, basculer } from './outils.js'

/* ---------- Étape 1 : les appels pièges ---------- */
function pieges(zone, { gagner, rater }) {
  const pris = new Set(), place = el('div'), info = el('p.note'); let vue = 'brut'
  const epingler = (n) => { basculer(pris, n); maj() }, duree = (s) => (s < 60 ? `${s} s` : petit.matches ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : `${Math.floor(s / 60)} min ${String(s % 60).padStart(2, '0')}`)
  const lot = panier((n) => n, epingler, () => {
    const faux = [...pris].find((n) => !D.PIEGES.includes(n))
    if (faux) return rater(10, 'ines', faux === D.CENTRE ? 'Celui-là appelle beaucoup de monde, oui. Mais il parle trois minutes à chaque fois : c’est le service clients de la banque.' : faux === D.LIVREUR ? 'Il rappelle souvent les mêmes personnes, et il leur parle une trentaine de secondes. C’est un livreur.' : faux === D.INQUIET ? 'Des appels très courts, c’est vrai. Mais toujours vers la même personne : quelqu’un d’inquiet qui n’arrive pas à joindre un proche.' : 'Ce numéro n’a rien de spécial. Le voleur appelle beaucoup de gens différents, et raccroche tout de suite.')
    if (pris.size < 3) return rater(5, 'ines', `Juste, mais il en manque. Ils se partagent le travail : il y a trois numéros, tu en as ${pris.size}.`)
    gagner()
  }, 'Bloquer ces numéros', 3)
  const VUES = { brut: 'Appel par appel', de: 'Par numéro qui appelle', vers: 'Par numéro appelé' }, colNum = (t) => [[t, (g) => g.numero], ['Appels', (g) => g.n, (g) => -g.n, 'n'], [petit.matches ? 'Gens' : 'Personnes différentes', (g) => g.gens, (g) => -g.gens, 'n'], [petit.matches ? 'Durée' : 'Durée habituelle', (g) => duree(g.duree), (g) => g.duree, 'n']]
  const tables = { brut: tableau([['Heure', (a) => heure(a.m), (a) => a.m], ['Appelle', (a) => a.de], ['Appelé', (a) => a.vers], ['Durée', (a) => duree(a.duree), (a) => a.duree, 'n']], { fichier: 'appels_du_soir.csv' }), de: tableau(colNum('Qui appelle'), { pris: (g) => pris.has(g.numero), epingler: (g) => epingler(g.numero), fichier: 'appels_par_numero.csv' }), vers: tableau(colNum('Appelé'), { fichier: 'appels_recus.csv' }) }
  zone.append(el('div.champ', {}, 'Regrouper', segments(Object.entries(VUES), vue, (v) => { vue = v; maj() })), info, place, lot.e)
  function maj() {
    info.textContent = vue === 'brut' ? `${D.APPELS.length} appels entre 18 h et 22 h. Ligne par ligne, on ne voit rien.` : 'Une ligne par numéro. Touche un titre de colonne pour trier.'
    if (place.firstChild !== tables[vue].e) place.replaceChildren(tables[vue].e); tables[vue].montrer(vue === 'brut' ? D.APPELS : D.regrouper(vue)); lot.montrer([...pris])
  }
  maj()
}

/* ---------- Étape 2 : qui va partir ? ---------- */
function courbe(mois) {
  const m = Math.max(...mois) * 1.1, X = (i) => 4 + i * 18, Y = (v) => 30 - v / m * 26
  return svg('svg', { viewBox: '0 0 98 34', class: 'courbe', role: 'img', 'aria-label': mois.map((v) => argent(v)).join(', ') }, svg('path', { d: mois.map((v, i) => `${i ? 'L' : 'M'}${X(i)} ${Y(v)}`).join(''), fill: 'none', stroke: '#2f6b55', 'stroke-width': 2.5, 'stroke-linejoin': 'round' }), svg('circle', { cx: X(5), cy: Y(mois[5]), r: 3.5, fill: '#cf2118' }))
}
function partants(zone, { gagner, rater }) {
  const pris = new Set(), place = el('div'); let calcul = 'total', t
  const epingler = (a) => { if (!pris.has(a) && pris.size >= D.PARTANTS) return; basculer(pris, a); maj() }
  const lot = panier((a) => a.nom, epingler, () => {
    const faux = [...pris].find((a) => !a.part)
    if (faux) return rater(10, 'serge', { petit: `${faux.nom} recharge peu, mais depuis toujours. C’est un petit client fidèle, pas un client qui part.`, creux: `${faux.nom} a eu un mois vide, puis tout est revenu comme avant. Un voyage, sûrement.`, plaint: `${faux.nom} se plaint, c’est vrai, mais recharge de plus en plus. Les gens qui se plaignent veulent souvent rester !`, monte: `${faux.nom} recharge de plus en plus. Aucune raison de partir.` }[faux.type] ?? `${faux.nom} ne change pas ses habitudes. Cherche ceux qui baissent mois après mois.`)
    if (pris.size < D.PARTANTS) return rater(5, 'serge', `D’accord pour ces ${pris.size}. Mais j’ai du temps pour ${D.PARTANTS} appels, et ${D.PARTANTS} clients sont en train de partir.`)
    gagner()
  }, 'Donner la liste à Serge', D.PARTANTS)
  const refaire = () => { const [titre, f] = D.CALCULS[calcul]; t = tableau([[petit.matches ? 'Calcul' : titre, (a) => (calcul === 'pente' ? `${f(a)} %` : petit.matches ? argent(f(a)).slice(0, -2) : argent(f(a))), f, 'n'], ['Client', (a) => a.nom], ['6 mois', (a) => courbe(a.mois), (a) => a.mois[0]], ['Plaintes', (a) => a.plaintes, (a) => -a.plaintes, 'n large']], { pris: (a) => pris.has(a), epingler, fichier: 'recharges_6_mois.csv' }); place.replaceChildren(t.e) }
  zone.append(el('div.champ', {}, 'Calculer pour chaque client', segments(Object.entries(D.CALCULS).map(([k, v]) => [k, v[0]]), calcul, (v) => { calcul = v; refaire(); maj() })), el('p.note', {}, `La courbe montre les recharges des 6 derniers mois. Point rouge : le mois dernier. Tu peux épingler ${D.PARTANTS} clients.`), place, lot.e)
  const maj = () => { t.montrer(D.ABONNES); lot.montrer([...pris]) }
  refaire(); maj()
}

/* ---------- Étape 3 : le bonus ---------- */
function bonus(zone, { gagner, rater }) {
  let colonne = ''; const COL = { '': 'Tout le monde', ville: 'Par ville', genre: 'Femme ou homme', anciennete: 'Par ancienneté' }, place = el('div')
  zone.append(el('div.champ', {}, 'Comparer', segments(Object.entries(COL), colonne, (v) => { colonne = v; maj() })), el('p.note', {}, `${D.CLIENTS_BONUS.length} clients. Barre : part des clients toujours là trois mois après.`), place,
    el('div.rang.apres', {}, el('button.fort', { type: 'button', onclick: () => rater(15, 'ines', 'C’est ce que dit le directeur. Mais à qui avait-on envoyé ce bonus ? Compare des clients qui se ressemblent avant de conclure.') }, 'Le bonus marche'), el('button.fort', { type: 'button', onclick: tester }, 'Le bonus ne change rien')))
  const barre = (texte, pct, [n, oui], c) => el('div', {}, el('span', {}, texte), el('span.b', {}, el('u' + c, { style: { width: `${pct}%` } }), el('em' + (pct < 60 ? '.dehors' : ''), { style: pct < 60 ? { left: `calc(${pct}% + 8px)` } : {} }, `${pct} % (${oui} sur ${n})`)))
  function maj() { place.replaceChildren(el('div.ecran', {}, el('div.barres.deux', {}, D.comparerBonus(colonne).flatMap((x) => [el('h3', {}, x.nom), barre('Avec bonus', x.pAvec, x.avec, ''), barre('Sans bonus', x.pSans, x.sans, '.gris')])))) }
  function tester() {
    const CHOIX = [['Les clients les plus fidèles, pour les remercier.', 'C’est exactement l’erreur du bonus. Les fidèles restent de toute façon : on croirait encore que ça marche.'], ['Ceux qui demandent à être appelés.', 'Ceux qui demandent un appel tiennent déjà à nous. On comparerait des gens motivés avec les autres.'], ['On tire au sort : la moitié est appelée, l’autre non.', true], ['Tout le monde d’un coup, pour aller plus vite.', 'Si on appelle tout le monde, avec qui va-t-on comparer ? On ne saura jamais si l’appel a servi.']]
    zone.replaceChildren(el('h2', {}, 'Tester la prochaine idée'), el('p.objectif', {}, 'Serge propose autre chose : un conseiller appelle le client. Pour savoir si ça marche, qui doit recevoir l’appel ?'), el('div.cartes', {}, CHOIX.map(([t, r]) => el('button', { type: 'button', onclick: () => (r === true ? gagner(['Trois mois plus tard, sur 400 clients tirés au sort : 168 restés sur 200 avec l’appel, 142 sur 200 sans. Treize points d’écart. Cette fois, on peut y croire.']) : rater(10, 'ines', r)) }, t))))
    if (innerWidth <= 900) scrollTo(0, 0)
  }
  maj()
}

export const ETAPES = [
  { lieu3d: 'telecom', heure: 'jour', guide: 'ines', titre: 'Une sonnerie, et plus rien', objectif: 'Trouve les 3 numéros qui piègent les clients de Lagune Télécom.', monter: pieges,
    rue: { grace: ['Hier, un numéro m’a appelée. Une seule sonnerie. J’ai rappelé, et tout mon crédit est parti !'] }, places: { grace: [9.6, -2.5, 0.2] },
    intro: [['ines', 'Des centaines de clients ont reçu un appel d’une seule seconde. Ils rappellent, et le rappel leur coûte tout leur crédit. Voici les appels d’une seule soirée.'], ['kacou', 'Les voleurs sont trois numéros, perdus au milieu des vrais appels. Trouve-les, et je les coupe ce soir.']],
    consigne: 'Ligne par ligne, tu n’y arriveras pas. Regroupe les appels par numéro, puis cherche le comportement d’un voleur.',
    indices: [['ines', 'Regroupe par numéro qui appelle, puis trie par nombre d’appels.'], ['ines', 'Un voleur appelle beaucoup de personnes différentes, et raccroche après une ou deux secondes. Il faut les deux signes en même temps.']],
    bravo: 'Trois numéros coupés', preuve: ['Chacun appelait plus de trente personnes différentes en une soirée, pendant une ou deux secondes.', 'Le service clients, le livreur et une personne inquiète leur ressemblaient un peu. Un seul signe ne suffisait pas.'],
    technique: 'regrouper des lignes pour résumer un comportement. Un appel ne dit rien, cent appels du même numéro racontent une histoire.', fin: ['ines', 'C’est coupé. Dans la vraie vie, un numéro inconnu qui sonne une seule fois, on ne le rappelle pas. Mais j’ai un autre souci : des clients s’en vont.'] },
  { lieu3d: 'boutique', heure: 'jour', guide: 'serge', titre: 'Ils vont partir', objectif: `Trouve les ${D.PARTANTS} clients qui sont en train de quitter l’opérateur, avant qu’il soit trop tard.`, monter: partants,
    rue: { issa: ['Moi, je recharge toujours la même petite somme. Je ne compte pas partir. Ça, votre ordinateur le comprend ?'] }, places: { issa: [8, -2.2, 0], ines: [0.8, -0.2, -0.5], serge: [-2.6, -1.5, 0.15] },
    intro: [['serge', 'Depuis l’affaire Hervé, c’est moi le superviseur ! Les clients ne disent jamais au revoir : un jour, ils ne rechargent plus. Je peux en appeler huit aujourd’hui. Pas un de plus.'], ['ines', 'Voici quarante clients et leurs recharges sur six mois. Personne n’est encore parti, mais certains glissent doucement.']],
    consigne: 'Un petit client n’est pas un client qui part. Compare chacun à ce qu’il faisait avant.',
    indices: [['serge', 'Regarde les courbes. Un creux d’un seul mois, ça arrive. Moi, je veux celles qui descendent et ne remontent pas.'], ['ines', 'Calcule le dernier mois comparé au premier, puis trie. Les plus petits pourcentages arrivent en haut.']],
    bravo: 'Huit clients rattrapés', preuve: ['Leurs recharges avaient fondu des deux tiers en quatre mois, sans un mot.', 'Le total et le dernier mois mentaient : ils montraient surtout les petits clients, fidèles depuis toujours.'],
    technique: 'prédire un départ en fabriquant la bonne colonne. C’est la tendance qui parle, pas la taille.', fin: ['serge', 'Six sur huit restent ! Deux avaient juste un problème de réseau. Le directeur, lui, dit qu’il suffit d’envoyer des bonus.'] },
  { lieu3d: 'telecom', heure: 'nuit', guide: 'ines', titre: 'Le bonus magique', objectif: 'Dis si le bonus envoyé aux clients les a vraiment fait rester.', monter: bonus,
    rue: { serge: ['J’ai distribué les bonus moi-même. Enfin, surtout aux anciens clients, ceux que je connais bien.'] }, places: { serge: [11.4, -2.4, 0.4], ines: [1.9, -0.9, -0.2], kacou: [3.9, 0.3, -0.5] },
    intro: [['ines', 'Le directeur est fier : avec le bonus, 81 % des clients restent. Sans bonus, seulement 58 %. Il veut dépenser dix millions de plus. Moi, j’ai un doute.'], ['kacou', 'Quand un chiffre est trop beau, je demande toujours : qui a-t-on compté ?']],
    consigne: 'Coupe les clients en groupes qui se ressemblent, et regarde si le bonus fait encore une différence dans chaque groupe.',
    indices: [['ines', 'Serge a surtout donné le bonus aux clients qu’il connaît depuis longtemps.'], ['ines', 'Regarde par ancienneté. Dans chaque groupe, compare la barre avec bonus et la barre sans bonus.']],
    bravo: 'Dix millions sauvés', preuve: ['À ancienneté égale, le bonus ne change rien : 90 % contre 90 %, 70 % contre 70 %, 40 % contre 40 %.', 'Il avait été envoyé surtout aux anciens, qui seraient restés de toute façon.'],
    technique: 'comparer ce qui est comparable, puis tester par tirage au sort. C’est la seule façon simple de savoir si une action a vraiment servi.', fin: ['ines', 'Le directeur a pâli, puis il a signé pour les appels. Tu veux un bureau ici ?'] },
]

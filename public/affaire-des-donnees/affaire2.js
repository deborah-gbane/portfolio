// Affaire 2 : à qui prêter ? (la banque accorde, règle, puis contrôle ses prêts)
import { argent } from './donnees.js'
import * as D from './donnees2.js'
import { el, svg, segments, panier, largeur } from './outils.js'

/* ---------- Étape 1 : huit dossiers ---------- */
function dossiers(zone, { gagner, rater }) {
  const compte = { dettes: false, recu: false }, avis = new Map(), cartes = el('div.dossiers')
  const case_ = (cle, texte) => el('label.coche', {}, el('input', { type: 'checkbox', onchange: (e) => { compte[cle] = e.target.checked; maj() } }), texte)
  const bouton = el('button.fort', { type: 'button', onclick: () => {
    const faux = D.DEMANDES.find((d) => avis.get(d) !== d.bon); if (faux) return rater(10, 'mariam', faux.pourquoi); gagner()
  } })
  zone.append(el('div.croise', {}, el('p', {}, 'La part du revenu qui partirait en remboursements, calculée avec :'), el('div.rang', {}, case_('dettes', 'Les dettes déjà en cours'), case_('recu', 'L’argent vraiment reçu, pas le revenu déclaré')), el('p.note', {}, 'Règle de la banque : jamais plus de 33 %.')), cartes, el('div.apres', {}, bouton))
  function maj() {
    cartes.replaceChildren(...D.DEMANDES.map((d) => {
      const p = D.part(d, compte), ligne = (t, v) => [el('dt', {}, t), el('dd', {}, v)]
      return el('div.dossier', {}, el('h3', {}, d.nom), el('p', {}, d.metier), el('p.demande', {}, `Demande ${argent(d.montant)} sur ${d.duree} mois`),
        el('dl', {}, ligne('Revenu déclaré', argent(d.declare)), ligne('Reçu sur le compte', argent(d.recu)), ligne('Dettes en cours', `${argent(d.encours)} / mois`), ligne('Ce prêt coûterait', `${argent(d.mensualite)} / mois`)), el('p', {}, 'Passé : ', el('strong', {}, d.passe)),
        el('p.part' + (p > 33 ? '.trop' : ''), {}, el('b', {}, `${p} %`), p > 33 ? ' du revenu : trop' : ' du revenu'), segments([[true, 'Prêter'], [false, 'Refuser']], avis.get(d), (v) => { avis.set(d, v); fin() }))
    })); fin()
  }
  const fin = () => { const r = 8 - avis.size; bouton.disabled = r > 0; bouton.textContent = r ? `Encore ${r} dossier${r > 1 ? 's' : ''}` : 'Rendre mes décisions' }
  maj()
}

/* ---------- Étape 2 : la règle ---------- */
function regle(zone, { gagner, rater }) {
  let taux = 65, retards = 5; const place = el('div.ecran'), chiffres = el('div.chiffres', { 'aria-live': 'polite' }), t1 = el('span'), t2 = el('span')
  const reglage = (texte, max, min, valeur, changer) => el('label', {}, texte, el('input', { type: 'range', min, max, step: 1, value: valeur, oninput: (e) => { changer(+e.target.value); maj() } }))
  zone.append(el('div.outils', {}, reglage(t1, 65, 5, 65, (v) => { taux = v }), reglage(t2, 5, 0, 5, (v) => { retards = v })), chiffres, place, el('p.note', {}, 'Rond vert : prêt remboursé. Croix rouge : prêt jamais remboursé. La zone claire est ce que ta règle accepte.'),
    el('button.fort', { type: 'button', onclick: () => {
      const b = D.bilan(D.ANCIENS, taux, retards); if (b.gain >= D.OBJECTIF) { const n = D.bilan(D.NOUVEAUX, taux, retards); return gagner([`Ta règle : au plus ${taux} % du revenu et ${retards} retard${retards > 1 ? 's' : ''}. Essayée ensuite sur 100 nouveaux prêts qu’elle n’avait jamais vus : ${argent(n.gain)} gagnés. Elle marche aussi sur l’avenir.`]) }
      if (!b.oui) return rater(5, 'mariam', 'Avec cette règle, on ne prête à personne. Zéro risque, mais zéro client et zéro gain. Une banque sert à prêter.')
      rater(10, 'mariam', b.perdus > b.oui * 0.12 ? `Il reste ${b.perdus} prêts jamais remboursés dans ta zone. Un seul mange le gain de cinq bons prêts. Serre encore un peu la règle.` : `Tu refuses ${b.rates} personnes qui auraient remboursé. La règle est trop dure : desserre-la un peu.`)
    } }, 'Proposer cette règle'))
  function maj() {
    t1.textContent = `Part du revenu : ${taux} % au plus`; t2.textContent = `Retards passés : ${retards} au plus`; const b = D.bilan(D.ANCIENS, taux, retards)
    chiffres.replaceChildren(...[[argent(b.gain), `gagnés, il en faut ${argent(D.OBJECTIF)}`, b.gain >= D.OBJECTIF ? 'bon' : 'mal'], [b.oui, 'prêts remboursés'], [b.perdus, 'prêts perdus'], [b.rates, 'bons clients refusés']].map(([v, t, c]) => el('div' + (c ? '.' + c : ''), {}, el('b', {}, String(v)), t)))
    const W = largeur(), H = 360, g = 34, bas = 34, X = (v) => g + (v - 4) / 62 * (W - g - 12), Y = (v) => H - bas - (v + 0.5) / 6 * (H - bas - 12), s = svg('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': 'Anciens prêts selon la part du revenu et les retards' })
    s.append(svg('rect', { x: g, y: 12, width: W - g - 12, height: H - bas - 12, fill: '#0d1b17' }), svg('rect', { x: g, y: Y(retards + 0.5), width: X(taux + 0.5) - g, height: H - bas - Y(retards + 0.5), fill: '#1d4a3c', stroke: '#ffd6a0', 'stroke-width': 2.5, rx: 4 }))
    for (let k = 0; k < 6; k++) s.append(svg('text', { x: g - 10, y: Y(k) + 4, 'text-anchor': 'end' }, String(k))); for (let k = 10; k <= 60; k += 10) s.append(svg('text', { x: X(k), y: H - 14, 'text-anchor': 'middle' }, `${k} %`))
    for (const p of D.ANCIENS) { const x = X(p.taux), y = Y(p.retards - 0.36 + p.jeu * 0.72), dedans = p.taux <= taux && p.retards <= retards, o = dedans ? 1 : 0.38; s.append(p.rembourse ? svg('circle', { cx: x, cy: y, r: 5, fill: '#6fdcb0', opacity: o }) : svg('path', { d: `M${x - 5} ${y - 5}l10 10m0 -10l-10 10`, stroke: '#ff6b57', 'stroke-width': 3, opacity: o })) }
    place.replaceChildren(s)
  }
  maj()
}

/* ---------- Étape 3 : la machine injuste ---------- */
function injustice(zone, { gagner, rater }) {
  let colonne = 'metier', solides = false; const pris = new Set(), place = el('div'), info = el('p.note')
  const epingler = (c) => { pris.has(c) ? pris.delete(c) : pris.add(c); maj() }
  const lot = panier((c) => D.COLONNES[c], epingler, () => {
    const faux = [...pris].find((c) => !D.INJUSTES.includes(c))
    if (faux) return rater(10, 'mariam', `${D.COLONNES[faux]} ? Les écarts viennent des dossiers : certains demandent plus, ou ont plus de retards. Compare des dossiers aussi solides, et l’écart disparaît presque.`)
    if (pris.size < 2) return rater(5, 'mariam', `J’ai enlevé la colonne « ${D.COLONNES[[...pris][0]]} » et relancé la machine. Elle refuse toujours les mêmes personnes ! Une autre colonne lui souffle la même information.`)
    gagner()
  }, 'Retirer ces colonnes', 2)
  zone.append(el('div.outils', {}, el('div.champ', {}, 'Comparer les réponses par', segments(Object.entries(D.COLONNES), colonne, (c) => { colonne = c; maj() }))), el('label.coche', {}, el('input', { type: 'checkbox', onchange: (e) => { solides = e.target.checked; maj() } }), 'Garder seulement les dossiers aussi solides (moins de 33 %, aucun retard)'), info, place, el('p.note', {}, 'La machine utilise ces cinq colonnes. Épingle celles qu’il faut lui retirer.'), lot.e)
  function maj() {
    const l = D.acceptation(colonne, solides), n = l.reduce((s, x) => s + x.n, 0); info.textContent = `${n} demandes. Barre : part des personnes à qui la machine a dit oui.`
    place.replaceChildren(el('div.ecran', {}, el('div.barres.deux', {}, l.map((x) => el('div', {}, el('span', {}, x.nom), el('span.b', {}, el('u', { style: { width: `${x.pct}%` } }), el('em' + (x.pct < 22 ? '.dehors' : ''), { style: x.pct < 22 ? { left: `calc(${x.pct}% + 8px)` } : {} }, `${x.pct} %, soit ${x.oui} sur ${x.n}`))))), el('div.rang.colonne', {}, el('button.pin', { type: 'button', 'aria-pressed': String(pris.has(colonne)), onclick: () => epingler(colonne) }, pris.has(colonne) ? 'Retirer l’épingle' : `Épingler « ${D.COLONNES[colonne]} »`))))
    lot.montrer([...pris])
  }
  maj()
}

export const ETAPES = [
  { lieu3d: 'banque', heure: 'jour', guide: 'mariam', titre: 'Huit dossiers sur la table', objectif: 'Décide à qui la Banque du Palmier peut prêter, sans mettre personne en difficulté.', monter: dossiers,
    rue: { awa: ['Tu vas à la banque ? J’ai demandé un petit prêt pour acheter un congélateur. J’ai toujours remboursé, moi.'] }, places: { awa: [-12.2, -2.7, 0.3] },
    intro: [['mariam', 'Hervé est en prison, mais la banque ne dort pas. Huit personnes demandent un prêt ce matin. Dis oui trop vite, et elles se noient. Dis non trop vite, et elles perdent leur chance.'], ['grace', 'Moi, je voudrais une deuxième machine à coudre. Je gagne peu, mais je ne dois rien à personne.']],
    consigne: 'Méfie-toi du revenu écrit sur la demande. Regarde ce qui arrive sur le compte, et ce que la personne rembourse déjà.',
    indices: [['mariam', 'Coche les deux cases : les dettes en cours, et l’argent vraiment reçu. Deux dossiers changent du tout au tout.'], ['mariam', 'Quand le pourcentage est bon, lis quand même le passé. Un retard de cinq jours, ce n’est pas grave. Un prêt jamais fini, si.']],
    bravo: 'Quatre oui, quatre non', preuve: ['Oui à Kader, Grâce, Awa et Yao. Grâce et Awa gagnent peu, mais elles demandent peu et ne doivent presque rien.', 'Non à Estelle, déjà très endettée, à Moussa, dont le revenu déclaré n’arrive jamais, à Franck et à Béatrice.'],
    technique: 'choisir les bonnes variables. Le revenu seul ne dit rien : il faut le rapport entre ce qui sort et ce qui entre vraiment.', fin: ['grace', 'Ma deuxième machine ! Je vais pouvoir prendre une apprentie. Merci d’avoir regardé mon compte, et pas seulement mon métier.'] },
  { lieu3d: 'banque', heure: 'soir', guide: 'mariam', titre: 'La bonne règle', objectif: 'Règle les deux curseurs pour que la banque gagne au moins 1 800 000 F sur ses 200 anciens prêts.', monter: regle,
    rue: { kacou: ['Une règle trop dure refuse les honnêtes gens. Une règle trop molle ruine la banque. Trouve le milieu.'] }, places: { kacou: [1.2, -2.4, 0.2] },
    intro: [['mariam', 'Il arrive deux cents dossiers par semaine. Impossible de tout lire à la main. Il nous faut une règle. Voici deux cents anciens prêts : on sait déjà qui a remboursé.']],
    consigne: 'Un prêt remboursé rapporte 60 000 F. Un prêt perdu en coûte 300 000. Bouge les curseurs et regarde qui entre dans la zone claire.',
    indices: [['mariam', 'Une seule limite ne suffit pas. Il faut serrer les deux curseurs.'], ['mariam', 'Presque tous ceux qui ont deux retards ou plus finissent par ne pas rembourser. Et au-dessus d’un tiers du revenu, les croix rouges arrivent.']],
    bravo: 'Une règle qui tient', preuve: ['Tu as accepté de refuser quelques bons clients pour éviter des pertes qui coûtent cinq fois plus cher.'],
    technique: 'régler un seuil de décision. Il y a deux sortes d’erreurs, elles n’ont pas le même prix, et on vérifie toujours la règle sur des données neuves.', fin: ['mariam', 'Parfait. Une société nous a vendu une machine qui décide toute seule, avec plus de colonnes. Mais des clients se plaignent déjà.'] },
  { lieu3d: 'commissariat', heure: 'soir', guide: 'kacou', titre: 'La machine qui disait non', objectif: 'Trouve toutes les colonnes qui rendent la machine injuste.', monter: injustice,
    rue: { grace: ['Ma cousine habite au Port. Même métier que moi, même revenu, aucune dette. La machine lui a dit non en deux secondes.'] }, places: { grace: [-9.9, -2.4, 0.3], mariam: [1.3, -0.4, -0.5], issa: [2.9, -1.1, -0.3], kacou: [-0.8, -1, -0.1] },
    intro: [['issa', 'J’habite au Port. Je travaille jour et nuit, je n’ai aucune dette. La machine m’a refusé sans explication. Mon voisin aussi. Et son frère aussi.'], ['mariam', 'La société jure que sa machine est neutre, parce que c’est une machine. Voici ses 240 dernières réponses. Je veux savoir ce qu’elle a appris.']],
    consigne: 'Comparer tout le monde ne suffit pas. Compare des gens qui ont des dossiers aussi solides : s’il reste un grand écart, c’est injuste.',
    indices: [['mariam', 'Coche la case des dossiers aussi solides, puis passe les cinq colonnes une par une. Où reste-t-il un énorme écart ?'], ['issa', 'Tout le monde au Port a son compte à l’agence 58. C’est la seule du quartier.']],
    bravo: 'Refusés pour leur adresse', preuve: ['À dossier égal, la machine dit oui à plus de 95 % des autres quartiers, et presque jamais au Port.', 'Retirer « Quartier » ne suffisait pas : l’agence 58, c’est le Port sous un autre nom. Il fallait retirer les deux.'],
    technique: 'chercher un biais. Une machine copie les injustices de ses exemples, et une colonne innocente peut en cacher une autre.', fin: ['issa', 'Ils m’ont rappelé. C’est oui. Ce n’était pas moi le problème, c’était mon adresse.'] },
]

// Affaire 4 : l'argent qui tourne (banque, niveau avancé : nettoyer, suivre un réseau, lire un histogramme)
import { argent } from './donnees.js'
import * as D from './donnees3.js'
import { el, svg, petit, segments, tableau, panier, basculer, largeur, bouge, defiler } from './outils.js'

/* ---------- Étape 1 : nettoyer ---------- */
function nettoyer(zone, { gagner, rater }) {
  let vuReste = 0, vuEcart = 0; const pris = new Set(), chiffres = el('div.chiffres.trois', { 'aria-live': 'polite' }), epingler = (v) => { basculer(pris, v); maj() }
  const t = tableau([['Réf.', (v) => v.ref], ['Date', (v) => (petit.matches ? v.d.replace(' mars', '/03') : v.d), (v) => parseInt(v.d)], ['Client', (v) => v.client || '(vide)'], ['Montant', (v) => (petit.matches ? argent(v.montant).slice(0, -2) : argent(v.montant)), (v) => v.montant, 'n']], { pris: (v) => pris.has(v), epingler, fichier: 'virements_mars.csv' })
  const lot = panier((v) => `${v.ref}, ${v.client || 'sans nom'}`, epingler, () => {
    const copie = (v) => D.VIREMENTS_SALES.filter((x) => x.ref === v.ref).length > 1, faux = [...pris].find((v) => !v.sale && !copie(v)), deux = ['V-103', 'V-115'].find((r) => [...pris].filter((v) => v.ref === r).length > 1)
    if (deux) return rater(5, 'mariam', `Tu as retiré les deux lignes ${deux}. Le virement a bien existé une fois : il faut garder une des deux lignes.`)
    if (faux) return rater(10, 'mariam', faux.client === 'Boulangerie Sika' ? 'V-104 et V-105 se ressemblent, mais ce ne sont pas des copies : elles ont deux références différentes. La boulangerie a payé deux fois, c’est permis.' : `La ligne ${faux.ref} est normale : une vraie date, un client, un montant possible.`)
    if (pris.size < D.SALES) return rater(5, 'mariam', `Bien vu, mais le fichier est encore sale. Il y a ${D.SALES} lignes à retirer, tu en as ${pris.size}. Cherche aussi les dates impossibles et les cases vides.`)
    gagner()
  }, 'Nettoyer le fichier', D.SALES)
  zone.append(chiffres, t.e, lot.e)
  function maj() {
    // une seule des deux copies suffit : retirer l'une ou l'autre revient au même
    const reste = D.total(D.VIREMENTS_SALES.filter((v) => !pris.has(v))), ecart = reste - D.OFFICIEL
    chiffres.replaceChildren(...[[argent(reste), 'total de ton fichier'], [argent(D.OFFICIEL), 'vrai total, vérifié par la banque'], [ecart ? argent(ecart) : 'Aucun', 'écart entre les deux', ecart ? 'mal' : 'bon']].map(([v, l, c]) => el('div' + (c ? '.' + c : ''), {}, el('b', {}, v), l))); const [b1, , b3] = chiffres.querySelectorAll('b'); defiler(b1, vuReste || reste, reste, argent); if (ecart) defiler(b3, vuEcart || ecart, ecart, argent); vuReste = reste; vuEcart = ecart; t.montrer(D.VIREMENTS_SALES); lot.montrer([...pris])
  }
  maj()
}

/* ---------- Étape 2 : suivre l'argent ---------- */
function reseau(zone, { gagner, rater }) {
  let mini = 0, chemin = [], ferme = false; const place = el('div.ecran.reseau'), dit = el('span'), note = el('p.note', { role: 'status' }), detail = el('div')
  const nom = (c) => D.COMPTES[c][0], court = (v) => `${(v / 1e6).toLocaleString('fr-FR', { maximumFractionDigits: 2 })} M`
  const montrer = el('button.fort', { type: 'button', onclick: () => {
    const r = D.jugerBoucle(chemin); if (r === 'juste') return gagner()
    rater(10, 'mariam', r === 'petite' ? 'C’est bien une boucle, mais avec de toutes petites sommes. Des commerçants qui se paient entre eux, c’est normal. Monte le montant minimum.' : 'L’argent fait bien un tour, mais regarde les jours : un virement part avant que le précédent soit arrivé. Ou alors une grosse partie disparaît en route. Ce n’est pas le même argent.')
  } }, 'Montrer cette boucle')
  const choisir = (c) => {
    if (ferme) { chemin = []; ferme = false }
    if (!chemin.length) { chemin = [c]; note.textContent = `Tu pars de ${nom(c)}. Suis une flèche qui en sort.`; return maj() }
    const d = chemin.at(-1), f = D.virement(d, c); if (c === d) { chemin.pop(); note.textContent = chemin.length ? `Retour à ${nom(chemin.at(-1))}.` : ''; return maj() }
    if (!f) { note.textContent = `Aucun argent ne va de ${nom(d)} vers ${nom(c)}. Suis le sens des flèches.`; return }
    if (c === chemin[0] && chemin.length > 2) { ferme = true; note.textContent = `La boucle est fermée : l’argent est revenu chez ${nom(c)}. Vérifie les jours et les montants.` } else if (chemin.includes(c)) { note.textContent = `Tu es déjà passé par ${nom(c)}.`; return } else { chemin.push(c); note.textContent = `${nom(d)} envoie ${argent(f[3])} à ${nom(c)}, le ${f[2]} mars.` }
    maj()
  }
  zone.append(el('div.outils', {}, el('label', {}, dit, el('input', { type: 'range', min: 0, max: 5000000, step: 250000, value: 0, oninput: (e) => { mini = +e.target.value; maj() } })), el('button', { type: 'button', onclick: () => { chemin = []; ferme = false; note.textContent = ''; maj() } }, 'Effacer le chemin')), place, note, detail, montrer)
  function maj() {
    dit.textContent = `Cacher les virements de moins de ${argent(mini)}`; montrer.disabled = !ferme
    const W = 100, H = petit.matches ? 112 : 58, X = (c) => 11 + D.COMPTES[c][1] * 0.78, Y = (c) => 5 + D.COMPTES[c][2] * (H - 12) / 100, pas = chemin.map((c, k) => [c, chemin[k + 1] ?? (ferme ? chemin[0] : null)]).filter((x) => x[1])
    const dessus = (f) => pas.some(([a, b]) => a === f[0] && b === f[1]), s = svg('svg', { viewBox: `0 0 ${W} ${H}`, role: 'group', 'aria-label': 'Comptes et virements' })
    s.append(svg('defs', {}, ...[['n', '#4f8a75'], ['r', '#ffd6a0']].map(([i, c]) => svg('marker', { id: `fl${i}`, viewBox: '0 0 10 10', refX: 8, refY: 5, markerWidth: 4.5, markerHeight: 4.5, orient: 'auto-start-reverse' }, svg('path', { d: 'M0 0L10 5L0 10z', fill: c })))))
    const sommes = [], traits = D.FLUX.filter((f) => f[3] >= mini || dessus(f)).sort((a, b) => dessus(a) - dessus(b))
    for (const f of traits) {
      const [a, b] = f, x1 = X(a), y1 = Y(a), x2 = X(b), y2 = Y(b), d = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / d, uy = (y2 - y1) / d, c = 4, mx = (x1 + x2) / 2 + uy * c, my = (y1 + y2) / 2 - ux * c, la = dessus(f)
      s.append(svg('path', { d: `M${x1 + ux * 3} ${y1 + uy * 3}Q${mx} ${my} ${x2 - ux * 4} ${y2 - uy * 4}`, fill: 'none', stroke: la ? '#ffd6a0' : '#4f8a75', 'stroke-width': 0.25 + f[3] / 1e7 * 1.1, opacity: la ? 1 : 0.75, 'marker-end': `url(#fl${la ? 'r' : 'n'})`, class: la ? 'flux' : '' }))
      if (bouge) s.append(svg('circle', { r: 0.5 + f[3] / 1e7 * 0.6, fill: la ? '#fff3df' : '#ffd6a0', class: 'piece' }, svg('animateMotion', { dur: `${(d / 14).toFixed(1)}s`, repeatCount: 'indefinite', path: `M${x1 + ux * 3} ${y1 + uy * 3}Q${mx} ${my} ${x2 - ux * 4} ${y2 - uy * 4}` }))) // l'argent qui voyage
      if (la) sommes.push(svg('text', { x: mx + uy * 1.5, y: my - ux * 1.5, 'text-anchor': petit.matches ? 'middle' : uy > 0.5 ? 'start' : uy < -0.5 ? 'end' : 'middle', class: 'somme' }, `${f[2]} mars, ${court(f[3])}`))
    }
    // sur grand écran, les noms vont vers l'extérieur du dessin, loin des flèches
    const cote = (c) => { const [, x, y] = D.COMPTES[c], d = petit.matches ? 0 : x > 70 ? 1 : x < 20 ? -1 : 0; return svg('text', { x: X(c) + d * 4, y: Y(c) + (d ? 0.7 : y < 35 || (petit.matches && c === 'livreur') ? -4 : 6.2), 'text-anchor': ['end', 'middle', 'start'][d + 1] }, nom(c)) }
    for (const c of Object.keys(D.COMPTES)) {
      const la = chemin.includes(c), g = svg('g', { role: 'button', tabindex: 0, 'aria-label': `${nom(c)}${la ? ', dans ton chemin' : ''}`, class: 'compte-rond' }, svg('circle', { cx: X(c), cy: Y(c), r: 6, fill: 'transparent' }), svg('circle', { cx: X(c), cy: Y(c), r: 2.6, fill: la ? '#ff6b57' : '#6fdcb0', stroke: c === chemin[0] ? '#ffffff' : '#0a1512', 'stroke-width': 0.7 }), cote(c))
      g.onclick = () => choisir(c); g.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); choisir(c); place.querySelector(`[aria-label^="${nom(c)}"]`)?.focus() } }; s.append(g)
    }
    s.append(...sommes); place.replaceChildren(s)
    detail.replaceChildren(...(pas.length ? [el('ol.suivi', {}, pas.map(([a, b]) => { const f = D.virement(a, b); return el('li', {}, `${f[2]} mars : ${nom(a)} envoie ${argent(f[3])} à ${nom(b)}`) }))] : []))
  }
  maj()
}

/* ---------- Étape 3 : l'histogramme ---------- */
function marches(zone, { gagner, rater }) {
  let agence = 'Plateau', pas = 400000, choisie = null, dessine; const place = el('div.ecran'), dit = el('span'), TAILLES = [400000, 200000, 100000, 50000], note = el('p.note', { role: 'status' })
  const montrer = el('button.fort', { type: 'button', onclick: () => {
    if (agence === 'Marché') return rater(10, 'mariam', 'Il y a bien un pic au Marché, mais à 500 000 F tout rond : ce sont les frais d’école, tout le monde paie la même somme. Cherche un pic collé à la limite.')
    if (agence !== D.FAUTIVE) return rater(10, 'mariam', `Les dépôts de l’agence ${agence} descendent doucement avant la limite, sans paquet bizarre. Compare avec les autres agences.`)
    if (choisie.de < 800000 || choisie.de >= D.LIMITE) return rater(5, 'mariam', 'C’est la bonne agence, mais pas la bonne barre. Les fraudeurs restent juste en dessous de la limite.')
    if (pas > 100000) return rater(5, 'mariam', 'Tu brûles ! Mais la barre est trop large pour convaincre le juge. Prends des tranches plus petites.')
    gagner()
  } }, 'Montrer cette barre')
  zone.append(el('div.outils', {}, el('div.champ', {}, 'Agence', segments(D.AGENCES_DEPOT.map((a) => [a, a]), agence, (a) => { agence = a; choisie = null; maj() })), el('label', {}, dit, el('input', { type: 'range', min: 0, max: 3, step: 1, value: 0, oninput: (e) => { pas = TAILLES[+e.target.value]; choisie = null; maj() } }))), place, note, montrer)
  function maj() {
    dit.textContent = `Tranches de ${argent(pas)}`; montrer.disabled = !choisie
    const t = D.tranches(agence, pas).filter((x) => x.de < 1200000), W = largeur(), H = 320, b = 30, max = Math.max(...t.map((x) => x.n)) * 1.14, X = (v) => 8 + v / 1200000 * (W - 16), Y = (n) => H - b - n / max * (H - b - 16), s = svg('svg', { viewBox: `0 0 ${W} ${H}`, role: 'group', class: dessine === agence + pas ? '' : 'monte', 'aria-label': `Dépôts de l’agence ${agence}` }); dessine = agence + pas
    s.append(svg('line', { x1: X(D.LIMITE), x2: X(D.LIMITE), y1: 4, y2: H - b, stroke: '#ffd6a0', 'stroke-width': 2.5, 'stroke-dasharray': '7 5' }), svg('text', { x: X(D.LIMITE) + 6, y: 16, class: 'bulle' }, petit.matches ? 'Limite' : 'Limite : 1 million'))
    for (const x of t) {
      const la = choisie?.de === x.de, dire = `${x.n} dépôts entre ${argent(x.de)} et ${argent(x.a)}`, r = svg('g', { tabindex: 0, role: 'button', 'aria-label': dire, class: 'colonne-h' }, svg('rect', { x: X(x.de), y: 0, width: X(x.a) - X(x.de), height: H - b, fill: 'transparent' }), svg('rect', { x: X(x.de) + 1.5, y: Y(x.n), width: X(x.a) - X(x.de) - 3, height: H - b - Y(x.n), rx: 3, class: 'haut', fill: la ? '#ff6b57' : '#3fae8a' }), svg('text', { x: (X(x.de) + X(x.a)) / 2, y: Y(x.n) - 5, 'text-anchor': 'middle' }, x.n ? String(x.n) : ''))
      r.onclick = () => { choisie = x; note.textContent = dire + '.'; maj() }; r.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); r.onclick() } }; s.append(r)
    }
    for (const v of petit.matches ? [0, 300000, 600000, 1000000] : [0, 200000, 400000, 600000, 800000, 1000000]) s.append(svg('text', { x: Math.max(6, X(v)), y: H - 9, 'text-anchor': v ? 'middle' : 'start' }, v === 1000000 ? '1 M' : v ? `${v / 1000} 000` : '0'))
    place.replaceChildren(s); if (!choisie) note.textContent = 'Chaque barre compte les dépôts d’une tranche. Touche une barre pour la choisir.'
  }
  maj()
}

export const ETAPES = [
  { lieu3d: 'banque', heure: 'jour', guide: 'mariam', titre: 'Le fichier sale', objectif: 'Retire les 5 lignes fausses pour que le total du fichier soit juste.', monter: nettoyer,
    rue: { grace: ['Il paraît que la société Sable d’Or achète la moitié de la ville. Pourtant, personne n’a jamais vu son sable.'] }, places: { grace: [-10, -2.4, 0.3], kacou: [-0.4, 0.2, 0.2] },
    intro: [['kacou', 'La société Sable d’Or cache quelque chose. De l’argent sale entre quelque part dans cette banque, et en ressort tout propre. Mais avant d’enquêter, il nous faut un fichier propre.'], ['mariam', 'Ce fichier annonce près de 870 millions de virements. C’est faux : le vrai total est de huit millions et demi. Quelqu’un a tapé trop vite. Aide-moi à trouver les erreurs.']],
    consigne: 'Regarde l’écart, en haut. Quand tu épingles une ligne fausse, il diminue. Quand il tombe à zéro et que les cinq places sont prises, c’est gagné.',
    indices: [['mariam', 'Trie par montant : un hôtel qui vire 860 millions, tu y crois ? Quelqu’un a ajouté trois zéros.'], ['mariam', 'Deux lignes avec la même référence, c’est une copie. Et cherche aussi une date qui n’existe pas, et une case vide.']],
    bravo: 'Le compte est bon', preuve: ['Deux copies, un montant avec trois zéros de trop, une date impossible et un client oublié.', 'Deux paiements identiques de la boulangerie étaient vrais : ils avaient chacun leur référence.'],
    technique: 'nettoyer des données. C’est souvent la plus grande partie du travail : une seule ligne fausse peut fausser tout le résultat.', fin: ['mariam', 'Maintenant, on peut faire confiance à ce fichier. Suivons l’argent de Sable d’Or.'] },
  { lieu3d: 'banque', heure: 'soir', guide: 'mariam', titre: 'Suivre l’argent', objectif: 'Trouve la boucle : l’argent qui part d’une société et y revient presque entier.', monter: reseau,
    rue: { kacou: ['L’argent sale voyage de compte en compte, pour qu’on perde sa trace. Mais à la fin, il revient toujours à la maison.'] }, places: { kacou: [-3, -2.2, 0.2] },
    intro: [['mariam', 'Chaque rond est un compte, chaque flèche un virement. Plus la flèche est épaisse, plus la somme est grosse. Quelque part là-dedans, de l’argent fait le tour et revient à son point de départ.']],
    consigne: 'Cache d’abord les petits virements. Ensuite, touche un compte, puis suis les flèches jusqu’à revenir au départ.',
    indices: [['mariam', 'Monte le curseur vers trois millions et demi. Il ne restera que les grosses flèches.'], ['mariam', 'Pars de Sable d’Or et suis la flèche la plus épaisse. À chaque étape, les jours doivent avancer.']],
    bravo: 'La boucle est bouclée', preuve: ['9,6 millions partent de Sable d’Or, passent par trois comptes en six jours, et 8,7 millions reviennent. Chacun a gardé 300 000 F pour le service.', 'D’autres boucles existaient, mais avec de petites sommes, ou avec des dates dans le désordre.'],
    technique: 'analyser un réseau. Quand on relie les lignes entre elles, on voit des chemins qu’aucun tableau ne montre.', fin: ['mariam', 'Reste une question : comment cet argent est-il entré à la banque sans que personne ne le voie ?'] },
  { lieu3d: 'banque', heure: 'nuit', guide: 'mariam', titre: 'Juste sous la limite', objectif: 'Trouve l’agence où des dépôts se cachent juste sous 1 million de francs.', monter: marches, places: { kacou: [1.2, -1, 0.1], issa: [3.2, -2.4, -0.3] },
    rue: { issa: ['On m’a proposé de l’argent pour déposer des billets à la banque. Toujours un peu moins d’un million. J’ai dit non.'] },
    intro: [['mariam', 'Au-dessus d’un million de francs, la banque doit demander d’où vient l’argent. Alors les malins déposent 950 000, 980 000, 990 000… plusieurs fois.'], ['kacou', 'Un dépôt de 980 000 francs, ce n’est pas un crime. Cinquante, dans la même agence, c’est une signature.']],
    consigne: 'Ce dessin s’appelle un histogramme. Change d’agence, et fais des tranches de plus en plus petites : la cachette finit par apparaître.',
    indices: [['mariam', 'Avec de grosses tranches, tout se ressemble. Pousse le curseur à droite, jusqu’à 50 000 F.'], ['mariam', 'Normalement, les barres descendent doucement avant la limite. Cherche l’agence où elles remontent d’un coup.']],
    bravo: 'Cachés derrière la limite', preuve: ['À l’agence Lagune, un énorme paquet de dépôts se colle juste sous le million. Partout ailleurs, les barres descendent doucement.', 'Le pic du Marché, à 500 000 F, était innocent : les frais de scolarité.'],
    technique: 'lire un histogramme, et choisir la bonne taille de tranche. Trop large, il cache tout. C’est la forme qui parle, pas une ligne seule.', fin: ['kacou', 'Sable d’Or n’a jamais vendu un grain de sable. On ferme.'] },
]

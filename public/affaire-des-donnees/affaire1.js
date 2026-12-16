// Affaire 1 : la nuit des gros montants (fraude bancaire).
import * as D from './donnees.js'
import { el, svg, petit, date, segments, menu, tableau, panier, basculer, largeur } from './outils.js'

/* ---------- Étape 1 : la banque ---------- */
function banque(zone, { gagner, rater }) {
  const pris = new Set(); let choisie = null, vue = 'tableau', de = 0, a = 24, mini = 0
  const client = (o) => D.CLIENTS[o.client], place = el('div'), fiche = el('div')
  const epingler = (o) => { basculer(pris, o); maj() }, voir = (o) => { choisie = o; maj(); if (innerWidth <= 900) fiche.scrollIntoView({ behavior: 'smooth', block: 'nearest' }) }
  const t = tableau([['Date', (o) => date(o.d), (o) => o.d * 1440 + o.m], ['Heure', (o) => D.heure(o.m), (o) => o.m], ['Client', (o) => client(o).nom], ['Opération', (o) => o.type, null, 'large'], ['Montant', (o) => (petit.matches ? D.argent(o.montant).slice(0, -2) : D.argent(o.montant)), (o) => o.montant, 'n']], { pris: (o) => pris.has(o), epingler, voir, vu: (o) => o === choisie, fichier: 'operations_mars.csv' })
  const lot = panier((o) => `${client(o).nom}, ${D.jour(o.d)}`, epingler, () => {
    const faux = [...pris].filter((o) => !o.vol), bons = pris.size - faux.length
    if (faux.length) { const o = faux[0], c = client(o); return rater(10, 'mariam', `Attention. ${c.nom}, ${c.metier} : cette opération n'a rien d'étrange pour ce client. Compare toujours avec ses habitudes, pas avec celles des autres.`) }
    if (bons < 5) return rater(5, 'mariam', `Ce que tu as trouvé est juste, mais il en manque. J'ai cinq plaintes sur mon bureau, et toi ${bons} opération${bons > 1 ? 's' : ''}.`)
    gagner()
  }, 'Montrer à la banque', 5)
  const nombre = el('p.note'), heures = Array.from({ length: 25 }, (_, k) => [String(k), `${k} h`]), dit = el('span', {}, 'Montant minimum : 0 F')
  zone.append(el('div.outils', {}, el('div.champ', {}, 'Affichage', segments([['tableau', 'Tableau'], ['nuage', 'Nuage de points']], vue, (v) => { vue = v; maj() })),
    menu('De', heures.slice(0, 24), '0', (v) => { de = +v; maj() }), menu('À', heures.slice(1), '24', (v) => { a = +v; maj() }),
    el('label', {}, dit, el('input', { type: 'range', min: 0, max: 1000000, step: 50000, value: 0, oninput: (e) => { mini = +e.target.value; dit.textContent = `Montant minimum : ${D.argent(mini)}`; maj() } }))), nombre, place, fiche, lot.e)
  function maj() {
    const l = D.OPERATIONS.filter((o) => o.m >= de * 60 && o.m < a * 60 && o.montant >= mini)
    nombre.textContent = `${l.length} opération${l.length > 1 ? 's' : ''} sur ${D.OPERATIONS.length}. Touche une ligne ou un point pour ouvrir la fiche du client.`
    if (vue === 'tableau') { if (place.firstChild !== t.e) place.replaceChildren(t.e); t.montrer(l) } else place.replaceChildren(el('div.ecran', {}, nuage(l, { de, a, choisie, pris, voir })))
    fiche.replaceChildren(...(choisie ? [ficheClient(choisie, pris.has(choisie), () => epingler(choisie))] : [])); lot.montrer([...pris])
  }
  maj()
}
/** Nuage heure × montant. Échelle en racine : les petites sommes restent lisibles à côté des grosses. */
function nuage(l, { de = 0, a = 24, choisie, pris, voir, haut = 400, large = largeur(), reperes = [50000, 250000, 500000, 1000000, 1500000] }) {
  const g = 62, b = 26, max = Math.max(60000, ...l.map((o) => o.montant)) * 1.08, X = (m) => g + (m - de * 60) / ((a - de) * 60) * (large - g - 14), Y = (v) => haut - b - Math.sqrt(v / max) * (haut - b - 14)
  const s = svg('svg', { viewBox: `0 0 ${large} ${haut}`, role: 'img', 'aria-label': 'Opérations selon l’heure et le montant' })
  if (de < 5) s.append(svg('rect', { x: X(de * 60), y: 0, width: X(Math.min(5, a) * 60) - X(de * 60), height: haut - b, fill: '#1b3a5a', opacity: 0.5 }), svg('text', { x: X(de * 60) + 8, y: 18 }, 'la nuit'))
  for (const v of reperes.filter((v) => v < max)) s.append(svg('line', { x1: g, x2: large, y1: Y(v), y2: Y(v), stroke: '#23443a' }), svg('text', { x: g - 8, y: Y(v) + 4, 'text-anchor': 'end' }, v >= 1e6 ? `${v / 1e6} M` : `${v / 1000} 000`))
  const pas = Math.max(1, Math.ceil((a - de) / (large < 500 ? 5 : 8))); for (let k = de; k <= a; k += pas) s.append(svg('text', { x: Math.min(X(k * 60), large - 12), y: haut - 7, 'text-anchor': 'middle' }, `${k} h`))
  for (const o of l) s.append(svg('circle', { cx: X(o.m), cy: Y(o.montant), r: o === choisie ? 9 : 5, fill: pris?.has(o) || (o === choisie && !pris) ? '#ff6b57' : '#6fdcb0', 'fill-opacity': pris?.has(o) || o === choisie ? 1 : 0.62, stroke: o === choisie ? '#ffffff' : pris?.has(o) ? '#ffd6a0' : 'none', 'stroke-width': 2.5 }))
  if (voir) { s.style.cursor = 'pointer'; s.onclick = (e) => { const r = s.getBoundingClientRect(), k = large / r.width, x = (e.clientX - r.left) * k, y = (e.clientY - r.top) * k; let pres = null, dm = 28; for (const o of l) { const d = Math.hypot(X(o.m) - x, Y(o.montant) - y); if (d < dm) { dm = d; pres = o } } if (pres) voir(pres) }
    const bulle = svg('text', { x: large - 10, y: 18, 'text-anchor': 'end', class: 'bulle' }); s.append(bulle)
    s.onpointermove = (e) => { const r = s.getBoundingClientRect(), k = large / r.width, x = (e.clientX - r.left) * k, y = (e.clientY - r.top) * k; let pres = null, dm = 22; for (const o of l) { const d = Math.hypot(X(o.m) - x, Y(o.montant) - y); if (d < dm) { dm = d; pres = o } } bulle.textContent = pres ? `${D.CLIENTS[pres.client].nom}, ${D.argent(pres.montant)} à ${D.heure(pres.m)}` : '' } }
  return s
}
function ficheClient(o, pris, epingler) {
  const c = D.CLIENTS[o.client], siennes = D.OPERATIONS.filter((x) => x.client === o.client), autres = siennes.filter((x) => x !== o).map((x) => x.montant).sort((x, y) => x - y)
  return el('div.fiche', {}, el('div', {}, el('h3', {}, c.nom), el('p', {}, c.metier), el('p', {}, el('strong', {}, D.argent(o.montant)), ` le ${D.jour(o.d)} à ${D.heure(o.m)}`), el('p.fois', {}, el('b', {}, `${(o.montant / autres[autres.length >> 1]).toLocaleString('fr-FR', { maximumFractionDigits: 1 })} fois`), ` sa somme habituelle (${D.argent(autres[autres.length >> 1])})`),
    el('button.pin', { type: 'button', 'aria-pressed': String(pris), onclick: epingler }, pris ? 'Retirer l’épingle' : 'Épingler cette opération')),
  el('div', {}, nuage(siennes, { choisie: o, haut: 190, large: 420, reperes: [10000, 50000, 200000, 500000, 1000000] }), el('p', {}, 'Toutes ses opérations. En rouge, celle que tu regardes.')))
}

/* ---------- Étape 2 : l'opérateur télécom ---------- */
function telecom(zone, { gagner, rater }) {
  const pris = new Set(), net = { espaces: false, indicatif: false }; let croise = false, seul = null
  const vols = D.OPERATIONS.filter((o) => o.vol), de = (s) => (croise ? D.rapprocher(s.numero, net) : null), nom = (s) => de(s)?.nom ?? '—'
  const cadre = el('div.croise'), filtre = el('div'), place = el('div'), epingler = (s) => { basculer(pris, s); maj() }
  const colonnes = () => [['Date', (s) => date(s.d), (s) => s.d * 1440 + s.m], ['Heure', (s) => D.heure(s.m), (s) => s.m], croise ? ['Client banque', nom] : ['Numéro', (s) => s.numero], ['Motif', (s) => s.motif, null, 'large'], ['Boutique', (s) => s.boutique, null, 'large'], ['Code', (s) => s.code]]
  let t
  const refaire = () => { t = tableau(colonnes(), { pris: (s) => pris.has(s), epingler, fichier: croise ? 'sim_et_banque.csv' : 'changements_sim.csv' }); place.replaceChildren(t.e) }
  const lot = panier((s) => `${D.jour(s.d)} ${D.heure(s.m)}`, epingler, () => {
    const faux = [...pris].filter((s) => !s.vol)
    if (faux.length) { const c = D.rapprocher(faux[0].numero, { espaces: true, indicatif: true }), v = vols.find((o) => o.client === c?.id)
      return rater(10, 'ines', !c ? 'Ce numéro n’appartient à aucun client de la banque. Croise d’abord les deux fichiers.' : !v ? `${c.nom} n'a rien perdu. Changer de carte SIM, c'est banal : on ne cherche que les victimes.` : faux[0].d >= v.d ? `Regarde la date. ${c.nom} est venu réparer sa ligne après le vol. Une cause arrive toujours avant son effet.` : `${c.nom} a bien changé de SIM ce jour-là, mais bien avant le vol. On cherche juste avant : la veille au soir.`) }
    if (pris.size < 5) return rater(5, 'ines', `Il y a cinq vols, et tu as ${pris.size} carte${pris.size > 1 ? 's' : ''} SIM. Continue.`)
    gagner()
  }, 'Montrer à Inès', 5)
  function peindreCadre(message) {
    const ex = D.CLIENTS[0].tel, ex2 = '+225' + ex.replaceAll(' ', ''), case_ = (cle, texte) => el('label.coche', {}, el('input', { type: 'checkbox', checked: net[cle], onchange: (e) => { net[cle] = e.target.checked; peindreCadre() } }), texte)
    cadre.replaceChildren(el('p', {}, 'Le même numéro, écrit par chacun :'), el('dl', {}, el('dt', {}, 'Banque'), el('dd', {}, el('code', {}, net.espaces ? ex.replaceAll(' ', '') : ex)), el('dt', {}, 'Opérateur'), el('dd', {}, el('code', {}, net.indicatif ? ex2.slice(4) : ex2))),
      el('div.rang', {}, case_('espaces', 'Enlever les espaces'), case_('indicatif', 'Enlever +225'), el('button.fort', { type: 'button', onclick: () => {
        const n = D.SIM.filter((s) => D.rapprocher(s.numero, net)).length
        if (!n) return peindreCadre('0 ligne en commun. Pour l’ordinateur, deux numéros écrits autrement sont deux numéros différents.')
        croise = true; refaire(); cadre.replaceChildren(el('p', {}, `Fichiers croisés : ${n} changements de SIM concernent des clients de la banque.`)); maj()
      } }, 'Croiser les fichiers')), message ? el('p.note', { role: 'status' }, message) : '')
  }
  function maj() {
    if (croise) filtre.replaceChildren(el('p.note', {}, 'Les cinq vols trouvés à la banque. Touche un nom pour ne voir que lui.'), el('div.seg', {}, vols.map((o) => el('button', { type: 'button', 'aria-pressed': String(seul === o.client), onclick: () => { seul = seul === o.client ? null : o.client; maj() } }, `${D.CLIENTS[o.client].nom}, ${D.jour(o.d)} à ${D.heure(o.m)}`))))
    t.montrer(D.SIM.filter((s) => !croise || (de(s) && (seul == null || de(s).id === seul)))); lot.montrer([...pris])
  }
  peindreCadre(); refaire(); zone.append(cadre, filtre, place, lot.e); maj()
}

/* ---------- Étape 3 : les badges de la boutique ---------- */
function badges(zone, { gagner, rater, noter }) {
  const pris = new Set(); let d = 2, tente = false
  const X = (m) => `${(m - 420) / (1440 - 420) * 100}%`, frise = el('div.ecran'), boite = el('div'), infos = el('p.note')
  const ouvrir = () => { boite.replaceChildren(el('p.note', {}, 'Choisis un jour. Les jours marqués d’un point ont un changement de SIM suspect.'), segments(D.JOURS.map((j) => [j, `${j}${D.CHANGEMENTS.some((c) => c.d === j) ? ' ●' : ''}`]), d, (j) => { d = j; maj() }), infos, frise, lot.e); maj() }
  const epingler = (p) => { basculer(pris, p); maj() }
  const lot = panier((p) => p.nom, epingler, () => {
    const faux = [...pris].find((p) => !D.PRESENTS.includes(p.id))
    if (faux) { const c = D.CHANGEMENTS.find((c) => !D.BADGES.some((b) => b.id === faux.id && b.d === c.d && b.a <= c.m && b.b >= c.m)); return rater(10, 'kacou', `Impossible pour ${faux.nom}. Le ${D.jour(c.d)} à ${D.heure(c.m)}, son badge dit que la boutique est déjà derrière.`) }
    if (pris.size < 2) return rater(5, 'kacou', 'Une seule personne ? Regarde bien les cinq soirs. Quelqu’un d’autre était là à chaque fois.')
    gagner()
  }, 'Garder ces suspects')
  const maj = () => {
    const c = D.CHANGEMENTS.find((c) => c.d === d)
    infos.textContent = c ? `${D.jour(d)} : SIM changée à ${D.heure(c.m)} (trait rouge).` : `${D.jour(d)} : aucun changement suspect.`
    frise.replaceChildren(el('div.frise', {}, D.EQUIPE.flatMap((p) => [el('button', { type: 'button', 'aria-pressed': String(pris.has(p)), onclick: () => epingler(p) }, p.nom, el('small', {}, p.role)),
      el('div.voie', { title: D.BADGES.filter((b) => b.d === d && b.id === p.id).map((b) => `${D.heure(b.a)} à ${b.b === 1440 ? 'minuit' : D.heure(b.b)}`).join(', ') || 'absent' }, D.BADGES.filter((b) => b.d === d && b.id === p.id).map((b) => el('b', { style: { left: X(b.a), width: `${(b.b - b.a) / 1020 * 100}%` } })), c && el('i', { style: { left: X(c.m) } }))]),
    el('span'), el('div.axe', {}, [8, 12, 16, 20, 23].map((k) => el('span', { style: { left: X(k * 60) } }, `${k} h`)))))
    lot.montrer([...pris])
  }
  boite.append(el('div.rang', {}, el('button.fort', { type: 'button', onclick: (e) => { if (tente) return; tente = true; e.target.disabled = true; noter('serge'); rater(20, 'serge', 'Moi ? Mais je pars à cinq heures et demie ! Le soir, je suis déjà dans le bus. Regardez les badges, au moins ! Vous me mettez en cellule pour un code écrit sur un papier ?') } }, 'Arrêter Serge tout de suite'), el('button', { type: 'button', onclick: ouvrir }, 'Vérifier d’abord les badges')))
  zone.append(boite)
}

/* ---------- Étape 4 : les antennes ---------- */
function antennes(zone, { gagner, rater }) {
  let antenne = 'A12', nuits = 'toutes', choisi = null
  const LISTES = { toutes: [D.JOURS, 'Toutes les nuits'], vols: [D.NUITS_VOL, 'Nuits de vol'], calmes: [D.NUITS_CALMES, 'Nuits calmes'] }, place = el('div'), info = el('p.note')
  const epingler = (n) => { choisi = choisi === n ? null : n; maj() }
  const lot = panier((n) => n, epingler, () => {
    if (choisi === D.PREPAYE) return gagner()
    const v = D.compter('A12', D.NUITS_VOL).find((x) => x.numero === choisi)?.n ?? 0, c = D.compter('A12', D.NUITS_CALMES).find((x) => x.numero === choisi)?.n ?? 0
    rater(10, 'ines', v === 5 ? `Oui, il est là les cinq nuits de vol. Mais aussi ${c} nuits calmes sur neuf : il travaille ou habite au port. Cherche celui qui ne vient que pour voler.` : `Près du port, ce numéro n'est là que ${v} nuit${v > 1 ? 's' : ''} de vol sur cinq. Le voleur, lui, était là à chaque fois.`)
  }, 'Montrer à Inès', 1)
  const brut = tableau([['Nuit', (s) => date(s.d), (s) => s.d * 1440 + s.m], ['Heure', (s) => D.heure(s.m), (s) => s.m], ['Antenne', (s) => `${s.antenne} ${D.ANTENNES[s.antenne]}`], ['Numéro', (s) => s.numero]], {}); brut.montrer(D.SIGNAUX)
  zone.append(el('div.outils', {}, menu('Antenne', [['', 'Toutes'], ...Object.entries(D.ANTENNES).map(([k, v]) => [k, `${k}, ${v}`])], antenne, (v) => { antenne = v; maj() }), el('div.champ', {}, 'Compter pendant', segments(Object.entries(LISTES).map(([k, v]) => [k, v[1]]), nuits, (v) => { nuits = v; maj() }))), info, place, lot.e,
    el('details', {}, el('summary', {}, `Voir le registre brut (${D.SIGNAUX.length} lignes)`), brut.e))
  function maj() {
    const [jours, titre] = LISTES[nuits], l = D.compter(antenne, jours)
    info.textContent = `${titre} : ${l.length} numéros vus entre 2 h 30 et 4 h. Barre pleine = présent les ${jours.length} nuits.`
    place.replaceChildren(el('div.ecran', {}, el('div.defile.barres', { tabIndex: 0, 'aria-label': 'Nombre de nuits par numéro' }, l.map(({ numero, n }) => el('div', {}, el('span', {}, numero), el('span.b', {}, el('u', { style: { width: `${n / jours.length * 100}%` } }), el('em', {}, `${n}`)), el('button.pin', { type: 'button', 'aria-pressed': String(choisi === numero), onclick: () => epingler(numero) }, choisi === numero ? 'Épinglé' : 'Épingler'))))))
    lot.montrer(choisi ? [choisi] : [])
  }
  maj()
}

/* ---------- Étape 5 : les trajets et l'accusation ---------- */
const SUSPECTS = [['serge', 'Serge Yao'], ['herve', 'Hervé Dago'], ['issa', 'Issa Traoré']]
const PREUVES = [
  ['Hervé était dans la boutique aux 5 changements de SIM.', true], ['Le numéro prépayé apparaît près du port à chaque vol, et jamais les nuits calmes.', true], ['Le téléphone d’Hervé suit le prépayé, les 4 jours étudiés.', true],
  ['Le code LT-07 est celui de Serge.', 'Un code, ça se regarde par-dessus l’épaule. Serge était parti à chaque fois.'], ['Issa était là tous les soirs.', 'Issa est gardien : être là tous les soirs, c’est son métier. Ça ne prouve rien.'], ['Un collègue trouve Hervé bizarre depuis un mois.', 'Une impression n’est pas une preuve. Le juge la jettera.'],
]
function trajets(zone, { gagner, rater, dire }) {
  let d = 2, qui = 'serge'; const place = el('div')
  zone.append(el('div.outils', {}, el('div.champ', {}, 'Jour', segments(Object.keys(D.TRAJETS).map((j) => [+j, D.jour(+j)]), d, (v) => { d = v; maj() })), el('div.champ', {}, 'Téléphone de', segments(SUSPECTS, qui, (v) => { qui = v; maj() }))),
    el('p.note', {}, 'Ligne verte : où se trouve le téléphone du suspect. Points rouges : où le prépayé s’allume.'), place, el('div.rang.apres', {}, SUSPECTS.map(([id, nom]) => el('button.fort', { type: 'button', onclick: () => accuser(id) }, `Accuser ${nom.split(' ')[0]}`))))
  function maj() {
    const L = largeur(), H = 330, g = 78, X = (h) => g + (h - 6) / 18 * (L - g - 16), Y = (q) => 34 + q * 60
    const s = svg('svg', { viewBox: `0 0 ${L} ${H}`, role: 'img', 'aria-label': 'Trajets de la journée par quartier' })
    D.QUARTIERS.forEach((q, k) => s.append(svg('line', { x1: g, x2: L, y1: Y(k), y2: Y(k), stroke: '#23443a', 'stroke-width': 2 }), svg('text', { x: g - 10, y: Y(k) + 4, 'text-anchor': 'end' }, q)))
    for (let h = 6; h <= 24; h += 3) s.append(svg('text', { x: X(h), y: H - 8, 'text-anchor': 'middle' }, `${h} h`))
    const t = D.TRAJETS[d][qui]; s.append(svg('path', { d: t.map(([h, q], k) => `${k ? 'L' + X(h) + ' ' + Y(t[k - 1][1]) + ' L' : 'M'}${X(h)} ${Y(q)}`).join(' ') + ` L${X(24)} ${Y(t.at(-1)[1])}`, fill: 'none', stroke: '#6fdcb0', 'stroke-width': 7, 'stroke-linejoin': 'round', 'stroke-linecap': 'round', class: 'trace', pathLength: 1 }))
    for (const h of D.TRACES[d]) s.append(svg('circle', { cx: X(h), cy: Y(D.ou(d, 'herve', h)), r: 10, fill: '#ff6b57', stroke: '#fff', 'stroke-width': 2.5 }))
    place.replaceChildren(el('div.ecran', {}, s))
  }
  function accuser(id) {
    if (id === 'serge') return rater(20, 'serge', 'Encore moi ? Regardez dimanche : le prépayé est au port, et moi je suis chez moi, à la Gare Nord. Quatre jours, il faut que ça colle les quatre jours !')
    if (id === 'issa') return rater(20, 'issa', 'La nuit, je garde la boutique du Plateau. Les vols, c’était au port. Je ne peux pas être à deux endroits. Et regardez mes journées : ça ne colle pas.')
    const pris = new Set(), cartes = el('div.cartes'), bouton = el('button.fort', { type: 'button', onclick: () => { const faux = [...pris].find((p) => p[1] !== true); faux ? rater(10, 'kacou', faux[1]) : gagner() } }, 'Envoyer au juge')
    const peindre = () => { cartes.replaceChildren(...PREUVES.map((p) => el('button', { type: 'button', 'aria-pressed': String(pris.has(p)), onclick: () => { if (pris.has(p) || pris.size < 3) basculer(pris, p); peindre() } }, p[0]))); bouton.disabled = pris.size !== 3; bouton.textContent = pris.size === 3 ? 'Envoyer au juge' : `Choisis encore ${3 - pris.size}` }
    peindre(); zone.replaceChildren(el('h2', {}, 'Trois preuves pour le juge'), el('p.objectif', {}, 'Hervé nie tout. Choisis les trois preuves solides, celles qui le relient aux vols.'), cartes, bouton)
    dire('herve', 'Moi ? Je suis superviseur, j’ai les clés, c’est normal que je reste le soir. Vous n’avez rien contre moi.'); if (innerWidth <= 900) scrollTo(0, 0)
  }
  maj()
}

/* ---------- L'histoire ---------- */
export const ETAPES = [
  { lieu3d: 'banque', heure: 'jour', titre: 'Cinq comptes vidés', objectif: 'Trouve et épingle les 5 virements volés parmi les opérations du 1er au 14 mars.', monter: banque,
    intro: [['kacou', 'Te voilà. Cinq clients de la Banque du Palmier se sont réveillés avec un compte vide. Aucune porte forcée, aucune carte volée. Tout est dans les fichiers.'], ['grace', 'J’ai travaillé deux ans pour cet argent. Le matin, mon téléphone n’avait plus de réseau. Et sur mon compte, plus rien.'], ['mariam', 'Voici toutes nos opérations sur deux semaines. Méfie-toi : une grosse somme n’est pas forcément un vol. Chaque client a ses habitudes.']],
    consigne: 'Filtre par heure et par montant, puis ouvre la fiche du client. Épingle les cinq opérations qui ne lui ressemblent pas.',
    indices: [['grace', 'Moi, je dormais. C’était en pleine nuit, vers trois heures.'], ['mariam', 'Garde les gros montants entre minuit et cinq heures. Puis regarde la fiche : une grossiste du marché de nuit, par exemple, déplace de grosses sommes à trois heures du matin. C’est son métier.']],
    bravo: `${D.argent(D.TOTAL_VOLE)} envolés`, preuve: ['Cinq virements vers Lagune Money, entre 2 h 47 et 3 h 38 du matin. Aucun ne ressemble à son client.', 'Adjoua Brou fait aussi de gros virements la nuit, mais c’est son habitude : elle est grossiste au marché de nuit.'],
    technique: 'détecter des anomalies. Une valeur n’est pas étrange parce qu’elle est grande, mais parce qu’elle sort des habitudes de la personne.', fin: ['mariam', 'C’est bien ça. Les cinq ont été validés par téléphone, avec le numéro du client. Mais les clients dormaient. Va voir leur opérateur.'] },
  { lieu3d: 'telecom', heure: 'jour', titre: 'Le téléphone muet', objectif: 'Trouve et épingle les 5 changements de carte SIM qui ont rendu les vols possibles.', monter: telecom,
    intro: [['ines', 'Je m’appelle Inès, je gère le réseau. Quand on change la carte SIM d’un numéro, l’ancien téléphone devient muet. Celui qui a la nouvelle carte reçoit tous les codes de la banque.'], ['kacou', 'Voilà pourquoi Grâce n’avait plus de réseau. Voici les changements de SIM. Croise-les avec les clients de la banque.']],
    consigne: 'D’abord, croise les deux fichiers par numéro de téléphone. Ensuite, pour chaque victime, épingle le changement de SIM qui a permis le vol.',
    indices: [['ines', 'La banque met des espaces dans les numéros. Nous, on colle tout et on ajoute plus 225. Il faut nettoyer les deux.'], ['ines', 'Certaines victimes ont plusieurs changements de SIM. Celui du matin, c’est elles qui récupèrent leur ligne. Cherche la veille au soir.']],
    bravo: 'Toujours le même code', preuve: ['Les cinq cartes SIM ont été changées la veille au soir, après la fermeture, à la boutique du Plateau.', 'Elles portent toutes le même code d’agent : LT-07.'],
    technique: 'nettoyer puis croiser deux fichiers grâce à une colonne commune (une jointure), et respecter l’ordre du temps : la cause vient avant l’effet.', fin: ['ines', 'Le code LT-07, c’est celui de Serge Yao. Je le connais, il est sérieux. Ça m’étonne de lui.'] },
  { lieu3d: 'boutique', heure: 'soir', titre: 'Le coupable trop facile', objectif: 'Désigne toutes les personnes présentes dans la boutique au moment des 5 changements.', monter: badges,
    intro: [['kacou', 'LT-07, c’est Serge Yao. Le code est à son nom, les cinq fois. On peut l’arrêter ce soir. À toi de voir.']],
    libres: { serge: ['Bonjour. Moi, je suis au guichet LT-07. Je finis à cinq heures et demie, et je file prendre mon bus.'], issa: ['Je garde la boutique la nuit. Le soir, après la fermeture, il y a parfois encore du monde derrière.'] },
    consigne: 'Un code n’est pas une personne. Les badges disent qui était vraiment là. Tu arrêtes, ou tu vérifies ?',
    indices: [['issa', 'Moi, j’arrive à dix-huit heures et je reste toute la nuit. Je ne suis pas toujours le seul, le soir.'], ['kacou', 'Passe les cinq soirs un par un. Élimine toute personne absente au moins une fois.']],
    bravo: 'Serge est innocent', preuve: ['Serge quittait la boutique avant 18 h les cinq jours. Quelqu’un a utilisé son code.', 'Deux personnes étaient là à chaque fois : Hervé Dago, le superviseur, et Issa Traoré, le gardien de nuit.'],
    technique: 'vérifier une source avec une autre. Un identifiant dans un fichier dit quel compte a servi, pas qui était derrière l’écran.', fin: ['serge', 'Merci d’avoir vérifié. Mon code est écrit sur un papier, à côté de l’ordinateur. Tout le monde peut le lire, au Plateau.'] },
  { lieu3d: 'port', heure: 'nuit', titre: 'Trois heures du matin', objectif: 'Trouve le numéro de téléphone du voleur près de l’antenne A12, au port.', monter: antennes,
    intro: [['ines', 'Les cinq virements ont été validés près de la même antenne : A12, au port. Voici tous les téléphones vus la nuit, pendant deux semaines.'], ['kacou', 'Un téléphone présent à chaque vol, c’est intéressant. Mais demande-toi aussi où il est, les autres nuits.']],
    consigne: 'Compte les nuits de chaque numéro. Compare les nuits de vol et les nuits calmes, puis épingle le numéro du voleur.',
    indices: [['ines', 'Trois numéros sont là les cinq nuits de vol. Note-les, puis passe sur les nuits calmes.'], ['ines', 'Le voleur ne vient au port que pour voler. Les nuits calmes, son numéro ne doit pas apparaître du tout.']],
    bravo: 'Le numéro fantôme', preuve: [`Le ${D.PREPAYE} est près du port pendant les 5 vols, et jamais pendant les 9 nuits calmes.`, 'Deux autres numéros étaient là aussi à chaque vol. Mais ils y sont presque toutes les nuits : un docker et un boulanger.'],
    technique: 'comparer avec un groupe témoin. Être présent à chaque fois ne suffit pas : coïncidence n’est pas cause.', fin: ['ines', 'C’est une carte prépayée, sans nom. Mais le voleur la garde sur lui, avec son vrai téléphone. Les deux voyagent ensemble.'] },
  { lieu3d: 'commissariat', heure: 'nuit', titre: 'Deux téléphones, une poche', objectif: 'Trouve le suspect qui se déplace toujours avec le téléphone prépayé, puis accuse-le.', monter: trajets,
    intro: [['kacou', 'On y est. Hervé, Issa, et par prudence, Serge. Compare leurs trajets avec ceux du prépayé. Mais attention : si tu accuses la mauvaise personne, un innocent dort en prison.']],
    libres: { serge: ['Je vous ai déjà tout dit. Le dimanche, moi, je reste dans mon quartier, à la Gare Nord.'], herve: ['C’est une perte de temps. Je suis superviseur, pas voleur.'], issa: ['La nuit, je garde la boutique. Le jour, je fais des heures au port. C’est dur, mais c’est honnête.'] },
    consigne: 'Regarde les quatre jours avant de décider. Tout le monde travaille au Plateau, donc une seule rencontre ne prouve rien.',
    indices: [['kacou', 'Le dimanche, la boutique est fermée. Chacun va où il veut. C’est le meilleur jour pour comparer.'], ['ines', 'Tous les points rouges doivent tomber sur la ligne verte. Tous, et les quatre jours.']],
    bravo: 'Hervé Dago avoue', preuve: ['Il regardait Serge taper son code, changeait la SIM des clients le soir, puis allait au port valider les virements à trois heures du matin.', 'Le tri des preuves a compté : un code, une présence normale ou une rumeur n’auraient pas tenu devant le juge.'],
    technique: 'réunir plusieurs indices indépendants qui désignent la même personne, et écarter ceux qui ne prouvent rien.', fin: ['herve', 'Cinq petits virements… Je pensais que personne ne croiserait les deux fichiers.'] },
]

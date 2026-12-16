// Affaire 5 : le quartier sans réseau (télécom, niveau avancé : courbe dans le temps, corrélation et cause, placement optimal)
import * as D from './donnees3.js'
import { jour } from './donnees.js'
import { el, svg, petit, segments, largeur } from './outils.js'

/* ---------- Étape 1 : la panne ---------- */
function courbes(zone, { gagner, rater }) {
  let antenne = 'A21', avant = false, choisi = null, dessinee; const place = el('div.ecran'), note = el('p.note', { role: 'status' })
  const montrer = el('button.fort', { type: 'button', onclick: () => {
    if (D.jourSemaine(choisi) === 'dimanche') return rater(10, 'ines', 'Ça baisse, oui, mais c’est un dimanche. Tous les dimanches sont comme ça : les bureaux sont fermés. Coche la case pour comparer avec la semaine d’avant.')
    if (choisi === D.FETE) return rater(10, 'ines', 'Le 10 mars, c’était un jour de fête. Regarde les autres antennes : elles baissent toutes ce jour-là. Une panne ne touche qu’une antenne.')
    if (antenne !== D.PANNE.antenne) return rater(10, 'ines', `L’antenne ${antenne} suit son rythme normal. Passe les autres : une seule ne remonte jamais.`)
    if (choisi !== D.PANNE.jour) return rater(5, 'ines', 'C’est la bonne antenne ! Mais pas le bon jour. Cherche le premier jour où la ligne tombe et ne remonte plus.')
    gagner()
  } }, 'Choisis un jour')
  zone.append(el('div.outils', {}, el('div.champ', {}, 'Antenne', segments(Object.entries(D.ANTENNES5).map(([k, v]) => [k, petit.matches ? v : `${k}, ${v}`]), antenne, (a) => { antenne = a; choisi = null; maj() }))), el('label.coche', {}, el('input', { type: 'checkbox', onchange: (e) => { avant = e.target.checked; maj() } }), 'Comparer avec la semaine d’avant (ligne orange)'), place, note, montrer)
  function maj() {
    const l = D.TRAFIC[antenne], W = largeur(), H = 320, g = 44, b = 46, max = Math.max(...l) * 1.12, X = (j) => g + (j - 1) / 27 * (W - g - 14), Y = (v) => H - b - v / max * (H - b - 14), s = svg('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': `Appels par jour, antenne ${antenne}` })
    for (let j = 1; j <= 28; j += 7) s.append(svg('rect', { x: X(j) - (X(2) - X(1)) / 2, y: 8, width: X(2) - X(1), height: H - b - 8, fill: '#1b3a5a', opacity: 0.55 }), svg('text', { x: X(j) + (j === 1 ? -6 : 0), y: H - 10, 'text-anchor': j === 1 ? 'start' : 'middle' }, petit.matches ? 'dim.' : 'dimanche'))
    for (const v of [250, 500, 750, 1000].filter((v) => v < max)) s.append(svg('line', { x1: g, x2: W, y1: Y(v), y2: Y(v), stroke: '#23443a' }), svg('text', { x: g - 8, y: Y(v) + 4, 'text-anchor': 'end' }, String(v)))
    for (const j of [1, 5, 10, 15, 20, 25]) s.append(svg('text', { x: X(j), y: H - 28, 'text-anchor': 'middle' }, String(j)))
    const trace = (f, c, w, cl) => svg('path', { d: f.map(([j, v], k) => `${k ? 'L' : 'M'}${X(j)} ${Y(v)}`).join(''), fill: 'none', stroke: c, 'stroke-width': w, 'stroke-linejoin': 'round', class: cl, pathLength: 1 })
    if (avant) s.append(trace(l.slice(0, 21).map((v, i) => [i + 8, v]), '#ffb27a', 2.5, ''))
    s.append(trace(l.map((v, i) => [i + 1, v]), '#6fdcb0', 4, dessinee === antenne ? '' : 'trace')); dessinee = antenne; for (const [i, v] of l.entries()) s.append(svg('circle', { cx: X(i + 1), cy: Y(v), r: i + 1 === choisi ? 9 : 4, fill: i + 1 === choisi ? '#ff6b57' : '#6fdcb0', stroke: i + 1 === choisi ? '#fff' : 'none', 'stroke-width': 2.5 }))
    s.style.cursor = 'pointer'; s.onclick = (e) => { const r = s.getBoundingClientRect(); prendre(Math.round(1 + ((e.clientX - r.left) * W / r.width - g) / (W - g - 14) * 27)) }
    place.tabIndex = 0; place.onkeydown = (e) => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); prendre((choisi ?? 14) + (e.key === 'ArrowRight' ? 1 : -1)) } }
    place.replaceChildren(s); montrer.disabled = !choisi; montrer.textContent = choisi ? `La panne commence ${D.jourSemaine(choisi)} ${choisi} mars` : 'Choisis un jour'
    note.textContent = choisi ? `${jour(choisi)} : ${l[choisi - 1]} appels${choisi > 7 ? `, contre ${l[choisi - 8]} la semaine d’avant` : ''}.` : 'Chaque point est une journée : plus il est haut, plus il y a d’appels. Touche un point.'
  }
  const prendre = (j) => { choisi = Math.max(1, Math.min(28, j)); maj() }
  maj()
}

/* ---------- Étape 2 : vrai lien ou hasard ? ---------- */
function cause(zone, { gagner, rater }) {
  let quoi = 'matchs', secs = false; const place = el('div.ecran'), note = el('p.note', { role: 'status' })
  const bouton = el('button.fort', { type: 'button', onclick: () => {
    if (quoi === 'pluie') return gagner()
    rater(10, 'ines', quoi === 'parapluies' ? 'Les parapluies montent avec les coupures, c’est vrai. Mais un parapluie n’a jamais cassé une antenne ! Garde seulement les jours sans pluie : le lien disparaît. Une autre chose fait monter les deux.' : `Les points partent dans tous les sens : ${quoi === 'chaleur' ? 'il fait chaud, il fait frais, ça ne change rien aux coupures' : 'match ou pas match, le réseau coupe pareil'}. Cherche un nuage de points qui monte en ligne.`)
  } })
  zone.append(el('div.outils', {}, el('div.champ', {}, 'Comparer les coupures avec', segments(Object.entries(D.CAUSES).map(([k, v]) => [k, v[0]]), quoi, (q) => { quoi = q; maj() }))), el('label.coche', {}, el('input', { type: 'checkbox', onchange: (e) => { secs = e.target.checked; maj() } }), 'Garder seulement les jours sans pluie'), place, note, bouton)
  function maj() {
    const [nom, unite] = D.CAUSES[quoi], l = secs ? D.SECS : D.JOURNEES, W = largeur(), H = 330, g = 40, b = 44, vx = D.JOURNEES.map((d) => d[quoi]), x0 = quoi === 'chaleur' ? 25 : 0, mx = Math.max(...vx) * (quoi === 'chaleur' ? 1.01 : 1.05), my = Math.max(...D.JOURNEES.map((d) => d.coupures)) * 1.08, X = (v) => g + (v - x0) / (mx - x0) * (W - g - 16), Y = (v) => H - b - v / my * (H - b - 26)
    const s = svg('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': `Coupures selon : ${nom}` }); for (const v of [20, 40, 60].filter((v) => v < my)) s.append(svg('line', { x1: g, x2: W, y1: Y(v), y2: Y(v), stroke: '#23443a' }), svg('text', { x: g - 8, y: Y(v) + 4, 'text-anchor': 'end' }, String(v)))
    const r = D.lien(l, quoi), mxe = l.reduce((a, d) => a + d[quoi], 0) / l.length, mye = l.reduce((a, d) => a + d.coupures, 0) / l.length, pente = l.reduce((a, d) => a + (d[quoi] - mxe) * (d.coupures - mye), 0) / (l.reduce((a, d) => a + (d[quoi] - mxe) ** 2, 0) || 1), A = Math.min(...l.map((d) => d[quoi])), B = Math.max(...l.map((d) => d[quoi]))
    if (B > A) s.append(svg('line', { x1: X(A), x2: X(B), y1: Y(mye + pente * (A - mxe)), y2: Y(mye + pente * (B - mxe)), stroke: '#ffd6a0', 'stroke-width': 3, 'stroke-dasharray': '9 6', opacity: 0.9 }))
    for (const d of l) s.append(svg('circle', { cx: X(d[quoi]), cy: Y(d.coupures), r: 6, fill: '#6fdcb0', 'fill-opacity': 0.75 }))
    s.append(svg('text', { x: 4, y: 15, class: 'bulle' }, 'Coupures dans la journée'), svg('text', { x: W - 8, y: H - 10, 'text-anchor': 'end', class: 'bulle' }, `${nom}${unite ? ` (${unite})` : ''}`)); for (const k of [0, 0.5, 1]) { const v = x0 + (mx - x0) * k * 0.96; s.append(svg('text', { x: X(v), y: H - 28, 'text-anchor': k ? 'middle' : 'start' }, String(Math.round(v)))) }
    place.replaceChildren(s); bouton.textContent = `La cause, c’est : ${nom.toLowerCase()}`; const f = Math.abs(r)
    note.textContent = `${l.length} jours, un point par jour. ${quoi === 'pluie' && secs ? 'Sans pluie, il ne reste que des jours à zéro : presque plus de coupures.' : `Lien ${f > 0.7 ? 'très fort : quand l’un monte, l’autre monte aussi.' : f > 0.35 ? 'faible.' : 'presque nul : les points partent dans tous les sens.'}`}`
  }
  maj()
}

/* ---------- Étape 3 : placer trois antennes ---------- */
function carte(zone, { gagner, rater }) {
  const A = [null, null, null]; let n = 0; const place = el('div.ecran.carte-ville', { tabIndex: 0, 'aria-label': 'Carte du quartier. Flèches du clavier : déplacer l’antenne choisie.' }), chiffres = el('div.chiffres.trois', { 'aria-live': 'polite' }), outils = el('div')
  const pct = () => Math.round(D.couvertes(A).length / D.MAISONS.length * 100)
  const bouton = el('button.fort', { type: 'button', onclick: () => {
    const p = pct(); if (p >= D.BUT) return gagner([`Tes trois antennes couvrent ${p} % des maisons.`])
    const seule = A.some((a) => D.couvertes([a]).length < 6), proches = A.some((a, i) => A.some((c, j) => i < j && Math.hypot(a[0] - c[0], a[1] - c[1]) < D.RAYON))
    rater(5, 'ines', proches ? 'Deux antennes sont trop proches : elles couvrent les mêmes maisons. Envoie-en une plus loin.' : seule ? 'Une de tes antennes éclaire presque personne. Déplace-la vers un groupe de maisons.' : `${p} %, tu y es presque. Place chaque antenne au milieu de son groupe de maisons, pas sur le bord.`)
  } }, 'Construire ici')
  zone.append(outils, chiffres, place, el('p.note', {}, 'Touche la carte pour poser l’antenne choisie. Une maison s’allume quand elle a du réseau.'), bouton)
  const poser = (x, y) => { A[n] = [Math.max(2, Math.min(98, x)), Math.max(2, Math.min(62, y))]; const vide = A.findIndex((a) => !a); if (vide >= 0) n = vide; maj() }
  place.onkeydown = (e) => { const d = { ArrowLeft: [-2, 0], ArrowRight: [2, 0], ArrowUp: [0, -2], ArrowDown: [0, 2] }[e.key]; if (!d) return; e.preventDefault(); const a = A[n] ?? [50, 32]; A[n] = [Math.max(2, Math.min(98, a[0] + d[0])), Math.max(2, Math.min(62, a[1] + d[1]))]; maj() }
  function maj() {
    outils.replaceChildren(el('div.champ', {}, 'Antenne à placer', segments([0, 1, 2].map((k) => [k, `Antenne ${k + 1}${A[k] ? '' : ' (à poser)'}`]), n, (k) => { n = k; maj() })))
    const ok = new Set(D.couvertes(A)), p = pct(); chiffres.replaceChildren(...[[`${p} %`, `des maisons ont du réseau, il en faut ${D.BUT} %`, p >= D.BUT ? 'bon' : 'mal'], [ok.size, 'maisons allumées'], [D.MAISONS.length - ok.size, 'maisons dans le noir']].map(([v, t, c]) => el('div' + (c ? '.' + c : ''), {}, el('b', {}, String(v)), t)))
    const s = svg('svg', { viewBox: '0 0 100 64', role: 'img', 'aria-label': `${ok.size} maisons sur ${D.MAISONS.length} ont du réseau` })
    s.append(svg('path', { d: 'M0 34C18 30 26 40 40 36S66 30 78 36S94 38 100 35V42C88 45 78 43 66 39S48 44 34 44S12 38 0 42Z', fill: '#17405a' }), svg('text', { x: 4, y: 39.5, class: 'mini' }, 'La lagune'))
    for (const d of ['M0 8H100', 'M0 26H100', 'M0 54H100', 'M33 0V34', 'M62 0V31', 'M40 45V64', 'M74 44V64', 'M33 34V45']) s.append(svg('path', { d, stroke: '#24382f', 'stroke-width': 1.3, fill: 'none' }))
    A.forEach((a, k) => a && s.append(svg('circle', { cx: a[0], cy: a[1], r: D.RAYON, fill: '#ffd6a0', 'fill-opacity': k === n ? 0.2 : 0.12, stroke: '#ffd6a0', 'stroke-width': k === n ? 0.5 : 0.25, 'stroke-dasharray': k === n ? '' : '1.4 1' })))
    A.forEach((a) => a && s.append(svg('circle', { cx: a[0], cy: a[1] - 3.2, r: D.RAYON, class: 'onde' })))
    for (const m of D.MAISONS) { const [x, y] = m, on = ok.has(m); s.append(svg('path', { d: `M${x - 1.2} ${y + 1.1}V${y - 0.3}L${x} ${y - 1.5}L${x + 1.2} ${y - 0.3}V${y + 1.1}Z`, fill: on ? '#ffc65a' : '#5a6f66' })) }
    A.forEach((a, k) => a && s.append(svg('path', { d: `M${a[0]} ${a[1] - 3}L${a[0] - 1.5} ${a[1] + 2}M${a[0]} ${a[1] - 3}L${a[0] + 1.5} ${a[1] + 2}M${a[0] - 0.9} ${a[1] + 0.2}H${a[0] + 0.9}`, stroke: '#fff', 'stroke-width': 0.55, 'stroke-linecap': 'round', fill: 'none' }), svg('circle', { cx: a[0], cy: a[1] - 3.2, r: 0.9, fill: '#ff6b57' }), svg('text', { x: a[0] + 2.6, y: a[1] - 2.8, class: 'mini' }, String(k + 1))))
    s.onclick = (e) => { const r = s.getBoundingClientRect(); poser((e.clientX - r.left) / r.width * 100, (e.clientY - r.top) / r.height * 64) }; place.replaceChildren(s)
    const reste = A.filter((a) => !a).length; bouton.disabled = !!reste; bouton.textContent = reste ? `Encore ${reste} antenne${reste > 1 ? 's' : ''} à poser` : 'Construire ici'
  }
  maj()
}

export const ETAPES = [
  { lieu3d: 'telecom', heure: 'jour', guide: 'ines', titre: 'L’antenne qui s’éteint', objectif: 'Trouve l’antenne en panne, et le jour exact où la panne commence.', monter: courbes,
    rue: { issa: ['Chez moi, plus de réseau depuis des jours. J’appelle pour me plaindre, mais je ne peux pas appeler, justement !'] }, places: { issa: [9.6, -2.5, 0.2] },
    intro: [['ines', 'Des habitants se plaignent, mais aucun voyant ne s’allume. L’antenne marche encore un peu, alors la machine croit que tout va bien. Voici les appels de chaque jour, pendant quatre semaines.'], ['kacou', 'Attention aux faux coupables : le dimanche, tout le monde dort. Ce n’est pas une panne.']],
    consigne: 'Compare chaque jour avec le même jour de la semaine d’avant. Un lundi avec un lundi, un dimanche avec un dimanche.',
    indices: [['ines', 'Passe les cinq antennes. Quatre remontent toujours après une baisse. Une seule reste en bas.'], ['ines', 'Va voir l’antenne du Port et coche la comparaison. À quel moment la ligne verte se sépare-t-elle de la ligne orange ?']],
    bravo: 'Panne au Port, le 18 mars', preuve: ['Depuis le mercredi 18 mars, l’antenne A25 ne passe plus que la moitié de ses appels.', 'Les baisses du dimanche et du jour de fête touchaient toutes les antennes : c’était normal.'],
    technique: 'lire une série dans le temps. On compare des jours semblables, pour séparer le rythme habituel de ce qui est vraiment anormal.', fin: ['ines', 'On répare. Mais le réseau coupe aussi certains jours, sans raison. Enfin, il y a toujours une raison.'] },
  { lieu3d: 'telecom', heure: 'soir', guide: 'ines', titre: 'Vrai lien ou hasard ?', objectif: 'Trouve ce qui provoque vraiment les coupures de réseau.', monter: cause,
    rue: { grace: ['Je couds aussi des parapluies. Les jours où j’en vends le plus, le téléphone coupe tout le temps. C’est peut-être ma faute ?'] }, places: { grace: [2.6, -2.5, 0.2], serge: [3.9, 0.3, -0.5] },
    intro: [['ines', 'J’ai noté les coupures pendant soixante jours, et tout ce qui se passait en ville. Deux choses bougent en même temps que les coupures. Une seule est coupable.'], ['serge', 'Au bureau, tout le monde a son idée : la chaleur, les matchs, même les parapluies ! Moi, je ne sais plus qui croire.']],
    consigne: 'Chaque point est un jour. Si les points montent en ligne, il y a un lien. Mais un lien ne veut pas dire que l’un provoque l’autre.',
    indices: [['ines', 'La pluie et les parapluies ont tous les deux un lien très fort. Lequel des deux peut abîmer une antenne ?'], ['ines', 'Choisis les parapluies, puis garde seulement les jours sans pluie. Le lien disparaît : les parapluies n’y sont pour rien.']],
    bravo: 'C’était la pluie', preuve: ['Plus il pleut, plus le réseau coupe : l’eau entre dans un vieux câble.', 'Les parapluies se vendent quand il pleut. Ils bougent avec les coupures, sans les provoquer.'],
    technique: 'distinguer corrélation et cause. Quand deux choses bougent ensemble, cherche toujours une troisième qui fait bouger les deux.', fin: ['ines', 'On change le câble. Et pour le nouveau quartier, j’ai un budget pour trois antennes. Pas quatre.'] },
  { lieu3d: 'telecom', heure: 'jour', guide: 'ines', titre: 'Trois antennes, soixante maisons', objectif: 'Place 3 antennes pour que 80 % des maisons aient du réseau.', monter: carte,
    rue: { issa: ['Si tu poses une antenne près de chez moi, je t’invite à manger. Mais pense aussi aux autres !'] }, places: { issa: [9.6, -2.5, 0.2] },
    intro: [['ines', 'Voici la carte du nouveau quartier. Soixante maisons, aucune n’a de réseau. Trois antennes seulement. À toi de trouver les meilleurs endroits.']],
    consigne: 'Ne mets pas tout au milieu. Regarde où les maisons se regroupent, et donne une antenne à chaque groupe.',
    indices: [['ines', 'Plisse les yeux : tu vois trois paquets de maisons. Un en haut à gauche, un en haut à droite, un en bas.'], ['ines', 'Pose chaque antenne au centre de son paquet, puis déplace-la un tout petit peu et regarde si d’autres maisons s’allument.']],
    bravo: 'Le quartier s’allume', preuve: ['Tu as trouvé les trois groupes de maisons et placé une antenne au cœur de chacun.', 'Quelques maisons isolées restent dans le noir : avec un petit budget, on ne peut pas aider tout le monde. C’est un choix, et il faut le dire.'],
    technique: 'regrouper des points qui se ressemblent. Les ordinateurs font pareil : ils placent des centres, puis les déplacent petit à petit. Cette méthode s’appelle k-moyennes.', fin: ['ines', 'Soixante familles regardent leur téléphone. Enfin, presque soixante. Merci.'] },
]

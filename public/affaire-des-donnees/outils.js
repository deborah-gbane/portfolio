import { jour } from './donnees.js'

/* ---------- Petits outils d'affichage ---------- */
export const racine = document.querySelector('#jeu')
/** el('p.note', { onclick }, 'texte', enfant…) : le texte n'est jamais lu comme du HTML. */
export function el(quoi, props = {}, ...enfants) {
  const [balise, ...classes] = quoi.split('.'), e = document.createElement(balise); if (classes.length) e.className = classes.join(' ')
  for (const [k, v] of Object.entries(props)) if (k === 'style' || k === 'data') Object.assign(k === 'style' ? e.style : e.dataset, v); else if (k.includes('-')) e.setAttribute(k, v); else e[k] = v
  e.append(...enfants.flat().filter((x) => x != null && x !== false)); return e
}
export const svg = (balise, attrs = {}, ...enfants) => { const e = document.createElementNS('http://www.w3.org/2000/svg', balise); for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v); e.append(...enfants); return e }
export const petit = matchMedia('(max-width: 600px)'), date = (d) => (petit.matches ? `${d}/03` : jour(d)) // tableaux : dates courtes sur téléphone
export const segments = (options, actuel, choisir) => { const g = el('div.seg'); const peindre = (v) => g.replaceChildren(...options.map(([id, nom]) => el('button', { type: 'button', 'aria-pressed': String(id === v), onclick: () => { peindre(id); choisir(id) } }, nom))); peindre(actuel); return g }
export const menu = (nom, options, actuel, changer) => el('label', {}, nom, el('select', { onchange: (e) => changer(e.target.value) }, options.map(([v, t]) => el('option', { value: v, selected: v === actuel }, t))))

/** Tableau sur papier listing. cols : [titre, valeur affichée, valeur de tri, classe]. */
export function tableau(cols, { pris, epingler, voir, vu }) {
  let tri = 0, sens = 1, lignes = []; const tete = el('tr'), corps = el('tbody')
  const dessiner = () => {
    tete.replaceChildren(...cols.map(([titre, , , cl = ''], k) => el('th', { className: cl, 'aria-sort': k === tri ? (sens > 0 ? 'ascending' : 'descending') : 'none' }, el('button', { type: 'button', onclick: () => { sens = k === tri ? -sens : 1; tri = k; dessiner() } }, titre + (k === tri ? (sens > 0 ? ' ↑' : ' ↓') : '')))), ...(epingler ? [el('th', {}, '')] : []))
    const val = cols[tri][2] ?? cols[tri][1]
    corps.replaceChildren(...[...lignes].sort((a, b) => { const x = val(a), y = val(b); return (x < y ? -1 : x > y ? 1 : 0) * sens }).map((l) => {
      const bouton = epingler && el('button.pin', { type: 'button', 'aria-pressed': String(pris(l)), 'aria-label': pris(l) ? 'Retirer l’épingle' : 'Épingler', onclick: (e) => { e.stopPropagation(); epingler(l) } }, petit.matches ? (pris(l) ? '×' : '+') : pris(l) ? 'Épinglé' : 'Épingler')
      return el('tr', { className: (pris?.(l) ? 'pris ' : '') + (vu?.(l) ? 'vu' : ''), onclick: () => (voir ?? epingler)?.(l) }, cols.map(([, f, , cl = '']) => el('td', { className: cl }, f(l) instanceof Node ? f(l) : String(f(l)))), bouton && el('td', {}, bouton))
    }))
    if (!lignes.length) corps.append(el('tr', {}, el('td', { colSpan: cols.length + 1 }, 'Aucune ligne avec ces réglages.')))
  }
  const defile = el('div.defile', { tabIndex: 0, 'aria-label': 'Tableau' }, el('table', {}, el('thead', {}, tete), corps))
  return { e: el('div.listing', {}, defile), montrer(l) { const y = defile.scrollTop; lignes = l; dessiner(); defile.scrollTop = y } }
}

/** Barre des éléments épinglés, avec le bouton pour les présenter. */
export function panier(nomDe, retirer, presenter, texte) {
  const boite = el('div.epingles', { 'aria-live': 'polite' }), bouton = el('button.fort', { type: 'button', onclick: presenter }, texte)
  return { e: el('div', {}, boite, bouton), montrer(l) { boite.replaceChildren(...(l.length ? l.map((x) => el('button', { type: 'button', title: 'Retirer', onclick: () => retirer(x) }, nomDe(x) + '  ×')) : [el('span.note', {}, "Rien d'épinglé pour l'instant.")])); bouton.disabled = !l.length } }
}
export const basculer = (ensemble, x) => (ensemble.has(x) ? ensemble.delete(x) : ensemble.add(x))

/** Largeur disponible pour un graphique dans la zone de travail. */
export const largeur = () => Math.max(300, (document.querySelector('.atelier')?.clientWidth || 800) - (innerWidth <= 600 ? 28 : 52))

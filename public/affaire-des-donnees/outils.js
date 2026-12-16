import { jour } from './donnees.js'
import { jouerSon } from './voix.js'

/* ---------- Petits outils d'affichage ---------- */
export const racine = document.querySelector('#jeu')
/** el('p.note', { onclick }, 'texte', enfant…) : le texte n'est jamais lu comme du HTML. */
export function el(quoi, props = {}, ...enfants) {
  const [balise, ...classes] = quoi.split('.'), e = document.createElement(balise); if (classes.length) e.className = classes.join(' ')
  for (const [k, v] of Object.entries(props)) if (k === 'style') for (const [p, x] of Object.entries(v)) p.startsWith('--') ? e.style.setProperty(p, x) : (e.style[p] = x); else if (k === 'data') Object.assign(e.dataset, v); else if (k.includes('-')) e.setAttribute(k, v); else e[k] = v
  e.append(...enfants.flat().filter((x) => x != null && x !== false).map((x) => (typeof x === 'string' ? x.replace(/ (?=[»:;!?%])/g, '\u00a0').replace(/« /g, '«\u00a0') : x))); return e
}
export const svg = (balise, attrs = {}, ...enfants) => { const e = document.createElementNS('http://www.w3.org/2000/svg', balise); for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v); e.append(...enfants); return e }
export const petit = matchMedia('(max-width: 600px)'), date = (d) => (petit.matches ? `${d}/03` : jour(d)) // tableaux : dates courtes sur téléphone
export const segments = (options, actuel, choisir) => { const g = el('div.seg'); const peindre = (v) => g.replaceChildren(...options.map(([id, nom]) => el('button', { type: 'button', 'aria-pressed': String(id === v), onclick: () => { peindre(id); choisir(id) } }, nom))); peindre(actuel); return g }
export const menu = (nom, options, actuel, changer) => el('label', {}, nom, el('select', { onchange: (e) => changer(e.target.value) }, options.map(([v, t]) => el('option', { value: v, selected: v === actuel }, t))))

/* ---------- Mouvements (coupés si l'appareil demande moins d'animations) ---------- */
export const bouge = matchMedia('(prefers-reduced-motion: no-preference)').matches
/** Fait défiler un nombre de `de` à `a` dans `b`. */
export function defiler(b, de, a, ecrire) {
  b.textContent = ecrire(a); if (!bouge || de === a) return
  const zone = b.closest('[aria-live]'); zone?.setAttribute('aria-busy', 'true') // le lecteur d'écran n'annonce que le résultat
  const t0 = performance.now(), pas = (t) => { const k = Math.min(1, Math.max(0, (t - t0) / 600)); b.textContent = ecrire(Math.round(de + (a - de) * (1 - (1 - k) ** 3))); if (k < 1 && b.isConnected) requestAnimationFrame(pas); else if (b.isConnected) zone?.removeAttribute('aria-busy') }; requestAnimationFrame(pas)
}
export function confettis() {
  if (!bouge) return
  const pluie = el('div.confettis', { 'aria-hidden': 'true' }, Array.from({ length: 60 }, (_, k) => el('i', { style: { left: `${Math.random() * 100}%`, background: ['#ff6b57', '#ffd6a0', '#6fdcb0', '#f5f1e4'][k % 4], animationDelay: `${Math.random() * 0.5}s`, '--dx': `${Math.random() * 160 - 80}px`, '--tour': `${Math.random() * 1400 - 700}deg` } })))
  document.body.append(pluie); setTimeout(() => pluie.remove(), 3200)
}

/** Tableau sur papier listing. cols : [titre, valeur affichée, valeur de tri, classe]. */
export function tableau(cols, { pris, epingler, voir, vu, fichier }) {
  let tri = 0, sens = 1, lignes = [], rangs = new Map(); const tete = el('tr'), corps = el('tbody')
  const dessiner = () => {
    tete.replaceChildren(...cols.map(([titre, , , cl = ''], k) => el('th', { className: cl, 'aria-sort': k === tri ? (sens > 0 ? 'ascending' : 'descending') : 'none' }, el('button', { type: 'button', onclick: () => { sens = k === tri ? -sens : 1; tri = k; dessiner() } }, titre + (k === tri ? (sens > 0 ? ' ↑' : ' ↓') : '')))), ...(epingler ? [el('th', {}, '')] : []))
    const val = cols[tri][2] ?? cols[tri][1]
    const maxi = cols.map(([, , v, cl = '']) => (/\bn\b/.test(cl) ? Math.max(1, ...lignes.map((l) => Math.abs(v(l)))) : 0)) // barre de fond dans les cases chiffrées
    const avant = new Map([...rangs].map(([l, r]) => [l, r.offsetTop])); rangs = new Map()
    corps.replaceChildren(...[...lignes].sort((a, b) => { const x = val(a), y = val(b); return (x < y ? -1 : x > y ? 1 : 0) * sens }).map((l) => {
      const bouton = epingler && el('button.pin', { type: 'button', 'aria-pressed': String(pris(l)), 'aria-label': pris(l) ? 'Retirer l’épingle' : 'Épingler', onclick: (e) => { e.stopPropagation(); epingler(l) } }, petit.matches ? (pris(l) ? '×' : '+') : pris(l) ? 'Épinglé' : 'Épingler')
      const rang = el('tr', { className: (pris?.(l) ? 'pris ' : '') + (vu?.(l) ? 'vu' : ''), onclick: () => (voir ?? epingler)?.(l) }, cols.map(([, f, v, cl = ''], k) => el('td', { className: cl, style: maxi[k] ? { '--part': `${Math.sqrt(Math.abs(v(l)) / maxi[k]) * 100}%` } : {} }, f(l) instanceof Node ? f(l) : String(f(l)))), bouton && el('td', {}, bouton)); rangs.set(l, rang); return rang
    }))
    // au tri et au filtre, chaque ligne glisse de son ancienne place à la nouvelle
    if (bouge && avant.size && lignes.length <= 80) { const ys = [...rangs].map(([l, r]) => [r, avant.get(l), r.offsetTop]); for (const [r, y0, y1] of ys) if (y0 == null) r.animate([{ opacity: 0 }, {}], 300); else if (y0 !== y1) r.animate([{ transform: `translateY(${y0 - y1}px)` }, { transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.2, .8, .2, 1)' }) }
    if (!lignes.length) corps.append(el('tr', {}, el('td', { colSpan: cols.length + 1 }, 'Aucune ligne avec ces réglages.')))
  }
  const defile = el('div.defile', { tabIndex: 0, 'aria-label': 'Tableau' }, el('table', {}, el('thead', {}, tete), corps))
  const compte = el('span')
  return { e: el('div.dossier-papier', {}, fichier && el('p.onglet', {}, fichier, compte), el('div.listing', {}, defile)), montrer(l) { const y = defile.scrollTop; lignes = l; compte.textContent = `${l.length} lignes`; dessiner(); defile.scrollTop = y } }
}

/** Le tableau de preuves : cartes épinglées, places vides si on sait combien en trouver (`total`), et le bouton pour les présenter. */
export function panier(nomDe, retirer, presenter, texte, total = 0) {
  const boite = el('div.epingles'), compte = el('p.compte', { 'aria-live': 'polite' }), bouton = el('button.fort', { type: 'button', onclick: presenter }, texte); let avant = []
  return { e: el('div.preuves', {}, el('div.entete', {}, el('h3', {}, 'Tes preuves'), compte), boite, bouton), montrer(l) {
    if (l.length !== avant.length) jouerSon(l.length > avant.length ? 'pose' : 'ote')
    boite.replaceChildren(...l.map((x) => el('button.carte' + (avant.includes(x) ? '' : '.neuve'), { type: 'button', title: 'Retirer', 'aria-label': `Retirer ${nomDe(x)}`, onclick: () => retirer(x) }, nomDe(x), el('span', { 'aria-hidden': 'true' }, '×'))), ...Array.from({ length: Math.max(0, total - l.length) }, (_, k) => el('span.vide', { 'aria-hidden': 'true' }, String(l.length + k + 1))), ...(total || l.length ? [] : [el('span.note', {}, 'Épingle ce qui te paraît suspect : ça viendra ici.')]))
    compte.textContent = total ? `${l.length} sur ${total}` : ''; bouton.disabled = !l.length; bouton.classList.toggle('pret', total > 0 && l.length === total); avant = [...l]
  } }
}
export const basculer = (ensemble, x) => (ensemble.has(x) ? ensemble.delete(x) : ensemble.add(x))

/** Largeur disponible pour un graphique dans la zone de travail. */
export const largeur = () => Math.max(300, (document.querySelector('.atelier')?.clientWidth || 800) - (innerWidth <= 600 ? 28 : 52))

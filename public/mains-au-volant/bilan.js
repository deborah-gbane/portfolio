/**
 * Bilan de conduite : classement des fautes, historique des examens et graphiques du tableau de bord.
 * Fonctions pures (testées dans test.mjs) ; les graphiques sont des chaînes SVG.
 */

export const TYPES_FAUTES = [
  ['vitesse', 'Vitesse', /excès|radar|km\/h|ralentisseur|rond-point/i],
  ['feu', 'Feux et STOP', /feu|stop/i],
  ['priorite', 'Piétons et priorités', /piéton|cédez|bus scolaire|ambulance/i],
  ['securite', 'Sécurité (ceinture, distances)', /ceinture|casque|distance|taxi|police/i],
  ['trajectoire', 'Trajectoire et chocs', /.*/],
]
/** Range une faute du moniteur dans une des 5 familles (la première qui correspond). */
export const typeFaute = (texte) => TYPES_FAUTES.find(([, , re]) => re.test(texte))[0]

export const CLE_HISTORIQUE = 'mains-au-volant-historique'
export function lireHistorique(stockage) {
  try { const h = JSON.parse(stockage.getItem(CLE_HISTORIQUE)); return Array.isArray(h) ? h : [] } catch { return [] }
}
/** Ajoute un examen (on garde les 50 derniers). */
export function ajouterExamen(stockage, examen) {
  const h = [...lireHistorique(stockage), examen].slice(-50)
  stockage.setItem(CLE_HISTORIQUE, JSON.stringify(h))
  return h
}

/** Chiffres du tableau de bord à partir de l'historique. */
export function resumer(historique) {
  const parType = Object.fromEntries(TYPES_FAUTES.map(([id]) => [id, 0]))
  for (const e of historique) for (const f of e.fautes) parType[f.type ?? typeFaute(f.texte)]++
  const moyenne = (l) => (l.length ? l.reduce((a, b) => a + b, 0) / l.length : null)
  return {
    parType,
    points: historique.map((e, k) => ({ x: k + 1, y: e.points, date: e.date })),
    vitesses: historique.map((e, k) => ({ x: k + 1, y: e.vitesseMoy, date: e.date })).filter((p) => p.y != null),
    reactions: historique.map((e, k) => ({ x: k + 1, y: moyenne(e.reactions ?? []), date: e.date })).filter((p) => p.y != null),
  }
}

/* ---------- Graphiques SVG (une seule série chacun : pas de légende, le titre la nomme) ---------- */
const SERIE = '#257de0', INK2 = '#666666', GRILLE = '#e7e7e7', AXE = '#c2c2c2'
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`)
const arrondi = (v, d = 1) => (Math.round(v * 10 ** d) / 10 ** d).toLocaleString('fr-FR')

/** Barres horizontales : [{ etiquette, valeur }]. */
export function svgBarres(donnees, { largeur = 460, unite = '' } = {}) {
  const h = 30, gauche = 190, max = Math.max(1, ...donnees.map((d) => d.valeur)), L = largeur - gauche - 40
  const lignes = donnees.map((d, k) => {
    const y = k * h + 6, w = (d.valeur / max) * L
    return `<g><title>${esc(d.etiquette)} : ${d.valeur}${unite}</title>
      <rect x="0" y="${y - 3}" width="${largeur}" height="${h}" fill="transparent"/>
      <text x="${gauche - 10}" y="${y + 13}" text-anchor="end" font-size="13" fill="${INK2}">${esc(d.etiquette)}</text>
      ${w > 0 ? `<rect x="${gauche}" y="${y + 2}" width="${Math.max(4, w)}" height="16" rx="4" fill="${SERIE}"/>` : ''}
      <text x="${gauche + w + 6}" y="${y + 15}" font-size="13" fill="#191919">${d.valeur}</text></g>`
  }).join('')
  return `<svg viewBox="0 0 ${largeur} ${donnees.length * h + 8}" width="100%" role="img" aria-label="Barres">
    <line x1="${gauche}" y1="0" x2="${gauche}" y2="${donnees.length * h + 4}" stroke="${AXE}"/>${lignes}</svg>`
}

/** Courbe : [{ x (n° d'examen), y }] ; yMin / yMax fixent l'échelle (sinon calculée). */
export function svgCourbe(points, { largeur = 460, hauteur = 180, unite = '', yMin = 0, yMax = null, decimales = 1, nomX = 'examen' } = {}) {
  if (!points.length) return '<p class="vide">Pas encore de données : passe un examen.</p>'
  const g = 44, d = 16, hautM = 12, bas = 26, W = largeur - g - d, H = hauteur - hautM - bas
  const top = yMax ?? (Math.max(...points.map((p) => p.y)) * 1.15 || 1)
  const xs = (k) => g + (points.length === 1 ? W / 2 : (k / (points.length - 1)) * W)
  const ys = (v) => hautM + H - ((v - yMin) / (top - yMin)) * H
  const graduations = [0, 0.5, 1].map((f) => yMin + f * (top - yMin))
  const grille = graduations.map((v) => `<line x1="${g}" x2="${g + W}" y1="${ys(v)}" y2="${ys(v)}" stroke="${GRILLE}"/>
    <text x="${g - 6}" y="${ys(v) + 4}" text-anchor="end" font-size="11" fill="${INK2}">${arrondi(v, 0)}</text>`).join('')
  const chemin = points.map((p, k) => `${k ? 'L' : 'M'}${xs(k).toFixed(1)},${ys(p.y).toFixed(1)}`).join(' ')
  const marques = points.map((p, k) => `<g><title>${nomX[0].toUpperCase() + nomX.slice(1)} ${p.x}${p.date ? ` (${esc(p.date)})` : ''} : ${arrondi(p.y, decimales)} ${unite}</title>
    <circle cx="${xs(k)}" cy="${ys(p.y)}" r="12" fill="transparent"/>
    <circle cx="${xs(k)}" cy="${ys(p.y)}" r="4.5" fill="${SERIE}" stroke="#fff" stroke-width="2"/></g>`).join('')
  const dernier = points.at(-1)
  return `<svg viewBox="0 0 ${largeur} ${hauteur}" width="100%" role="img" aria-label="Courbe">${grille}
    <line x1="${g}" x2="${g + W}" y1="${hautM + H}" y2="${hautM + H}" stroke="${AXE}"/>
    <path d="${chemin}" fill="none" stroke="${SERIE}" stroke-width="2" stroke-linejoin="round"/>${marques}
    <text x="${xs(points.length - 1)}" y="${ys(dernier.y) < 26 ? ys(dernier.y) + 20 : ys(dernier.y) - 10}" text-anchor="${points.length > 1 ? 'end' : 'middle'}" font-size="12" fill="#191919">${arrondi(dernier.y, decimales)} ${unite}</text>
    <text x="${g}" y="${hauteur - 6}" font-size="11" fill="${INK2}">${nomX} 1</text>
    <text x="${g + W}" y="${hauteur - 6}" text-anchor="end" font-size="11" fill="${INK2}">${nomX} ${dernier.x}</text></svg>`
}

/** Tableau des valeurs (lisible sans les couleurs ni la souris). */
export const tableau = (entetes, lignes) => `<details><summary>Voir les chiffres</summary><table><thead><tr>${entetes.map((e) => `<th>${esc(e)}</th>`).join('')}</tr></thead>
  <tbody>${lignes.map((l) => `<tr>${l.map((c) => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></details>`

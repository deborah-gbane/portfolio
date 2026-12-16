// Le film de la séance et les minutes de la semaine, gardées dans ce navigateur seulement.
import { REGLES } from './attention.js'

const CLE = 'concentration-jours', cle = (d) => d.toLocaleDateString('sv') // 2026-12-16, à l'heure locale
const lire = () => { try { return JSON.parse(localStorage.getItem(CLE)) ?? {} } catch { return {} } }

/** Les 7 derniers jours : [{ nom, minutes }], aujourd'hui en dernier. */
export function septJours(jours, aujourdhui = new Date()) {
  return Array.from({ length: 7 }, (_, k) => { const d = new Date(aujourdhui.getFullYear(), aujourdhui.getMonth(), aujourdhui.getDate() - 6 + k); return { nom: k === 6 ? 'auj.' : d.toLocaleDateString('fr', { weekday: 'short' }), minutes: Math.round((jours[cle(d)] ?? 0) / 60) } })
}

export function ajouter(secondes) {
  const jours = lire(), j = cle(new Date()); jours[j] = (jours[j] ?? 0) + secondes
  try { localStorage.setItem(CLE, JSON.stringify(jours)) } catch { /* navigation privée : la semaine n'est pas gardée */ }
}

export function semaine(figure, liste) {
  const jours = septJours(lire()), max = Math.max(...jours.map((j) => j.minutes)); figure.hidden = !max; if (!max) return
  liste.replaceChildren(...jours.map(({ nom, minutes }) => { const li = document.createElement('li'), n = document.createElement('b'), b = document.createElement('i'), s = document.createElement('span'); n.textContent = minutes || ''; b.style.height = `${minutes / max * 90}px`; s.textContent = nom; li.append(n, b, s); return li }))
}

export function film(bande, lecture, journal, duree) {
  const total = journal.reduce((a, j) => a + j.s, 0) || 1; let debut = 0
  const morceaux = journal.map(({ etat, s }) => { const i = document.createElement('i'), de = debut; debut += s; i.className = REGLES[etat] ? 'distrait' : etat; i.style.width = `${s / total * 100}%`; return { i, fin: debut, texte: `À ${duree(de)} : ${(REGLES[etat]?.nom ?? { concentre: 'Concentration', pause: 'Pause' }[etat]).toLowerCase()}, ${duree(s)}` } })
  bande.replaceChildren(...morceaux.map((m) => m.i))
  bande.onpointermove = bande.onpointerdown = (e) => { const r = bande.getBoundingClientRect(), t = (e.clientX - r.left) / r.width * total; lecture.textContent = (morceaux.find((m) => t < m.fin) ?? morceaux.at(-1)).texte }
}

const CLE_MATIERES = 'concentration-matieres'
const lireMatieres = () => { try { const l = JSON.parse(localStorage.getItem(CLE_MATIERES)); return Array.isArray(l) ? l : [] } catch { return [] } }

/** Ajoute une séance à sa matière. « maths » et « Maths » sont la même. */
export function noterMatiere(liste, nom, concentre, total) {
  nom = nom.trim(); if (!nom || !total) return liste
  const m = liste.find((x) => x.nom.toLowerCase() === nom.toLowerCase()); if (!m) return [...liste, { nom, concentre, total }]
  m.concentre += concentre; m.total += total; return liste
}
export function garderMatiere(nom, concentre, total) { try { localStorage.setItem(CLE_MATIERES, JSON.stringify(noterMatiere(lireMatieres(), nom, concentre, total))) } catch { /* navigation privée */ } }

/** La liste des matières, de la mieux réussie à la moins réussie, et les propositions du champ de saisie. */
export function matieres(figure, liste, propositions, duree) {
  const l = lireMatieres().map((m) => ({ ...m, score: Math.round(100 * m.concentre / m.total) })).sort((a, b) => b.score - a.score); figure.hidden = !l.length
  liste.replaceChildren(...l.map((m) => { const d = document.createElement('div'), n = document.createElement('dt'), v = document.createElement('dd'); n.textContent = m.nom; v.textContent = `${m.score} sur 100, ${duree(m.total)}`; d.append(n, v); return d }))
  propositions.replaceChildren(...l.map((m) => { const o = document.createElement('option'); o.value = m.nom; return o }))
}

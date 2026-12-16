import test from 'node:test'
import assert from 'node:assert/strict'
import { noterMatiere, septJours } from '../public/concentration/progres.js'
import { RAPPEL, Suivi } from '../public/concentration/attention.js'

const FACE = [0.3, 0.5, 0.55], FERMES = [0.1, 0.5, 0.55], COTE = [0.3, 0.8, 0.55]
let t = 0
/** Avance à 10 images par seconde. */
function jouer(s, secondes, mesures, telephone) { const dits = []; let etat; for (let k = 0; k < secondes * 10; k++) { t += 0.1; const r = s.maj(t, mesures, telephone); etat = r.etat; if (r.message) dits.push(r.message) } return { etat, dits } }
const pret = () => { const s = new Suivi(); assert.equal(jouer(s, 3.5, FACE).etat, 'concentre'); return s }

test('concentration : un clignement ne déclenche rien', () => { const r = jouer(pret(), 0.3, FERMES); assert.equal(r.etat, 'attention'); assert.equal(r.dits.length, 0) })
test('concentration : une seule erreur du détecteur de téléphone ne déclenche rien', () => { const s = pret(); jouer(s, 0.1, FACE, true); const r = jouer(s, 3, FACE); assert.equal(r.dits.length, 0); assert.equal(r.etat, 'concentre') })
test('concentration : chaque distraction alerte une fois, puis se rappelle', () => {
  for (const [cause, m, tel] of [['yeux', FERMES], ['ailleurs', COTE], ['absent', null], ['telephone', FACE, true]]) {
    const s = pret(), r = jouer(s, 6, m, tel); assert.equal(r.etat, cause); assert.equal(r.dits.length, 1); assert.equal(jouer(s, RAPPEL, m, tel).dits.length, 1); assert.equal(s.alertes[cause], 1)
  }
})
test('concentration : le score baisse pendant une distraction, et le réglage se refait', () => {
  const s = pret(); jouer(s, 10, FACE); jouer(s, 13, COTE); assert.ok(s.score > 50 && s.score < 65); s.recalibrer(); jouer(s, 4, COTE); assert.equal(jouer(s, 1, COTE).etat, 'concentre')
})
test('concentration : pas de réglage sans visage', () => { assert.equal(jouer(new Suivi(), 10, null).etat, 'calibrage') })
test('concentration : en mode « J’écris », baisser la tête ne déclenche rien, mais partir si', () => {
  const s = new Suivi(), face = [...FACE, 200], bas = [0.1, 0.5, 0.72, 190]; jouer(s, 4, face); s.cahier = true
  assert.equal(jouer(s, 10, bas).dits.length, 0); assert.equal(jouer(s, 30, null).dits.length, 0); jouer(s, 2, face); assert.deepEqual(jouer(s, 6, null).dits, ['Reviens à ton bureau.'])
  s.cahier = false; jouer(s, 2, face); assert.equal(jouer(s, 4, bas).etat, 'ailleurs')
})
test('concentration : trop près prévient sans baisser le score', () => { const s = new Suivi(); jouer(s, 4, [...FACE, 200]); assert.equal(jouer(s, 6, [...FACE, 300]).etat, 'proche'); assert.equal(s.score, 100); assert.equal(s.alertes.proche, 1) })
test('concentration : la pause ne compte pas et le journal garde l’ordre', () => {
  const s = pret(); jouer(s, 5, FACE); const avant = s.total; s.pause(300); t += 300; jouer(s, 5, FACE); jouer(s, 6, COTE)
  assert.ok(s.total - avant < 12); assert.deepEqual(s.journal.map((j) => j.etat), ['concentre', 'pause', 'concentre', 'ailleurs'])
})
test('concentration : les 7 derniers jours passent bien d’un mois à l’autre', () => { const j = septJours({ '2026-11-30': 600, '2026-12-03': 1500, '2026-11-01': 9999 }, new Date(2026, 11, 3)); assert.equal(j.length, 7); assert.deepEqual(j.map((x) => x.minutes), [0, 0, 0, 10, 0, 0, 25]); assert.equal(j[6].nom, 'auj.') })
test('concentration : bâiller donne un conseil, parler non', () => {
  const s = new Suivi(), face = [...FACE, 200, 0.02], grande = [0.1, 0.5, 0.43, 250, 0.9]; jouer(s, 4, face)
  for (let k = 0; k < 8; k++) { assert.equal(jouer(s, 0.5, grande).dits.length, 0); jouer(s, 0.2, face) }
  assert.deepEqual(jouer(s, 3, grande).dits, ['Tu bâilles. Pense à faire une pause.']); assert.equal(s.score, 100)
})
test('concentration : les séances d’une même matière s’additionnent', () => {
  let l = noterMatiere([], ' Maths ', 60, 100); l = noterMatiere(l, 'maths', 30, 50); l = noterMatiere(l, '', 9, 9); l = noterMatiere(l, '__proto__', 5, 10)
  assert.deepEqual(l, [{ nom: 'Maths', concentre: 90, total: 150 }, { nom: '__proto__', concentre: 5, total: 10 }])
})

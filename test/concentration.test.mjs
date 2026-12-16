import test from 'node:test'
import assert from 'node:assert/strict'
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

import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { lirePoids, reconnaitre } from '../public/air-canvas/chiffres.js'

const FORMES = {
  2: [[0, 40], [10, 10], [45, 0], [80, 12], [85, 45], [0, 140], [90, 140]],
  0: [[45, 0], [10, 25], [0, 70], [10, 115], [45, 140], [80, 115], [90, 70], [80, 25], [45, 0]],
  6: [[80, 10], [40, 10], [8, 60], [5, 110], [40, 140], [80, 115], [70, 75], [35, 70], [8, 95]],
}

test('lit 2026 de gauche à droite et ignore un point parasite', () => {
  const L = 800, H = 400, masque = new Uint8Array(L * H)
  const point = (cx, cy) => {
    for (let y = -6; y <= 6; y++) for (let x = -6; x <= 6; x++) if (x * x + y * y <= 36) masque[Math.round(cy + y) * L + Math.round(cx + x)] = 1
  }
  ;[...'2026'].forEach((c, k) => {
    for (let i = 1; i < FORMES[c].length; i++) {
      const [a, b] = [FORMES[c][i - 1], FORMES[c][i]]
      for (let t = 0; t <= 1; t += 0.01) point(60 + k * 150 + a[0] + t * (b[0] - a[0]), 120 + a[1] + t * (b[1] - a[1]))
    }
  })
  point(720, 60)
  const modele = lirePoids(new Uint8Array(readFileSync(new URL('../public/air-canvas/cnn.bin', import.meta.url))).buffer)
  assert.equal(reconnaitre(modele, masque, L, H).map((r) => r.chiffre ?? '?').join(''), '2026')
})

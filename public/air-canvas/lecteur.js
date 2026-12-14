// Lit les chiffres dans un fil à part : l'image de la caméra ne saccade pas pendant le calcul.
import { lirePoids, reconnaitre } from './chiffres.js'

const modele = fetch('./cnn.bin').then((r) => {
  if (!r.ok) throw new Error(`cnn.bin : ${r.status}`)
  return r.arrayBuffer()
}).then(lirePoids)

onmessage = async ({ data: { masque, l, h } }) => {
  try {
    postMessage({ resultats: reconnaitre(await modele, masque, l, h) })
  } catch (e) {
    postMessage({ erreur: e.message })
  }
}

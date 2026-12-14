// Lecture des chiffres dessinés : portage de chiffres.py (OpenCV) en JavaScript pur.
// Mêmes étapes et même CNN entraîné sur MNIST, dont les poids sont dans cnn.bin.

const SURFACE_MIN = 900 // px² : en dessous, c'est un point ou une rature
const HAUTEUR_RELATIVE_MIN = 0.4 // moins haut que 40 % du plus grand chiffre : trace parasite
const CONFIANCE_MIN = 0.6 // en dessous, on affiche « ? »
const EPAISSEUR_RELATIVE = 0.11

/** Découpe cnn.bin (float32 à la suite) en couches. */
export function lirePoids(tampon) {
  const tout = new Float32Array(tampon)
  let i = 0
  const prendre = (n) => tout.subarray(i, (i += n))
  const couche = (entree, sortie, noyau) => ({ entree, sortie, w: prendre(entree * sortie * noyau), b: prendre(sortie) })
  const modele = {
    convs: [couche(1, 32, 9), couche(32, 32, 9), couche(32, 64, 9), couche(64, 64, 9)],
    denses: [couche(64 * 49, 128, 1), couche(128, 10, 1)],
  }
  if (i !== tout.length) throw new Error('cnn.bin incomplet')
  return modele
}

// Convolution 3x3 (bords à zéro) suivie d'un ReLU.
function conv(x, n, { entree, sortie, w, b }) {
  const y = new Float32Array(sortie * n * n)
  for (let s = 0; s < sortie; s++) {
    const ys = y.subarray(s * n * n, (s + 1) * n * n).fill(b[s])
    for (let e = 0; e < entree; e++) {
      for (let k = 0; k < 9; k++) {
        const p = w[(s * entree + e) * 9 + k]
        const dy = Math.floor(k / 3) - 1, dx = (k % 3) - 1
        for (let l = Math.max(0, -dy); l < Math.min(n, n - dy); l++) {
          const source = (e * n + l + dy) * n + dx
          for (let c = Math.max(0, -dx); c < Math.min(n, n - dx); c++) ys[l * n + c] += p * x[source + c]
        }
      }
    }
    for (let j = 0; j < ys.length; j++) if (ys[j] < 0) ys[j] = 0
  }
  return y
}

function maxPool(x, n, canaux) {
  const m = n / 2, y = new Float32Array(canaux * m * m)
  for (let c = 0; c < canaux; c++) {
    for (let l = 0; l < m; l++) {
      for (let k = 0; k < m; k++) {
        const i = (c * n + 2 * l) * n + 2 * k
        y[(c * m + l) * m + k] = Math.max(x[i], x[i + 1], x[i + n], x[i + n + 1])
      }
    }
  }
  return y
}

const dense = (x, { entree, sortie, w, b }) => Float32Array.from({ length: sortie }, (_, s) => {
  let t = b[s]
  for (let e = 0; e < entree; e++) t += w[s * entree + e] * x[e]
  return t
})

/** Image 28x28 (0 à 1) -> 10 probabilités. */
export function predire({ convs, denses }, image) {
  let x = maxPool(conv(conv(image, 28, convs[0]), 28, convs[1]), 28, 32)
  x = maxPool(conv(conv(x, 14, convs[2]), 14, convs[3]), 14, 64)
  const s = dense(dense(x, denses[0]).map((v) => Math.max(v, 0)), denses[1])
  const max = Math.max(...s), e = s.map((v) => Math.exp(v - max)), somme = e.reduce((a, v) => a + v)
  return e.map((v) => v / somme)
}

// Squelette du trait (Zhang-Suen), comme cv2.ximgproc.thinning.
function amincir(m, l, h) {
  let change = true
  while (change) {
    change = false
    for (const passe of [0, 1]) {
      const retirer = []
      for (let y = 1; y < h - 1; y++) {
        for (let x = 1; x < l - 1; x++) {
          const i = y * l + x
          if (!m[i]) continue
          const v = [m[i - l], m[i - l + 1], m[i + 1], m[i + l + 1], m[i + l], m[i + l - 1], m[i - 1], m[i - l - 1]]
          let voisins = 0, transitions = 0
          for (let k = 0; k < 8; k++) {
            voisins += v[k]
            if (!v[k] && v[(k + 1) % 8]) transitions++
          }
          const [n, , e, , s, , o] = v
          const bord = passe ? !(n && e && o) && !(n && s && o) : !(n && e && s) && !(e && s && o)
          if (transitions === 1 && voisins >= 2 && voisins <= 6 && bord) retirer.push(i)
        }
      }
      for (const i of retirer) m[i] = 0
      if (retirer.length) change = true
    }
  }
}

// Dilatation par une ellipse k x k (même noyau que cv2.MORPH_ELLIPSE).
function epaissir(m, l, h, k) {
  const r = k >> 1, sortie = new Uint8Array(l * h)
  const demi = Array.from({ length: k }, (_, i) => (r ? Math.round(Math.sqrt(r * r - (i - r) ** 2)) || 0 : 0))
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < l; x++) {
      if (!m[y * l + x]) continue
      for (let i = 0; i < k; i++) {
        const yy = y - i + r
        if (yy < 0 || yy >= h) continue
        const fin = Math.min(l - 1, x + demi[i])
        for (let xx = Math.max(0, x - Math.min(demi[i], k - 1 - r)); xx <= fin; xx++) sortie[yy * l + xx] = 1
      }
    }
  }
  return sortie
}

// Réduction par moyenne des surfaces (cv2.INTER_AREA).
function reduire(m, l, h, l2, h2) {
  const sortie = new Float32Array(l2 * h2), fx = l / l2, fy = h / h2
  for (let y = 0; y < h2; y++) {
    for (let x = 0; x < l2; x++) {
      let t = 0
      for (let v = Math.floor(y * fy); v < Math.min(h, (y + 1) * fy); v++) {
        const py = Math.min(v + 1, (y + 1) * fy) - Math.max(v, y * fy)
        for (let u = Math.floor(x * fx); u < Math.min(l, (x + 1) * fx); u++) {
          if (m[v * l + u]) t += py * (Math.min(u + 1, (x + 1) * fx) - Math.max(u, x * fx))
        }
      }
      sortie[y * l2 + x] = t / (fx * fy)
    }
  }
  return sortie
}

/** Masque (0/1) d'un chiffre -> image 28x28 au format MNIST, ou null si la zone est vide. */
export function versMnist(masque, largeur, [bx, by, bl, bh]) {
  let x0 = Infinity, y0 = Infinity, x1 = -1, y1 = -1
  for (let y = by; y < by + bh; y++) {
    for (let x = bx; x < bx + bl; x++) {
      if (masque[y * largeur + x]) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = y }
    }
  }
  if (x1 < 0) return null
  const l = x1 - x0 + 1, h = y1 - y0 + 1, cote = Math.max(l, h)
  const crop = new Uint8Array(l * h)
  for (let y = 0; y < h; y++) crop.set(masque.subarray((y0 + y) * largeur + x0, (y0 + y) * largeur + x1 + 1), y * l)
  amincir(crop, l, h)
  const trait = epaissir(crop, l, h, Math.max(1, Math.floor(cote * EPAISSEUR_RELATIVE)))
  const l2 = Math.max(1, Math.round((l * 20) / cote)), h2 = Math.max(1, Math.round((h * 20) / cote))
  const petit = reduire(trait, l, h, l2, h2)

  // Centre de masse amené en (14, 14), avec interpolation bilinéaire.
  const ox = (28 - l2) >> 1, oy = (28 - h2) >> 1
  let t = 0, mx = 0, my = 0
  petit.forEach((v, i) => { t += v; mx += v * (ox + (i % l2)); my += v * (oy + Math.floor(i / l2)) })
  const dx = 14 - mx / t, dy = 14 - my / t
  const lire = (x, y) => (x >= ox && x < ox + l2 && y >= oy && y < oy + h2 ? petit[(y - oy) * l2 + x - ox] : 0)
  const image = new Float32Array(784)
  let max = 1e-6
  for (let i = 0; i < 784; i++) {
    const sx = (i % 28) - dx, sy = Math.floor(i / 28) - dy
    const u = Math.floor(sx), v = Math.floor(sy), a = sx - u, b = sy - v
    image[i] = (1 - b) * ((1 - a) * lire(u, v) + a * lire(u + 1, v)) + b * ((1 - a) * lire(u, v + 1) + a * lire(u + 1, v + 1))
    max = Math.max(max, image[i])
  }
  return image.map((v) => v / max)
}

/** Sépare les chiffres côte à côte : boîtes [x, y, largeur, hauteur] de gauche à droite. */
export function boitesChiffres(masque, l, h) {
  // Dilatation 9 x 25 : relie les traits d'un même chiffre sans coller les voisins.
  const ligne = new Uint8Array(l * h), relie = new Uint8Array(l * h)
  for (let y = 0; y < h; y++) {
    for (let x = 0, fin = -1; x < l + 4; x++) {
      if (x < l && masque[y * l + x]) fin = x + 8
      if (x >= 4 && x <= fin) ligne[y * l + x - 4] = 1
    }
  }
  for (let x = 0; x < l; x++) {
    for (let y = 0, fin = -1; y < h + 12; y++) {
      if (y < h && ligne[y * l + x]) fin = y + 24
      if (y >= 12 && y <= fin) relie[(y - 12) * l + x] = 1
    }
  }
  // Composantes connexes (8 voisins).
  const boites = []
  for (let depart = 0; depart < relie.length; depart++) {
    if (!relie[depart]) continue
    const pile = [depart]
    relie[depart] = 0
    let x0 = l, x1 = 0, y0 = h, y1 = 0
    while (pile.length) {
      const i = pile.pop(), x = i % l, y = (i - x) / l
      x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y)
      for (let v = Math.max(0, y - 1); v <= Math.min(h - 1, y + 1); v++) {
        for (let u = Math.max(0, x - 1); u <= Math.min(l - 1, x + 1); u++) {
          if (relie[v * l + u]) { relie[v * l + u] = 0; pile.push(v * l + u) }
        }
      }
    }
    boites.push([x0, y0, x1 - x0 + 1, y1 - y0 + 1])
  }
  boites.sort((a, b) => a[0] - b[0] || a[1] - b[1])
  // Fusionne les boîtes qui se chevauchent beaucoup en largeur (traits d'un même chiffre).
  const fusion = []
  for (const b of boites) {
    const a = fusion.at(-1)
    if (a && Math.min(a[0] + a[2], b[0] + b[2]) - Math.max(a[0], b[0]) > 0.5 * Math.min(a[2], b[2])) {
      const x = Math.min(a[0], b[0]), y = Math.min(a[1], b[1])
      fusion[fusion.length - 1] = [x, y, Math.max(a[0] + a[2], b[0] + b[2]) - x, Math.max(a[1] + a[3], b[1] + b[3]) - y]
    } else fusion.push(b)
  }
  const gardees = fusion.filter((b) => b[2] * b[3] >= SURFACE_MIN)
  const hautMax = Math.max(0, ...gardees.map((b) => b[3]))
  return gardees.filter((b) => b[3] >= HAUTEUR_RELATIVE_MIN * hautMax)
}

/** Masque de la toile -> [{ boite, chiffre (null si incertain), confiance }] de gauche à droite. */
export function reconnaitre(modele, masque, l, h) {
  return boitesChiffres(masque, l, h).flatMap((boite) => {
    const image = versMnist(masque, l, boite)
    if (!image) return []
    const p = predire(modele, image), confiance = Math.max(...p)
    return [{ boite, chiffre: confiance >= CONFIANCE_MIN ? p.indexOf(confiance) : null, confiance }]
  })
}

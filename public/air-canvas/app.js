// Air Canvas dans le navigateur : portage de air_canvas.py (mêmes outils, gestes et réglages).

// shortcut: moteur MediaPipe partagé avec Mains au Volant (~17 Mo), à copier ici si ce jeu quitte le portfolio.
const MP = '../mains-au-volant/vendor'

const COULEURS = [['Rouge', '#ff0000'], ['Bleu', '#0050ff'], ['Vert', '#00c800'], ['Jaune', '#ffe600'], ['Magenta', '#ff00ff'],
  ['Rose', '#ff69b4'], ['Orange', '#ff8c00'], ['Blanc', '#ffffff'], ['Noir', '#000000']]
const OUTILS = ['Stylo', 'Crayon', 'Ligne', 'Rectangle', 'Cercle', 'Triangle', 'Gomme']
const FORMES = ['Ligne', 'Rectangle', 'Cercle', 'Triangle']
const TAILLE_MIN = 4, TAILLE_MAX = 40, EPAISSEUR_CRAYON = 3, FACTEUR_GOMME = 3
// Lissage adaptatif : fort quand le doigt bouge peu (anti-tremblement), faible quand il va vite (pas de retard).
const LISSAGE_MIN = 0.25, LISSAGE_MAX = 0.9, VITESSE_PLEINE = 60
const TOLERANCE = 3 // images de détection ratées tolérées avant de couper le trait
const DELAI_BOUTON = 400, DELAI_EFFACER = 1000 // ms de maintien : évitent les déclenchements par hasard
const OS = [[0, 1], [1, 2], [2, 3], [3, 4], [0, 5], [5, 6], [6, 7], [7, 8], [5, 9], [9, 10], [10, 11], [11, 12], [9, 13], [13, 14],
  [14, 15], [15, 16], [13, 17], [17, 18], [18, 19], [19, 20], [0, 17]]

// Icônes Lucide (licence ISC).
const CRAYON = '<path d="M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z"/>'
const ICONES = {
  Stylo: '<path d="M3 17c4-12 6 5 9-3s4-5 9-8" stroke-width="3"/>',
  Crayon: `${CRAYON}<path d="m15 5 4 4"/>`,
  Ligne: '<path d="M22 2 2 22"/>',
  Rectangle: '<rect width="18" height="18" x="3" y="3" rx="2"/>',
  Cercle: '<circle cx="12" cy="12" r="10"/>',
  Triangle: '<path d="M13.73 4a2 2 0 0 0-3.46 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/>',
  Gomme: '<path d="M21 21H8a2 2 0 0 1-1.42-.587l-3.994-3.999a2 2 0 0 1 0-2.828l10-10a2 2 0 0 1 2.829 0l5.999 6a2 2 0 0 1 0 2.828L12.834 21"/><path d="m5.082 11.09 8.828 8.828"/>',
  moins: '<path d="M5 12h14"/>',
  plus: '<path d="M5 12h14"/><path d="M12 5v14"/>',
  annuler: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>',
  retablir: '<path d="m15 14 5-5-5-5"/><path d="M20 9H9.5a5.5 5.5 0 0 0 0 11H13"/>',
  effacer: '<path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',
  camera: '<path d="m16 13 5.223 3.482a.5.5 0 0 0 .777-.416V7.87a.5.5 0 0 0-.752-.432L16 10.5"/><rect x="2" y="6" width="14" height="12" rx="2"/>',
  image: '<path d="M12 15V3"/><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/>',
  aide: '<circle cx="12" cy="12" r="10"/><path d="M9 9.5a3 2.5 0 0 1 6 0c0 2-2 2-3 3.5"/><path d="M12 17h.01"/>',
  reduire: '<rect width="18" height="18" x="3" y="3" rx="2"/><path d="M9 3v18"/><path d="m16 15-3-3 3-3"/>',
  chiffres: '<path d="m4 8 2.5-2v12"/><path d="M11.500 8.500a2.700 2.700 0 0 1 5.300.700c0 2.800-5.300 5-5.300 8.800h6"/>',
  video: '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="4" fill="currentColor"/>',
}

const $ = (id) => document.getElementById(id)
const scene = $('scene'), ctx = scene.getContext('2d')
const toile = document.createElement('canvas'), tctx = toile.getContext('2d')
const curseur = $('curseur'), accueil = $('accueil')

let L = 0, H = 0, echelle = 1
let outil = 'Stylo', couleur = 0, taille = 12
let traces = [], refaire = [] // chaque tracé est rejoué pour annuler, rétablir ou changer de taille d'écran
let encours = null
let video = null, detecteur = null, imageVisible = true
let lireChiffres = false, resultats = [], aLire = false, lecteur = null, lecteurOccupe = false
let enregistreur = null, debutVideo = 0

// --- dessin ---
function tracer(c, t) {
  if (t.outil === 'Effacer') return c.clearRect(0, 0, 1e5, 1e5)
  c.save()
  c.lineWidth = t.ep
  c.lineCap = c.lineJoin = 'round'
  c.strokeStyle = t.couleur
  if (t.outil === 'Gomme') c.globalCompositeOperation = 'destination-out'
  const [a, b] = [t.pts[0], t.pts.at(-1)]
  c.beginPath()
  if (t.outil === 'Rectangle') c.rect(Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1]))
  else if (t.outil === 'Cercle') c.arc(...a, Math.hypot(b[0] - a[0], b[1] - a[1]), 0, 2 * Math.PI)
  else if (t.outil === 'Triangle') {
    c.moveTo((a[0] + b[0]) / 2, a[1])
    c.lineTo(a[0], b[1])
    c.lineTo(...b)
    c.closePath()
  } else {
    c.moveTo(...a)
    for (const p of t.outil === 'Ligne' ? [b] : t.pts) c.lineTo(...p)
  }
  c.stroke()
  c.restore()
}

function redessiner() {
  tctx.clearRect(0, 0, L, H)
  for (const t of traces) tracer(tctx, t)
  aLire = true
}

const epaisseur = () => (outil === 'Gomme' ? taille * FACTEUR_GOMME : outil === 'Crayon' ? EPAISSEUR_CRAYON : taille)

/** Le doigt ou la souris dessine en (x, y). */
function avancer(x, y) {
  encours ??= { outil, couleur: COULEURS[couleur][1], ep: epaisseur(), pts: [] }
  const { pts } = encours
  pts.push([x, y])
  if (!FORMES.includes(encours.outil)) tracer(tctx, { ...encours, pts: pts.slice(-2) })
}

/** Fin du trait, ou forme validée. */
function lever() {
  if (!encours) return
  if (FORMES.includes(encours.outil)) tracer(tctx, encours)
  traces.push(encours)
  refaire = []
  encours = null
  aLire = true
}

const ACTIONS = {
  annuler() { lever(); if (traces.length) { refaire.push(traces.pop()); redessiner() } },
  retablir() { if (refaire.length) { traces.push(refaire.pop()); redessiner() } },
  effacer() {
    lever()
    if (!traces.length || traces.at(-1).outil === 'Effacer') return
    traces.push({ outil: 'Effacer' })
    refaire = []
    redessiner()
  },
  camera() {
    if (!video) return accueil.showModal()
    imageVisible = !imageVisible
  },
  image() { toile.toBlob((b) => telecharger(b, 'png')) },
  aide() { accueil.showModal() },
  reduire() { document.body.classList.toggle('reduit') },
  moins() { taille = Math.max(TAILLE_MIN, taille - 4) },
  plus() { taille = Math.min(TAILLE_MAX, taille + 4) },
  chiffres() { lireChiffres = !lireChiffres; resultats = []; aLire = true },
  video: basculerVideo,
}

function telecharger(blob, extension) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = `air-canvas-${Date.now()}.${extension}`
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 60000)
}

function basculerVideo() {
  if (enregistreur) return enregistreur.stop()
  // H.264 d'abord : le mieux accepté par LinkedIn.
  const type = ['video/mp4;codecs=avc1.640033', 'video/mp4', 'video/webm'].find((t) => window.MediaRecorder?.isTypeSupported(t))
  if (!type) return annoncer("Ce navigateur ne sait pas enregistrer la vidéo.")
  const morceaux = []
  enregistreur = new MediaRecorder(scene.captureStream(30), { mimeType: type, videoBitsPerSecond: 6e6 })
  enregistreur.ondataavailable = (e) => morceaux.push(e.data)
  enregistreur.onerror = () => annoncer("L'enregistrement s'est arrêté.")
  enregistreur.onstop = () => {
    enregistreur = null
    if (morceaux.some((m) => m.size)) telecharger(new Blob(morceaux, { type }), type.includes('mp4') ? 'mp4' : 'webm')
    majBoutons()
  }
  enregistreur.start(1000)
  debutVideo = performance.now()
}

// --- boutons ---
function bouton(parent, icone, texte, action, classe = '') {
  const b = document.createElement('button')
  b.type = 'button'
  b.className = classe
  b.title = texte
  b.setAttribute('aria-label', texte)
  if (icone) b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONES[icone]}</svg><span>${texte}</span>`
  b.onclick = () => { action(); majBoutons() }
  parent.append(b)
  return b
}
const presse = (b, oui) => b.setAttribute('aria-pressed', oui)
const nommer = (b, texte) => {
  b.title = texte
  b.setAttribute('aria-label', texte)
  b.querySelector('span').textContent = texte
}

const B = {}
for (const [cle, texte] of [['annuler', 'Annuler'], ['retablir', 'Rétablir'], ['effacer', 'Effacer'], ['camera', 'Caméra'], ['image', 'Image'], ['aide', 'Aide']]) {
  B[cle] = bouton($('actions'), cle, texte, ACTIONS[cle])
}
B.image.title = 'Télécharger le dessin (PNG transparent)'
const bCouleurs = COULEURS.map(([nom, code], i) => {
  const b = bouton($('couleurs'), null, nom, () => {
    couleur = i
    if (outil === 'Gomme') outil = 'Stylo'
  })
  b.style.setProperty('--c', code)
  return b
})
bouton($('outils'), 'reduire', 'Réduire', ACTIONS.reduire, 'reduire')
const bOutils = OUTILS.map((nom) => bouton($('outils'), nom, nom, () => { outil = nom }))
bouton($('outils'), 'moins', 'Plus fin', ACTIONS.moins, 'moitie').querySelector('span').remove()
bouton($('outils'), 'plus', 'Plus épais', ACTIONS.plus, 'moitie').querySelector('span').remove()
B.chiffres = bouton($('outils'), 'chiffres', 'Chiffres', ACTIONS.chiffres)
B.video = bouton($('outils'), 'video', 'Filmer', ACTIONS.video)

function majBoutons() {
  bOutils.forEach((b, i) => presse(b, OUTILS[i] === outil))
  bCouleurs.forEach((b, i) => presse(b, i === couleur))
  presse(B.camera, Boolean(video && imageVisible))
  nommer(B.camera, !video ? 'Caméra' : imageVisible ? "Cacher l'image" : "Montrer l'image")
  presse(B.chiffres, lireChiffres)
  presse(B.video, Boolean(enregistreur))
  nommer(B.video, enregistreur ? 'Arrêter' : 'Filmer')
  $('reglage').textContent = `${outil}, ${outil === 'Gomme' ? '' : `${COULEURS[couleur][0].toLowerCase()}, `}${epaisseur()} px`
}

let annonce = '', finAnnonce = 0
function annoncer(texte) { annonce = texte; finAnnonce = performance.now() + 4000 }
function ecrire(id, texte) { if ($(id).textContent !== texte) $(id).textContent = texte }

// --- souris, doigt sur l'écran, clavier ---
const position = (e) => [e.clientX, e.clientY]
scene.onpointerdown = (e) => {
  if (e.button || (encours && !e.isPrimary)) return
  scene.setPointerCapture(e.pointerId)
  lever()
  avancer(...position(e))
}
scene.onpointermove = (e) => { if (e.isPrimary && scene.hasPointerCapture(e.pointerId)) avancer(...position(e)) }
scene.onpointerup = scene.onpointercancel = (e) => { if (e.isPrimary) lever() }

const TOUCHES = { z: 'annuler', y: 'retablir', c: 'effacer', s: 'image', d: 'chiffres', r: 'video' }
onkeydown = (e) => {
  const action = TOUCHES[e.key.toLowerCase()]
  if (!action || e.repeat || accueil.open || e.altKey) return
  if ((e.ctrlKey || e.metaKey) && action !== 'annuler') return // laisse copier, recharger, etc.
  e.preventDefault()
  ACTIONS[action]()
  majBoutons()
}

// --- main ---
/** Quels doigts sont levés : le bout est plus loin du poignet que l'articulation du milieu. */
function doigtsLeves(p) {
  const d = (a, b) => Math.hypot(p[a][0] - p[b][0], p[a][1] - p[b][1])
  // Pouce écarté : son bout est plus loin de la base de l'auriculaire que son articulation (marche pour les 2 mains).
  return [d(4, 17) > d(3, 17), ...[8, 12, 16, 20].map((b) => d(b, 0) > d(b - 2, 0) * 1.1)]
}

let lisse = null, cible = null, debutCible = 0, cibleFaite = false, debutPaume = 0, horsTrait = TOLERANCE, mainDessine = false

function suivreMain(p, t) {
  const leves = doigtsLeves(p)
  const brut = p[8]
  if (lisse) {
    const a = LISSAGE_MIN + (LISSAGE_MAX - LISSAGE_MIN) * Math.min(Math.hypot(brut[0] - lisse[0], brut[1] - lisse[1]) / VITESSE_PLEINE, 1)
    lisse = [lisse[0] + a * (brut[0] - lisse[0]), lisse[1] + a * (brut[1] - lisse[1])]
  } else lisse = brut
  let [x, y] = lisse
  let avance = 0, mode = 'Main repérée', dessine = false
  const dessous = leves[1] ? document.elementFromPoint(x, y) : null
  const survol = dessous?.closest('button:not(:disabled)') ?? null
  if (survol !== cible) {
    cible?.classList.remove('survol')
    survol?.classList.add('survol')
    cible = survol
    debutCible = t
    cibleFaite = false
  }
  debutPaume = leves.every(Boolean) ? debutPaume || t : 0

  if (survol || (dessous && dessous !== scene)) {
    mode = 'Choix'
    if (survol && !cibleFaite) { // une seule action par survol
      avance = (t - debutCible) / (survol === B.effacer ? DELAI_EFFACER : DELAI_BOUTON)
      if (avance >= 1) {
        lever()
        survol.click()
        cibleFaite = true
        avance = 0
      }
    }
  } else if (debutPaume) {
    mode = 'Effacer ?'
    avance = (t - debutPaume) / DELAI_EFFACER
    ;[x, y] = p[9]
    if (avance >= 1) {
      ACTIONS.effacer()
      avance = 0
    }
  } else if (leves[1] && leves[2]) mode = 'Pause'
  else if (leves[1] && dessous) {
    dessine = true
    mode = outil === 'Gomme' ? 'Gomme' : 'Dessin'
    avancer(x, y)
    mainDessine = true
  }
  curseur.toggleAttribute('hidden', !leves[1])
  curseur.classList.toggle('efface', mode === 'Effacer ?')
  curseur.style.transform = `translate(${x}px, ${y}px)`
  curseur.style.setProperty('--avance', Math.min(avance, 1))
  finirTrait(dessine, mode === 'Choix' || mode === 'Effacer ?')
  return mode
}

function perdreMain() {
  lisse = null
  debutPaume = 0
  cible?.classList.remove('survol')
  cible = null
  curseur.toggleAttribute('hidden', true)
  finirTrait(false, false)
}

// Quelques images sans dessin (détection qui saute) ne coupent pas le trait.
function finirTrait(dessine, toutDeSuite) {
  horsTrait = dessine ? 0 : horsTrait + 1
  if (mainDessine && (toutDeSuite || horsTrait >= TOLERANCE)) {
    lever()
    mainDessine = false
  }
}

// --- caméra ---
async function demarrerCamera() {
  const activer = $('activer')
  if (video) return accueil.close()
  activer.disabled = true
  $('message').textContent = ''
  let flux
  try {
    if (!navigator.mediaDevices) throw new Error('caméra inaccessible dans ce navigateur')
    activer.textContent = 'Autorise la caméra…'
    flux = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 } } })
    const v = document.createElement('video')
    v.srcObject = flux
    v.muted = v.playsInline = true
    await v.play()
    activer.textContent = 'Chargement du suivi de la main…'
    detecteur ??= await chargerDetecteur()
    flux.getVideoTracks()[0].onended = () => {
      video = null
      annoncer('La caméra a été coupée.')
      majBoutons()
    }
    video = v
    imageVisible = true
    accueil.close()
  } catch (e) {
    flux?.getTracks().forEach((p) => p.stop())
    $('message').textContent = {
      NotAllowedError: "La caméra est refusée. Autorise-la avec l'icône à gauche de l'adresse du site, puis réessaie.",
      NotFoundError: 'Aucune caméra trouvée. Tu peux dessiner à la souris ou au doigt.',
      NotReadableError: 'La caméra est déjà utilisée par une autre application. Ferme-la, puis réessaie.',
    }[e.name] ?? `Le suivi de la main n'a pas démarré (${e.message}). Réessaie, ou dessine à la souris.`
  }
  activer.disabled = false
  activer.textContent = video ? 'Continuer' : 'Activer la caméra'
  majBoutons()
}

async function chargerDetecteur() {
  const { FilesetResolver, HandLandmarker } = await import(`${MP}/vision_bundle.mjs`)
  // CPU : le délégué GPU peut se bloquer sans erreur sur certains Mac.
  return HandLandmarker.createFromOptions(await FilesetResolver.forVisionTasks(`${MP}/wasm`), {
    baseOptions: { modelAssetPath: `${MP}/hand_landmarker.task`, delegate: 'CPU' }, runningMode: 'VIDEO', numHands: 1,
    minHandDetectionConfidence: 0.7, minTrackingConfidence: 0.6,
  })
}

// --- chiffres ---
function demanderLecture() {
  if (!lireChiffres || !aLire || encours || lecteurOccupe) return
  aLire = false
  if (!lecteur) {
    lecteur = new Worker('./lecteur.js', { type: 'module' })
    const echec = () => {
      lecteurOccupe = lireChiffres = false
      lecteur = null
      annoncer("La lecture des chiffres n'a pas démarré. Réessaie.")
      majBoutons()
    }
    lecteur.onerror = echec
    lecteur.onmessage = ({ data }) => {
      if (data.erreur) return echec()
      lecteurOccupe = false
      resultats = lireChiffres ? data.resultats : []
    }
  }
  const petit = new OffscreenCanvas(L, H).getContext('2d')
  for (const t of traces) if (!FORMES.includes(t.outil)) tracer(petit, t) // un cercle ou un triangle n'est pas un chiffre
  const { data } = petit.getImageData(0, 0, L, H)
  const masque = new Uint8Array(L * H)
  for (let i = 0; i < masque.length; i++) masque[i] = data[i * 4 + 3] > 127 ? 1 : 0
  lecteurOccupe = true
  lecteur.postMessage({ masque, l: L, h: H }, [masque.buffer])
}

function dessinerChiffres() {
  ctx.lineWidth = 2
  ctx.font = '600 18px Geist, system-ui, sans-serif'
  for (const { boite: [x, y, l, h], chiffre, confiance } of resultats) {
    const texte = chiffre === null ? '?' : `${chiffre}  ${Math.round(confiance * 100)} %`
    const fond = chiffre === null ? '#ffa500' : '#00dc00' // vert : sûr, orange : incertain
    ctx.strokeStyle = ctx.fillStyle = fond
    ctx.strokeRect(x - 6, y - 6, l + 12, h + 12)
    ctx.fillRect(x - 7, y - 32, ctx.measureText(texte).width + 14, 26)
    ctx.fillStyle = '#062406'
    ctx.fillText(texte, x, y - 13)
  }
}

// --- boucle ---
function redimensionner() {
  if (enregistreur) enregistreur.stop() // la taille de l'image ne peut pas changer pendant un film
  L = innerWidth
  H = innerHeight
  echelle = Math.min(devicePixelRatio, 1920 / Math.max(L, H))
  for (const c of [scene, toile]) {
    c.width = 2 * Math.round((L * echelle) / 2) // pair : exigé par H.264
    c.height = 2 * Math.round((H * echelle) / 2)
    c.getContext('2d').setTransform(echelle, 0, 0, echelle, 0, 0)
  }
  resultats = []
  redessiner()
}

let derniereImage = -1, points = null, tPrec = 0, ips = 0, mode = ''
function boucle(t) {
  requestAnimationFrame(boucle)
  ctx.fillStyle = '#282828'
  ctx.fillRect(0, 0, L, H)
  if (video?.videoWidth) {
    const { videoWidth: vl, videoHeight: vh } = video
    const z = Math.max(L / vl, H / vh), ox = (L - vl * z) / 2, oy = (H - vh * z) / 2 // remplit l'écran
    if (imageVisible) {
      ctx.save()
      ctx.translate(L, 0)
      ctx.scale(-1, 1) // effet miroir
      ctx.drawImage(video, ox, oy, vl * z, vh * z)
      ctx.restore()
    }
    if (video.currentTime !== derniereImage) {
      derniereImage = video.currentTime
      ips += (1000 / Math.max(t - tPrec, 1) - ips) * 0.1
      tPrec = t
      const main = detecteur.detectForVideo(video, t).landmarks[0]
      points = main?.map((p) => [L - (ox + p.x * vl * z), oy + p.y * vh * z]) ?? null
      if (points) mode = suivreMain(points, t)
      else {
        mode = 'Montre ta main'
        perdreMain()
      }
    }
  } else if (points || !mode) {
    points = null
    mode = 'Souris ou doigt'
    perdreMain()
  }
  if (points) {
    ctx.beginPath()
    for (const [a, b] of OS) { ctx.moveTo(...points[a]); ctx.lineTo(...points[b]) }
    ctx.lineWidth = 2
    ctx.strokeStyle = '#ffffffb0'
    ctx.stroke()
    ctx.fillStyle = '#ff69b4'
    for (const p of points) { ctx.beginPath(); ctx.arc(...p, 4, 0, 7); ctx.fill() }
  }
  ctx.drawImage(toile, 0, 0, L, H)
  if (encours && FORMES.includes(encours.outil)) tracer(ctx, encours)
  demanderLecture()
  dessinerChiffres()

  const s = Math.floor((t - debutVideo) / 1000)
  ecrire('mode', t < finAnnonce ? annonce : enregistreur ? `Film ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : mode)
  ecrire('lecture', lireChiffres ? `Lu : ${resultats.map((r) => r.chiffre ?? '?').join('') || 'rien encore'}` : '')
  ecrire('ips', video ? `${Math.round(ips)} images/s` : '')
}

$('activer').onclick = demarrerCamera
$('souris').onclick = () => accueil.close()
onresize = redimensionner
redimensionner()
majBoutons()
accueil.showModal()
requestAnimationFrame(boucle)

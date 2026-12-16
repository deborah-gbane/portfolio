import { CALIBRAGE, OEILS, REGLES, Suivi, mesurer } from './attention.js'
import { ajouter, film, garderMatiere, matieres, semaine } from './progres.js'

const MP = new URL('../mains-au-volant/vendor', import.meta.url).href // la même bibliothèque que Mains au Volant
const $ = (id) => document.getElementById(id), video = $('video'), toile = $('toile'), ctx = toile.getContext('2d')
const TITRE = document.title, IRIS = [468, 473]
let suivi, horloge, modeles, cadres = [], tour = 0, voix = true, affiche = ''
let rythme = 0, palier = 0, pause = null // pause : { debut, fin }, en secondes ; fin vaut Infinity si c'est toi qui décides
const REPOS = 5 * 60
let mini = null // la petite fenêtre, si elle est ouverte

const duree = (s) => (s >= 3600 ? `${Math.floor(s / 3600)}\u00a0h\u00a0${Math.floor(s % 3600 / 60)}\u00a0min` : (s < 60 ? '' : `${Math.floor(s / 60)}\u00a0min\u00a0`) + `${Math.floor(s % 60)}\u00a0s`)

async function charger() {
  const { FilesetResolver, FaceLandmarker, ObjectDetector } = await import(`${MP}/vision_bundle.mjs`), fichiers = await FilesetResolver.forVisionTasks(`${MP}/wasm`)
  const base = (nom) => ({ modelAssetPath: `modeles/${nom}`, delegate: 'CPU' }) // CPU : le délégué GPU peut se bloquer sans erreur sur certains Mac
  const [visage, objets] = await Promise.all([
    FaceLandmarker.createFromOptions(fichiers, { baseOptions: base('visage.task'), runningMode: 'VIDEO', numFaces: 1 }),
    ObjectDetector.createFromOptions(fichiers, { baseOptions: base('objets.tflite'), runningMode: 'VIDEO', categoryAllowlist: ['cell phone'], scoreThreshold: 0.3 }),
  ])
  return { visage, objets }
}

function parler(texte) {
  if (!voix || !window.speechSynthesis || speechSynthesis.speaking) return
  const m = new SpeechSynthesisUtterance(texte); m.lang = 'fr-FR'; speechSynthesis.speak(m)
}

function montrer(etat) {
  const texte = { calibrage: `Réglage : regarde ton écran ${CALIBRAGE} secondes`, concentre: suivi.cahier ? 'Concentration, tu écris' : 'Concentration', attention: 'Attention…', pause: 'Pause' }[etat] ?? REGLES[etat].dit
  if (texte !== affiche) { affiche = $('etat').textContent = texte; $('scene').dataset.etat = REGLES[etat] ? (REGLES[etat].conseil ? 'attention' : 'alerte') : etat; document.title = REGLES[etat] ? `⚠ ${texte}` : TITRE }
  $('temps').textContent = duree(suivi.temps.concentre); $('score').textContent = suivi.score
  const t = performance.now() / 1000; $('prochaine').textContent = pause ? (pause.fin === Infinity ? 'Clique sur « Reprendre » quand tu es de retour.' : `Reprise dans ${duree(pause.fin - t)}`) : rythme ? `Prochaine pause dans ${duree(Math.max(0, palier - suivi.presence))}` : ''
  if (mini) { const d = mini.document; d.body.dataset.etat = $('scene').dataset.etat; d.getElementById('mini-etat').textContent = texte; d.getElementById('mini-score').textContent = pause ? $('prochaine').textContent : `${suivi.score} sur 100, ${duree(suivi.temps.concentre)}` }
  for (const k in REGLES) $(`n-${k}`).textContent = suivi.alertes[k]
}

function dessiner(p) {
  ctx.clearRect(0, 0, toile.width, toile.height); ctx.fillStyle = '#6ff0a8'
  if (p) for (const k of [...OEILS.flat(), ...IRIS]) { ctx.beginPath(); ctx.arc(p[k].x, p[k].y, IRIS.includes(k) ? 5 : 2, 0, 7); ctx.fill() }
  ctx.strokeStyle = '#ff5a48'; ctx.lineWidth = 4; for (const c of cadres) ctx.strokeRect(c.originX, c.originY, c.width, c.height)
}

function arreterUnPeu(fin) { pause = { debut: performance.now() / 1000, fin }; cadres = []; dessiner(); $('pause').textContent = 'Reprendre'; montrer('pause') }
function reprendre() { suivi.pause(performance.now() / 1000 - pause.debut); pause = null; palier = suivi.presence + rythme * 60; $('pause').textContent = 'Pause' }

function image() {
  if (pause) { if (performance.now() / 1000 < pause.fin) return montrer('pause'); reprendre(); parler('La pause est finie. On reprend.') }
  if (!modeles || video.readyState < 2) return
  const t = performance.now(), w = video.videoWidth, h = video.videoHeight; if (toile.width !== w || toile.height !== h) { toile.width = w; toile.height = h }
  const p = modeles.visage.detectForVideo(video, t).faceLandmarks[0]?.map((q) => ({ x: q.x * w, y: q.y * h }))
  const cherche = tour++ % 3 === 0; if (cherche) cadres = modeles.objets.detectForVideo(video, t).detections.map((d) => d.boundingBox) // plus lent : trois fois par seconde suffisent
  const { etat, message } = suivi.maj(t / 1000, p ? mesurer(p) : null, cherche && cadres.length > 0)
  if (rythme && suivi.presence >= palier) { window.speechSynthesis?.cancel(); parler(`Bravo, ${rythme} minutes de travail. Fais une pause de 5 minutes.`); return arreterUnPeu(t / 1000 + REPOS) }
  if (message) parler(message)
  montrer(etat); if (!document.hidden) dessiner(p)
}

async function commencer() {
  const bouton = $('commencer'); bouton.disabled = true; $('erreur').hidden = true; bouton.textContent = 'Chargement…'
  if (window.speechSynthesis) speechSynthesis.speak(new SpeechSynthesisUtterance('')) // Safari n'autorise la voix qu'après un clic
  let flux
  try {
    if (!navigator.mediaDevices?.getUserMedia) throw new DOMException('', 'NotFoundError')
    flux = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480, facingMode: 'user' } })
    video.srcObject = flux; await video.play(); modeles ??= await charger()
  } catch (e) {
    console.warn(e); flux?.getTracks().forEach((p) => p.stop())
    $('erreur').textContent = { NotAllowedError: 'La caméra est bloquée. Autorise-la dans la barre d’adresse du navigateur, puis recommence.', NotFoundError: 'Aucune caméra trouvée sur cet appareil.', NotReadableError: 'La caméra est déjà utilisée par une autre application. Ferme-la, puis recommence.' }[e.name] ?? 'Le chargement a échoué. Vérifie ta connexion, puis recommence.'
    $('erreur').hidden = false; bouton.disabled = false; bouton.textContent = 'Commencer'; return
  }
  flux.getVideoTracks()[0].onended = arreter
  suivi = new Suivi(); rythme = +document.querySelector('[name=rythme]:checked').value; palier = rythme * 60; pause = null; $('pause').textContent = 'Pause'; $('cahier').textContent = 'J’écris : non'; $('cahier').ariaPressed = 'false'; cadres = []; tour = 0; affiche = ''; montrer('calibrage'); $('accueil').hidden = true; $('seance').hidden = false; bouton.disabled = false; $('etat').focus()
  horloge = new Worker('horloge.js'); horloge.onmessage = image
}

function arreter() {
  if (!horloge) return
  if (pause) reprendre()
  horloge.terminate(); horloge = null; video.srcObject.getTracks().forEach((p) => p.stop()); video.srcObject = null; window.speechSynthesis?.cancel(); document.title = TITRE
  $('titre').textContent = suivi.repere ? `Séance finie, ${suivi.score} sur 100` : 'Séance arrêtée'
  $('intro').textContent = suivi.repere ? `Tu as travaillé avec concentration pendant ${duree(suivi.temps.concentre)}. Voici le reste.` : 'Le réglage n’était pas terminé. Place ton visage bien en face de la caméra, avec de la lumière.'
  if (suivi.repere) Object.keys(REGLES).forEach((k, n) => { const c = document.querySelectorAll('#regles dd')[n], a = suivi.alertes[k]; c.textContent = a ? `${a} alerte${a > 1 ? 's' : ''}` + (REGLES[k].conseil ? '' : `, ${duree(suivi.temps[k])}`) : 'aucune alerte' }) // les lignes de l'accueil sont dans l'ordre des règles
  $('film').hidden = !suivi.repere; if (suivi.repere) { film($('bande'), $('lecture'), suivi.journal, duree); ajouter(suivi.temps.concentre); garderMatiere($('matiere').value, suivi.temps.concentre, suivi.total) }
  mini?.close(); matieres($('par-matiere'), $('matieres'), $('propositions'), duree)
  semaine($('semaine'), $('jours')); $('seance').hidden = true; $('accueil').hidden = false; $('accueil').classList.add('fini'); $('commencer').textContent = 'Recommencer'; $('titre').focus(); scrollTo(0, 0)
}

$('commencer').onclick = commencer
$('arreter').onclick = arreter
$('regler').onclick = () => suivi.recalibrer()
$('pause').onclick = () => (pause ? reprendre() : arreterUnPeu(Infinity))
$('cahier').onclick = () => { suivi.cahier = !suivi.cahier; $('cahier').ariaPressed = suivi.cahier; $('cahier').textContent = suivi.cahier ? 'J’écris : oui' : 'J’écris : non' }
$('voix').onclick = () => { voix = !voix; $('voix').textContent = voix ? 'Voix : oui' : 'Voix : non'; if (!voix) window.speechSynthesis?.cancel() }
semaine($('semaine'), $('jours'))
matieres($('par-matiere'), $('matieres'), $('propositions'), duree)

/* la petite fenêtre reste au-dessus des autres applications (Chrome et Edge sur ordinateur) */
$('mini').hidden = !window.documentPictureInPicture
$('mini').onclick = async () => {
  if (mini) return mini.close()
  const f = await documentPictureInPicture.requestWindow({ width: 300, height: 150 }), style = document.createElement('link'), e = f.document.createElement('p'), s = f.document.createElement('p')
  style.rel = 'stylesheet'; style.href = new URL('style.css', location.href).href; f.document.head.append(style); f.document.title = TITRE; f.document.body.id = 'fenetre'; e.id = 'mini-etat'; s.id = 'mini-score'; f.document.body.append(e, s)
  mini = f; $('mini').textContent = 'Fermer la petite fenêtre'; f.addEventListener('pagehide', () => { mini = null; $('mini').textContent = 'Petite fenêtre' })
}

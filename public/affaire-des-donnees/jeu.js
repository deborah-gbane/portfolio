import { ETAPES as FRAUDE } from './affaire1.js'
import { ETAPES as PRETS } from './affaire2.js'
import { ETAPES as DEPARTS } from './affaire3.js'
import { ETAPES as RESEAU } from './affaire5.js'
import { ETAPES as ARGENT } from './affaire4.js'
import { ETAPES as FORMATION } from './formation.js'
import { AIDES } from './aides.js'
import { argent, TOTAL_VOLE } from './donnees.js'
import { racine, el, confettis } from './outils.js'
import { GENS, parler, taire, sonActif, reglerSon, jouerSon } from './voix.js'

/* ---------- Les affaires ---------- */
const AFFAIRES = [
  { titre: 'La nuit des gros montants', sujet: 'Banque, facile', resume: 'Cinq comptes vidés à trois heures du matin. Le voleur se cache dans les fichiers.', etapes: FRAUDE, bilan: `Les ${argent(TOTAL_VOLE)} sont retrouvés et rendus aux cinq clients.`, mot: ['kacou', 'Du beau travail. Les données peuvent tromper. Toi, tu as vérifié avant d’accuser.'],
    reflexes: ['Comparer chacun à ses propres habitudes.', 'Nettoyer avant de croiser deux fichiers.', 'Vérifier une source avec une autre.', 'Regarder aussi les jours où il ne se passe rien.', 'Ne garder que les preuves qui tiennent seules.'], vie: 'si ton téléphone perd le réseau sans raison, appelle vite ton opérateur et ta banque.' },
  { titre: 'À qui prêter ?', sujet: 'Banque, moyen', resume: 'Huit personnes ont besoin d’argent, et une machine décide à leur place. Mal.', etapes: PRETS, bilan: 'Les clients refusés à cause de leur adresse ont tous été rappelés.', mot: ['mariam', 'Grâce à toi, on prête mieux, et à plus de monde. La machine, elle, retourne à l’école.'],
    reflexes: ['Comparer ce qui sort à ce qui entre vraiment.', 'Peser le prix de chaque sorte d’erreur.', 'Vérifier une règle sur des données neuves.', 'Comparer des dossiers semblables avant de crier à l’injustice.', 'Se méfier d’une colonne qui en cache une autre.'], vie: 'avant d’emprunter, ajoute toutes tes dettes. Si plus d’un tiers de ton argent part en remboursements, attends.' },
  { titre: 'Ils vont partir', sujet: 'Télécom, moyen', resume: 'Des appels pièges, des clients qui s’éloignent sans rien dire, et un bonus un peu trop magique.', etapes: DEPARTS, bilan: 'Trois numéros coupés, huit clients rattrapés, dix millions économisés.', mot: ['ines', 'Tu poses toujours la bonne question : comparé à quoi ? Garde ce réflexe.'],
    reflexes: ['Regrouper pour voir un comportement.', 'Chercher deux signes plutôt qu’un.', 'Regarder la tendance, pas la taille.', 'Comparer des groupes qui se ressemblent.', 'Tirer au sort pour savoir si une idée marche.'], vie: 'un numéro inconnu sonne une seule fois ? Ne rappelle pas.' },
  { titre: 'Ton premier jour', sujet: 'Pour débuter, commence ici', resume: 'Jamais touché à un tableau de données ? Six petits exercices, et aucune erreur ne coûte de points.', etapes: FORMATION, bilan: 'Les cinq gestes de base sont acquis.', mot: ['kacou', 'Tu apprends vite. Choisis ta première affaire.'],
    reflexes: ['Lire : une ligne, c’est un événement.', 'Trier pour voir le plus grand et le plus petit.', 'Filtrer pour cacher ce qui gêne.', 'Regrouper pour additionner.', 'Se méfier de la moyenne.'], vie: 'ton cahier de ventes ou de dépenses est déjà un tableau de données.' },
  { titre: 'L’argent qui tourne', sujet: 'Banque, difficile', resume: 'Une société ne vend rien, mais elle est très riche. Nettoie, suis les flèches, et coince-la.', etapes: ARGENT, bilan: 'La société Sable d’Or est fermée, et l’argent sale est saisi.', mot: ['mariam', 'Tu as vu ce que des centaines de pages cachaient. Bravo.'],
    reflexes: ['Nettoyer avant de calculer.', 'Vérifier son total avec une source sûre.', 'Relier les lignes pour voir un réseau.', 'Respecter l’ordre des dates.', 'Regarder la forme d’un ensemble, pas une ligne seule.'], vie: 'ne prête jamais ton compte à quelqu’un qui veut « juste faire passer de l’argent » : c’est toi qui risques la prison.' },
  { titre: 'Le quartier sans réseau', sujet: 'Télécom, difficile', resume: 'Une antenne meurt en silence, et tout le monde accuse n’importe quoi. Trouve la vraie cause.', etapes: RESEAU, bilan: 'L’antenne est réparée, le câble changé, et le nouveau quartier a du réseau.', mot: ['ines', 'Tu penses comme une vraie analyste. Le poste est toujours libre.'],
    reflexes: ['Comparer des jours semblables.', 'Vérifier si tout le monde baisse, ou un seul.', 'Un lien n’est pas une cause.', 'Chercher la troisième chose cachée.', 'Placer ses moyens là où sont les gens.'], vie: 'quand deux choses arrivent ensemble, demande-toi toujours ce qui a pu causer les deux.' },
]
const ORDRE = [3, 0, 1, 2, 4, 5] // ordre affiché ; les numéros d'affaire, eux, ne changent jamais (parties sauvegardées)
const PORTES = { commissariat: 'le commissariat', banque: 'la Banque du Palmier', boutique: 'la boutique Lagune Télécom', telecom: 'le siège de Lagune Télécom', port: 'la station de taxis' }

/* ---------- État de la partie ---------- */
const CLE = 'affaire-des-donnees'
let etat = { affaire: 0, etape: 0, rep: 100, finies: {}, trouves: [] }, ETAPES = AFFAIRES[0].etapes
const lire = () => { try { const e = JSON.parse(localStorage.getItem(CLE)), a = AFFAIRES[e?.affaire ?? 0]; return a && e && a.etapes[e.etape] && Number.isFinite(e.rep) ? { affaire: e.affaire ?? 0, etape: e.etape, rep: e.rep, finies: e.finies ?? {}, trouves: e.trouves ?? [], serge: e.serge, fuite: e.fuite } : null } catch { return null } }
const garder = () => { try { localStorage.setItem(CLE, JSON.stringify(etat)) } catch { /* navigation privée */ } }
const perdre = (n) => { etat.rep = Math.max(0, etat.rep - n); garder(); peindreBarre(); if (n) barre.querySelector('.rep').classList.add('chute') }

let barre, temoin, atelier
function peindreBarre() {
  barre.replaceChildren(el('h2', {}, "L'Affaire des Données"),
    el('span.etapes', { role: 'img', 'aria-label': `Étape ${etat.etape + 1} sur ${ETAPES.length}` }, ETAPES.map((_, k) => el('i' + (k < etat.etape ? '.fait' : k === etat.etape ? '.ici' : '')))),
    el('span.rep', {}, 'Réputation ', el('b', {}, String(etat.rep))),
    el('button', { type: 'button', onclick: revoirMission }, 'Ma mission'),
    el('button', { type: 'button', onclick: accueil }, 'Menu'),
    el('button', { type: 'button', 'aria-pressed': String(sonActif()), onclick: () => { reglerSon(!sonActif()); peindreBarre() } }, sonActif() ? 'Voix : oui' : 'Voix : non'))
}
/* ---------- La mission, expliquée avant de commencer ---------- */
const aideIci = () => AIDES[etat.affaire][etat.etape]
const modeEmploi = () => el('ol', {}, aideIci().etapes.map((t) => el('li', {}, t)))
const explications = () => [el('p.but', {}, aideIci().mission), el('h3', {}, 'Comment faire, une fois à l’ordinateur'), modeEmploi(), el('h3', {}, 'Les mots à connaître'), el('dl', {}, aideIci().mots.flatMap(([m, d]) => [el('dt', {}, m), el('dd', {}, d)]))]
/** Le bouton « Ma mission » : relire sans perdre sa place. */
function revoirMission() {
  if (!aideIci() || document.querySelector('.mission')) return
  const en3D = !!document.querySelector('.monde .touches') && !document.querySelector('.dialogue:not([hidden])'); if (en3D) monde.pause(true); taire()
  const d = el('dialog.mission', { onclose: () => { d.remove(); if (en3D && document.querySelector('.monde')) monde.pause(false) } }, el('h2', {}, ETAPES[etat.etape].titre), explications(), el('button.fort', { type: 'button', onclick: () => d.close() }, 'J’ai compris'))
  document.body.append(d); d.showModal()
}
function presenterMission(E, commencer) {
  const guide = E.guide ?? 'kacou', tete = el('div.tete', { role: 'img', 'aria-label': GENS[guide][0] }), b = el('button.fort', { type: 'button', onclick: () => { taire(); commencer() } }, 'Commencer')
  racine.replaceChildren(barre, el('section.mission', {}, tete, el('div', {}, el('p.role', {}, `Ta mission, étape ${etat.etape + 1} sur ${ETAPES.length}`), el('h2', {}, E.titre), explications(), el('p.note', {}, 'Avant l’ordinateur, tu marches dans la rue jusqu’au bon endroit et tu parles aux gens. Ils te donnent des informations utiles. Bloqué ? Les indices sont gratuits.'),
    el('div.rang', {}, b, el('button', { type: 'button', onclick: () => parler(tete, guide, aideIci().mission) }, 'Réécouter')))))
  b.focus({ preventScroll: true }); parler(tete, guide, aideIci().mission)
}
/** Un personnage prend la parole. `suite` : boutons affichés dessous. */
function dire(qui, texte, ...suite) {
  const [nom, role] = GENS[qui], tete = el('div.tete', { role: 'img', 'aria-label': nom })
  temoin.replaceChildren(tete, el('h3', {}, nom), el('div', {}, el('p.role', {}, role), el('p.parole', { 'aria-live': 'polite' }, texte)),
    el('div.rang', {}, suite, el('button', { type: 'button', onclick: () => parler(tete, qui, texte) }, 'Réécouter')))
  parler(tete, qui, texte)
}
/* ---------- Les lieux en 3D ---------- */
const tactile = matchMedia('(pointer: coarse)').matches, touche = tactile ? '' : ' (E)'
let monde = null, sans3D = false, course = null, bouton3D, dialogue, quete
async function ouvrirMonde() {
  const { creerMonde, preparer } = await import('./monde.js')
  monde ??= (() => { const boite = el('div.toile'); const m = creerMonde(boite, { surProche: (p) => montrer(p), surAction: (p) => agir(p) }); m.boite = boite; m.reglerMuet(() => !sonActif()); return m })()
  return preparer
}
/** Ce qui traîne dans la rue, par étape : [x, z, ce qu'on lit]. */
const OBJETS = {
  'Cinq comptes vidés': [-11, -1.6, 'Un reçu Lagune Money, froissé. On lit encore l’heure : trois heures du matin passées. Qui envoie de l’argent à cette heure-là ?'],
  'Le coupable trop facile': [9.6, -1.7, 'Un ticket de bus. Départ du Plateau à 17 h 42. Au dos, un prénom : Serge.'],
  'La machine qui disait non': [-11, -1.6, 'Une lettre de la banque, jetée : « Demande refusée. » La personne gagne bien sa vie. Son adresse : quartier du Port.'],
  'Une sonnerie, et plus rien': [11, -1.7, 'Une affichette : « Un appel d’une seconde ? Ne rappelez pas, ça coûte très cher. »'],
  'Juste sous la limite': [-11, -1.6, 'Un carnet perdu. Une seule phrase, recopiée dix fois : « Jamais un million. Toujours un peu moins. »'],
  'Vrai lien ou hasard ?': [11, -1.7, 'La photo d’un câble d’antenne. La gaine est fendue. Si l’eau entre là-dedans…'],
}
const aNom = (id) => (id === 'kacou' ? 'au commandant Kacou' : `à ${GENS[id][0]}`), liste = (l) => (l.length > 1 ? l.slice(0, -1).join(', ') + ' et ' + l.at(-1) : l[0])
/** deja : on revient de l'ordinateur, tout le monde a déjà parlé. */
async function visiter(E, apres, dehors = null, deja = false) {
  const paroles = dehors ? [] : E.intro, libres = (dehors ? E.rue : E.libres) ?? {}, requis = [...new Set(paroles.map(([q]) => q))], ids = [...new Set([...requis, ...Object.keys(libres)])], vus = new Set(deja ? ids : []), reste = () => requis.filter((q) => !vus.has(q))
  const cadre = el('div.monde', { tabIndex: -1 }), attente = el('p.attente', { role: 'status' }, dehors ? 'Tu sors dans la rue…' : 'Tu entres…')
  const aller = el('div.rang.direct', { role: 'group', 'aria-label': 'Aller vers' }); quete = el('p.quete', { 'aria-live': 'polite' }); bouton3D = el('button.fort.agir', { type: 'button', hidden: true }); dialogue = el('div.dialogue', { hidden: true })
  racine.replaceChildren(barre, cadre); cadre.append(attente)
  const preparer = await ouvrirMonde()
  cadre.monde = monde; cadre.prepend(monde.boite); cadre.append(el('div.lieu', {}, el('h2', {}, E.titre), el('div.guide', {}, el('strong', {}, 'À faire maintenant'), quete), aller), bouton3D, dialogue)
  const vers = (id, texte) => el('button', { type: 'button', onclick: () => monde.allerVers(id) }, texte)
  const majQuete = () => {
    const r = reste(); for (const i of ids) monde.marquer(i, vus.has(i) ? 'vu' : 'voir')
    const ecrire = (t) => quete.replaceChildren(el('span', {}, t)), geste = 'Touche le bouton rouge : tu marches tout seul.', parles = requis.filter((i) => vus.has(i))
    if (dehors) ecrire(`${dehors.porte === 'port' ? 'Tu es dans la rue. Le port est loin : prends le taxi, au bout de la rue.' : `Tu es dans la rue. Va jusqu’à ${PORTES[dehors.porte]}.`.replace('à le ', 'au ')} ${geste}${OBJETS[E.titre] && !etat.trouves.includes(E.titre) ? ' En chemin, ramasse ce qui traîne par terre : c’est une piste.' : ''}`)
    else { ecrire(deja ? 'Tu as quitté l’ordinateur. Tes preuves sont gardées. Pour continuer, touche « L’ordinateur ».' : r.length ? `${parles.length ? `Tu as fini de parler ${aNom(parles.at(-1))}. ` : ''}Maintenant, va parler ${liste(r.map(aNom))}. ${geste}` : `Tu as fini de parler ${liste(requis.map(aNom))}. Maintenant, touche « L’ordinateur » : c’est là que tu vas chercher la preuve.`); monde.marquer('ordi', r.length ? 'attend' : 'voir') }
    aller.replaceChildren(...ids.filter((i) => !vus.has(i)).map((i) => vers(i, GENS[i][0])), ...(dehors ? [vers('porte', dehors.porte === 'port' ? 'Taxi' : 'La porte'), el('button', { type: 'button', onclick: () => agir({ porte: dehors.porte }) }, 'Passer la rue')] : r.length ? [] : [vers('ordi', 'L’ordinateur')]))
  }
  // le bouton rouge montre toujours la suite : ce qui est tout près si c'est utile, sinon le prochain endroit où aller
  const prochain = () => (dehors ? 'porte' : reste()[0] ?? 'ordi'), ALLER = { ordi: 'Suite : aller à l’ordinateur', porte: dehors?.porte === 'port' ? 'Suite : aller au taxi' : `Suite : aller à ${PORTES[dehors?.porte]}`.replace('à le ', 'au ') }
  montrer = (p) => {
    const but = prochain(), utile = p && !vus.has(p.id) && !(p.ordi && reste().length); monde.cibler(but); bouton3D.hidden = !dialogue.hidden
    if (!utile) { bouton3D.textContent = ALLER[but] ?? `Suite : parler ${aNom(but)}`; bouton3D.onclick = () => monde.allerVers(but) } else { bouton3D.textContent = p.objet ? `Ramasser${touche}` : p.porte ? (p.porte === 'port' ? `Prendre le taxi pour le port${touche}` : `Entrer dans ${PORTES[p.porte]}${touche}`) : p.ordi ? `Ouvrir les fichiers${touche}` : `Parler ${aNom(p.id)}${touche}`; bouton3D.onclick = () => agir(p) }
  }
  agir = (p) => {
    if (p.objet) {
      monde.oter(); montrer(null); etat.trouves.push(E.titre); majQuete(); etat.rep = Math.min(100, etat.rep + 5); garder(); peindreBarre(); jouerSon('pose')
      dialogue.hidden = false; bouton3D.hidden = true; const b = el('button.fort', { type: 'button', onclick: () => { dialogue.hidden = true; montrer(null) } }, 'Garder'); dialogue.replaceChildren(el('h3', {}, 'Tu as trouvé quelque chose'), el('p.role', {}, 'Réputation +5'), el('p.parole', { 'aria-live': 'polite' }, OBJETS[E.titre][2]), el('div.rang', {}, b)); return b.focus({ preventScroll: true })
    }
    if (p.porte) { monde.pause(true); taire(); return apres() }
    if (p.ordi) { if (reste().length) return; monde.pause(true); taire(); return apres() }
    const lignes = [...paroles.filter(([q]) => q === p.id).map(([, t]) => t), ...(libres[p.id] ?? [])]; monde.grosPlan(p.id)
    const suite = (k) => {
      const [nom, role] = GENS[p.id], redire = () => parler(monde.bouche(p.id), p.id, lignes[k]), fin = k === lignes.length - 1
      const b = el('button.fort', { type: 'button', onclick: () => { if (!fin) return suite(k + 1); taire(); dialogue.hidden = true; vus.add(p.id); majQuete(); monde.grosPlan(null) } }, fin ? 'Merci' : 'Suite')
      dialogue.hidden = false; bouton3D.hidden = true; dialogue.replaceChildren(el('h3', {}, nom), el('p.role', {}, role), el('p.parole', { 'aria-live': 'polite' }, lignes[k]), el('div.rang', {}, b, el('button', { type: 'button', onclick: redire }, 'Réécouter'))); b.focus({ preventScroll: true }); redire()
    }
    suite(0)
  }
  if (!cadre.isConnected || !(await monde.entrer(dehors ? 'rue' : E.lieu3d, ids, { ...dehors, gens: E.places, objet: dehors && !etat.trouves.includes(E.titre) ? OBJETS[E.titre] : null }))) return
  if (!cadre.isConnected) return monde.pause(true) // retour au menu pendant le chargement
  attente.remove(); majQuete(); montrer(null); cadre.append(el('p.touches', {}, tactile ? 'Touche le sol pour marcher, ou une personne pour aller lui parler.' : 'Marche avec Z Q S D ou les flèches, ou clique où tu veux aller.'))
  const suivante = dehors ? E : ETAPES[etat.etape + 1]; if (suivante) preparer([...new Set([...suivante.intro.map(([q]) => q), ...Object.keys(suivante.libres ?? {})])]).catch(() => {}) // le lieu suivant s'ouvrira plus vite
}
let montrer = () => {}, agir = () => {}

/** Enchaîne des répliques, puis appelle `apres`. */
function conversation(repliques, apres) {
  const [[qui, texte], ...reste] = repliques
  dire(qui, texte, el('button.fort', { type: 'button', onclick: () => (reste.length ? conversation(reste, apres) : apres()) }, reste.length ? 'Suite' : 'Enquêter'))
}

function jouer() {
  taire(); barre = el('header.barre'); temoin = el('aside.temoin'); atelier = el('section.atelier')
  const scene = el('div.scene', {}, temoin, atelier); peindreBarre(); scrollTo(0, 0)
  const E = ETAPES[etat.etape]; let aide = 0
  atelier.replaceChildren(el('h2', {}, E.titre))
  // indices gratuits, du plus léger au plus précis ; seule la réponse complète coûte, une fois
  const indice = () => {
    const n = E.indices.length, fini = aide >= n
    return el('button', { type: 'button', onclick: () => { if (!fini) return dire(...E.indices[aide++], indice()); if (aide === n) { perdre(10); aide++ } dire(E.guide ?? 'kacou', aideIci().reponse, indice()) } }, !fini ? `Indice ${aide + 1} sur ${n}` : aide === n ? 'Voir la réponse (−10)' : 'Revoir la réponse')
  }
  const gagner = (plus = []) => {
    taire(); jouerSon('juste'); confettis(); const bilan = el('div.bilan', { tabIndex: -1 }, el('span.tampon', { 'aria-hidden': 'true' }, 'Résolu'), el('h2', {}, E.bravo), [...E.preuve, ...plus].map((t) => el('p', {}, t)), el('p.tech', {}, el('strong', {}, 'Ce que tu viens de faire : '), E.technique), el('p.apres-bilan', {}, 'C’est réussi. Pour continuer, touche le bouton rouge.'),
      el('button.fort', { type: 'button', onclick: () => { const suite = () => { etat.etape++; if (etat.etape < ETAPES.length) { garder(); jouer() } else verdict() }; const P = POURSUITES[E.titre]; P && !sans3D ? poursuivre(P, (fuite) => { etat.fuite = fuite; if (fuite === 'echappe') perdre(10); suite() }) : suite() } }, POURSUITES[E.titre] && !sans3D ? POURSUITES[E.titre].bouton : etat.etape < ETAPES.length - 1 ? 'Étape suivante' : 'Lire le verdict'))
    atelier.replaceChildren(bilan); bilan.focus({ preventScroll: true }); if (innerWidth <= 900) scrollTo(0, 0); dire(...E.fin)
  }
  const rater = (cout, qui, texte) => { jouerSon('faux'); atelier.classList.remove('secoue'); void atelier.offsetWidth; atelier.classList.add('secoue'); perdre(cout); if (!etat.rep) return retirer(); dire(qui, texte, indice()); if (innerWidth <= 900) scrollTo({ top: 0, behavior: 'smooth' }) }
  // quitter l'ordinateur puis y revenir : l'écran est gardé tel quel, avec les preuves
  const reprendre = () => { racine.replaceChildren(barre, scene); scrollTo(0, 0) }
  const retirer = () => { atelier.replaceChildren(el('div.bilan', {}, el('h2', {}, 'On te retire l’affaire'), el('p', {}, 'Trop d’erreurs : plus personne ne croit à ton enquête. Au tribunal, une preuve fausse abîme toutes les autres.'), el('button.fort', { type: 'button', onclick: () => ouvrir(etat.affaire) }, 'Reprendre l’affaire depuis le début'))); dire('kacou', 'Rentre te reposer. Demain, tu recommences, et cette fois tu vérifies avant de parler.') }
  /** Le guide à l'ordinateur : une seule consigne à la fois, et un rappel des indices si on ne touche plus à rien. */
  const guider = () => {
    const pas = aideIci().etapes; let k = 0, minuteur; const boite = el('div.guide', { 'aria-live': 'polite' }), bloque = el('p.bloque', { hidden: true }, 'Bloqué ? Touche « Indice » sous le personnage : c’est gratuit.')
    const peindre = () => boite.replaceChildren(el('strong', {}, 'À faire maintenant'), el('p.but-ici', {}, E.objectif), el('p', {}, `Aide ${k + 1} sur ${pas.length} : ${pas[k]}`), bloque, el('div.rang', {}, k > 0 && el('button', { type: 'button', onclick: () => { k--; peindre() } }, 'Aide précédente'), k < pas.length - 1 && el('button', { type: 'button', onclick: () => { k++; peindre() } }, 'Aide suivante')))
    const veiller = () => { clearTimeout(minuteur); bloque.hidden = true; minuteur = setTimeout(() => { bloque.hidden = !boite.isConnected }, 40000) }
    atelier.onpointerdown = atelier.onkeydown = veiller; veiller(); peindre(); return boite
  }
  const enqueter = () => {
    const retour = sans3D ? '' : el('button.retour', { type: 'button', onclick: () => { taire(); visiter(E, reprendre, null, true).catch(reprendre) } }, '← Retour au jeu')
    scene.classList.remove('entretien'); racine.replaceChildren(barre, scene); scrollTo(0, 0)
    atelier.replaceChildren(retour, el('h2', {}, E.titre), guider()); dire(E.guide ?? 'kacou', E.consigne, indice())
    E.monter(atelier, { gagner, rater, dire, noter: (cle) => { etat[cle] = true; garder() }, etat })
  }
  const enPortraits = () => { scene.classList.add('entretien'); racine.replaceChildren(barre, scene); conversation(E.intro, enqueter) }
  // on arrive toujours par la rue, depuis le lieu précédent
  const avant = ETAPES[etat.etape - 1]?.lieu3d ?? 'commissariat', dehors = { porte: E.lieu3d, de: avant === E.lieu3d || avant === 'port' ? (E.lieu3d === 'commissariat' ? 'boutique' : 'commissariat') : avant, heure: E.heure ?? 'jour' }
  const partir = () => (sans3D ? enPortraits() : visiter(E, () => visiter(E, enqueter).catch(secours), dehors).catch(secours))
  presenterMission(E, partir)
  if (!sans3D) import('./monde.js').then((m) => m.preparer(Object.keys(E.rue ?? {}))).catch(() => {}) // la rue se prépare pendant la lecture
  // coupure de réseau : portraits pour cette étape seulement ; appareil sans 3D : portraits partout
  function secours(e) { console.warn('Lieux 3D indisponibles, dialogues en portraits :', e?.message ?? e); if (/webgl/i.test(e?.message)) { sans3D = true; monde = null } enPortraits() }
}

/* ---------- La course-poursuite ---------- */
const POURSUITES = {
  'Cinq comptes vidés': { corps: 'fuyard', heure: 'jour', qui: 'Le complice', bouton: 'Un complice s’enfuit avec l’argent : rattrape-le !' },
  'Deux téléphones, une poche': { mode: 'volant', heure: 'nuit', qui: 'Hervé', bouton: 'Hervé s’enfuit en voiture : rattrape-le !' },
  'Huit dossiers sur la table': { mode: 'volant', heure: 'soir', qui: 'Le faussaire', bouton: 'Le vendeur de faux dossiers s’enfuit : rattrape-le !' },
  'Une sonnerie, et plus rien': { corps: 'fuyard', heure: 'jour', qui: 'Le voleur', bouton: 'Un des voleurs s’enfuit : rattrape-le !' },
  'Juste sous la limite': { mode: 'volant', heure: 'nuit', qui: 'Le patron de Sable d’Or', bouton: 'Le patron s’enfuit en voiture : rattrape-le !' },
  'L’antenne qui s’éteint': { corps: 'patron', heure: 'nuit', qui: 'Le voleur de câbles', bouton: 'Un voleur de câbles rôde près de l’antenne : rattrape-le !' },
}
const cleRecord = (mode) => 'affaire-poursuite' + (mode === 'volant' ? '-volant' : ''), record = (mode) => { try { return +localStorage.getItem(cleRecord(mode)) || 0 } catch { return 0 } }, duree = (t) => `${t.toFixed(1).replace('.', ',')} s`
/** apres(undefined | 'attrape' | 'echappe') : undefined si on laisse la police finir. */
function poursuivre(P, apres) {
  taire(); const volant = P.mode === 'volant', cadre = el('div.monde.course' + (P.bouton ? '' : '.libre'), { tabIndex: -1 }), radio = el('p.radio', { 'aria-live': 'assertive', hidden: true }), jauge = el('i'), metres = el('b'), encart = el('div.depart'), tactiles = el('div.manettes'); let vider
  const quitter = (r) => { course?.arreter(); course = null; clearTimeout(vider); apres(r) }, passer = el('button', { type: 'button', onclick: () => quitter() }, 'Laisser la police finir')
  const dire = (type, texte, reponses) => { radio.hidden = false; radio.className = `radio ${type}`; radio.replaceChildren(texte, ...(reponses ? [el('span.voies', {}, reponses.map((t) => el('b', {}, t)))] : [])); clearTimeout(vider); if (type === 'faux') { cadre.classList.remove('choc'); void cadre.offsetWidth; cadre.classList.add('choc') } if (type !== 'question') { if (type !== 'alerte') jouerSon(type); vider = setTimeout(() => { radio.hidden = true }, 3200) } }
  const distance = (m) => { metres.textContent = `${Math.round(m)} m`; jauge.style.width = `${Math.max(2, 100 - m / (volant ? 75 : 40) * 100)}%` }
  const panneau = (titre, texte, ...boutons) => { encart.hidden = false; encart.replaceChildren(el('h2', {}, titre), ...texte.map((t) => el('p', {}, t)), el('div.rang', {}, boutons)); encart.querySelector('.fort')?.focus({ preventScroll: true }) }
  const courir = async () => {
    encart.hidden = true; passer.hidden = false; cadre.dataset.charge = 1
    try {
      const { lancerPoursuite } = await import('./poursuite.js'); await ouvrirMonde(); if (!cadre.isConnected) return; cadre.prepend(monde.boite)
      const c = await lancerPoursuite(monde.preter(), { corps: P.corps, heure: P.heure, mode: P.mode, turbos: (n) => { boutonTurbo.textContent = `Turbo ${n}` }, dire, distance, muet: () => !sonActif(), finir({ pris, temps, billets }) {
        course = null; passer.hidden = radio.hidden = true; const mieux = pris && (!record(P.mode) || temps < record(P.mode)); if (mieux) try { localStorage.setItem(cleRecord(P.mode), temps) } catch { /* navigation privée */ }
        if (pris) { jouerSon('juste'); confettis(); panneau(`${P.qui} est arrêté !`, [`Rattrapé en ${duree(temps)}${billets ? `, avec ${billets} billet${billets > 1 ? 's' : ''} ramassé${billets > 1 ? 's' : ''}` : ''}.`, mieux ? 'C’est ton meilleur temps.' : `Ton meilleur temps : ${duree(record(P.mode))}.`], el('button.fort', { type: 'button', onclick: () => quitter('attrape') }, 'Continuer'), el('button', { type: 'button', onclick: courir }, 'Rejouer')) } else { jouerSon('faux'); panneau(`${P.qui} s’est échappé`, ['Tu as heurté trop d’obstacles. Regarde loin devant, et lis bien les panneaux.'], el('button.fort', { type: 'button', onclick: courir }, 'Recommencer'), el('button', { type: 'button', onclick: () => quitter('echappe') }, 'Abandonner')) }
      } })
      if (!cadre.isConnected) return c.arreter(); course = c; cadre.course = c
    } catch (e) { console.warn('Poursuite indisponible :', e?.message ?? e); quitter() } finally { delete cadre.dataset.charge }
  }
  tactiles.append(...[['←', 'Aller à gauche', () => course?.bouger(-1)], [volant ? 'Turbo 3' : 'Sauter', volant ? 'Turbo' : 'Sauter', () => course?.sauter()], ['→', 'Aller à droite', () => course?.bouger(1)]].map(([t, n, f]) => el('button', { type: 'button', 'aria-label': n, onpointerdown: (e) => { e.preventDefault(); f() }, onclick: (e) => { if (!e.detail) f() } }, t)))
  const boutonTurbo = tactiles.children[1]
  passer.hidden = true; cadre.append(el('div.ecart', {}, el('span', {}, P.qui), el('div', {}, jauge), metres), radio, tactiles, el('div.passer', {}, passer), encart, el('p.attente', { role: 'status' }, 'La police arrive…'))
  racine.replaceChildren(barre, cadre); scrollTo(0, 0); distance(volant ? 46 : 24); if (volant) cadre.classList.add('volant')
  const gestes = volant ? [tactile ? 'Touche à gauche ou à droite pour changer de voie. Au milieu : le turbo.' : 'Flèches gauche et droite pour changer de voie. Espace : le turbo. Tu en as trois.', 'Évite les voitures, les charrettes et tout ce qu’il jette sur la route.'] : [tactile ? 'Touche à gauche ou à droite pour changer de voie, et au milieu pour sauter.' : 'Flèches gauche et droite pour changer de voie. Espace pour sauter.', 'Évite les voitures et les charrettes, saute les cartons et les barrières, ramasse les billets.']
  panneau(`${P.qui} s’enfuit !`, [...(P.recit ? [P.recit] : []), ...gestes, `Sous les panneaux, choisis la voie qui donne la bonne réponse : tu gagnes ${volant ? 7 : 5}\u00a0mètres.`], el('button.fort', { type: 'button', onclick: courir }, volant ? 'Démarrer' : 'Courir'), el('button', { type: 'button', onclick: () => quitter() }, P.recit ? 'Passer' : 'Laisser la police finir'))
}

function verdict() {
  const A = AFFAIRES[etat.affaire], r = etat.rep, rang = r >= 90 ? 'détective en chef' : r >= 65 ? 'enquêteur confirmé' : r >= 35 ? 'enquêteur débutant' : 'stagiaire', apres = ORDRE[ORDRE.indexOf(etat.affaire) + 1], suite = AFFAIRES[apres]
  etat.finies[etat.affaire] = Math.max(r, etat.finies[etat.affaire] ?? 0); etat.etape = 0; etat.rep = 100; garder()
  atelier.replaceChildren(el('div.bilan', {}, el('h2', {}, `${r} sur 100, ${rang}`), el('p', {}, A.bilan), etat.fuite === 'attrape' && el('p', {}, 'Et tu as rattrapé le fuyard toi-même, à la course.'), etat.fuite === 'echappe' && el('p', {}, 'Mais le fuyard court encore. Les preuves sont bonnes, l’arrestation est ratée.'), etat.serge && el('p', {}, 'Serge Yao a passé une nuit en cellule pour rien. Il a été libéré, mais il n’a pas reçu d’excuses de tout le monde.'), el('p', {}, el('strong', {}, 'Les cinq réflexes de l’enquête :')), el('ol', {}, A.reflexes.map((t) => el('li', {}, t))), el('p', {}, `Dans la vraie vie : ${A.vie}`),
    el('div.rang', {}, suite && el('button.fort', { type: 'button', onclick: () => ouvrir(apres) }, `Affaire suivante : ${suite.titre}`), el('button', { type: 'button', onclick: accueil }, 'Revenir au début'))))
  racine.replaceChildren(barre, atelier.parentElement); scrollTo(0, 0); dire(...A.mot) // après une poursuite, l'écran 3D est encore là
}
function ouvrir(k, reprise) { etat = reprise ?? { affaire: k, etape: 0, rep: 100, finies: etat.finies, trouves: [] }; ETAPES = AFFAIRES[etat.affaire].etapes; garder(); jouer() }

/** Une poursuite hors enquête, lancée depuis l'accueil. */
function seule(P, apres) { barre = el('header.barre', {}, el('h2', {}, "L'Affaire des Données"), el('button', { type: 'button', onclick: accueil }, 'Menu')); poursuivre(P, apres) }
function accueil() {
  taire(); course?.arreter(); course = null; monde?.pause(true); scrollTo(0, 0); const garde = lire(); if (garde) etat = garde
  const voix = el('button', { type: 'button', onclick: () => { reglerSon(!sonActif()); voix.textContent = sonActif() ? 'Voix : oui' : 'Voix : non' } }, sonActif() ? 'Voix : oui' : 'Voix : non')
  racine.replaceChildren(el('div.titre', {}, el('div', {}, el('h1', {}, "L'Affaire des Données"), el('p.accroche', {}, 'Une rue, une banque, un opérateur télécom. Marche, interroge, puis fouille leurs fichiers pour trouver la vérité.'), el('p.accroche', {}, garde ? 'Choisis une affaire. Avant chaque étape, on t’explique ta mission.' : 'Clique sur « Jouer » : le voleur vient de démarrer.'),
    garde && (garde.etape || garde.finies[garde.affaire] == null) ? el('div.rang', {}, el('button.fort', { type: 'button', onclick: () => ouvrir(garde.affaire, garde) }, `Reprendre « ${AFFAIRES[garde.affaire].titre} », étape ${garde.etape + 1}`)) : null,
    el('div.rang', {}, !garde && el('button.fort.grand', { type: 'button', onclick: () => seule({ mode: 'volant', heure: 'nuit', qui: 'Le voleur', recit: 'Première nuit dans la police. Une alarme sonne à la banque, une voiture rouge démarre. Tu es la plus proche patrouille.' }, () => ouvrir(3)) }, 'Jouer'), ...[['volant', 'Poursuite en voiture'], ['pied', 'Poursuite à pied']].map(([mode, nom]) => el('button', { type: 'button', onclick: () => seule({ mode, corps: 'fuyard', heure: ['jour', 'soir', 'nuit'][Math.floor(Math.random() * 3)], qui: 'Le voleur' }, accueil) }, `${nom}${record(mode) ? `, record ${duree(record(mode))}` : ''}`))),
    el('div.affaires', {}, ORDRE.map((k) => [AFFAIRES[k], k]).map(([A, k]) => el('button', { type: 'button', onclick: () => ouvrir(k) }, el('span.sujet', {}, A.sujet), el('strong', {}, A.titre), el('span', {}, A.resume), el('span.etat', {}, etat.finies[k] == null ? A.etapes.length > 1 ? `${A.etapes.length} étapes` : '6 exercices' : `Résolue, ${etat.finies[k]} sur 100`)))),
    el('div.rang', {}, voix), el('p.petit', {}, 'Un jeu créé par ', el('strong', {}, 'Aïcha Déborah Gbane'), '. Personnes, entreprises, numéros et montants sont inventés. Personnages : Microsoft Rocketbox (MIT). Ciels et matières : Poly Haven. 3D : Three.js.'))))
}
accueil()

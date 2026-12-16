// Pour chaque affaire et chaque étape : la mission expliquée avant de commencer, le mode d'emploi, et la réponse pour qui est bloqué.
import * as D from './donnees.js'
import * as Q from './donnees2.js'
import { VIREMENTS_SALES } from './donnees3.js'

const quand = (o) => `${D.jour(o.d)} à ${D.heure(o.m)}`, vols = D.OPERATIONS.filter((o) => o.vol)
const client = (c) => D.CLIENTS.find((x) => x.id === D.rapprocher(c.numero, { espaces: true, indicatif: true }).id).nom
const EPINGLER = ['Épingler', 'garder une ligne de côté, comme une preuve. Le bouton « + » sur téléphone.']

/** mission : ce qui se passe et ce qu'on te demande. etapes : quoi faire une fois devant l'ordinateur. mots : vocabulaire. reponse : la solution complète. */
export const AIDES = [[
  { mission: 'Cinq personnes ont dormi tranquilles, et au réveil leur compte était vide. Dans la liste des opérations de la banque, cinq virements sont des vols. Ta mission : trouver ces cinq-là.',
    etapes: ['Les réglages du haut cachent des lignes : l’heure et le montant.', 'Touche une ligne : la fiche du client montre toutes ses autres opérations.', 'Épingle ce que tu crois être un vol. Tu peux retirer une épingle quand tu veux.'],
    mots: [['Virement', 'de l’argent envoyé d’un compte à un autre.'], EPINGLER],
    reponse: `Les cinq vols : ${vols.map((o) => `${D.CLIENTS[o.client].nom}, ${quand(o)}`).join(' ; ')}. Règle les heures de 0 h à 5 h et le montant à 300 000 F : ils sont dans la liste.` },
  { mission: 'Pour voler, il fallait recevoir le code secret envoyé au téléphone du client. Le voleur a donc fait transférer le numéro de ses victimes sur une nouvelle carte SIM. Ta mission : trouver les cinq changements de carte SIM qui ont permis les vols.',
    etapes: ['Les deux fichiers n’écrivent pas les numéros pareil. Les cases à cocher servent à les nettoyer.', '« Croiser les fichiers » relie les deux listes. Tu peux ensuite filtrer par victime.', 'Épingle un changement de SIM par victime : celui qui a rendu le vol possible.'],
    mots: [['Carte SIM', 'la petite carte qui donne son numéro à un téléphone.'], ['Croiser deux fichiers', 'relier deux listes grâce à une information commune, ici le numéro de téléphone.']],
    reponse: `Épingle ces cinq changements : ${D.CHANGEMENTS.map((c) => `${client(c)}, ${quand(c)}`).join(' ; ')}.` },
  { mission: 'Les cinq cartes SIM ont été changées avec le code de Serge. Mais quelqu’un a peut-être utilisé son code. Ta mission : trouver qui était vraiment dans la boutique à chaque fois.',
    etapes: ['Deux boutons, deux choix. Réfléchis avant d’accuser quelqu’un.', 'Barre verte : la personne est dans la boutique. Trait rouge : la carte SIM est changée.', 'Touche un nom pour le garder comme suspect.'],
    mots: [['Badge', 'la carte qui ouvre la porte. Elle note l’heure d’entrée et de sortie.']],
    reponse: 'Les deux personnes toujours présentes sont Hervé et Issa. Serge, lui, était déjà parti à chaque fois. Choisis Hervé et Issa, puis touche « Garder ces suspects ».' },
  { mission: 'Le voleur a validé les virements avec un téléphone, la nuit, près du port. Une antenne retient tous les téléphones qui passent près d’elle. Ta mission : trouver le numéro du voleur.',
    etapes: ['Choisis une antenne, et les nuits à compter.', 'Le tableau compte combien de nuits chaque numéro est passé près de cette antenne.', 'Compare plusieurs réglages avant d’épingler un numéro.'],
    mots: [['Antenne', 'elle relie les téléphones au réseau, et sait lesquels sont proches.'], ['Nuit calme', 'une nuit où aucun vol n’a eu lieu.']],
    reponse: `C’est le ${D.PREPAYE}. Il est là les cinq nuits de vol, et jamais les nuits calmes.` },
  { mission: 'Le voleur garde sur lui son vrai téléphone et le téléphone caché. Les deux se déplacent donc ensemble. Ta mission : trouver quel suspect voyage toujours avec le téléphone caché, puis le prouver.',
    etapes: ['Choisis un jour et un suspect. Ligne verte : son téléphone. Points rouges : le téléphone caché.', 'Une seule rencontre ne prouve rien : regarde tous les jours.', 'Après l’accusation, le juge veut trois preuves solides. Certaines ne prouvent rien.'],
    mots: [['Téléphone prépayé', 'un téléphone sans nom, qu’on recharge. Le voleur l’utilise pour se cacher.']],
    reponse: 'C’est Hervé. Accuse-le, puis choisis ces trois preuves : il était dans la boutique aux 5 changements de SIM ; le numéro prépayé est près du port à chaque vol et jamais les nuits calmes ; son téléphone suit le prépayé les 4 jours.' },
], [
  { mission: 'Huit personnes demandent un prêt. Si elles ne peuvent pas rembourser, elles auront de gros problèmes, et la banque aussi. Ta mission : dire oui ou non à chacune.',
    etapes: ['Les cases du haut changent la façon de calculer le pourcentage.', 'Compare le pourcentage avec la règle de la banque, puis lis tout le dossier.', 'Choisis « Prêter » ou « Refuser » pour les huit personnes.'],
    mots: [['Prêt', 'de l’argent que la banque donne, et qu’on rend petit à petit, chaque mois.'], ['Revenu', 'l’argent gagné chaque mois.'], ['Dettes en cours', 'ce que la personne rembourse déjà chaque mois.']],
    reponse: `Prête à ${Q.DEMANDES.filter((d) => d.bon).map((d) => d.nom).join(', ')}. Refuse ${Q.DEMANDES.filter((d) => !d.bon).map((d) => d.nom).join(', ')}.` },
  { mission: 'La banque reçoit trop de dossiers pour tout lire. Il lui faut une règle simple : à partir de quand on dit non. Ta mission : régler cette règle avec deux boutons qui glissent, pour que la banque gagne au moins 1 800 000 F.',
    etapes: ['Rond vert : prêt remboursé. Croix rouge : prêt jamais remboursé.', 'Les deux curseurs déplacent la zone claire : ce sont les gens à qui tu prêtes.', 'Trop large, tu perds de l’argent. Trop serré, tu refuses de bons clients.'],
    mots: [['Part du revenu', 'la partie de l’argent du mois qui part en remboursements.'], ['Retard', 'une fois où la personne a payé après la date.']],
    reponse: 'Mets la part du revenu à 34 % et les retards à 1, puis touche « Proposer cette règle ».' },
  { mission: 'Une machine répond aux demandes de prêt à la place des gens. Des clients très sérieux sont refusés, sans raison. Ta mission : trouver quelles informations la rendent injuste, pour les lui retirer.',
    etapes: ['Chaque bouton compare les réponses « oui » selon une information.', 'La case à cocher garde seulement les dossiers qui méritent la même réponse.', 'Épingle les informations qui rendent la machine injuste.'],
    mots: [['Colonne', 'une information du fichier, par exemple le métier ou le quartier.'], ['Dossier solide', 'une personne qui peut rembourser et qui a toujours payé à l’heure.']],
    reponse: 'Les deux colonnes injustes sont « Quartier » et « Agence du compte ». Épingle les deux, puis touche « Retirer ces colonnes ».' },
], [
  { mission: 'Des voleurs font sonner le téléphone une seule seconde. Les gens rappellent, et le rappel coûte très cher. Ta mission : trouver les trois numéros des voleurs parmi tous les appels de la soirée.',
    etapes: ['Tu peux voir les appels un par un, ou regroupés par numéro.', 'Touche le titre d’une colonne pour trier.', 'Un seul signe ne suffit pas : des innocents appellent beaucoup, eux aussi.'],
    mots: [['Regrouper', 'rassembler toutes les lignes d’un même numéro en une seule.'], EPINGLER],
    reponse: `Les trois numéros des voleurs : ${Q.PIEGES.join(' ; ')}.` },
  { mission: 'Des clients vont bientôt quitter l’opérateur, mais ils ne le disent pas : ils rechargent juste de moins en moins. Serge peut appeler huit personnes. Ta mission : trouver les huit clients qui sont en train de partir.',
    etapes: ['Les boutons changent la façon de classer les clients.', 'La petite courbe montre six mois de recharges.', 'Épingle huit clients. Attention : petit ne veut pas dire en train de partir.'],
    mots: [['Recharger', 'acheter du crédit pour son téléphone.'], ['Courbe', 'le petit dessin qui montre si ça monte ou si ça descend.']],
    reponse: `Les huit clients : ${Q.ABONNES.filter((a) => a.part).map((a) => a.nom).join(', ')}.` },
  { mission: 'Le directeur a envoyé un bonus à des clients, et il dit que grâce à ça, ils sont restés. Il veut dépenser encore dix millions. Ta mission : vérifier si c’est vrai.',
    etapes: ['Compare les clients avec bonus et sans bonus.', 'Les boutons découpent les clients en groupes.', 'Demande-toi toujours si les groupes comparés se ressemblent.'],
    mots: [['Bonus', 'du crédit offert au client.'], ['Ancienneté', 'depuis combien de temps la personne est cliente.']],
    reponse: 'Touche « Le bonus ne change rien ». Ensuite, choisis « On tire au sort : la moitié est appelée, l’autre non ».' },
], [
  { mission: 'C’est ton premier jour. Le commandant Kacou te donne un petit tableau : les ventes d’un jour de marché. Ta mission : apprendre à lire des données, avec six exercices très courts.',
    etapes: ['Lis l’exercice dans le cadre blanc, juste en dessous.', 'Réponds en touchant une ligne du tableau, ou un bouton.', 'Si tu te trompes, on t’explique pourquoi. Tu ne perds aucun point ici.'],
    mots: [['Données', 'des informations bien rangées : des noms, des dates, des montants.'], ['Ligne', 'un événement, par exemple une vente.'], ['Colonne', 'une information, par exemple le prix de chaque vente.']],
    reponse: 'Dans l’ordre : touche la ligne « Crevettes » ; touche la ligne à 90 000 F ; réponds 4 ; réponds 18 500 F ; réponds environ 3 500 F ; réponds « On ne peut pas savoir ».' },
], [
  { mission: 'Avant de chercher des voleurs dans un fichier, il faut être sûr que le fichier dit vrai. Celui-ci contient cinq lignes fausses. Ta mission : les retirer, pour que le total soit juste.',
    etapes: ['L’écart, en haut, change à chaque ligne que tu épingles.', 'Touche un titre de colonne pour trier : des lignes bizarres se retrouvent côte à côte.', 'Une erreur peut être une copie, un montant, une date ou une case vide.'],
    mots: [['Référence', 'le numéro unique d’un virement. Deux virements n’ont jamais la même.'], ['Écart', 'la différence entre deux nombres.']],
    reponse: `Épingle : ${VIREMENTS_SALES.filter((v) => v.sale).map((v) => (v.sale === 'doublon' ? `une des deux lignes ${v.ref}` : `${v.ref}`)).join(' ; ')}.` },
  { mission: 'Pour cacher d’où vient l’argent, on le fait passer de compte en compte, puis on le récupère. Ta mission : trouver le chemin complet, celui qui revient à son point de départ avec presque tout l’argent.',
    etapes: ['Le curseur cache les petits virements.', 'Touche un compte, puis le suivant, dans le sens des flèches.', 'Un bon chemin revient au départ, et ses dates avancent.'],
    mots: [['Compte', 'l’endroit où la banque garde l’argent d’une personne ou d’une société.'], ['Blanchir de l’argent', 'faire croire que de l’argent volé a été gagné honnêtement.']],
    reponse: 'Touche dans l’ordre : Sable d’Or, Kora Transport, Mme Lobé, Atelier Bleu, puis encore Sable d’Or. Ensuite, touche « Montrer cette boucle ».' },
  { mission: 'La banque pose des questions à partir d’un million de francs. Des fraudeurs déposent donc juste un peu moins. Ta mission : trouver l’agence où ils se cachent.',
    etapes: ['Chaque barre compte les dépôts d’une tranche de montants.', 'Le curseur change la largeur des tranches : essaie plusieurs tailles.', 'Compare les agences, puis touche la barre qui te paraît anormale.'],
    mots: [['Dépôt', 'de l’argent qu’on apporte à la banque.'], ['Histogramme', 'un dessin fait de barres : plus une barre est haute, plus il y a de dépôts de cette taille.']],
    reponse: 'Choisis l’agence Lagune et des tranches de 50 000 F. Touche la très haute barre entre 950 000 F et 1 000 000 F, puis « Montrer cette barre ».' },
], [
  { mission: 'Une antenne est en panne, mais personne ne l’a vu. Ta mission : trouver laquelle, et quel jour la panne a commencé.',
    etapes: ['Choisis une antenne : la ligne verte montre ses appels, jour par jour.', 'La case à cocher ajoute la semaine d’avant, en orange.', 'Touche un point pour choisir le jour où la panne commence.'],
    mots: [['Antenne', 'elle relie les téléphones au réseau.'], ['Rythme', 'ce qui revient toujours, par exemple une baisse chaque dimanche.']],
    reponse: 'C’est l’antenne A25, au Port. La panne commence le mercredi 18 mars. Touche ce point, puis le bouton rouge.' },
  { mission: 'Certains jours, le réseau coupe sans arrêt. Au bureau, chacun accuse quelque chose de différent. Ta mission : trouver ce qui provoque vraiment les coupures.',
    etapes: ['Chaque point est une journée. Choisis avec quoi comparer les coupures.', 'Deux choses peuvent monter ensemble sans que l’une cause l’autre.', 'La case à cocher garde seulement les jours sans pluie. Sers-t’en pour vérifier.'],
    mots: [['Lien', 'deux choses qui bougent en même temps.'], ['Cause', 'ce qui fait vraiment arriver l’autre chose.']],
    reponse: 'C’est la pluie. Choisis « Pluie », puis touche « La cause, c’est : pluie ».' },
  { mission: 'Soixante maisons n’ont pas de réseau, et tu n’as que trois antennes. Ta mission : les placer pour que 80 % des maisons s’allument.',
    etapes: ['Touche la carte pour poser l’antenne choisie. Touche ailleurs pour la déplacer.', 'Une maison s’allume quand elle est dans un cercle.', 'Il faut 80 % des maisons. Tu ne pourras pas toutes les couvrir.'],
    mots: [['Couvrir', 'donner du réseau à une maison : elle doit être dans le cercle de l’antenne.']],
    reponse: 'Pose une antenne au milieu du groupe en haut à gauche, une au milieu du groupe en haut à droite, et une au milieu du groupe en bas, un peu à droite du centre.' },
]]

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
    etapes: ['Règle les heures : les vols ont eu lieu la nuit. Monte aussi le montant minimum.', 'Touche une ligne pour ouvrir la fiche du client, et regarde s’il fait ça d’habitude.', 'Si l’opération ne lui ressemble pas, épingle-la. Quand tu en as cinq, touche « Montrer à la banque ».'],
    mots: [['Virement', 'de l’argent envoyé d’un compte à un autre.'], EPINGLER],
    reponse: `Les cinq vols : ${vols.map((o) => `${D.CLIENTS[o.client].nom}, ${quand(o)}`).join(' ; ')}. Règle les heures de 0 h à 5 h et le montant à 300 000 F : ils sont dans la liste.` },
  { mission: 'Pour voler, il fallait recevoir le code secret envoyé au téléphone du client. Le voleur a donc fait transférer le numéro de ses victimes sur une nouvelle carte SIM. Ta mission : trouver les cinq changements de carte SIM qui ont permis les vols.',
    etapes: ['Coche les deux cases, « Enlever les espaces » et « Enlever +225 », puis touche « Croiser les fichiers ».', 'Touche le nom d’une victime pour ne voir que ses changements de SIM.', 'Épingle celui qui a eu lieu juste avant le vol, la veille au soir. Fais pareil pour les cinq.'],
    mots: [['Carte SIM', 'la petite carte qui donne son numéro à un téléphone.'], ['Croiser deux fichiers', 'relier deux listes grâce à une information commune, ici le numéro de téléphone.']],
    reponse: `Épingle ces cinq changements : ${D.CHANGEMENTS.map((c) => `${client(c)}, ${quand(c)}`).join(' ; ')}.` },
  { mission: 'Les cinq cartes SIM ont été changées avec le code de Serge. Mais quelqu’un a peut-être utilisé son code. Ta mission : trouver qui était vraiment dans la boutique à chaque fois.',
    etapes: ['Ne te précipite pas : touche « Vérifier d’abord les badges ».', 'Passe les cinq jours marqués d’un point. La barre verte montre quand chacun est là. Le trait rouge est le moment du changement.', 'Touche le nom des personnes dont la barre croise le trait rouge les cinq fois, puis « Garder ces suspects ».'],
    mots: [['Badge', 'la carte qui ouvre la porte. Elle note l’heure d’entrée et de sortie.']],
    reponse: 'Les deux personnes toujours présentes sont Hervé et Issa. Serge, lui, était déjà parti à chaque fois. Choisis Hervé et Issa, puis touche « Garder ces suspects ».' },
  { mission: 'Le voleur a validé les virements avec un téléphone, la nuit, près du port. Une antenne retient tous les téléphones qui passent près d’elle. Ta mission : trouver le numéro du voleur.',
    etapes: ['Choisis « Nuits de vol » et note les numéros présents les cinq nuits.', 'Passe sur « Nuits calmes » : celui qui travaille au port y est encore. Le voleur, non.', 'Reviens sur « Nuits de vol », épingle son numéro, puis touche « Montrer à Inès ».'],
    mots: [['Antenne', 'elle relie les téléphones au réseau, et sait lesquels sont proches.'], ['Nuit calme', 'une nuit où aucun vol n’a eu lieu.']],
    reponse: `C’est le ${D.PREPAYE}. Il est là les cinq nuits de vol, et jamais les nuits calmes.` },
  { mission: 'Le voleur garde sur lui son vrai téléphone et le téléphone caché. Les deux se déplacent donc ensemble. Ta mission : trouver quel suspect voyage toujours avec le téléphone caché, puis le prouver.',
    etapes: ['Choisis un suspect. La ligne verte montre où il est dans la journée, les points rouges où est le téléphone caché.', 'Regarde les quatre jours. Les points rouges doivent tous tomber sur sa ligne verte.', 'Accuse cette personne, puis choisis les trois preuves les plus solides.'],
    mots: [['Téléphone prépayé', 'un téléphone sans nom, qu’on recharge. Le voleur l’utilise pour se cacher.']],
    reponse: 'C’est Hervé. Accuse-le, puis choisis ces trois preuves : il était dans la boutique aux 5 changements de SIM ; le numéro prépayé est près du port à chaque vol et jamais les nuits calmes ; son téléphone suit le prépayé les 4 jours.' },
], [
  { mission: 'Huit personnes demandent un prêt. Si elles ne peuvent pas rembourser, elles auront de gros problèmes, et la banque aussi. Ta mission : dire oui ou non à chacune.',
    etapes: ['Coche les deux cases en haut : le pourcentage se calcule alors avec les vraies informations.', 'Plus de 33 %, en rouge : c’est trop, refuse.', 'Moins de 33 % : lis la ligne « Passé ». Si la personne n’a jamais fini de payer un prêt, refuse. Sinon, prête.'],
    mots: [['Prêt', 'de l’argent que la banque donne, et qu’on rend petit à petit, chaque mois.'], ['Revenu', 'l’argent gagné chaque mois.'], ['Dettes en cours', 'ce que la personne rembourse déjà chaque mois.']],
    reponse: `Prête à ${Q.DEMANDES.filter((d) => d.bon).map((d) => d.nom).join(', ')}. Refuse ${Q.DEMANDES.filter((d) => !d.bon).map((d) => d.nom).join(', ')}.` },
  { mission: 'La banque reçoit trop de dossiers pour tout lire. Il lui faut une règle simple : à partir de quand on dit non. Ta mission : régler cette règle avec deux boutons qui glissent, pour que la banque gagne au moins 1 800 000 F.',
    etapes: ['Chaque rond vert est une personne qui a remboursé. Chaque croix rouge, une personne qui n’a pas remboursé.', 'Fais glisser les deux boutons : la zone claire montre à qui tu prêtes.', 'Garde beaucoup de ronds verts et très peu de croix rouges. Quand le montant devient vert, touche « Proposer cette règle ».'],
    mots: [['Part du revenu', 'la partie de l’argent du mois qui part en remboursements.'], ['Retard', 'une fois où la personne a payé après la date.']],
    reponse: 'Mets la part du revenu à 34 % et les retards à 1, puis touche « Proposer cette règle ».' },
  { mission: 'Une machine répond aux demandes de prêt à la place des gens. Des clients très sérieux sont refusés, sans raison. Ta mission : trouver quelles informations la rendent injuste, pour les lui retirer.',
    etapes: ['Coche « Garder seulement les dossiers aussi solides » : tu compares ainsi des personnes qui méritent la même réponse.', 'Passe les cinq boutons un par un. Les barres devraient être presque pareilles.', 'Si une barre est beaucoup plus petite que les autres, c’est injuste : épingle cette colonne. Il y en a deux.'],
    mots: [['Colonne', 'une information du fichier, par exemple le métier ou le quartier.'], ['Dossier solide', 'une personne qui peut rembourser et qui a toujours payé à l’heure.']],
    reponse: 'Les deux colonnes injustes sont « Quartier » et « Agence du compte ». Épingle les deux, puis touche « Retirer ces colonnes ».' },
], [
  { mission: 'Des voleurs font sonner le téléphone une seule seconde. Les gens rappellent, et le rappel coûte très cher. Ta mission : trouver les trois numéros des voleurs parmi tous les appels de la soirée.',
    etapes: ['Touche « Par numéro qui appelle » : chaque ligne résume alors un numéro.', 'Touche le titre « Appels » pour mettre les plus gros en haut.', 'Cherche ceux qui appellent plus de 30 personnes différentes pendant 1 ou 2 secondes. Épingle les trois, puis touche « Bloquer ces numéros ».'],
    mots: [['Regrouper', 'rassembler toutes les lignes d’un même numéro en une seule.'], EPINGLER],
    reponse: `Les trois numéros des voleurs : ${Q.PIEGES.join(' ; ')}.` },
  { mission: 'Des clients vont bientôt quitter l’opérateur, mais ils ne le disent pas : ils rechargent juste de moins en moins. Serge peut appeler huit personnes. Ta mission : trouver les huit clients qui sont en train de partir.',
    etapes: ['Touche « Dernier mois comparé au premier » : 100 % veut dire que rien n’a changé, 30 % que le client a presque arrêté.', 'Regarde la courbe : elle doit descendre, mois après mois.', 'Épingle les huit plus petits pourcentages, puis touche « Donner la liste à Serge ».'],
    mots: [['Recharger', 'acheter du crédit pour son téléphone.'], ['Courbe', 'le petit dessin qui montre si ça monte ou si ça descend.']],
    reponse: `Les huit clients : ${Q.ABONNES.filter((a) => a.part).map((a) => a.nom).join(', ')}.` },
  { mission: 'Le directeur a envoyé un bonus à des clients, et il dit que grâce à ça, ils sont restés. Il veut dépenser encore dix millions. Ta mission : vérifier si c’est vrai.',
    etapes: ['Compare la barre « Avec bonus » et la barre « Sans bonus ».', 'Change de groupe avec les boutons, et regarde surtout « Par ancienneté » : on compare alors des clients qui se ressemblent.', 'Si les deux barres sont pareilles dans chaque groupe, le bonus ne sert à rien. Donne ta réponse, puis choisis comment tester la prochaine idée.'],
    mots: [['Bonus', 'du crédit offert au client.'], ['Ancienneté', 'depuis combien de temps la personne est cliente.']],
    reponse: 'Touche « Le bonus ne change rien ». Ensuite, choisis « On tire au sort : la moitié est appelée, l’autre non ».' },
], [
  { mission: 'C’est ton premier jour. Le commandant Kacou te donne un petit tableau : les ventes d’un jour de marché. Ta mission : apprendre à lire des données, avec cinq exercices très courts.',
    etapes: ['Lis la question, en haut.', 'Réponds en touchant une ligne du tableau, ou un bouton.', 'Si tu te trompes, on t’explique pourquoi. Tu ne perds aucun point ici.'],
    mots: [['Données', 'des informations bien rangées : des noms, des dates, des montants.'], ['Ligne', 'un événement, par exemple une vente.'], ['Colonne', 'une information, par exemple le prix de chaque vente.']],
    reponse: 'Dans l’ordre : touche la ligne « Crevettes » ; touche la ligne à 90 000 F ; réponds 4 ; réponds 18 500 F ; réponds environ 3 500 F.' },
], [
  { mission: 'Avant de chercher des voleurs dans un fichier, il faut être sûr que le fichier dit vrai. Celui-ci contient cinq lignes fausses. Ta mission : les retirer, pour que le total soit juste.',
    etapes: ['Regarde l’écart, en haut : il doit tomber à zéro.', 'Cherche les copies (même référence), les montants impossibles, les dates impossibles et les cases vides.', 'Épingle les cinq lignes fausses. Pour une copie, garde une des deux lignes. Puis touche « Nettoyer le fichier ».'],
    mots: [['Référence', 'le numéro unique d’un virement. Deux virements n’ont jamais la même.'], ['Écart', 'la différence entre deux nombres.']],
    reponse: `Épingle : ${VIREMENTS_SALES.filter((v) => v.sale).map((v) => (v.sale === 'doublon' ? `une des deux lignes ${v.ref}` : `${v.ref}`)).join(' ; ')}.` },
  { mission: 'Pour cacher d’où vient l’argent, on le fait passer de compte en compte, puis on le récupère. Ta mission : trouver le chemin complet, celui qui revient à son point de départ avec presque tout l’argent.',
    etapes: ['Pousse le curseur pour cacher les petits virements : le dessin devient simple.', 'Touche un compte, puis le suivant, en suivant le sens des flèches.', 'Quand tu reviens au premier compte, vérifie que les jours avancent, puis touche « Montrer cette boucle ».'],
    mots: [['Compte', 'l’endroit où la banque garde l’argent d’une personne ou d’une société.'], ['Blanchir de l’argent', 'faire croire que de l’argent volé a été gagné honnêtement.']],
    reponse: 'Touche dans l’ordre : Sable d’Or, Kora Transport, Mme Lobé, Atelier Bleu, puis encore Sable d’Or. Ensuite, touche « Montrer cette boucle ».' },
  { mission: 'La banque pose des questions à partir d’un million de francs. Des fraudeurs déposent donc juste un peu moins. Ta mission : trouver l’agence où ils se cachent.',
    etapes: ['Pousse le curseur des tranches vers la droite, pour faire des barres plus fines.', 'Passe les cinq agences. Regarde juste à gauche de la ligne « Limite ».', 'Quand une barre est beaucoup trop haute à cet endroit, touche-la, puis touche « Montrer cette barre ».'],
    mots: [['Dépôt', 'de l’argent qu’on apporte à la banque.'], ['Histogramme', 'un dessin fait de barres : plus une barre est haute, plus il y a de dépôts de cette taille.']],
    reponse: 'Choisis l’agence Lagune et des tranches de 50 000 F. Touche la très haute barre entre 950 000 F et 1 000 000 F, puis « Montrer cette barre ».' },
], [
  { mission: 'Une antenne est en panne, mais personne ne l’a vu. Ta mission : trouver laquelle, et quel jour la panne a commencé.',
    etapes: ['Passe les cinq antennes, une par une. La ligne verte montre le nombre d’appels de chaque jour.', 'Coche « Comparer avec la semaine d’avant ». Si tout va bien, la ligne verte et la ligne orange se suivent.', 'Trouve l’antenne où la ligne verte tombe et ne remonte plus. Touche le premier jour de la chute.'],
    mots: [['Antenne', 'elle relie les téléphones au réseau.'], ['Rythme', 'ce qui revient toujours, par exemple une baisse chaque dimanche.']],
    reponse: 'C’est l’antenne A25, au Port. La panne commence le mercredi 18 mars. Touche ce point, puis le bouton rouge.' },
  { mission: 'Certains jours, le réseau coupe sans arrêt. Au bureau, chacun accuse quelque chose de différent. Ta mission : trouver ce qui provoque vraiment les coupures.',
    etapes: ['Essaie les quatre boutons. Si les points montent en ligne, il y a un lien avec les coupures.', 'Deux choses ont un lien fort. Demande-toi laquelle peut vraiment abîmer le réseau.', 'Pour vérifier, coche « Garder seulement les jours sans pluie », et regarde si le lien des parapluies reste. Puis choisis la cause et touche le bouton rouge.'],
    mots: [['Lien', 'deux choses qui bougent en même temps.'], ['Cause', 'ce qui fait vraiment arriver l’autre chose.']],
    reponse: 'C’est la pluie. Choisis « Pluie », puis touche « La cause, c’est : pluie ».' },
  { mission: 'Soixante maisons n’ont pas de réseau, et tu n’as que trois antennes. Ta mission : les placer pour que 80 % des maisons s’allument.',
    etapes: ['Repère les endroits où les maisons sont serrées.', 'Touche la carte pour poser l’antenne 1, puis la 2, puis la 3.', 'Choisis une antenne et touche un autre endroit pour la déplacer. À 80 %, touche « Construire ici ».'],
    mots: [['Couvrir', 'donner du réseau à une maison : elle doit être dans le cercle de l’antenne.']],
    reponse: 'Pose une antenne au milieu du groupe en haut à gauche, une au milieu du groupe en haut à droite, et une au milieu du groupe en bas, un peu à droite du centre.' },
]]

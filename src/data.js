// Chemin des fichiers de /public, compatible avec le sous-dossier de GitHub Pages.
const asset = (p) => `${import.meta.env.BASE_URL}${p}`;
const reveal = (s) => atob(s).split("").reverse().join("");

// Contenu du portfolio — issu du CV, des dépôts GitHub (github.com/deborah-gbane) et du code des projets.
// Chaque texte existe en français (fr) et en anglais (en).

export const profile = {
  name: "Aïcha Déborah Gbane",
  short: "A. D. Gbane",
  location: { fr: "Abidjan, Côte d'Ivoire", en: "Abidjan, Côte d'Ivoire" },
  status: { fr: "Recherche un stage en data science / IA", en: "Looking for a data science / AI internship" },
  // encodées pour ne pas être aspirées par les robots qui fouillent le code
  get email() { return reveal("bW9jLmxpYW1nQDE4ZW5hYmdoYXJvYmVk"); },
  get phone() { return reveal("MjIgNTMgNTIgOTYgNzAgNTIyKw=="); },
  github: "https://github.com/deborah-gbane",
  linkedin: "https://www.linkedin.com/in/a%C3%AFcha-d%C3%A9borah-gbane-02a628350",
  cv: asset("cv-aicha-deborah-gbane.pdf"),
};

export const metrics = [
  { value: 16.67, decimals: 2, unit: "/20", label: { fr: "Moyenne de licence — mention très bien", en: "Bachelor's average — highest honours" } },
  { value: 10700, decimals: 0, unit: "", label: { fr: "Phrases annotées, corpus baoulé–dioula", en: "Annotated sentences, Baoulé–Dioula corpus" } },
  { value: 84.36, decimals: 2, unit: "%", label: { fr: "Accuracy en validation — modèle Titanic", en: "Validation accuracy — Titanic model" } },
  { value: 18, decimals: 0, unit: "", label: { fr: "Projets data, IA et web menés de bout en bout", en: "End-to-end data, AI and web projects" } },
];

/* ---------- À propos ---------- */
export const about = {
  // chaque phrase apparaît à son tour ; [[…]] = mot mis en valeur
  lines: [
    { fr: "Je conçois des solutions d'intelligence artificielle qui répondent à des [[besoins réels]].", en: "I design artificial intelligence solutions that answer [[real needs]]." },
    { fr: "Mon domaine : le [[machine learning]], le [[traitement du langage]] et l'[[IA générative]].", en: "My field: [[machine learning]], [[natural language processing]] and [[generative AI]]." },
    { fr: "Je mène chaque projet de bout en bout, de l'exploration des données au modèle [[déployé]].", en: "I carry every project end to end, from data exploration to a [[deployed]] model." },
    { fr: "Je m'engage pour une IA qui comprend aussi nos langues : le [[baoulé]] et le [[dioula]].", en: "I am committed to AI that also understands our languages: [[Baoulé]] and [[Dioula]]." },
  ],
  facts: [
    { k: { fr: "Basée à", en: "Based in" }, v: { fr: "Abidjan, Côte d'Ivoire", en: "Abidjan, Côte d'Ivoire" } },
    { k: { fr: "Actuellement", en: "Currently" }, v: { fr: "Stagiaire Data & Intelligence Artificielle, Orange CI", en: "Data & Artificial Intelligence Intern, Orange CI" } },
    { k: { fr: "Formation", en: "Education" }, v: { fr: "Licence Génie Logiciel — Data Science, mention très bien", en: "BSc Software Engineering — Data Science, highest honours" } },
    { k: { fr: "Langues", en: "Languages" }, v: { fr: "Français · Anglais C1", en: "French · English C1" } },
  ],
};

/* ---------- Projets : études de cas ----------
   viz : figure animée (components/Figures.jsx) · cat : nlp | ml | vision */
export const projects = [
  {
    id: "assurconnect", year: "2025", cat: "web", viz: "graph",
    images: [asset("projects/assurconnect.jpg"), asset("projects/assurconnect-full.jpg")],
    demo: "https://assurance-connect-africa.vercel.app/",
    title: { fr: "AssurConnect — super-app d'assurance pour l'Afrique", en: "AssurConnect — insurance super-app for Africa" },
    summary: {
      fr: "Une plateforme pour comparer, souscrire et gérer son assurance en ligne en Afrique de l'Ouest, avec paiement par Mobile Money.",
      en: "A platform to compare, buy and manage insurance online in West Africa, with Mobile Money payments.",
    },
    context: {
      fr: "En Afrique de l'Ouest, souscrire une assurance reste souvent long et peu transparent : il faut se déplacer, comparer à la main et payer en agence. AssurConnect regroupe ces étapes dans une seule application.",
      en: "In West Africa, buying insurance is often slow and opaque: you have to travel, compare offers by hand and pay at a branch. AssurConnect brings these steps together in a single app.",
    },
    steps: [
      { fr: "Comparateur des offres de plusieurs assureurs (auto, santé, habitation, voyage).", en: "Comparison of offers from several insurers (car, health, home, travel)." },
      { fr: "Souscription en ligne depuis le téléphone, avec envoi des documents.", en: "Online subscription from a phone, with document upload." },
      { fr: "Déclaration et suivi des sinistres.", en: "Claim filing and tracking." },
      { fr: "Paiement par Mobile Money : Orange Money, MTN MoMo, Wave.", en: "Mobile Money payments: Orange Money, MTN MoMo, Wave." },
      { fr: "Espace utilisateur avec inscription et connexion, application déployée sur Vercel.", en: "User accounts with sign-up and login, deployed on Vercel." },
    ],
    results: [
      { fr: "Application en ligne et accessible publiquement", en: "Live, publicly accessible application" },
      { fr: "Parcours complet en 4 étapes : comparer, choisir, souscrire, payer", en: "Complete 4-step journey: compare, choose, subscribe, pay" },
    ],
    stack: [{ fr: "Application web", en: "Web app" }, { fr: "Comparateur", en: "Comparison engine" }, "Mobile Money", "Vercel"],
    fig: { fr: "", en: "" },
  },
  {
    id: "baoule-dioula", year: "2026", cat: "nlp", viz: "attention",
    title: { fr: "Corpus & assistant baoulé–dioula", en: "Baoulé–Dioula corpus & assistant" },
    summary: {
      fr: "Constitution d'un corpus parallèle pour deux langues ivoiriennes peu dotées, base d'un futur chatbot multilingue.",
      en: "Building a parallel corpus for two low-resource Ivorian languages, the foundation of a future multilingual chatbot.",
    },
    context: {
      fr: "Le baoulé et le dioula sont parlés par des millions de personnes, mais il existe très peu de données numériques pour entraîner des modèles de langue. Sans corpus fiable, aucun assistant ne peut les comprendre.",
      en: "Baoulé and Dioula are spoken by millions of people, yet very little digital data exists to train language models. Without a reliable corpus, no assistant can understand them.",
    },
    steps: [
      { fr: "Recensement et documentation de 8 ressources (Common Voice, Zenodo, AfriSpeech, WaxalNLP…) : source, licence, limites.", en: "Inventory and documentation of 8 resources (Common Voice, Zenodo, AfriSpeech, WaxalNLP…): source, licence, limitations." },
      { fr: "Nettoyage : lignes vides, doublons exacts, normalisation des espaces, contrôle des colonnes et des types.", en: "Cleaning: empty rows, exact duplicates, whitespace normalisation, column and type checks." },
      { fr: "Consolidation en deux corpus en conservant la provenance et les ensembles train / validation / test.", en: "Consolidation into two corpora, keeping provenance and train / validation / test splits." },
      { fr: "Annotation et préparation de la validation linguistique par des locuteurs natifs.", en: "Annotation and preparation of linguistic validation by native speakers." },
      { fr: "Exploration du modèle NLLB-200 pour la traduction français ↔ langues locales.", en: "Exploring the NLLB-200 model for French ↔ local language translation." },
    ],
    results: [
      { fr: "10 700 phrases annotées et validées", en: "10,700 annotated and validated sentences" },
      { fr: "10 031 lignes en baoulé issues de 4 ressources", en: "10,031 Baoulé rows from 4 resources" },
      { fr: "20 601 lignes en dioula issues de 3 ressources", en: "20,601 Dioula rows from 3 resources" },
    ],
    stack: ["Python", "Pandas", "NLLB-200", { fr: "Annotation", en: "Annotation" }],
    fig: { fr: "Matrice d'attention source → cible (illustration du mécanisme de traduction).", en: "Source → target attention matrix (illustration of the translation mechanism)." },
  },
  {
    id: "mediai", year: "2026", cat: "nlp", viz: "retrieval",
    title: { fr: "MediAi — assistant médical multilingue", en: "MediAi — multilingual medical assistant" },
    summary: {
      fr: "Assistant d'information médicale qui répond en français et en langues locales à partir de sources institutionnelles.",
      en: "A medical information assistant answering in French and local languages from institutional sources.",
    },
    context: {
      fr: "L'information de santé fiable est souvent disponible uniquement en français, ce qui exclut une partie de la population. L'objectif : répondre dans la langue de l'utilisateur, sans perdre en fiabilité.",
      en: "Reliable health information is often only available in French, which excludes part of the population. The goal: answer in the user's language without losing reliability.",
    },
    steps: [
      { fr: "API FastAPI avec détection automatique de la langue de la question.", en: "FastAPI API with automatic detection of the question's language." },
      { fr: "Traduction avec NLLB-200 entre le français, le baoulé, le dioula et le bambara.", en: "Translation with NLLB-200 between French, Baoulé, Dioula and Bambara." },
      { fr: "Génération de la réponse par un modèle génératif (Gemini) appuyé sur des sources médicales institutionnelles.", en: "Answer generation with a generative model (Gemini) grounded in institutional medical sources." },
      { fr: "Architecture en services séparés pour la traduction et la génération.", en: "Separate services for translation and generation." },
    ],
    results: [
      { fr: "4 langues prises en charge : français, baoulé, dioula, bambara", en: "4 languages supported: French, Baoulé, Dioula, Bambara" },
      { fr: "Réponses appuyées sur des sources institutionnelles", en: "Answers grounded in institutional sources" },
    ],
    stack: ["FastAPI", "NLLB-200", "Gemini", "Python"],
    fig: { fr: "Similarité requête ↔ documents sources avant génération (illustration).", en: "Query ↔ source document similarity before generation (illustration)." },
  },
  {
    id: "cogniface", year: "2026", cat: "vision", viz: "knn",
    repo: "https://github.com/deborah-gbane/cogniface",
    title: { fr: "Cogniface — présences par reconnaissance faciale", en: "Cogniface — face-recognition attendance" },
    summary: {
      fr: "API qui enregistre automatiquement les arrivées en reconnaissant les visages filmés par une caméra.",
      en: "An API that automatically records arrivals by recognising faces captured on camera.",
    },
    context: {
      fr: "Les feuilles d'émargement et les badges sont lents et faciles à contourner. Il fallait identifier une personne en temps réel à partir de son visage, de façon fiable.",
      en: "Sign-in sheets and badges are slow and easy to bypass. The need: identify a person in real time from their face, reliably.",
    },
    steps: [
      { fr: "Détection et encodage des visages en vecteurs avec InsightFace (modèle buffalo_l).", en: "Face detection and encoding into vectors with InsightFace (buffalo_l model)." },
      { fr: "Indexation des vecteurs dans FAISS (IndexFlatIP) pour une recherche par similarité cosinus.", en: "Indexing vectors in FAISS (IndexFlatIP) for cosine-similarity search." },
      { fr: "Décision : identification si la similarité dépasse 0,45, sinon visage inconnu.", en: "Decision: identified if similarity exceeds 0.45, otherwise unknown face." },
      { fr: "API REST FastAPI (personnes, ajout de visages, arrivées) et stockage dans PostgreSQL.", en: "FastAPI REST API (people, face enrolment, arrivals) with PostgreSQL storage." },
      { fr: "Tableau de bord de suivi des présences.", en: "Attendance monitoring dashboard." },
      { fr: "Évaluation sur 13 233 photos publiques de 5 749 personnes, pour vérifier le seuil de décision.", en: "Evaluation on 13,233 public photos of 5,749 people, to verify the decision threshold." },
    ],
    results: [
      { fr: "99,65 % des inscrits reconnus (863 sur 866 photos de test du jeu public LFW), aucun confondu avec un autre", en: "99.65% of enrolled people recognised (863 of 866 test photos from the public LFW dataset), none mistaken for another" },
      { fr: "0,07 % d'inconnus acceptés à tort (2 sur 2 718) au seuil de 0,45", en: "0.07% of strangers wrongly accepted (2 of 2,718) at the 0.45 threshold" },
      { fr: "Analyse d'une image en 33 ms au lieu de 156 ms, sans carte graphique", en: "One image analysed in 33 ms instead of 156 ms, without a GPU" },
    ],
    stack: ["FastAPI", "InsightFace", "FAISS", "PostgreSQL"],
    fig: { fr: "Espace d'embeddings projeté en 2D : une requête et ses 3 plus proches voisins.", en: "Embedding space projected to 2D: a query and its 3 nearest neighbours." },
  },
  {
    id: "air-canvas", year: "2026", cat: "vision", viz: "cloud",
    images: [asset("projects/air-canvas.jpg")],
    demo: "https://deborah-gbane.github.io/portfolio/air-canvas/",
    title: { fr: "Air Canvas — dessiner dans l'air et lire les chiffres", en: "Air Canvas — drawing in the air and reading digits" },
    summary: {
      fr: "Application qui transforme l'index en pinceau devant une webcam, et qui reconnaît en direct les chiffres écrits dans l'air avec un réseau de neurones convolutif.",
      en: "An app that turns the index finger into a brush in front of a webcam, and reads digits written in the air live with a convolutional neural network.",
    },
    context: {
      fr: "Interagir avec une machine sans clavier ni souris, uniquement avec des gestes captés par une simple webcam, puis faire comprendre à l'application ce qui est écrit, alors que l'écriture dans l'air est tremblée et penchée.",
      en: "Interacting with a computer without keyboard or mouse, using only gestures captured by a plain webcam, then making the app understand what is written, even though air-writing is shaky and slanted.",
    },
    steps: [
      { fr: "Suivi de la main et de ses 21 points de repère avec MediaPipe ; gestes reconnus par la distance de chaque doigt au poignet, avec lissage adaptatif du tracé.", en: "Hand tracking with its 21 MediaPipe landmarks; gestures recognised from each finger's distance to the wrist, with adaptive stroke smoothing." },
      { fr: "Interface complète : stylo, crayon, formes (ligne, rectangle, cercle, triangle), gomme, 9 couleurs, annuler / rétablir, enregistrement vidéo.", en: "Full interface: pen, pencil, shapes (line, rectangle, circle, triangle), eraser, 9 colours, undo / redo, video recording." },
      { fr: "Séparation des chiffres écrits côte à côte par analyse des contours, puis mise au format MNIST (squelette du trait, boîte 20×20, centre de masse).", en: "Splitting digits written side by side through contour analysis, then MNIST formatting (stroke skeleton, 20×20 box, centre of mass)." },
      { fr: "CNN entraîné avec PyTorch sur MNIST passé par le même prétraitement, plus une copie penchée et tremblée de chaque image pour imiter l'écriture dans l'air.", en: "CNN trained with PyTorch on MNIST run through the same preprocessing, plus a slanted, shaky copy of each image to mimic air-writing." },
      { fr: "Modèle exporté en ONNX et exécuté par OpenCV ; « ? » affiché quand la confiance est sous 60 %.", en: "Model exported to ONNX and run by OpenCV; “?” shown when confidence is below 60%." },
    ],
    results: [
      { fr: "98,96 % d'accuracy sur les 10 000 images de test MNIST", en: "98.96% accuracy on the 10,000 MNIST test images" },
      { fr: "Chiffres tremblés et penchés (banc d'essai) : 34/60 lus contre 19/60 avec le premier modèle", en: "Shaky, slanted digits (benchmark): 34/60 read vs 19/60 with the first model" },
      { fr: "Plusieurs chiffres lus en direct, de gauche à droite", en: "Several digits read live, left to right" },
    ],
    stack: ["Python", "OpenCV", "MediaPipe", "PyTorch", "ONNX"],
    fig: { fr: "", en: "" },
  },
  {
    id: "concentration", year: "2026", cat: "vision", viz: "cloud",
    images: [asset("projects/concentration.jpg")],
    demo: "https://deborah-gbane.github.io/portfolio/concentration/",
    title: { fr: "Smart Desk Focus — assistant de concentration par webcam", en: "Smart Desk Focus — a webcam focus assistant" },
    summary: {
      fr: "La webcam suit le visage en temps réel et prévient, à l'écran et à voix haute, quand on ferme les yeux, qu'on regarde ailleurs ou qu'on prend son téléphone.",
      en: "The webcam tracks the face in real time and warns, on screen and out loud, when you close your eyes, look away or pick up your phone.",
    },
    context: {
      fr: "Combiner plusieurs modèles de vision pour comprendre une situation réelle, sans alerter à chaque clignement et sans envoyer d'image sur un serveur.",
      en: "Combining several vision models to understand a real situation, without warning at every blink and without sending any image to a server.",
    },
    steps: [
      { fr: "Yeux et position de la tête mesurés sur les 478 points du visage de MediaPipe, puis comparés à un réglage personnel de 3 secondes.", en: "Eyes and head position measured on MediaPipe's 478 face landmarks, then compared with a personal 3-second calibration." },
      { fr: "Détection du téléphone par un modèle d'objets : YOLOv8 nano dans la version Python, EfficientDet-Lite0 dans la version web.", en: "Phone detection with an object model: YOLOv8 nano in the Python version, EfficientDet-Lite0 in the web version." },
      { fr: "Un délai par distraction, pour ignorer les clignements et les erreurs isolées du détecteur ; un mode « J’écris » pour travailler sur un cahier ; règles testées automatiquement.", en: "One delay per distraction, to ignore blinks and isolated detector errors; a writing mode for working on paper; automatically tested rules." },
      { fr: "Suivi actif même dans un onglet caché, alertes vocales en français, pauses régulières, conseils (posture, bâillements), petite fenêtre toujours visible, bilan par semaine et par matière.", en: "Tracking active even in a hidden tab, spoken alerts in French, regular breaks, advice (posture, yawning), an always-on-top mini window, and summaries by week and by subject." },
    ],
    results: [
      { fr: "Téléphone trouvé sur 42 photos sur 54 dans la version web, 37 sur 54 avec YOLOv8 nano (photos COCO)", en: "Phone found in 42 of 54 photos in the web version, 37 of 54 with YOLOv8 nano (COCO photos)" },
      { fr: "1 fausse alerte sur 60 photos sans téléphone", en: "1 false alarm on 60 photos without a phone" },
      { fr: "Utilisable en ligne, sans installation ; aucune image n'est envoyée", en: "Usable online, no install; no image is sent anywhere" },
    ],
    stack: ["Python", "OpenCV", "MediaPipe", "YOLOv8", "pyttsx3", "JavaScript"],
    fig: { fr: "", en: "" },
  },
  {
    id: "mains-au-volant", year: "2026", cat: "vision", viz: "cloud",
    images: [asset("projects/mains-au-volant.jpg"), asset("projects/mains-au-volant-ville.jpg"), asset("projects/mains-au-volant-moto.jpg"), asset("projects/mains-au-volant-accueil.jpg")],
    demo: "https://deborah-gbane.github.io/portfolio/mains-au-volant/",
    journal: asset("mains-au-volant-journal.pdf"),
    title: { fr: "Mains au Volant — auto-école 3D pilotée à la main", en: "Mains au Volant — a 3D driving school steered by hand" },
    summary: {
      fr: "Un jeu de conduite en 3D dans le navigateur : la webcam suit les mains, qui servent de volant, d'accélérateur et de frein, pour apprendre le code de la route.",
      en: "A 3D driving game in the browser: the webcam tracks the hands, which act as steering wheel, throttle and brake, to learn the highway code.",
    },
    context: {
      fr: "Apprendre le code de la route de façon active : on conduit vraiment, un moniteur explique chaque panneau, et chaque faute coûte des points, comme à l'examen du permis.",
      en: "Learning the highway code actively: you really drive, an instructor explains every sign, and every mistake costs points, as in the driving test.",
    },
    steps: [
      { fr: "Suivi des deux mains en temps réel avec MediaPipe Hand Landmarker (21 points par main), dans le navigateur.", en: "Real-time tracking of both hands with MediaPipe Hand Landmarker (21 landmarks per hand), in the browser." },
      { fr: "Gestes traduits en commandes : deux mains = volant, poing = gaz, mains ouvertes = frein, avec lissage.", en: "Gestures turned into controls: two hands = wheel, fist = throttle, open hands = brake, with smoothing." },
      { fr: "Circuit 3D en Three.js : panneaux, feux tricolores, rond-point, radars, police, piétons, taxis, pluie et nuit.", en: "3D track in Three.js: signs, traffic lights, roundabout, speed cameras, police, pedestrians, taxis, rain and night." },
      { fr: "Moniteur virtuel, 4 niveaux et 4 catégories de permis (moto, voiture, camion, bus), permis virtuel qui évolue.", en: "Virtual instructor, 4 levels and 4 licence categories (motorbike, car, truck, bus), and an evolving virtual licence." },
      { fr: "Logique de jeu testée automatiquement ; mode multijoueur en réseau local avec salle, invitation et départ commun.", en: "Automatically tested game logic; local-network multiplayer with rooms, invitations and a shared start." },
    ],
    results: [
      { fr: "Jouable en ligne, sans installation, avec une simple webcam", en: "Playable online, no install, with a plain webcam" },
      { fr: "Tout tourne dans le navigateur : aucune image de la webcam n'est envoyée", en: "Everything runs in the browser: no webcam image is sent anywhere" },
    ],
    stack: ["JavaScript", "Three.js", "MediaPipe", { fr: "Vision par ordinateur", en: "Computer vision" }],
    fig: { fr: "", en: "" },
  },
  {
    id: "affaire-des-donnees", year: "2026", cat: "ml", viz: "graph",
    images: [asset("projects/affaire-des-donnees.jpg"), asset("projects/affaire-des-donnees-poursuite.jpg"), asset("projects/affaire-des-donnees-regle.jpg"), asset("projects/affaire-des-donnees-dialogue.jpg"), asset("projects/affaire-des-donnees-banque.jpg"), asset("projects/affaire-des-donnees-nuit.jpg")],
    demo: "https://deborah-gbane.github.io/portfolio/affaire-des-donnees/",
    title: { fr: "L'Affaire des Données — jeu d'enquête 3D sur la data", en: "L'Affaire des Données — a 3D detective game about data" },
    summary: {
      fr: "Un jeu d'enquête dans le navigateur : on marche dans une rue en 3D, on interroge des personnages qui parlent, puis on fouille les fichiers d'une banque et d'un opérateur télécom.",
      en: "A detective game in the browser: you walk along a 3D street, question characters who speak, then search the files of a bank and a telecom operator.",
    },
    context: {
      fr: "Faire découvrir les vrais réflexes de la data en jouant : fraude bancaire, décision de prêt et départ de clients. Les personnes, les entreprises et les chiffres sont inventés.",
      en: "Discovering real data habits by playing: bank fraud, loan decisions and customer churn. People, companies and figures are all invented.",
    },
    steps: [
      { fr: "Affaire 1, la fraude : repérer des virements anormaux, croiser deux fichiers, comparer avec un groupe témoin.", en: "Case 1, fraud: spot unusual transfers, join two files, compare with a control group." },
      { fr: "Affaire 2, les prêts : choisir les bonnes variables, régler un seuil de décision, puis trouver le biais d'une machine qui refuse un quartier entier.", en: "Case 2, loans: choose the right variables, tune a decision threshold, then find the bias of a machine that rejects a whole neighbourhood." },
      { fr: "Affaire 3, le télécom : regrouper des appels, repérer les clients qui vont partir, et vérifier si une promotion marche vraiment.", en: "Case 3, telecom: group calls, spot customers about to leave, and check whether a promotion really works." },
      { fr: "Affaires 4 et 5, plus difficiles : nettoyer un fichier sale, suivre l'argent dans un réseau de comptes, trouver une antenne en panne, et distinguer une cause d'une coïncidence.", en: "Cases 4 and 5, harder: clean a messy file, follow money through a network of accounts, find a broken antenna, and tell a cause from a coincidence." },
      { fr: "Courses-poursuites en 3D, en voiture de police ou à pied, dans chaque affaire : obstacles, turbo, hélicoptère, et des questions de data à résoudre en pleine action.", en: "3D chases in every case, in a police car or on foot: obstacles, turbo, helicopter, and data questions to solve mid-action." },
      { fr: "Pour débuter : une formation de six exercices, la mission expliquée avant chaque étape et des indices gratuits.", en: "For beginners: a six-exercise training session, a briefing before each stage and free hints." },
      { fr: "Rue et lieux en 3D avec Three.js, déplacement au clavier ou au doigt, voix françaises de l'appareil et bouches animées.", en: "3D street and places with Three.js, keyboard or touch movement, the device's French voices and animated mouths." },
      { fr: "Tests automatiques qui prouvent que chaque énigme a une solution juste.", en: "Automated tests proving that every puzzle has a fair solution." },
    ],
    results: [
      { fr: "Une formation et cinq affaires, dix-huit étapes, jouables sur ordinateur et sur téléphone", en: "A training session and five cases, eighteen stages, playable on computer and phone" },
      { fr: "Chaque étape se termine par l'explication de la méthode utilisée", en: "Each stage ends with an explanation of the method used" },
    ],
    stack: ["JavaScript", "Three.js", { fr: "Analyse exploratoire", en: "Exploratory analysis" }],
    fig: { fr: "", en: "" },
  },
  {
    id: "port-lagune", year: "2026", cat: "web", viz: "graph",
    images: [asset("projects/port-lagune.jpg"), asset("projects/port-lagune-ruine.jpg"), asset("projects/port-lagune-memoire.jpg"), asset("projects/port-lagune-pharmacie.jpg")],
    demo: "https://deborah-gbane.github.io/port-lagune-apres/",
    title: { fr: "Port-Lagune : Après — jeu d'aventure 3D dans une ville noyée", en: "Port-Lagune: Après — a 3D adventure game in a drowned city" },
    summary: {
      fr: "Un jeu 3D original, jouable dans le navigateur : Sékou traverse une ville de lagune dévastée pour rapporter des médicaments avant la nuit, grâce à un pouvoir qui fait revenir la ville d'avant.",
      en: "An original 3D game, playable in the browser: Sékou crosses a devastated lagoon city to bring back medicine before nightfall, using a power that brings the old city back.",
    },
    context: {
      fr: "Une histoire ancrée dans une ville de lagune ouest-africaine imaginaire, avec un pouvoir qui a un prix : chaque utilisation efface un souvenir du héros et attire les Passeurs. C'est une version d'essai : une seule sortie, d'environ 6 minutes.",
      en: "A story set in an imaginary West African lagoon city, with a power that comes at a price: each use erases one of the hero's memories and attracts the Passeurs. This is a trial version: a single outing of about 6 minutes.",
    },
    steps: [
      { fr: "Ville en 3D avec Godot : rues inondées, immeubles en ruine, corniche et palmiers, à pied ou en voiture.", en: "3D city built with Godot: flooded streets, ruined buildings, seafront and palm trees, on foot or by car." },
      { fr: "Pouvoir Mémoire : la ville d'avant réapparaît 8 secondes autour du héros, et révèle les médicaments cachés.", en: "Memory power: the old city reappears around the hero for 8 seconds and reveals the hidden medicine." },
      { fr: "Règles de survie : essence limitée, nuit qui tombe, adversaires à éviter, et une fin qui change selon le résultat.", en: "Survival rules: limited fuel, falling night, opponents to avoid, and an ending that depends on the outcome." },
      { fr: "Version web allégée, avec des commandes au doigt pour le téléphone.", en: "Lighter web version, with touch controls for phones." },
    ],
    results: [
      { fr: "Jouable en ligne, gratuit, sans installation", en: "Playable online, free, with no install" },
      { fr: "Commandes pour ordinateur et pour téléphone", en: "Controls for both computer and phone" },
    ],
    stack: ["Godot", "GDScript", "WebAssembly", "GitHub Pages"],
    fig: { fr: "", en: "" },
  },
  {
    id: "harmattan", year: "2026", cat: "web", viz: "graph",
    images: [asset("projects/harmattan.jpg"), asset("projects/harmattan-toits.jpg"), asset("projects/harmattan-lagune.jpg"), asset("projects/harmattan-marche.jpg"), asset("projects/harmattan-masque.jpg"), asset("projects/harmattan-sapin.jpg")],
    demo: "https://deborah-gbane.github.io/port-lagune-apres/harmattan3d/",
    title: { fr: "La nuit de l'Harmattan — conte de Noël 3D jouable", en: "La nuit de l'Harmattan — a playable 3D Christmas tale" },
    summary: {
      fr: "Un jeu de Noël en 3D dans le navigateur : le vent de sable a volé l'étoile du grand sapin, et il faut aider le Père Noël à la retrouver avant minuit, des toits de la ville jusqu'au ciel.",
      en: "A 3D Christmas game in the browser: the sand wind has stolen the star from the great tree, and you help Santa find it before midnight, from the city's rooftops to the sky.",
    },
    context: {
      fr: "Raconter un Noël ouest-africain, avec l'harmattan à la place du blizzard, dans un jeu court que l'on lance d'un simple lien et qui se joue d'un seul doigt.",
      en: "Telling a West African Christmas, with the harmattan wind instead of a blizzard, in a short game that opens from a simple link and plays with one finger.",
    },
    steps: [
      { fr: "Cinq étapes, cinq façons de jouer : course sur les toits, barque sur la lagune, marché à traverser sans être vu, vol en traîneau dans la tempête et duel final.", en: "Five stages, five ways to play: rooftop run, boat on the lagoon, a market to cross unseen, a sleigh flight through the storm and a final duel." },
      { fr: "Cinq personnages au choix ; le décor, les obstacles et les dangers changent au fil de chaque étape.", en: "Five characters to choose from; scenery, obstacles and dangers change throughout each stage." },
      { fr: "Rendu 3D avec Three.js : reflets de l'eau, neige, poussière, tornades et guirlandes, avec une finesse d'image qui s'ajuste à la puissance de l'appareil.", en: "3D rendering with Three.js: water reflections, snow, dust, tornadoes and string lights, with image resolution that adapts to the device's power." },
      { fr: "Règles du jeu séparées de l'affichage et testées par des joueurs automatiques : chaque étape peut être gagnée, et on ne traverse pas les obstacles.", en: "Game rules kept separate from the display and tested by automatic players: every stage can be won, and obstacles cannot be walked through." },
      { fr: "Modèles 3D sous licence libre, allégés pour le web et crédités dans le jeu.", en: "Openly licensed 3D models, slimmed down for the web and credited in the game." },
    ],
    results: [
      { fr: "Jouable en ligne, gratuit, sans installation", en: "Playable online, free, with no install" },
      { fr: "Commandes au doigt, à la souris ou au clavier, avec un mode facile", en: "Touch, mouse or keyboard controls, with an easy mode" },
    ],
    stack: ["JavaScript", "Three.js", "WebGL", "GitHub Pages"],
    fig: { fr: "", en: "" },
  },
  {
    id: "negoce", year: "2026", cat: "web", viz: "graph",
    images: [asset("projects/negoce.jpg"), asset("projects/negoce-projet.jpg"), asset("projects/negoce-compta.jpg")],
    demo: "https://negoce-ci.pages.dev/",
    title: { fr: "Négoce — achats, stock et ventes pour importateurs", en: "Négoce — purchasing, stock and sales for importers" },
    summary: {
      fr: "Une application de gestion pour les commerçants qui importent : elle calcule le coût de revient réel de chaque produit et suit la marchandise jusqu'à la vente.",
      en: "A management app for merchants who import goods: it computes the true landed cost of each product and tracks goods through to the sale.",
    },
    context: {
      fr: "Entre le prix d'achat en devise, le fret et la douane, un importateur connaît rarement sa marge réelle avant d'avoir vendu. Négoce la calcule avant la commande, puis la suit jusqu'au résultat. Les captures montrent une boutique fictive.",
      en: "Between foreign-currency prices, freight and customs, importers rarely know their real margin before selling. Négoce computes it before the order is placed, then tracks it through to profit. The screenshots show a fictional shop.",
    },
    steps: [
      { fr: "Coût de revient : conversion des devises en FCFA, puis répartition du fret et de la douane entre les produits, selon la valeur ou la quantité.", en: "Landed cost: converting currencies to CFA francs, then allocating freight and customs across products by value or quantity." },
      { fr: "Comparaison de scénarios d'achat : budget, marge et chiffre d'affaires potentiel avant de commander.", en: "Comparing purchase scenarios: budget, margin and potential revenue before ordering." },
      { fr: "Suivi des expéditions aériennes et maritimes avec date d'arrivée estimée ; stock valorisé au coût moyen pondéré.", en: "Tracking air and sea shipments with estimated arrival dates; stock valued at weighted average cost." },
      { fr: "Ventes, crédits clients, trésorerie et compte de résultat calculés à partir des mêmes données.", en: "Sales, customer credit, cash flow and income statement computed from the same data." },
      { fr: "Base PostgreSQL (Supabase) avec des règles de sécurité par ligne : chaque client ne voit que ses propres données.", en: "PostgreSQL database (Supabase) with row-level security: each customer only sees their own data." },
    ],
    results: [
      { fr: "Coût de revient et marge calculés avant la commande", en: "Landed cost and margin computed before ordering" },
      { fr: "Application en ligne, du projet d'achat à la comptabilité", en: "Live application, from purchase planning to accounting" },
    ],
    stack: ["JavaScript", "Supabase", "PostgreSQL", "Cloudflare Pages"],
    fig: { fr: "", en: "" },
  },
  {
    id: "girlynest", year: "2026", cat: "web", viz: "graph",
    images: [asset("projects/girlynest.jpg"), asset("projects/girlynest-fiche.jpg"), asset("projects/girlynest-panier.jpg")],
    demo: "https://girlynest.pages.dev/",
    title: { fr: "GirlyNest — boutique en ligne de mode et d'accessoires", en: "GirlyNest — online fashion and accessories shop" },
    summary: {
      fr: "Une vraie boutique en ligne pour une vendeuse ivoirienne : catalogue, panier, commande envoyée sur WhatsApp, suivi de commande, et un espace d'administration pour gérer le stock, les paiements et les livraisons.",
      en: "A real online shop for an Ivorian seller: catalogue, cart, order sent through WhatsApp, order tracking, and an admin area to manage stock, payments and deliveries.",
    },
    context: {
      fr: "La vendeuse prenait ses commandes à la main sur WhatsApp. GirlyNest garde ce canal que ses clientes connaissent, mais chaque commande est d'abord enregistrée avec un numéro, et le stock ne baisse qu'une fois la commande validée. Pas de compte client ni de paiement en ligne, comme le demandait le cahier des charges.",
      en: "The seller took orders by hand on WhatsApp. GirlyNest keeps the channel her customers know, but every order is first recorded with a number, and stock only goes down once the order is confirmed. No customer accounts and no online payment, as the brief required.",
    },
    steps: [
      { fr: "Boutique : catalogue par catégorie, prix réduits, fiche produit animée (photo qui se transforme en cercle, zoom), panier gardé dans le navigateur.", en: "Shop: catalogue by category, discounts, animated product page (photo morphing into a circle, zoom), cart kept in the browser." },
      { fr: "Commande : enregistrée dans la base avec un numéro GN…, puis envoyée sur WhatsApp avec le détail ; suivi par numéro et téléphone.", en: "Ordering: recorded in the database with a GN… number, then sent through WhatsApp with the details; tracking by number and phone." },
      { fr: "Administration : tableau de bord, commandes, paiements partiels, livraisons, mouvements de stock avec alertes, photos réduites avant envoi.", en: "Admin: dashboard, orders, partial payments, deliveries, stock movements with alerts, photos resized before upload." },
      { fr: "Base PostgreSQL (Supabase) : 12 tables, règles de sécurité par ligne, et fonctions SQL pour les étapes sensibles (stock, facture, annulation), testées sur une base locale.", en: "PostgreSQL database (Supabase): 12 tables, row-level security, and SQL functions for the sensitive steps (stock, invoice, cancellation), tested on a local database." },
      { fr: "Rapidité : photos allégées et mises en cache, fiche produit préchargée au survol.", en: "Speed: lighter, cached photos and product pages preloaded on hover." },
    ],
    results: [
      { fr: "Boutique en ligne avec les vrais produits de la vendeuse", en: "Live shop with the seller's real products" },
      { fr: "Fiche produit ouverte en 0,02 s après survol", en: "Product page opens in 0.02 s after hover" },
    ],
    stack: ["JavaScript", "Supabase", "PostgreSQL", "Cloudflare Pages", "WhatsApp"],
    fig: { fr: "", en: "" },
  },
  {
    id: "on-joue-ici", year: "2026", cat: "web", viz: "graph",
    images: [asset("projects/on-joue-ici.jpg"), asset("projects/on-joue-ici-categorie.jpg")],
    demo: "https://on-joue-ici.pages.dev/",
    title: { fr: "On Joue Ici — portail de jeux en français", en: "On Joue Ici — French-language game portal" },
    summary: {
      fr: "Un portail gratuit de jeux en ligne pour la Côte d'Ivoire et l'Afrique francophone, alimenté par un script qui récupère, nettoie et classe le catalogue.",
      en: "A free online game portal for Côte d'Ivoire and French-speaking Africa, fed by a script that collects, cleans and classifies the catalogue.",
    },
    context: {
      fr: "Les catalogues de jeux en ligne sont surtout en anglais, avec des doublons et des catégories hétérogènes. L'objectif : un site en français, simple sur téléphone, sans inscription ni téléchargement. Les jeux appartiennent à leurs éditeurs et sont intégrés depuis le catalogue GamePix.",
      en: "Online game catalogues are mostly in English, with duplicates and inconsistent categories. The goal: a French-language site that is easy to use on a phone, with no sign-up or download. The games belong to their publishers and are embedded from the GamePix catalogue.",
    },
    steps: [
      { fr: "Script Node.js qui récupère le catalogue GamePix catégorie par catégorie.", en: "Node.js script that collects the GamePix catalogue category by category." },
      { fr: "Nettoyage : dédoublonnage par titre, sans tenir compte des accents ni des majuscules.", en: "Cleaning: deduplication by title, ignoring accents and letter case." },
      { fr: "Classement en 16 catégories, avec des règles sur les titres pour isoler les jeux pour tout-petits ; règles vérifiées par des tests automatiques.", en: "Classification into 16 categories, with title rules to separate games for toddlers; rules checked by automated tests." },
      { fr: "Site statique avec Next.js et TypeScript : recherche, favoris, jeu du jour et jeu aléatoire.", en: "Static site built with Next.js and TypeScript: search, favourites, game of the day and random game." },
      { fr: "Application installable sur téléphone (PWA) et mise en ligne sur Cloudflare Pages.", en: "Installable on a phone (PWA) and deployed on Cloudflare Pages." },
    ],
    results: [
      { fr: "Plus de 4 300 jeux classés en 16 catégories", en: "Over 4,300 games sorted into 16 categories" },
      { fr: "En ligne, gratuit, sans inscription ni téléchargement", en: "Live and free, with no sign-up or download" },
    ],
    stack: ["Next.js", "TypeScript", "Node.js", "PWA", "Cloudflare Pages"],
    fig: { fr: "", en: "" },
  },
  {
    id: "titanic", year: "2026", cat: "ml", viz: "sigmoid",
    images: [asset("projects/titanic.jpg"), asset("projects/titanic-chat.jpg")],
    repo: "https://github.com/deborah-gbane/titanic-ai-assistant",
    title: { fr: "Titanic — estimateur de survie & assistant IA", en: "Titanic — survival estimator & AI assistant" },
    summary: {
      fr: "Modèle de classification servi par une API, accompagné d'un chatbot qui explique ses prédictions.",
      en: "A classification model served through an API, with a chatbot that explains its predictions.",
    },
    context: {
      fr: "Prédire la survie d'un passager à partir de son profil, et rendre la prédiction compréhensible pour un non-spécialiste.",
      en: "Predict a passenger's survival from their profile, and make the prediction understandable to non-specialists.",
    },
    steps: [
      { fr: "Feature engineering : taille de la famille, isolement, tarif par personne, log du tarif, titre, pont.", en: "Feature engineering: family size, travelling alone, fare per person, log fare, title, deck." },
      { fr: "Pipeline scikit-learn et régression logistique optimisée par GridSearchCV.", en: "scikit-learn pipeline and logistic regression tuned with GridSearchCV." },
      { fr: "API FastAPI avec une route /predict.", en: "FastAPI API with a /predict route." },
      { fr: "Chatbot (LLM via OpenRouter) qui interroge le dataset et explique une prédiction réelle du modèle.", en: "Chatbot (LLM via OpenRouter) that queries the dataset and explains a real model prediction." },
    ],
    results: [
      { fr: "84,36 % d'accuracy en validation", en: "84.36% validation accuracy" },
      { fr: "Interface web d'estimation et de discussion", en: "Web interface for estimation and chat" },
    ],
    stack: ["scikit-learn", "FastAPI", "Pandas", "OpenRouter"],
    fig: { fr: "Fonction logistique σ(wᵀx + b) et passagers classés au seuil de 0,5 (illustration).", en: "Logistic function σ(wᵀx + b) and passengers classified at the 0.5 threshold (illustration)." },
  },
  {
    id: "mall", year: "2026", cat: "ml", viz: "kmeans",
    images: [asset("projects/mall.jpg")],
    repo: "https://github.com/deborah-gbane/mall-customers-segmentation",
    title: { fr: "Segmentation clients — K-Means", en: "Customer segmentation — K-Means" },
    summary: {
      fr: "Regrouper 200 clients en profils homogènes pour orienter des actions marketing ciblées.",
      en: "Grouping 200 customers into homogeneous profiles to guide targeted marketing.",
    },
    context: {
      fr: "Un centre commercial veut mieux connaître sa clientèle à partir de deux indicateurs : le revenu annuel et le score de dépense.",
      en: "A shopping mall wants to understand its customers from two indicators: annual income and spending score.",
    },
    steps: [
      { fr: "Exploration : qualité des données (aucune valeur manquante, aucun doublon), distributions.", en: "Exploration: data quality (no missing values, no duplicates), distributions." },
      { fr: "Standardisation des deux variables avec StandardScaler.", en: "Standardising both variables with StandardScaler." },
      { fr: "Choix de K par la méthode du coude (K de 1 à 10) : K = 5.", en: "Choosing K with the elbow method (K from 1 to 10): K = 5." },
      { fr: "K-Means (n_init = 10), puis profilage de chaque groupe.", en: "K-Means (n_init = 10), then profiling each group." },
      { fr: "Interface web qui reproduit le modèle en JavaScript, sans Python.", en: "A web interface that reproduces the model in JavaScript, without Python." },
    ],
    results: [
      { fr: "5 profils : standard (81), premium (39), impulsif (22), prudent (35), économe (23)", en: "5 profiles: standard (81), premium (39), impulsive (22), cautious (35), thrifty (23)" },
      { fr: "Clientèle prudente : revenu élevé mais dépense faible, un potentiel inexploité", en: "Cautious segment: high income but low spending, an untapped potential" },
    ],
    stack: ["scikit-learn", "K-Means", "StandardScaler", "JavaScript"],
    fig: { fr: "Itérations de l'algorithme de Lloyd sur des données simulées (voir aussi le laboratoire).", en: "Lloyd's algorithm iterations on simulated data (see also the lab)." },
  },
  {
    id: "etudiants", year: "2026", cat: "ml", viz: "boundary",
    images: [asset("projects/etudiants.jpg")],
    repo: "https://github.com/deborah-gbane/prediction-reussite-etudiants",
    title: { fr: "Prédiction de la réussite étudiante", en: "Student success prediction" },
    summary: {
      fr: "Identifier les facteurs de réussite et prédire la performance d'un étudiant, dans une application Streamlit.",
      en: "Identifying success factors and predicting a student's performance, in a Streamlit app.",
    },
    context: {
      fr: "Repérer tôt les étudiants en difficulté permet d'agir avant l'échec. Le projet analyse les facteurs associés à la réussite.",
      en: "Spotting struggling students early makes it possible to act before failure. The project analyses the factors linked to success.",
    },
    steps: [
      { fr: "Exploration et nettoyage des données, analyse des variables, préparation de la cible.", en: "Data exploration and cleaning, feature analysis, target preparation." },
      { fr: "Séparation entraînement / test et standardisation.", en: "Train / test split and standardisation." },
      { fr: "Comparaison de plusieurs modèles, choix d'une régression logistique.", en: "Comparing several models, choosing a logistic regression." },
      { fr: "Sauvegarde du modèle et du scaler, puis application Streamlit.", en: "Saving the model and scaler, then a Streamlit app." },
    ],
    results: [
      { fr: "Application de prédiction interactive", en: "Interactive prediction app" },
    ],
    stack: ["scikit-learn", { fr: "Régression logistique", en: "Logistic regression" }, "Streamlit", "Pandas"],
    fig: { fr: "Frontière de décision d'un classifieur linéaire sur deux variables (illustration).", en: "Decision boundary of a linear classifier on two features (illustration)." },
  },
  {
    id: "expert-ds", year: "2026", cat: "nlp", viz: "tokens",
    images: [asset("projects/expert-ds.jpg")],
    demo: "https://expert-data-science.onrender.com/",
    repo: "https://github.com/deborah-gbane/expert-data-science",
    title: { fr: "Expert Data Science — assistant conversationnel", en: "Expert Data Science — conversational assistant" },
    summary: {
      fr: "Un assistant spécialisé qui répond aux questions de data science, de Python et de SQL.",
      en: "A specialised assistant answering data science, Python and SQL questions.",
    },
    context: {
      fr: "Comprendre comment intégrer proprement un modèle de langage dans une application : API, sécurité des clés, gestion des erreurs.",
      en: "Understanding how to properly integrate a language model into an application: API, key security, error handling.",
    },
    steps: [
      { fr: "Backend FastAPI avec une route POST /chat.", en: "FastAPI backend with a POST /chat route." },
      { fr: "Appel d'un modèle de langage via OpenRouter, avec un rôle spécialisé en data science.", en: "Calling a language model through OpenRouter with a data-science-specialised role." },
      { fr: "Clés API isolées dans un fichier .env, gestion des erreurs côté serveur et client.", en: "API keys isolated in a .env file, error handling on server and client." },
      { fr: "Interface de chat avec indicateur de frappe.", en: "Chat interface with a typing indicator." },
    ],
    results: [
      { fr: "API REST et interface de chat fonctionnelles", en: "Working REST API and chat interface" },
    ],
    stack: ["FastAPI", "Python", "LLM", "OpenRouter"],
    fig: { fr: "Distribution softmax du prochain token pendant la génération (illustration).", en: "Softmax distribution over the next token during generation (illustration)." },
  },
  {
    id: "cancervision", year: "2026", cat: "vision", viz: "cloud",
    images: [asset("projects/cancervision.jpg")],
    demo: "https://deborah-gbane.github.io/CancerVision-3D/",
    repo: "https://github.com/deborah-gbane/CancerVision-3D",
    title: { fr: "CancerVision 3D", en: "CancerVision 3D" },
    summary: {
      fr: "Plateforme 3D éducative de sensibilisation au cancer du sein, pilotable par les gestes de la main.",
      en: "An educational 3D platform for breast cancer awareness, controllable with hand gestures.",
    },
    context: {
      fr: "Rendre compréhensibles l'anatomie, la maladie et le dépistage grâce à une expérience visuelle et interactive.",
      en: "Making anatomy, the disease and screening understandable through a visual, interactive experience.",
    },
    steps: [
      { fr: "Scène 3D temps réel combinant trois modes : cinématique, anatomique et vue éclatée.", en: "Real-time 3D scene combining three modes: cinematic, anatomical and exploded view." },
      { fr: "Contenus : formation du cancer, types, stades 0 à IV, signes d'alerte, prévention, parcours de soins.", en: "Content: cancer formation, types, stages 0 to IV, warning signs, prevention, care pathway." },
      { fr: "Contrôle gestuel par vision avec MediaPipe Hand Landmarker (filtre One Euro, repli souris).", en: "Gesture control through computer vision with MediaPipe Hand Landmarker (One Euro filter, mouse fallback)." },
      { fr: "Quiz, visite guidée, mode hors ligne et audit d'accessibilité.", en: "Quizzes, guided tour, offline mode and accessibility audit." },
    ],
    results: [
      { fr: "Audit d'accessibilité axe-core : 0 violation", en: "axe-core accessibility audit: 0 violations" },
      { fr: "Fonctionne entièrement sans backend", en: "Runs entirely without a backend" },
    ],
    stack: ["TypeScript", "Three.js", "MediaPipe", "Vite"],
    fig: { fr: "Nuage de points 3D en rotation (illustration).", en: "Rotating 3D point cloud (illustration)." },
  },
  {
    id: "agribara", year: "2026", cat: "ml", viz: "graph",
    title: { fr: "Agribara — logistique agricole", en: "Agribara — agricultural logistics" },
    summary: {
      fr: "Aide à la décision pour la logistique agricole en Côte d'Ivoire.",
      en: "Decision support for agricultural logistics in Côte d'Ivoire.",
    },
    context: {
      fr: "Acheminer les productions agricoles vers les marchés au meilleur coût est un enjeu majeur en Côte d'Ivoire. Le projet vise à aider à choisir les flux entre zones de production et marchés.",
      en: "Moving agricultural produce to markets at the lowest cost is a major challenge in Côte d'Ivoire. The project helps choose flows between production areas and markets.",
    },
    steps: [
      { fr: "Modélisation du réseau entre zones de production et marchés.", en: "Modelling the network between production areas and markets." },
      { fr: "Analyse des données pour appuyer les décisions logistiques.", en: "Data analysis to support logistics decisions." },
    ],
    results: [
      { fr: "Projet en cours — étude de cas détaillée à venir", en: "Ongoing project — detailed case study coming soon" },
    ],
    stack: ["Python", { fr: "Analyse de données", en: "Data analysis" }, { fr: "Aide à la décision", en: "Decision support" }],
    fig: { fr: "Graphe de villes et recherche d'un plus court chemin (illustration).", en: "City graph and shortest-path search (illustration)." },
  },
];

export const categories = [
  { id: "all", label: { fr: "Tous", en: "All" } },
  { id: "nlp", label: { fr: "NLP & IA générative", en: "NLP & generative AI" } },
  { id: "ml", label: { fr: "Machine learning", en: "Machine learning" } },
  { id: "vision", label: { fr: "Vision", en: "Vision" } },
  { id: "web", label: { fr: "Applications web", en: "Web apps" } },
];

/* ---------- Parcours ---------- */
export const experience = [
  {
    period: { fr: "août 2026 — aujourd'hui", en: "Aug 2026 — present" },
    type: { fr: "Stage", en: "Internship" },
    title: { fr: "Stagiaire Data & Intelligence Artificielle", en: "Data & Artificial Intelligence Intern" },
    org: "Orange Côte d'Ivoire",
    location: "Abidjan",
    desc: {
      fr: "Je participe à la conception et à l'expérimentation de solutions fondées sur les données, de la préparation des jeux de données aux services d'IA exposés par API.",
      en: "I take part in designing and experimenting with data-driven solutions, from preparing datasets to AI services exposed through APIs.",
    },
    points: [
      { label: { fr: "Préparation des données", en: "Data preparation" }, fr: "collecte, nettoyage, transformation et structuration des jeux de données en vue de leur exploitation.", en: "collecting, cleaning, transforming and structuring datasets so they can be used." },
      { label: { fr: "Analyse exploratoire", en: "Exploratory analysis" }, fr: "exploration des données, identification de tendances et extraction d'informations utiles à la compréhension des problématiques.", en: "exploring data, identifying trends and extracting insights that help understand the problems at hand." },
      { label: { fr: "Machine Learning", en: "Machine Learning" }, fr: "expérimentation et application de modèles d'apprentissage automatique sur des cas d'usage concrets.", en: "experimenting with and applying machine learning models to concrete use cases." },
      { label: { fr: "Intelligence artificielle générative", en: "Generative artificial intelligence" }, fr: "exploration et mise en œuvre de solutions basées sur les modèles de langage (LLM), notamment pour des applications conversationnelles et multilingues.", en: "exploring and implementing solutions based on large language models (LLMs), especially for conversational and multilingual applications." },
      { label: { fr: "Développement d'API", en: "API development" }, fr: "participation à la création de services avec FastAPI pour faciliter l'intégration et l'exploitation des solutions d'IA.", en: "helping build FastAPI services that make AI solutions easier to integrate and use." },
    ],
    skillGroups: [
      { name: "Data Science", items: ["Python", "Pandas", "NumPy", { fr: "Analyse exploratoire (EDA)", en: "Exploratory data analysis (EDA)" }, { fr: "Préparation des données", en: "Data preparation" }] },
      { name: { fr: "Intelligence artificielle", en: "Artificial intelligence" }, items: ["Machine Learning", { fr: "IA générative", en: "Generative AI" }, "LLM", "NLP", { fr: "Modèles multilingues", en: "Multilingual models" }] },
      { name: { fr: "Développement", en: "Development" }, items: ["FastAPI", { fr: "Conception d'API REST", en: "REST API design" }, { fr: "Intégration d'API", en: "API integration" }] },
    ],
    featured: true,
  },
];

export const trainings = [
  {
    period: { fr: "janv. — mars 2025", en: "Jan — Mar 2025" },
    duration: { fr: "3 mois", en: "3 months" },
    title: { fr: "Développeuse Fullstack à orientation entrepreneuriale", en: "Full-stack Developer, entrepreneurship track" },
    org: "DigiFemmes Academy",
    desc: {
      fr: "Programme intensif de formation au développement web fullstack, pensé pour transformer une idée en produit numérique et porter un projet de bout en bout.",
      en: "An intensive full-stack web development programme designed to turn an idea into a digital product and carry a project end to end.",
    },
    points: [
      { fr: "Développement web côté client et côté serveur", en: "Client-side and server-side web development" },
      { fr: "Conception et réalisation d'un projet numérique complet", en: "Designing and building a complete digital project" },
      { fr: "Approche entrepreneuriale : de l'idée au produit", en: "Entrepreneurial approach: from idea to product" },
    ],
    distinction: { fr: "Sélectionnée parmi 30 candidates · mention très bien", en: "Selected among 30 candidates · highest honours" },
  },
  {
    period: { fr: "mai — juil. 2025", en: "May — Jul 2025" },
    duration: { fr: "3 mois", en: "3 months" },
    title: { fr: "Compétences numériques et digitales", en: "Digital skills programme" },
    org: "MTN Skills Academy · DigiFemmes Côte d'Ivoire",
    desc: {
      fr: "Programme de renforcement des compétences numériques, mené avec la MTN Skills Academy et DigiFemmes Côte d'Ivoire.",
      en: "A digital skills programme run with MTN Skills Academy and DigiFemmes Côte d'Ivoire.",
    },
    points: [
      { fr: "Outils et usages du numérique en contexte professionnel", en: "Digital tools and practices in a professional context" },
      { fr: "Culture digitale et nouvelles technologies", en: "Digital culture and emerging technologies" },
    ],
    distinction: null,
  },
];

export const education = [
  {
    period: "2025 — 2026",
    title: { fr: "Licence professionnelle en Génie Logiciel, option Data Science", en: "Professional BSc in Software Engineering, Data Science track" },
    org: "Institut CERCO, Abidjan",
    points: [
      { fr: "Moyenne 16,67/20 — mention très bien", en: "Average 16.67/20 — highest honours" },
      { fr: "Projet de fin d'études noté 17/20", en: "Final-year project graded 17/20" },
      { fr: "Mémoire : automatisation de la gestion des interventions de maintenance informatique", en: "Thesis: automating IT maintenance request management" },
    ],
  },
  {
    period: "2022 — 2024",
    title: { fr: "BTS Informatique, Développeur d'applications", en: "Higher National Diploma (BTS) in Computing, Application Development" },
    org: "Groupe LOKO, Abidjan",
    points: [
      { fr: "2ᵉ sur 42 en deuxième année, 3ᵉ sur 45 en première année", en: "Ranked 2nd of 42 in second year, 3rd of 45 in first year" },
      { fr: "1ʳᵉ de la promotion en recherche opérationnelle (16/20) et en statistiques (14,5/20)", en: "Top of the class in operations research (16/20) and statistics (14.5/20)" },
      { fr: "Mémoire : automatisation de la gestion du patrimoine du Laboratoire National de Santé Publique", en: "Thesis: automating asset management for the National Public Health Laboratory" },
    ],
  },
  {
    period: "2022",
    title: { fr: "Baccalauréat série C (mathématiques et sciences physiques)", en: "Baccalauréat, série C (mathematics and physics)" },
    org: "Lycée Moderne 1 de Grand-Bassam",
    points: [],
  },
];

export const certifications = [
  { name: "Ask Questions to Make Data-Driven Decisions", org: "Google · Coursera", date: { fr: "mai 2026", en: "May 2026" } },
  { name: "Foundations: Data, Data, Everywhere", org: "Google · Coursera", date: { fr: "mars 2026", en: "Mar 2026" } },
  { name: "Intermediate Python", org: "DataCamp", date: { fr: "oct. 2025", en: "Oct 2025" } },
  { name: "Data Literacy", org: "University of Copenhagen, Sorbonne Université · Coursera", date: { fr: "mai 2025", en: "May 2025" } },
  { name: { fr: "Anglais — niveau C1", en: "English — C1 level" }, org: "EF SET", date: "" },
];

// Compétences reliées aux projets où elles ont été utilisées (identifiants de `projects`).
export const skills = [
  {
    id: "data", icon: "db",
    group: { fr: "Langages & données", en: "Languages & data" },
    desc: { fr: "Collecter, nettoyer, structurer et interroger les données.", en: "Collecting, cleaning, structuring and querying data." },
    items: [
      { name: "Python", p: ["baoule-dioula", "mediai", "cogniface", "titanic", "mall", "etudiants", "expert-ds", "agribara"] },
      { name: "Pandas", p: ["baoule-dioula", "titanic", "mall", "etudiants"] },
      { name: "SQL", p: ["cogniface", "negoce"] },
      { name: "PostgreSQL", p: ["cogniface", "negoce"] },
      { name: "NumPy", p: [] },
      { name: { fr: "Nettoyage de données", en: "Data cleaning" }, p: ["baoule-dioula", "etudiants", "mall"] },
    ],
  },
  {
    id: "ml", icon: "ml",
    group: { fr: "Machine learning", en: "Machine learning" },
    desc: { fr: "Construire, optimiser et évaluer des modèles prédictifs.", en: "Building, tuning and evaluating predictive models." },
    items: [
      { name: "scikit-learn", p: ["titanic", "mall", "etudiants"] },
      { name: { fr: "Régression logistique", en: "Logistic regression" }, p: ["titanic", "etudiants"] },
      { name: { fr: "Clustering (K-Means)", en: "Clustering (K-Means)" }, p: ["mall"] },
      { name: "Feature engineering", p: ["titanic"] },
      { name: "GridSearchCV", p: ["titanic"] },
      { name: { fr: "Comparaison de modèles", en: "Model comparison" }, p: ["etudiants"] },
    ],
  },
  {
    id: "nlp", icon: "nlp",
    group: { fr: "NLP & IA générative", en: "NLP & generative AI" },
    desc: { fr: "Faire comprendre et générer du langage, y compris en langues locales.", en: "Understanding and generating language, including local languages." },
    items: [
      { name: "LLM", p: ["mediai", "expert-ds", "titanic"] },
      { name: "Chatbots", p: ["mediai", "expert-ds", "titanic", "baoule-dioula"] },
      { name: "NLLB-200", p: ["baoule-dioula", "mediai"] },
      { name: "OpenRouter", p: ["titanic", "expert-ds"] },
      { name: "Gemini", p: ["mediai"] },
      { name: { fr: "Annotation de corpus", en: "Corpus annotation" }, p: ["baoule-dioula"] },
    ],
  },
  {
    id: "vision", icon: "eye",
    group: { fr: "Vision par ordinateur", en: "Computer vision" },
    desc: { fr: "Reconnaître des visages et interpréter des gestes en temps réel.", en: "Recognising faces and interpreting gestures in real time." },
    items: [
      { name: "InsightFace", p: ["cogniface"] },
      { name: "FAISS", p: ["cogniface"] },
      { name: "MediaPipe", p: ["cancervision"] },
      { name: "Three.js", p: ["cancervision"] },
    ],
  },
  {
    id: "deploy", icon: "api",
    group: { fr: "Déploiement & web", en: "Deployment & web" },
    desc: { fr: "Rendre les modèles utilisables : API, applications et mise en ligne.", en: "Making models usable: APIs, apps and deployment." },
    items: [
      { name: "FastAPI", p: ["mediai", "cogniface", "titanic", "expert-ds"] },
      { name: "API REST", p: ["mediai", "cogniface", "titanic", "expert-ds"] },
      { name: "Streamlit", p: ["etudiants"] },
      { name: "JavaScript / TypeScript", p: ["mall", "cancervision", "negoce", "on-joue-ici"] },
      { name: "Vercel", p: ["assurconnect"] },
      { name: "Git", p: ["titanic", "mall", "etudiants", "expert-ds", "cancervision"] },
    ],
  },
  {
    id: "analysis", icon: "chart",
    group: { fr: "Analyse & méthodes", en: "Analysis & methods" },
    desc: { fr: "Explorer, visualiser et raisonner à partir des données.", en: "Exploring, visualising and reasoning from data." },
    items: [
      { name: { fr: "Analyse exploratoire", en: "Exploratory analysis" }, p: ["titanic", "mall", "etudiants"] },
      { name: "Visualisation", p: ["mall", "etudiants"] },
      { name: { fr: "Statistiques", en: "Statistics" }, p: [] },
      { name: { fr: "Recherche opérationnelle", en: "Operations research" }, p: ["agribara"] },
    ],
  },
];

/* ---------- Explication de chaque outil (affichée au clic dans la section Compétences) ----------
   Clé = nom de l'outil (en anglais quand il est traduit). kind = ce que c'est, what = à quoi ça sert. */
const T = (kfr, ken, fr, en) => ({ kind: { fr: kfr, en: ken }, what: { fr, en } });
export const toolInfo = {
  "python": T("Langage de programmation", "Programming language", "Le langage le plus utilisé en data science : on l'écrit pour charger des données, les analyser et entraîner des modèles.", "The most widely used language in data science: used to load data, analyse it and train models."),
  "pandas": T("Bibliothèque Python", "Python library", "Manipule des tableaux de données (comme Excel, mais en code) : filtrer, regrouper, nettoyer, calculer.", "Handles data tables (like Excel, but in code): filter, group, clean, compute."),
  "sql": T("Langage de requêtes", "Query language", "Le langage pour interroger une base de données, par exemple : « donne-moi tous les clients d'Abidjan inscrits en 2025 ».", "The language for querying a database, e.g. “give me every customer in Abidjan who signed up in 2025”."),
  "postgresql": T("Base de données", "Database", "Un système de base de données relationnelle, gratuit et robuste : les données sont rangées en tables et interrogées en SQL.", "A free, robust relational database: data is stored in tables and queried with SQL."),
  "numpy": T("Bibliothèque Python", "Python library", "Calcul numérique rapide sur des tableaux de nombres ; c'est la base de presque toutes les bibliothèques de data science.", "Fast numerical computing on arrays of numbers; the foundation of almost every data science library."),
  "data cleaning": T("Méthode", "Method", "Corriger les valeurs manquantes, les doublons et les erreurs avant toute analyse : des données sales donnent des résultats faux.", "Fixing missing values, duplicates and errors before any analysis: dirty data gives wrong results."),
  "scikit-learn": T("Bibliothèque de machine learning", "Machine learning library", "La boîte à outils Python du machine learning classique : préparer les données, entraîner, évaluer et comparer des modèles.", "Python's toolbox for classic machine learning: prepare data, train, evaluate and compare models."),
  "logistic regression": T("Modèle de machine learning", "Machine learning model", "Un modèle qui estime une probabilité entre 0 et 1 pour une question oui/non, par exemple « cet étudiant va-t-il réussir ? ».", "A model that estimates a probability between 0 and 1 for a yes/no question, e.g. “will this student pass?”."),
  "clustering (k-means)": T("Algorithme non supervisé", "Unsupervised algorithm", "Regroupe automatiquement des éléments qui se ressemblent (par exemple des clients) en K groupes, sans étiquettes au départ.", "Automatically groups similar items (e.g. customers) into K clusters, with no labels to start from."),
  "feature engineering": T("Méthode", "Method", "Créer de nouvelles variables utiles à partir des données brutes (par exemple un âge à partir d'une date de naissance) pour aider le modèle.", "Creating useful new variables from raw data (e.g. an age from a birth date) to help the model."),
  "gridsearchcv": T("Outil de scikit-learn", "scikit-learn tool", "Essaie automatiquement plusieurs réglages d'un modèle et garde le meilleur, en le validant sur plusieurs découpages des données.", "Automatically tries several model settings and keeps the best one, validated on several splits of the data."),
  "model comparison": T("Méthode", "Method", "Entraîner plusieurs modèles sur les mêmes données et les comparer avec les mêmes mesures pour choisir le plus fiable.", "Training several models on the same data and comparing them with the same metrics to pick the most reliable."),
  "llm": T("Grand modèle de langage", "Large language model", "Une IA entraînée sur d'énormes quantités de texte, capable de comprendre une question et de rédiger une réponse (comme ChatGPT ou Gemini).", "An AI trained on huge amounts of text that can understand a question and write an answer (like ChatGPT or Gemini)."),
  "chatbots": T("Application", "Application", "Un assistant avec lequel on discute par écrit, branché sur un modèle de langage et sur les données du projet.", "An assistant you chat with in writing, connected to a language model and to the project's data."),
  "nllb-200": T("Modèle de traduction", "Translation model", "Un modèle de Meta qui traduit entre 200 langues, dont des langues africaines peu présentes sur Internet.", "A Meta model that translates between 200 languages, including African languages rarely found online."),
  "openrouter": T("Passerelle d'accès aux IA", "AI gateway", "Donne accès à de nombreux modèles de langage par une seule API, ce qui permet d'en changer facilement.", "Gives access to many language models through a single API, so they are easy to switch."),
  "gemini": T("Modèle de langage", "Language model", "Le modèle d'IA générative de Google, qui produit des réponses en langage naturel.", "Google's generative AI model, which produces answers in natural language."),
  "corpus annotation": T("Méthode", "Method", "Étiqueter des textes à la main (traductions, catégories…) pour créer les données qui servent à entraîner ou évaluer un modèle.", "Labelling texts by hand (translations, categories…) to create the data used to train or evaluate a model."),
  "insightface": T("Bibliothèque de vision", "Vision library", "Détecte les visages et les transforme en vecteurs de nombres que l'on peut comparer entre eux.", "Detects faces and turns them into number vectors that can be compared with each other."),
  "faiss": T("Bibliothèque de recherche", "Search library", "Créée par Meta, elle retrouve très vite les vecteurs les plus proches parmi des milliers, par exemple le visage le plus ressemblant.", "Built by Meta, it very quickly finds the closest vectors among thousands, e.g. the most similar face."),
  "mediapipe": T("Bibliothèque de vision", "Vision library", "Des outils de Google qui repèrent en temps réel les mains, le visage ou le corps à partir d'une simple webcam.", "Google tools that track hands, face or body in real time from a simple webcam."),
  "three.js": T("Bibliothèque JavaScript 3D", "JavaScript 3D library", "Permet d'afficher et d'animer des scènes en 3D directement dans le navigateur.", "Displays and animates 3D scenes directly in the browser."),
  "fastapi": T("Framework Python", "Python framework", "Sert à créer une API : le modèle devient accessible par une adresse web que d'autres applications peuvent appeler.", "Used to build an API: the model becomes reachable at a web address other applications can call."),
  "api rest": T("Concept", "Concept", "Une façon standard de faire communiquer deux programmes par le web : on envoie une requête, on reçoit une réponse.", "A standard way for two programs to talk over the web: you send a request, you get a response."),
  "streamlit": T("Framework Python", "Python framework", "Transforme un script Python en application web interactive en quelques lignes, idéal pour présenter un modèle.", "Turns a Python script into an interactive web app in a few lines, ideal for showcasing a model."),
  "javascript / typescript": T("Langages de programmation", "Programming languages", "Les langages du web, qui font fonctionner les pages dans le navigateur. TypeScript ajoute des types pour éviter des erreurs.", "The languages of the web, which run pages in the browser. TypeScript adds types to prevent errors."),
  "vercel": T("Plateforme d'hébergement", "Hosting platform", "Met une application web en ligne automatiquement à chaque mise à jour du code.", "Puts a web app online automatically every time the code is updated."),
  "git": T("Outil de gestion de versions", "Version control", "Garde l'historique de toutes les modifications du code, pour revenir en arrière ou travailler à plusieurs.", "Keeps the history of every code change, to roll back or work as a team."),
  "exploratory analysis": T("Méthode", "Method", "La première étape d'un projet : explorer les données avec des statistiques et des graphiques pour les comprendre avant de modéliser.", "The first step of a project: exploring data with statistics and charts to understand it before modelling."),
  "visualisation": T("Méthode", "Method", "Transformer des chiffres en graphiques clairs pour repérer des tendances et les expliquer.", "Turning numbers into clear charts to spot trends and explain them."),
  "statistics": T("Discipline", "Discipline", "Les outils mathématiques pour résumer des données (moyenne, dispersion) et vérifier si un résultat n'est pas dû au hasard.", "The mathematical tools to summarise data (mean, spread) and check that a result is not due to chance."),
  "operations research": T("Discipline", "Discipline", "Les mathématiques de la meilleure décision : trouver le chemin le plus court, le meilleur planning, la meilleure répartition.", "The mathematics of the best decision: finding the shortest path, the best schedule, the best allocation."),
};
export const toolKey = (name) => (typeof name === "string" ? name : name.en).toLowerCase();

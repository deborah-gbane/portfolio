"""Serveur local du jeu : comme `python3 -m http.server`, mais sans cache,
pour que le navigateur prenne toujours la dernière version des fichiers.

    python3 serveur.py            → http://localhost:8765 (cet ordinateur seulement)
    python3 serveur.py --reseau   → https://<ip>:8765 pour jouer à distance sur le même Wi-Fi
                                    (HTTPS sinon le navigateur bloque la webcam de l'autre ordinateur)

/salle   : chaque joueur envoie son état (salon ou course) et reçoit celui des autres joueurs de la même salle,
           l'heure du départ commun et l'heure du serveur (pour que le compte à rebours soit le même partout).
/adresse : l'adresse à mettre dans le lien d'invitation.
/classement : GET = meilleurs scores, POST = ajoute un score (rangé dans ../.classement.json, hors du dossier servi).

    python3 serveur.py --hebergement   → API seule pour un hébergeur (Render, Fly.io…) : écoute sur 0.0.0.0:$PORT,
                                          sans HTTPS (l'hébergeur le fournit), ouverte au jeu publié sur GitHub Pages."""
import functools, http.server, json, os, socket, ssl, subprocess, sys, threading, time

salles, verrou = {}, threading.Lock()
CATEGORIES, NIVEAUX = {'A', 'B', 'C', 'D'}, {'debutant', 'intermediaire', 'confirme', 'expert', 'creneau'}


def score_valide(e):
    """Garde seulement un score plausible (le serveur ne fait pas confiance au navigateur)."""
    try:
        nom = str(e['nom']).strip()[:20] or 'Pilote'
        cat, niveau = str(e['cat']), str(e.get('niveau', ''))
        points, temps = int(e['points']), float(e['temps'])
    except (KeyError, TypeError, ValueError):
        return None
    if cat not in CATEGORIES or niveau not in NIVEAUX or not 0 <= points <= 12 or not 0 < temps < 3600:
        return None
    return {'nom': nom, 'cat': cat, 'niveau': niveau, 'points': points, 'temps': round(temps, 2),
            'date': time.strftime('%d/%m/%Y')}


class SansCache(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        self.send_header('Access-Control-Allow-Origin', '*')  # le jeu publié ailleurs (GitHub Pages) appelle ce serveur
        self.send_header('Access-Control-Allow-Headers', 'Content-Type')
        super().end_headers()

    def log_message(self, *a):
        if not self.path.startswith('/salle'):
            super().log_message(*a)

    def repondre(self, donnees):
        corps = json.dumps(donnees).encode()
        self.send_response(200)
        self.send_header('Content-Type', 'application/json')
        self.send_header('Content-Length', str(len(corps)))
        self.end_headers()
        self.wfile.write(corps)

    def do_OPTIONS(self):  # pré-vérification CORS
        self.send_response(204)
        self.end_headers()

    def do_GET(self):
        if self.path == '/adresse':
            return self.repondre({'reseau': reseau or hebergement, 'url': adresse})
        if self.path == '/classement':
            with verrou:
                return self.repondre(classement)
        if hebergement:  # API seule : on ne sert pas les fichiers
            return self.send_error(404)
        super().do_GET()

    def do_POST(self):
        if self.path not in ('/salle', '/classement'):
            return self.send_error(404)
        n = int(self.headers.get('Content-Length') or 0)
        if not 0 < n <= 2048:  # un état de joueur fait ~200 octets
            return self.send_error(413)
        if self.path == '/classement':
            try:
                score = score_valide(json.loads(self.rfile.read(n)))
            except ValueError:
                score = None
            if not score:
                return self.send_error(400)
            with verrou:
                classement.append(score)
                classement.sort(key=lambda e: (-e['points'], e['temps']))
                del classement[200:]
                with open(fichier_classement + '.tmp', 'w') as f:
                    json.dump(classement, f)
                os.replace(fichier_classement + '.tmp', fichier_classement)  # écriture atomique : pas de fichier à moitié écrit
            return self.repondre({'ok': True})
        try:
            etat = json.loads(self.rfile.read(n))
            salle, ident = str(etat['salle'])[:30], str(etat['id'])[:30]
        except (ValueError, KeyError, TypeError):
            return self.send_error(400)
        maintenant = time.time()
        with verrou:
            s = salles.setdefault(salle, {'joueurs': {}, 'depart': None})
            s['joueurs'][ident] = (maintenant, etat)
            for k in [k for k, (t, _) in s['joueurs'].items() if maintenant - t > 5]:  # joueur parti
                del s['joueurs'][k]
            # « Lancer la course » : départ dans 4 s pour tout le monde (une seule fois par course)
            if etat.get('lancer') and (s['depart'] is None or maintenant > s['depart'] + 10):
                s['depart'] = maintenant + 4
            autres = [e for k, (t, e) in s['joueurs'].items() if k != ident]
            depart = s['depart']
            if len(salles) > 200:  # salles vides oubliées
                for k in [k for k, v in salles.items() if not v['joueurs']]:
                    del salles[k]
        self.repondre({'joueurs': autres, 'depart': depart, 'maintenant': maintenant})


def ip_locale():
    with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as s:
        s.connect(('10.255.255.255', 1))  # aucun paquet envoyé : sert juste à connaître l'IP du Wi-Fi
        return s.getsockname()[0]


reseau, hebergement = '--reseau' in sys.argv, '--hebergement' in sys.argv
adresse = os.environ.get('ADRESSE_JEU', '')  # hébergement : adresse publique du jeu, pour le lien d'invitation
args = [a for a in sys.argv[1:] if not a.startswith('--')]
port = int(args[0]) if args else int(os.environ.get('PORT', 8765))
ici = os.path.dirname(os.path.abspath(__file__))
fichier_classement = os.environ.get('FICHIER_CLASSEMENT') or os.path.join(os.path.dirname(ici), '.classement.json')
try:
    with open(fichier_classement) as f:
        classement = [e for e in (score_valide(x) for x in json.load(f)) if e]
except (OSError, ValueError):
    classement = []
serveur = http.server.ThreadingHTTPServer(('0.0.0.0' if reseau or hebergement else '127.0.0.1', port), functools.partial(SansCache, directory=ici))
if hebergement:
    print(f'API du jeu (salles + classement) sur le port {port}', flush=True)
elif reseau:
    # Certificat auto-signé rangé HORS du dossier servi (la clé privée ne doit pas être téléchargeable).
    dossier = os.path.join(os.path.dirname(ici), '.certificat')
    cert, cle = os.path.join(dossier, 'cert.pem'), os.path.join(dossier, 'cle.pem')
    if not os.path.exists(cert):
        os.makedirs(dossier, exist_ok=True)
        subprocess.run(['openssl', 'req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-days', '825', '-keyout', cle,
                        '-out', cert, '-subj', '/CN=mains-au-volant'], check=True, capture_output=True)
    contexte = ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER)
    contexte.load_cert_chain(cert, cle)
    serveur.socket = contexte.wrap_socket(serveur.socket, server_side=True)
    adresse = f'https://{ip_locale()}:{port}'
    print(f'Jeu en réseau : {adresse}  (sur cet ordinateur : https://localhost:{port})', flush=True)
    print('Le navigateur dira « connexion non privée » : Avancé → Continuer (certificat du jeu).', flush=True)
else:
    print(f'Jeu : http://localhost:{port}', flush=True)
serveur.serve_forever()

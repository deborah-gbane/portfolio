// Dans un autre onglet, le navigateur ralentit les minuteries de la page, mais pas celles d'un worker.
setInterval(() => postMessage(0), 100)

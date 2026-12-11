# Dav Rush : jeu-concours Davidson SI Nord

Nicolas ou Aurore quitte les bureaux de Dav, traverse les rues de Lille
et court jusqu'au stade Pierre-Mauroy. Connexion Discord et classement : le 1er remporte les places. Aucune dépendance à installer.

## Points
| Objet | Points |
|---|---|
| Papillon rose (logo Davidson), partout sur le parcours | 100 |
| Licorne rose, rare (une toutes les 22 à 35 s) : donne aussi le **triple saut pendant 10 s** | 500 |
| Lettre D (bureaux), A (Lille), V (stade) : une par lieu, au-dessus d'un grand trou, double saut parfait obligatoire | 1 000 |
| Les trois lettres dans la même partie : « DAV complet » + animation | +3 |
| Distance | 1 pt tous les 10 px |

Le serveur recalcule le score à partir des objets ramassés (il ignore le score envoyé par le navigateur)
et refuse les parties incohérentes. Si tu changes le barème, modifie-le **à deux endroits** :
`GAME_CONFIG.points` dans `public/game.js` et `CONFIG.points` dans `server.js`.

## Personnaliser
- `public/theme.js` : nom du concours, lot, couleurs (charte Davidson SI Nord, mêmes valeurs que DrawVidson).
- `public/art.js` : tous les visuels en SVG (personnages, papillon, licorne, lettres, obstacles, décors).
  Les apparences de Nicolas et Aurore sont dans `LOOKS` (dessinées d'après leurs photos, avec leur accord).
- `public/game.js` → `GAME_CONFIG` : vitesse, vies, points, fréquence des licornes, durée du bonus triple saut (`unicornBonusSeconds`),
  hauteur des lettres (`letterHeight` : plus c'est haut, plus c'est dur), obstacles de chaque lieu.
- Remplacer un dessin par une image : `GAME_CONFIG.images`, avec la clé du visuel dans `art.js`.

## Connexion Discord
En ouvrant le site, on est envoyé directement sur Discord pour se connecter, puis ramené sur le jeu
(comme davinterne). Les joueurs se connectent avec leur compte Discord (OAuth2, même principe que davinterne) :
pas de formulaire, pas d'e-mail, le score est enregistré automatiquement à la fin de chaque partie
et seul le meilleur score de chaque compte compte. **Pas de liste blanche** : tout compte Discord peut jouer.
Pour limiter aux membres du serveur Discord de l'entreprise, renseigner `DISCORD_GUILD_ID` (optionnel).

Le classement public n'affiche que le nom Discord et l'avatar. La page `/admin.html` est réservée aux comptes listés dans `ADMIN_DISCORD_IDS` : elle affiche le gagnant
actuel (1er du classement, ex aequo départagés par l'ancienneté du record) et l'identifiant Discord (@pseudo)
de chaque joueur pour le contacter.

### Créer l'application Discord
1. https://discord.com/developers/applications → *New Application* (ex. « Dav Rush »).
2. *OAuth2* → copier le **Client ID** et générer le **Client Secret**.
3. *OAuth2 → Redirects* : ajouter `https://dav-rush.davidson-si-nord.fr/auth/discord/callback`
   (+ `https://uat.dav-rush.davidson-si-nord.fr/auth/discord/callback` et
   `http://localhost:3000/auth/discord/callback` pour les tests).

## Lancer en local
```
DEV_LOGIN=true node server.js
```
- Jeu : http://localhost:3000 (bouton « Connexion de test » sans Discord, désactivé en production)
- Admin : http://localhost:3000/admin.html (avec `ADMIN_DISCORD_IDS=dev-testeur` pour le joueur de test « Testeur »)
- Avec le vrai Discord : renseigner `DISCORD_CLIENT_ID`, `DISCORD_CLIENT_SECRET` (voir `.env.example`).

| Variable | Rôle |
|---|---|
| `DISCORD_CLIENT_ID`, `DISCORD_CLIENT_SECRET` | application Discord (secrets) |
| `DISCORD_CALLBACK_URL` | `https://<host>/auth/discord/callback` |
| `DISCORD_GUILD_ID` | optionnel : réserver le jeu aux membres de ce serveur Discord |
| `ADMIN_DISCORD_IDS` | IDs Discord ayant accès à `/admin.html`, séparés par des virgules |
| `JWT_SECRET` | clé de signature des sessions (secret, obligatoire en production) |
| `JWT_EXPIRES_MINUTES` | durée de session (720 par défaut) |
| `COOKIE_SECURE` | `true` derrière HTTPS |
| `ENDS_AT` | fin du concours, ex. `2027-01-31T23:59:59+01:00` |
| `DATA_DIR` | dossier du fichier `db.json` (`/data` dans Kubernetes) |
| `PORT` | port HTTP (3000) |

## Structure
- `server.js` : serveur, connexion Discord, API (parties, scores, classement). Données dans `data/db.json`.
- `public/theme.js` : nom, lot, couleurs.
- `public/art.js` : visuels SVG.
- `public/game.js` : le jeu (3 lieux : bureaux de Dav, rues de Lille, stade Pierre-Mauroy).
- `public/assets/` : logo papillon et police Figtree (licence libre OFL).
- `public/assets/brand/` : logo Dav Rush (`logo-dav-rush*.svg`, versions empilée/horizontale, fond sombre/clair),
  icône carrée `icone-dav-rush.svg` et PNG (`icone-dav-rush.png` 512×512 pour l'application Discord). Régénérer avec `node tools/logo.js`.
- `public/theme-apply.js` : applique le thème aux pages.
- `public/app.js` : écrans (accueil, partie, fin, classement), connexion et appels à l'API.
- `public/index.html`, `style.css` : mise en page et charte (couleurs dans `:root`).
- `public/admin.html` : gagnant actuel et classement complet avec identifiants Discord.
- `public/login.html` : page de connexion (erreur Discord, après déconnexion, ou en local).
- `Dockerfile`, `deployment/` (chart Helm), `.github/workflows/` : déploiement Kubernetes.

## API
| Méthode | Route | Rôle |
|---|---|---|
| GET | `/auth/discord` | redirige vers Discord |
| GET | `/auth/discord/callback` | retour Discord, ouvre la session (cookie httpOnly) |
| GET | `/auth/logout` | déconnexion |
| GET | `/api/me` | joueur connecté (nom, avatar, record, rang, admin) |
| POST | `/api/games` | démarre une partie (connecté), renvoie `{id}` |
| POST | `/api/games/:id/finish` | `{distance, papillons, licornes, letters}` : calcule et enregistre le score |
| GET | `/api/leaderboard?page=1` | classement public (meilleur score par compte) |
| GET | `/api/admin/participants` | admin : classement complet avec identifiants Discord |
| GET | `/healthz` | sonde Kubernetes |

## Anti-triche
Le serveur chronomètre chaque partie et vérifie que la distance, le nombre de papillons, de licornes
et les lettres sont possibles pour la durée réelle jouée. Chaque partie est liée au compte Discord
qui l'a lancée. Un joueur motivé peut encore tricher en appelant l'API à la main, mais pas en
gonflant simplement son score.

## Déploiement Kubernetes
Repris de davinterne (même cluster Scaleway, Traefik + Gateway API, cert-manager, registre Scaleway).
Une seule image et un seul pod ; les scores sont dans `/data/db.json` sur un volume persistant
(1 Gi, conservé même après `helm uninstall`).

### CI (GitHub Actions)
- push sur `main` → image `dav-rush:latest` ; push sur `develop` → `dav-rush-develop:latest`.
- *Restart prod deployment* / *Restart uat deployment* (lancement manuel) : redémarre le pod pour prendre la nouvelle image.
- Secrets GitHub du repo à créer (mêmes noms que davinterne) : `SCALEWAY_CONTAINER_REGISTRY_ENDPOINT`,
  `SCALEWAY_REGISTRY_PASSWORD`, `SCALEWAY_KUBERNETES_KUBECONFIG_PROD`, `SCALEWAY_KUBERNETES_KUBECONFIG_UAT`.
- Vérifier que `app.image.repo` dans `deployment/values*.yaml` correspond au registre de `SCALEWAY_CONTAINER_REGISTRY_ENDPOINT`.

### Première installation (depuis `deployment/`)
```bash
export KUBECONFIG=/chemin/vers/le/kubeconfig
export NS=dav-rush-uat            # ou dav-rush pour la prod
kubectl create namespace $NS
kubectl apply -f secrets/access.yaml -n $NS
kubectl -n $NS edit secret access   # jwt_secret, discord_client_id, discord_client_secret (base64)
# secret d'accès au registre (comme pour davinterne)
kubectl -n $NS create secret docker-registry registry-secret \
  --docker-server=rg.fr-par.scw.cloud --docker-username=nologin --docker-password=<clé Scaleway>

# UAT
helm upgrade --install dav-rush-uat-release . -f values-uat.yaml -n dav-rush-uat
# Prod
helm upgrade --install dav-rush-release . -n dav-rush
```
Avant : remplir `admin_discord_ids` et `ends_at` dans `values*.yaml`, et faire pointer le DNS
(`dav-rush.davidson-si-nord.fr`, `uat.dav-rush.davidson-si-nord.fr`) vers le LoadBalancer Traefik
(`kubectl -n traefik get svc traefik`).

Vérifier : `kubectl -n $NS get pods,gateway,httproute,certificate` puis `curl -I https://<host>/healthz`.

### Sauvegarde du classement
```bash
kubectl -n dav-rush cp $(kubectl -n dav-rush get pod -l app=dav-rush -o name | cut -d/ -f2):/data/db.json ./db-backup.json
```

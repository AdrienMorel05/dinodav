# Dav Rush : jeu-concours Davidson SI Nord

Nicolas ou Aurore quitte les bureaux de Dav, traverse les rues de Lille
et court jusqu'au stade Pierre-Mauroy : une course de 80 s (bureaux 25 s, Lille 25 s, stade 30 s)
jusqu'à la ligne d'arrivée, avec une barre de progression en haut de l'écran. Connexion Discord et classement : le 1er remporte les places. Aucune dépendance à installer.

## Points
| Objet | Points |
|---|---|
| Papillon rose (logo Davidson), partout sur le parcours | 100 |
| Licorne rose, rare (une toutes les 22 à 35 s) : donne aussi un bonus de 5 s, **triple saut** pour Nicolas, **invincibilité** pour Aurore (les trous restent mortels) | 500 |
| Lettre D (bureaux), A (Lille), V (stade) : une par lieu, au-dessus d'un grand trou, double saut parfait obligatoire | 1 000 |
| Les trois lettres dans la même partie : « DAV complet » + animation | +3 |
| Distance (s'arrête à la ligne d'arrivée : 5 004 pts pour une course complète) | 1 pt tous les 10 px |

Le serveur recalcule le score à partir des objets ramassés (il ignore le score envoyé par le navigateur)
et refuse les parties incohérentes. Si tu changes le barème, modifie-le **à deux endroits** :
`GAME_CONFIG.points` dans `public/game.js` et `CONFIG.points` dans `server.js`.

## Personnaliser
- `public/theme.js` : nom du concours, lot, couleurs (charte Davidson SI Nord, mêmes valeurs que DrawVidson).
- `public/art.js` : tous les visuels en SVG (papillon, licorne, lettres, obstacles, décors, couleurs des personnages).
- `public/profil.js` : Nicolas et Aurore de profil (foulée en 4 images, sprint, saut), dessinés avec les couleurs de `art.js`.
  Les apparences de Nicolas et Aurore sont dans `LOOKS` (dessinées d'après leurs photos, avec leur accord).
- `public/game.js` → `GAME_CONFIG` : vitesse, vies, points, fréquence des licornes, durée et type du bonus licorne par personnage (`unicornBonusSeconds`, `unicornBonus`),
  hauteur des lettres (`letterHeight` : plus c'est haut, plus c'est dur), obstacles de chaque lieu,
  fond adouci (`backgroundDim`), muret sous le décor proche (`backWall`), hauteur des plateformes surélevées et coup de pouce pour y monter (`raisedPlatformHeight`, `ledgeAssist`), vitesse du décor (`parallax`), netteté (`hd` : le jeu est dessiné 2 fois plus grand),
  durée de chaque décor (`stages[].seconds` : reporter le total dans `raceSeconds` de `server.js`),
  zones de collision (`playerHitbox`, `hitbox`), flou du décor (`backgroundBlur`).
- Remplacer un dessin par une image : `GAME_CONFIG.images`, avec la clé du visuel dans `art.js`.

## Connexion Discord
En ouvrant le site, on est envoyé directement sur Discord pour se connecter, puis ramené sur le jeu
(comme davinterne). Les joueurs se connectent avec leur compte Discord (OAuth2, même principe que davinterne) :
pas de formulaire, pas d'e-mail, le score est enregistré automatiquement à la fin de chaque partie
et seul le meilleur score de chaque compte compte. **Pas de liste blanche** : tout compte Discord peut jouer.
Pour limiter aux membres du serveur Discord de l'entreprise, renseigner `DISCORD_GUILD_ID` (optionnel).

Le classement n'affiche que le nom et la photo Discord de chaque joueur, avec son meilleur score. La page `/admin.html`,
réservée aux comptes listés dans `ADMIN_DISCORD_IDS`, affiche le gagnant actuel (1er du classement, ex aequo départagés
par l'ancienneté du record) et le classement complet.

### Créer l'application Discord
1. https://discord.com/developers/applications → *New Application* (ex. « Dav Rush »).
2. *OAuth2* → copier le **Client ID** et générer le **Client Secret**.
3. *OAuth2 → Redirects* : ajouter `https://dav-rush.davidson-si-nord.fr/auth/discord/callback`
   (+ `http://localhost:3000/auth/discord/callback` pour les tests en local).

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
| `ENDS_AT` | fin du concours (par défaut `2026-12-22T14:00:00+01:00`) : plus de nouvelle partie après, décompte sur l'accueil |
| `DATA_DIR` | dossier du fichier `db.json` (`/data` dans Kubernetes) |
| `PORT` | port HTTP (3000) |

## Structure
- `server.js` : serveur, connexion Discord, API (parties, scores, classement). Données dans `data/db.json`.
- `public/theme.js` : nom, lot, couleurs.
- `public/art.js` : visuels SVG ; `public/profil.js` : personnages de profil.
- `public/game.js` : le jeu (3 lieux : bureaux de Dav, rues de Lille, stade Pierre-Mauroy).
- `public/assets/` : logo papillon et police Figtree (licence libre OFL).
- `public/assets/brand/` : logo Dav Rush (`logo-dav-rush*.svg`, versions empilée/horizontale, fond sombre/clair),
  icône carrée `icone-dav-rush.svg` et PNG (`icone-dav-rush.png` 512×512 pour l'application Discord). Régénérer avec `node tools/logo.js`.
- `public/theme-apply.js` : applique le thème aux pages.
- `public/app.js` : écrans (accueil, partie, fin, classement), connexion et appels à l'API.
- `public/index.html`, `style.css` : mise en page et charte (couleurs dans `:root`).
- `public/admin.html` : gagnant actuel et classement complet.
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
| GET | `/api/admin/participants` | admin : classement complet |
| GET | `/healthz` | sonde Kubernetes |

## Anti-triche
Le serveur chronomètre chaque partie et vérifie que la distance, le nombre de papillons, de licornes
et les lettres sont possibles pour la durée réelle jouée. Chaque partie est liée au compte Discord
qui l'a lancée. Un joueur motivé peut encore tricher en appelant l'API à la main, mais pas en
gonflant simplement son score.

## Déploiement Kubernetes
Une seule cible : la **prod** (`https://dav-rush.davidson-si-nord.fr`), pas d'UAT.
Elle tourne sur le **même cluster Scaleway que davinterne-uat** (Traefik + Gateway API, cert-manager,
registre Scaleway), dans le namespace `dav-rush`. Une seule image et un seul pod ; les scores sont dans
`/data/db.json` sur un volume persistant (1 Gi, conservé même après `helm uninstall`).

- **Déployer** : GitHub → *Actions* → **Deploy prod (main)** → *Run workflow*. Le bouton construit l'image
  depuis `main`, applique le chart Helm et redémarre le pod.
- Push sur `main` → la CI vérifie et pousse `dav-rush:latest`, sans déployer.

Installation, secrets (Kubernetes et GitHub), DNS et sauvegarde : voir [`deployment/README.md`](deployment/README.md).

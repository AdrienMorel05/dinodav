# Le Rush du Match : jeu-concours interne

Un salarié quitte le bureau, traverse la ville et court jusqu'au stade en ramassant des billets.
Classement + tirage au sort. Aucune dépendance à installer.

## Personnaliser en 30 secondes : `public/theme.js`
- `company`, `contestName`, `prize`, `endText` : textes affichés sur le site, le règlement et l'admin.
- `colors.primary` / `colors.secondary` / `colors.dark` : couleurs du site **et** du jeu
  (chemise et cravate du joueur, billets, panneaux et supporters du stade).
- `stageBanners` : messages affichés à chaque changement de décor.

Gameplay (vitesse, vies, points, distance de chaque décor) : `GAME_CONFIG` en haut de `public/game.js`.
Pour remplacer un dessin par une vraie image : `GAME_CONFIG.images` (liste des clés en tête de `game.js`).

## Lancer
```
node server.js
```
- Jeu : http://localhost:3000
- Admin (tirage au sort) : http://localhost:3000/admin.html

Variables d'environnement : `PORT`, `ADMIN_KEY` (clé admin, **à changer**, défaut `change-moi`),
`ENDS_AT` (date de fin du concours, ex. `2027-01-31T23:59:59`).

## Structure
- `server.js` : serveur + API (parties, scores, classement, tirage). Données dans `data/db.json`.
- `public/theme.js` : nom, lot, couleurs.
- `public/game.js` : le jeu (3 décors : bureau, ville, stade).
- `public/theme-apply.js` : applique le thème aux pages.
- `public/app.js` : écrans (accueil, partie, fin, classement) et appels à l'API.
- `public/index.html`, `style.css` : mise en page et charte (couleurs dans `:root`).
- `public/admin.html` : liste des participants et tirage au sort.
- `public/reglement.html` : trame de règlement à compléter.

## API
| Méthode | Route | Rôle |
|---|---|---|
| POST | `/api/games` | démarre une partie, renvoie `{id}` |
| POST | `/api/games/:id/finish` | `{score}` : fin de partie, renvoie le rang estimé |
| POST | `/api/games/:id/register` | `{pseudo, email}` : enregistre le score |
| GET | `/api/leaderboard?page=1` | classement (meilleur score par e-mail) |
| GET | `/api/admin/participants?key=…` | liste complète |
| POST | `/api/admin/tirage?key=…` | `{winners, minScore, top}` : tirage, historisé |

## Anti-triche
Le serveur chronomètre chaque partie et refuse un score supérieur à `maxPointsPerSecond`
× la durée réelle. C'est une protection simple : un joueur motivé peut encore tricher en
appelant l'API à la main. Pour un enjeu interne, c'est généralement suffisant.

## Mise en ligne
Toute machine avec Node 18+ (VM interne, Render, Railway…). Mettre un HTTPS devant et
changer `ADMIN_KEY`. Le stockage JSON tient sans souci quelques milliers de joueurs ;
au-delà, passer à SQLite/Postgres.

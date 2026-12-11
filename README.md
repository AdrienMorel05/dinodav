# Le Rush du Match : jeu-concours Davidson SI Nord

Nicolas (le directeur) ou Aurore (la RH) quitte les bureaux de Dav, traverse les rues de Lille
et court jusqu'au stade Pierre-Mauroy. Classement + tirage au sort. Aucune dépendance à installer.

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
- `public/art.js` : visuels SVG.
- `public/game.js` : le jeu (3 lieux : bureaux de Dav, rues de Lille, stade Pierre-Mauroy).
- `public/assets/` : logo papillon et police Figtree (licence libre OFL).
- `public/theme-apply.js` : applique le thème aux pages.
- `public/app.js` : écrans (accueil, partie, fin, classement) et appels à l'API.
- `public/index.html`, `style.css` : mise en page et charte (couleurs dans `:root`).
- `public/admin.html` : liste des participants et tirage au sort.
- `public/reglement.html` : trame de règlement à compléter.

## API
| Méthode | Route | Rôle |
|---|---|---|
| POST | `/api/games` | démarre une partie, renvoie `{id}` |
| POST | `/api/games/:id/finish` | `{distance, papillons, licornes, letters}` : fin de partie, renvoie le score calculé et le rang |
| POST | `/api/games/:id/register` | `{pseudo, email}` : enregistre le score |
| GET | `/api/leaderboard?page=1` | classement (meilleur score par e-mail) |
| GET | `/api/admin/participants?key=…` | liste complète |
| POST | `/api/admin/tirage?key=…` | `{winners, minScore, top}` : tirage, historisé |

## Anti-triche
Le serveur chronomètre chaque partie et vérifie que la distance, le nombre de papillons, de licornes
et les lettres sont possibles pour la durée réelle jouée. Un joueur motivé peut encore tricher en
appelant l'API à la main, mais pas en gonflant simplement son score.

## Mise en ligne
Toute machine avec Node 18+ (VM interne, Render, Railway…). Mettre un HTTPS devant et
changer `ADMIN_KEY`. Le stockage JSON tient sans souci quelques milliers de joueurs ;
au-delà, passer à SQLite/Postgres.

# Déploiement de Dav Rush

Chart Helm unique (une image, un pod, un volume pour `db.json`), exposé via Traefik (Gateway API),
sur le modèle de davinterne. **Un seul environnement : la prod**, pas d'UAT.

| | |
|---|---|
| Cluster | cluster UAT Scaleway, le même que `davinterne-uat`, `davmom-uat`, `udemy-bot-uat` |
| Namespace / release Helm | `dav-rush` / `dav-rush-release` (`values.yaml`, sans `-f`) |
| Adresse | https://dav-rush.davidson-si-nord.fr |
| LoadBalancer Traefik | `51.15.224.118` (`51-15-224-118.lb.fr-par.scw.cloud`) |
| Image | `rg.fr-par.scw.cloud/dav-rush/dav-rush:latest` |

## Déployer

GitHub → onglet **Actions** → **Deploy prod (main)** → **Run workflow**.
Le workflow construit l'image depuis `main`, applique le chart Helm, redémarre le pod et attend qu'il soit prêt.

En ligne de commande :

```bash
gh workflow run deploy-prod.yml -R davidsonsinord/Dav-Rush --ref main
gh run watch -R davidsonsinord/Dav-Rush
```

Le bouton applique aussi `values.yaml` : un changement de valeur (admins, date de fin…) se déploie
en le poussant sur `main` puis en relançant le bouton.

## Première installation (une seule fois)

Le cluster a déjà Traefik (GatewayClass `traefik`, Gateway partagée `traefik/traefik-gateway`),
les CRDs Gateway API et cert-manager (`ClusterIssuer` `letsencrypt-production-gateway`).

### 1. Registre Scaleway

Créer le namespace de registre `dav-rush` (région `fr-par`) dans la console Scaleway
(*Container Registry* → *Create namespace*) ou avec le CLI :

```bash
scw registry namespace create name=dav-rush region=fr-par
```

Le créer dans le même projet Scaleway que les autres registres (`davinterne`, `udemy-bot`…) :
la clé du secret d'organisation `SCALEWAY_REGISTRY_PASSWORD` doit pouvoir y écrire.

### 2. Secrets GitHub

Rien à créer : le repo hérite des secrets d'organisation `SCALEWAY_REGISTRY_PASSWORD` et
`SCALEWAY_KUBERNETES_KUBECONFIG` (kubeconfig du cluster UAT, celui qu'utilisent udemyBot et mcp-discord).
L'adresse du registre est écrite dans les workflows (`IMAGE`). Pour vérifier :

```bash
gh api repos/davidsonsinord/Dav-Rush/actions/organization-secrets --jq '.secrets[].name' \
  | grep -E 'SCALEWAY_REGISTRY_PASSWORD|SCALEWAY_KUBERNETES_KUBECONFIG$'
```

### 3. Application Discord

https://discord.com/developers/applications → *New Application* « Dav Rush » → *OAuth2* :
noter le **Client ID**, générer le **Client Secret**, et ajouter dans *Redirects* :
`https://dav-rush.davidson-si-nord.fr/auth/discord/callback`.

### 4. Namespace et secrets Kubernetes

```bash
# Se placer sur le cluster UAT Scaleway (vérifier : davinterne-uat doit exister)
kubectl config use-context <contexte du cluster UAT>
kubectl get namespace davinterne-uat

kubectl create namespace dav-rush

# Secret « access » (clés attendues : voir secrets/access.yaml)
printf 'Discord Client ID : ';     read -r  DISCORD_CLIENT_ID
printf 'Discord Client Secret : '; read -rs DISCORD_CLIENT_SECRET; echo
kubectl -n dav-rush create secret generic access \
  --from-literal=jwt_secret="$(openssl rand -base64 48)" \
  --from-literal=discord_client_id="$DISCORD_CLIENT_ID" \
  --from-literal=discord_client_secret="$DISCORD_CLIENT_SECRET"
unset DISCORD_CLIENT_ID DISCORD_CLIENT_SECRET
```

Si le namespace de registre `dav-rush` est **privé**, ajouter le secret de pull
(inutile s'il est public, comme ceux de davinterne, udemy-bot et mcp-discord sur ce cluster) :

```bash
printf 'Clé secrète Scaleway (lecture du registre) : '; read -rs SCW_SECRET_KEY; echo
kubectl -n dav-rush create secret docker-registry registry-secret \
  --docker-server=rg.fr-par.scw.cloud --docker-username=nologin --docker-password="$SCW_SECRET_KEY"
unset SCW_SECRET_KEY
```

### 5. DNS

Créer l'enregistrement **A** `dav-rush.davidson-si-nord.fr` → `51.15.224.118`
(même cible que `uat.davinterne.davidson-si-nord.fr`). Vérifier :

```bash
kubectl -n traefik get svc traefik      # EXTERNAL-IP du LoadBalancer
dig +short dav-rush.davidson-si-nord.fr  # doit renvoyer 51.15.224.118
```

### 6. Valeurs

Renseigner `admin_discord_ids` et `ends_at` dans `values.yaml`, puis pousser sur `main`.

### 7. Premier déploiement

Lancer le bouton **Deploy prod (main)** (voir plus haut). Ou à la main, depuis `deployment/`,
une fois l'image poussée (push sur `main` ou bouton) :

```bash
helm upgrade --install dav-rush-release . -n dav-rush
kubectl -n dav-rush rollout status deployment dav-rush
```

## Vérifier

```bash
kubectl -n dav-rush get pods,pvc
kubectl -n dav-rush get gateway,httproute,certificate
curl -I https://dav-rush.davidson-si-nord.fr/healthz
```

Tout doit être `Running`/`Bound`/`Programmed=True`/`READY=True`. L'émission du premier certificat
(Let's Encrypt) prend 1 à 2 minutes après que le DNS répond.

## Changer un secret

```bash
kubectl -n dav-rush edit secret access   # valeurs en base64
kubectl -n dav-rush rollout restart deployment dav-rush
```

## CI (GitHub Actions)

- `main.yml` : à chaque push sur `main`, vérification de syntaxe puis build et push de `dav-rush:latest` (sans déployer).
- `deploy-prod.yml` (bouton) : build et push depuis `main`, `helm upgrade --install`, redémarrage, attente du pod.

## Sauvegarde du classement

Le volume est conservé même après `helm uninstall` (`helm.sh/resource-policy: keep`). Copie locale :

```bash
kubectl -n dav-rush cp $(kubectl -n dav-rush get pod -l app=dav-rush -o name | cut -d/ -f2):/data/db.json ./db-backup.json
```

## Remettre le classement à zéro

Le plus simple : changer la saison dans `server.js` (`CONFIG.season`, ou la variable d'environnement `SEASON`),
pousser, puis redéployer. Au démarrage, le serveur voit que la saison a changé : il copie l'ancien
classement dans `/data/db-archive-<ancienne saison>-<date>.json` et repart de zéro.
Un simple redéploiement, sans changer la saison, garde le classement.

À la main, avec kubectl (sauvegarde d'abord, commande ci-dessus) :

```bash
POD=$(kubectl -n dav-rush get pod -l app=dav-rush -o name | cut -d/ -f2)
kubectl -n dav-rush exec "$POD" -- sh -c 'echo "{}" > /data/db.json'
kubectl -n dav-rush rollout restart deployment dav-rush
```

# LE SAS — NAVALSEC ACCESS CONTROL

Site CTF animé en WebGL / three.js : une porte étanche de sous-marin en pixel art,
scellée par N verrous hydrauliques. Chaque flag saisi dans le terminal CRT lève un
verrou ; le dernier déclenche la séquence d'ouverture complète (klaxon, gyrophares,
volant, travelling dans la salle de contrôle).

Le site est **100 % statique** : pas de backend, pas de base de données, pas d'appel
réseau à l'exécution. Un dossier `dist/` déposé sur n'importe quel hébergeur suffit.

---

## Sommaire

1. [Démarrage rapide](#1-démarrage-rapide)
2. [Configuration — `src/config.js`](#2-configuration--srcconfigjs)
3. [Personnalisation visuelle](#3-personnalisation-visuelle)
4. [Mise en production](#4-mise-en-production)
5. [Sécurité et anti-triche](#5-sécurité-et-anti-triche)
6. [Exploitation pendant l'événement](#6-exploitation-pendant-lévénement)
7. [Dépannage](#7-dépannage)

---

## 1. Démarrage rapide

**Prérequis** : Node.js 20 ou plus récent (testé sur Node 24), npm.

```bash
npm install        # une seule fois
npm run dev        # développement    → http://localhost:5173
npm run build      # build production → dossier dist/
npm run preview    # sert dist/ en local → http://localhost:4173
```

> `npm run dev` recharge la page à chaque sauvegarde : c'est le mode à utiliser
> pendant que vous réglez les flags et les textes.

---

## 2. Configuration — `src/config.js`

**Tout ce qui concerne le contenu du jeu se règle dans ce seul fichier.** Vous ne
devriez pas avoir à toucher au reste du code pour un événement standard.

```js
export const CONFIG = {
  terminalTitle: 'NAVALSEC v2.1 — ACCESS CONTROL',
  hudTitle:      'NAVALSEC',
  hudSubtitle:   ' // SAS N°7',
  flags:   [ /* … */ ],
  boot:    [ /* … */ ],
  victory: { title: '…', message: '…' },
  denials: [ /* … */ ],
};
```

### 2.1 Les flags (le cœur du sujet)

```js
flags: [
  { id: 'lock-1', label: 'SONAR', hash: '9844292158450120…' },
  …
]
```

| Champ   | Rôle |
|---------|------|
| `id`    | Identifiant interne, **unique et stable**. Sert à mémoriser la progression du joueur. |
| `label` | Nom du verrou affiché dans le terminal (« Verrou SONAR levé. »). Libre, accents autorisés. ⚠️ **Public** : ne le dérivez pas du flag (§5). |
| `hash`  | **Hash SHA-256 du flag**, en minuscules. Le flag lui-même n'apparaît jamais dans le code. |

**Procédure pour changer un flag :**

```bash
npm run hash -- "FLAG{VOTRE_NOUVEAU_FLAG}"
```

La commande affiche le hash correspondant ; copiez-le dans le champ `hash`.
Vous pouvez en passer plusieurs d'un coup :

```bash
npm run hash -- "FLAG{ALPHA}" "FLAG{BRAVO}" "FLAG{CHARLIE}"
```

Points de vigilance :

- La saisie du joueur est comparée **après `trim()`** (espaces avant/après ignorés),
  mais elle reste **sensible à la casse** et aux accents. `flag{alpha}` ≠ `FLAG{ALPHA}`.
  Communiquez les flags aux participants exactement tels qu'ils ont été hashés.
- **L'ordre de saisie est libre** : un joueur peut entrer le 4ᵉ flag en premier.
  Chaque flag ouvre le verrou qui lui est associé.
- Ressaisir un flag déjà validé affiche un simple rappel, sans rejouer l'animation.

### 2.2 Changer le nombre de verrous

Ajoutez ou retirez simplement des entrées dans `flags` : **la porte s'adapte
automatiquement**. Les verrous sont répartis régulièrement autour du battant et la
barre de progression du terminal suit (`[███░░] 3/5`).

Vérifié jusqu'à **8 verrous**, qui se répartissent sans chevauchement — notez
simplement qu'au-delà de 6, deux boîtiers descendent près du terminal en bas
d'écran. Au-delà de ~10, la porte devient visuellement chargée : préférez alors
plusieurs sas successifs.

⚠️ **Si vous changez le nombre de flags, pensez aux textes qui le mentionnent.**
Utilisez le jeton `{N}` dans les lignes de `boot` : il est remplacé au chargement
par le nombre de verrous configurés.

```js
boot: [
  '{N} VERROUS ENGAGÉS — SAS SCELLÉ.',   // affichera « 5 VERROUS… », « 8 VERROUS… »
],
```

Le compteur du terminal (`3/5`) et les messages d'unlock (« 2 verrous restants »)
sont déjà calculés automatiquement. Seuls `victory.message` et les lignes de `boot`
que vous écrivez en dur sont à votre charge.

### 2.3 Les textes

| Clé | Effet |
|-----|-------|
| `terminalTitle` | Bandeau en haut du terminal. |
| `hudTitle` / `hudSubtitle` | Titre en haut à gauche de l'écran (le sous-titre est affiché en plus petit et plus sombre). |
| `boot` | Tableau de lignes affichées au chargement, avec effet machine à écrire. Une entrée = une ligne. Le jeton `{N}` y est remplacé par le nombre de verrous (§2.2). |
| `victory.title` | Grand titre de l'écran final (« ACCÈS AUTORISÉ »). |
| `victory.message` | Corps du message final. Les retours à la ligne `\n` sont respectés — c'est ici que vous placez le mot de passe, l'URL suivante ou les félicitations. |
| `denials` | Répliques affichées quand un flag est faux. Elles sont jouées **dans l'ordre**, la dernière se répétant ensuite : mettez les plus sobres en premier et les plus taquines à la fin. |

> Le fichier étant du JavaScript, pensez à échapper les apostrophes dans les chaînes
> entre quotes simples : `'l\'hydraulique'`.

---

## 3. Personnalisation visuelle

Optionnel, mais tout est accessible sans toucher à la logique.

| Élément | Fichier | Détail |
|---------|---------|--------|
| Couleurs de l'interface (vert phosphore, ambre, rouge) | `src/style.css` | Variables CSS dans `:root` — `--green`, `--amber`, `--red`… |
| Couleurs de la scène 3D (acier, coque, rouille, bandes hazard) | `src/art/textures.js` | Objet `PAL` en haut du fichier. |
| Marquage de la porte (« SAS 07 ») | `src/art/textures.js` | Fonction `doorTexture()`. |
| Panneau « ZONE SÉCURISÉE » | `src/art/textures.js` | Fonction `warningSignTexture()`. |
| Affiche « LOOSE LIPS SINK SHIPS » | `src/art/textures.js` | Fonction `posterTexture()`. |
| Durées des animations | `src/main.js` | Fonction `finale()` et `unlockSequence()`. |
| Curseur réticule + ping sonar | `src/ui/cursor.js` et `src/style.css` | Taille, vitesse de rotation (`@keyframes cursor-spin`, 20 s/tour) et portée du ping (`@keyframes cursor-ping`). |

**À propos du curseur.** Le curseur système est remplacé par un réticule de
périscope vert phosphore qui tourne lentement, passe à l'ambre au survol de tout
élément cliquable, et émet un double ping sonar au clic. Il ne s'active que sur
pointeur fin (souris ou trackpad) : sur tactile, rien n'est injecté. Sous
`prefers-reduced-motion`, la rotation est désactivée et le ping se réduit à un
simple fondu.

Tout le pixel art est **dessiné en Canvas2D au chargement** : il n'y a aucune image
à remplacer, seulement du code à ajuster. Les textures comportant du texte sont
dessinées à environ 64 pixels par mètre de scène — si vous agrandissez un panneau,
agrandissez son canvas dans la même proportion, sinon le texte devient illisible
après la pixellisation.

---

## 4. Mise en production

### 4.1 Checklist avant mise en ligne

- [ ] **Remplacer les 5 flags de démo** par les vrais (voir §2.1).
- [ ] Mettre à jour `victory.message` (le message de démo contient un mot de passe factice).
- [ ] Adapter `hudSubtitle` / `terminalTitle` au nom de l'événement si besoin.
- [ ] `npm run build`
- [ ] **Vérifier qu'aucun flag n'est en clair dans le bundle** — cherchez vos flags
      complets, en respectant la casse :

  ```bash
  grep -rF "FLAG{VOTRE_FLAG}" dist/     # une ligne par flag → doit ne rien renvoyer
  ```

  Sous PowerShell :

  ```powershell
  $txt = Get-Content dist\assets\*.js -Raw
  "FLAG{VOTRE_FLAG}","FLAG{AUTRE}" | ForEach-Object {
      "{0,-30} -> {1}" -f $_, $(if ($txt.Contains($_)) { "FUITE !" } else { "absent" })
  }
  ```

  > **Deux faux positifs à connaître.** Ne cherchez pas `FLAG{` tel quel : le bundle
  > contient une occurrence légitime, le texte d'aide du terminal
  > (« … au format `FLAG{...}` »). Et ne cherchez pas un mot isolé comme `SONAR` :
  > les **labels** des verrous sont affichés à l'écran, donc présents en clair par
  > conception (voir l'avertissement ci-dessous).

- [ ] **Vérifier que les `label` ne trahissent pas les flags.** Les labels sont du
      texte d'interface : ils sont visibles dans le bundle et dans le terminal.
      Dans la configuration de démo, le label `SONAR` accompagne le flag
      `FLAG{SONAR}` — pratique pour tester, désastreux en production.
      Utilisez des labels décoratifs sans rapport avec le secret :

  ```js
  // ✅ le label décrit le verrou, pas le flag
  { id: 'lock-1', label: 'SONAR', hash: '…' }   // flag réel : FLAG{7f3a91c4e8b2}
  ```
- [ ] `npm run preview` et dérouler une partie complète : les N flags, un flag faux,
      la séquence finale, un rafraîchissement de page, la commande `reset`.
- [ ] Déployer `dist/` **derrière HTTPS** (voir §4.3).

### 4.2 Build

```bash
npm run build
```

Produit un dossier `dist/` d'environ **580 Ko sur disque, soit ~150 Ko transférés**
(gzip), polices comprises.
C'est le seul livrable : il ne dépend d'aucun service externe, d'aucun CDN et
fonctionne hors ligne une fois chargé.

**Hébergement dans un sous-répertoire** (par exemple `https://ctf.exemple.fr/le-sas/`) :
créez un fichier `vite.config.js` à la racine du projet avant de builder —

```js
export default { base: './' };
```

`base: './'` génère des chemins relatifs, qui fonctionnent aussi bien à la racine du
domaine que dans n'importe quel sous-dossier. Sans ce fichier, le build suppose une
mise en ligne à la racine (`/`).

### 4.3 HTTPS : obligatoire

La validation des flags utilise l'API **`crypto.subtle`** du navigateur, qui n'est
disponible que dans un *contexte sécurisé* : **HTTPS**, ou `localhost` pour les tests.

En HTTP simple sur une IP ou un nom de domaine, la saisie des flags échouera
silencieusement (aucun flag ne sera jamais accepté). C'est le piège numéro un de la
mise en production — prévoyez un certificat (Let's Encrypt, certificat interne, ou
un hébergeur qui le fournit d'office).

### 4.4 Prérequis côté poste participant

À valider **avant l'événement** sur un poste représentatif du parc, en particulier
en environnement virtualisé ou verrouillé par GPO :

| Prérequis | Détail |
|-----------|--------|
| **WebGL 2** | Obligatoire (three.js a retiré le support WebGL 1 en r163). Test rapide : <https://get.webgl.org/webgl2/>. Un poste sans accélération matérielle (VDI, machine virtuelle, pilote générique) affichera le terminal mais pas la scène. |
| **Navigateur récent** | Chrome/Edge, Firefox ou Safari des 3 dernières années. Modules ES, `crypto.subtle` et WebAudio sont requis. |
| **HTTPS** | Voir §4.3 — sinon aucun flag ne sera accepté. |
| **`localStorage` autorisé** | Sinon la progression est perdue au rafraîchissement (le jeu reste jouable dans l'onglet courant). |
| **Son** | Facultatif : l'audio est un bonus, coupé par défaut, et n'est jamais nécessaire pour résoudre les énigmes. |

### 4.5 Exemples de déploiement

**Serveur statique quelconque** — copiez le contenu de `dist/` dans la racine web.
Aucune configuration serveur particulière n'est nécessaire : il n'y a qu'une seule
page, donc pas de réécriture d'URL à prévoir.

**nginx**

```nginx
server {
    listen 443 ssl;
    server_name ctf.exemple.fr;

    ssl_certificate     /etc/letsencrypt/live/ctf.exemple.fr/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/ctf.exemple.fr/privkey.pem;

    root /var/www/le-sas;
    index index.html;

    # les fichiers de dist/assets/ portent un hash dans leur nom : cache long
    location /assets/ {
        expires 1y;
        add_header Cache-Control "public, immutable";
    }

    # la page elle-même ne doit pas être mise en cache
    location = /index.html {
        add_header Cache-Control "no-cache";
    }
}
```

**Apache** — déposez `dist/` dans le `DocumentRoot`, activez SSL. Rien d'autre.

**AWS S3 + CloudFront** — `aws s3 sync dist/ s3://mon-bucket/ --delete`, document
racine `index.html`, HTTPS fourni par CloudFront. Pensez à invalider le cache
(`/index.html`) à chaque redéploiement.

**Netlify / Vercel / Cloudflare Pages** — commande de build `npm run build`,
répertoire de publication `dist`. HTTPS automatique.

**GitHub Pages** — nécessite `base: './'` (§4.2) car le site est servi depuis
`/<nom-du-depot>/`. Publiez le contenu de `dist/` sur la branche `gh-pages`.

**Docker / nginx (si vous devez livrer une image)**

```dockerfile
FROM node:20-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM nginx:alpine
COPY --from=build /app/dist /usr/share/nginx/html
```

### 4.6 Recette après déploiement

Sur l'URL de production, vérifiez dans l'ordre :

1. La porte s'affiche et bouge légèrement (houle de caméra).
2. Un flag valide est accepté → verrou vert, vapeur, compteur incrémenté.
3. Un flag invalide → flash rouge et message de refus.
4. **Un rafraîchissement de page conserve la progression.**
5. `reset` dans le terminal remet tout à zéro.
6. Testez depuis un poste représentatif du parc client (voir §7 pour WebGL).

---

## 5. Sécurité et anti-triche

Ce que la conception garantit et ne garantit pas, à annoncer clairement en interne :

- ✅ **Les flags ne sont pas lisibles dans le code livré.** Seuls leurs hashes
  SHA-256 sont présents ; ouvrir les sources ou le bundle ne révèle aucun flag
  complet (vérifié sur le build : §4.1).
- ⚠️ **Les `label` des verrous, eux, sont publics.** Ils s'affichent dans le
  terminal, donc ils figurent en clair dans le bundle. **Ne dérivez jamais un label
  du flag correspondant** : avec la config de démo, lire le label `SONAR` et le
  texte d'aide `FLAG{...}` suffit à deviner `FLAG{SONAR}`. C'est acceptable pour une
  démonstration, jamais pour l'événement réel.
- ⚠️ **La validation est côté client.** Un participant compétent peut extraire les
  hashes et tenter de les casser hors ligne. C'est la contrepartie assumée d'un site
  entièrement statique.
- 🛡️ **Contre-mesure recommandée** : choisissez des flags **longs et aléatoires**
  (`FLAG{7f3a91c4e8b2}` plutôt que `FLAG{SONAR}`). Un hash SHA-256 de chaîne
  aléatoire est hors de portée d'un bruteforce ou d'une table arc-en-ciel ; un mot
  du dictionnaire, non.
- 🔒 **Si l'enjeu le justifie** (classement, lot à gagner), remplacez la fonction
  `checkFlag()` dans `src/state.js` par un appel à votre API de validation. C'est le
  seul point à modifier : elle reçoit la saisie et renvoie l'entrée de flag
  correspondante, ou `null`. Vous pourrez alors journaliser les tentatives et
  limiter le débit côté serveur.

Aucune donnée personnelle n'est collectée ni transmise : la seule persistance est
la progression, stockée localement dans le navigateur du joueur.

---

## 6. Exploitation pendant l'événement

**Progression des joueurs** — elle est conservée dans le `localStorage` du
navigateur, sous la clé `le-sas-progress-v1`. Elle est donc individuelle, locale, et
survit à un rafraîchissement ou à la fermeture de l'onglet. Rien n'est centralisé :
le site ne sait pas qui joue ni combien de personnes ont réussi.

**Remettre un poste à zéro** : commande `reset` dans le terminal (ou vider le
stockage du site depuis les outils développeur).

> ⚠️ **Si vous modifiez les flags alors que des joueurs ont déjà commencé**, ceux
> qui avaient validé un verrou le conservent ouvert (la progression est mémorisée
> par `id`, pas par hash). Pour forcer une remise à zéro générale, changez la
> constante `STORAGE_KEY` dans `src/state.js` (par exemple en `le-sas-progress-v2`)
> et rebuildez.

**Commandes du terminal** disponibles pour les joueurs : `help`, `status`, `sonar`,
`clear`, `reset`. Plusieurs easter eggs sont cachés (`sudo …`, `whoami`, `ls`,
`joshua`, le code Konami ↑↑↓↓←→←→BA, et un canard en plastique quelque part dans le
décor) — de quoi récompenser les curieux sans donner d'avantage sur les flags.

**Son** : coupé par défaut (politique des navigateurs). Le bouton `SND` en haut à
droite l'active. Tout est synthétisé en WebAudio, aucun fichier audio n'est chargé.

**Accessibilité** : le réglage système « réduire les animations »
(`prefers-reduced-motion`) est respecté — houle, scintillement CRT et durées
d'animation sont atténués. Le terminal reste utilisable au clavier seul.

---

## 7. Dépannage

| Symptôme | Cause probable et remède |
|----------|--------------------------|
| **Aucun flag n'est jamais accepté** en production | Site servi en HTTP : `crypto.subtle` est indisponible. Passez en HTTPS (§4.3). |
| **Page blanche, aucune erreur** après déploiement dans un sous-dossier | `base` non configuré : les assets sont cherchés à la racine. Ajoutez `vite.config.js` avec `base: './'` et rebuildez (§4.2). |
| **Écran noir mais le terminal s'affiche** | WebGL 2 indisponible ou bloqué (machine virtuelle sans accélération, GPU désactivé, politique d'entreprise). Vérifiez `chrome://gpu` et `https://get.webgl.org/webgl2/`. Voir le prérequis navigateur ci-dessous. |
| **Animations figées** dans un onglet en arrière-plan | Comportement normal : les navigateurs suspendent `requestAnimationFrame` quand l'onglet n'est pas visible. Tout reprend au retour sur l'onglet. |
| **Texte des panneaux illisible** après modification | La texture a été agrandie sans agrandir son canvas. Respectez l'échelle d'environ 64 px par mètre (§3). |
| **Un joueur reste bloqué avec d'anciens verrous ouverts** | Progression en cache après changement de flags : `reset` dans le terminal, ou bump de `STORAGE_KEY` (§6). |
| **Avertissement « chunk larger than 500 kB » au build** | Normal : c'est three.js. Sans conséquence, le bundle fait 135 Ko une fois gzippé. |

**Note pour les développeurs** : `main.js` expose un point d'entrée de débogage,
`window.__lesasStep(secondes, fps)`, qui fait avancer la simulation image par image.
Il sert à tester les séquences quand l'onglet est en arrière-plan (animations
gelées). Il est sans effet sur le déroulement normal du jeu et peut être retiré si
vous préférez ne rien exposer en production.

---

## Architecture du code

```
le-sas/
├─ index.html                 # page unique : canvas + overlay terminal
├─ scripts/hash.mjs           # générateur de hashes (npm run hash)
└─ src/
   ├─ main.js                 # bootstrap, orchestration des séquences, boucle de rendu
   ├─ config.js               # ← LE fichier à éditer (flags, textes)
   ├─ state.js                # progression, localStorage, validation SHA-256
   ├─ style.css               # terminal CRT, HUD, écran de victoire
   ├─ render/pixelPipeline.js # rendu 480×270 upscalé + shader CRT
   ├─ art/textures.js         # tout le pixel art (Canvas2D procédural)
   ├─ scene/                  # porte, verrous, décor, particules
   ├─ ui/terminal.js          # saisie, log, commandes, easter eggs
   ├─ ui/cursor.js            # curseur réticule + ping sonar au clic
   ├─ audio/sfx.js            # effets sonores WebAudio procéduraux
   └─ utils/tween.js          # moteur d'animation minimal
```

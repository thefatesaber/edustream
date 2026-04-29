# EduStream — Intégration Omnivox : Explication Détaillée

## Vue d'ensemble de l'architecture

EduStream fonctionne avec deux services distincts :

- **`omnivox-service`** — un serveur Node.js/Express autonome (port 3001) qui contrôle le navigateur headless et gère les sessions de scraping
- **Frontend Next.js** — l'application EduStream qui communique avec le service via HTTP

---

## Phase 1 — Démarrage d'une session

Quand l'utilisateur clique sur "Sync" dans EduStream, le frontend envoie :

```
POST /scrape
{ "matricule": "1234567", "password": "..." }
```

Le serveur crée un objet session avec un ID unique (ex. `omni_1711234567_abc123`) et le stocke dans un `Map<string, OmnivoxSession>` en mémoire. La session suit :

- `status` : `starting` → `mfa_pending` → `scraping` → `complete` / `error`
- `message` : texte de progression affiché dans l'interface
- `mfaScreenshot` : PNG en base64 de l'écran actuel du navigateur
- `mfaInput` : endroit où le code MFA de l'utilisateur est déposé quand il est soumis
- `data` : le résultat final du scraping

Le scrape s'exécute **de manière asynchrone en arrière-plan** — la réponse HTTP retourne immédiatement avec seulement le `sessionId`. Le frontend interroge ensuite `GET /status/:id` chaque seconde pour suivre la progression.

Les sessions de plus de 15 minutes sont automatiquement nettoyées.

---

## Phase 2 — Vérification de la réutilisation des cookies

Avant de lancer un navigateur, le scraper lit `~/.edustream-omnivox-cookies.json`. S'il existe :

1. Lance Chromium avec `locale: fr-CA`, `timezone: America/Toronto`, viewport `1100×780`
2. Injecte les cookies sauvegardés dans le contexte du navigateur
3. Navigue vers `https://cstj.omnivox.ca/intr/`
4. Vérifie si l'URL résultante contient encore `/intr/` **sans** `Login`, `Account` ou `mfa`

Si ce test réussit → saute directement à la Phase 4 (scraping). Sinon → passe à la connexion.

---

## Phase 3 — Connexion

### 3a. Navigation vers le portail

Charge `https://cstj.omnivox.ca/intr/` et attend `networkidle` (aucune requête réseau en attente).

### 3b. Sélection du rôle étudiant

Clique sur `[data-type-utilisateur="Etudiant"]`. Tentative uniquement avec un timeout de 4 secondes — si déjà sélectionné ou absent, l'erreur est ignorée silencieusement.

### 3c. Remplissage des identifiants

- Matricule → `#Identifiant` ou `[name="NoDA"]` ou `[name="Identifiant"]`
- Mot de passe → `#Password` ou `[name="PasswordEtu"]` ou `[name="Password"]`
- Soumission → `button[type="submit"]` ou `.recaptcha-trigger`

### 3d. Boucle MFA

Après soumission, Omnivox envoie un code SMS. Le scraper entre dans une boucle de polling (intervalles de 800ms, maximum 10 minutes) :

- À chaque itération, il capture une capture d'écran de la page et la stocke en base64 dans `session.mfaScreenshot`
- Le frontend récupère `GET /mfa/:id` qui retourne cette image en PNG — l'utilisateur voit littéralement l'écran en direct du navigateur
- Quand l'utilisateur saisit son code dans EduStream et le soumet, le frontend envoie `POST /mfa/:id { code: "123456" }` qui le stocke dans `session.mfaInput`
- L'itération suivante détecte `session.mfaInput`, l'efface, puis tente de le remplir dans le navigateur selon cet ordre de priorité :
  1. `input[name="CodeSMSOuJeton"]`
  2. `input[id="CodeSMSOuJeton"]`
  3. `input[name="codeDisposique"]`
  4. `input[id="codeDisposique"]`
  5. `input[name="code"]` / `input[type="tel"]` / `input[type="number"]` / `input[autocomplete="one-time-code"]`
  6. Recherche dans tous les iframes si la page principale n'a rien
  7. En dernier recours : n'importe quel `input[type="text"]` visible ou input sans type
- Après remplissage, clique sur `button[type="submit"]` ou un bouton/lien avec le texte "Valider"

**Gestion des erreurs pendant le MFA :**
- URL contenant `erreur=` (mais pas `ACCESS_DENIED_MFA`) → identifiants incorrects
- URL contenant `ACCESS_DENIED_MFA` → Omnivox a temporairement bloqué le compte (trop de tentatives), demande à l'utilisateur d'attendre 5 minutes

### 3e. Sauvegarde des cookies

Une fois l'authentification MFA réussie, tous les cookies du navigateur sont écrits dans `~/.edustream-omnivox-cookies.json` pour une réutilisation future.

---

## Phase 4 — Découverte des liens de navigation

Depuis la page d'accueil authentifiée, le scraper exécute du JavaScript dans la page pour extraire deux URLs de service clés :

- **HOR** (horaire) → trouvé via `a[href*="IdService=HOR"]`
- **LEA** (portail étudiant) → essayé dans l'ordre :
  1. `a[href*="IdService=LEA"]`
  2. `a[href*="IdService=CVIE"]`
  3. `a[href*="/Lea/"]`
  4. Tout `<a>` dont le texte visible correspond à `/^l[eé]a$/i`

---

## Phase 5 — Horaire & Liste des cours (module HOR)

Navigue vers l'URL du module HOR, puis clique sur "Consulter mon horaire" pour atteindre `VisualiseHoraire.ovx`.

Comme Omnivox utilise extensivement les éléments `<iframe>`, le scraper itère sur **tous les frames** de la page et exécute la même logique d'extraction dans chacun, en conservant celui qui a retourné le plus de données.

### Liste des cours — `table.tableau-notes`

- Chaque `<tr>` doit avoir ≥ 4 cellules `<td>`
- Cellule [1] contient le code du cours (ex. `201-2C3-JR`) dans un `span.FontColonneWeb`
- Cellule [3] contient le titre du cours (ex. `Nombres et statistiques`)
- Seules les lignes où le code correspond à `/^\d{3}-\d[A-Z]\d-[A-Z]{2}$/` sont conservées

### Horaire — `table.CelluleHoraire`

- C'est une grille : la ligne 0 est l'en-tête (noms des jours), la colonne 0 est la colonne horaire
- Le scraper suit `rowspan` et `colspan` par cellule pour gérer correctement les blocs multi-périodes — il maintient un tableau `colNextFree[c]` où chaque entrée indique "cette colonne est occupée jusqu'à la ligne N"
- L'heure est extraite de chaînes comme `"08:00\n\n08:50"` via `/(\d{1,2})[h:](\d{2})/`
- La durée est calculée comme `(rowspan × 55 − 5) / 60` heures (chaque période = 50 min, pause de 5 min entre les périodes)
- Le nom de l'étudiant est lu depuis `#headerNavbarProfileUserName`

---

## Phase 6 — Évaluations (Léa / CVIE)

Navigue vers la page des évaluations Léa et parcourt tout le DOM en cherchant :

- Les titres (`h1`–`h4`, `caption`, `th[colspan]`) → traités comme marqueurs de nom de cours, mis à jour à chaque nouveau titre rencontré
- Les lignes `<tr>` → traitées comme entrées d'évaluation, étiquetées avec le titre le plus récemment vu

Pour chaque ligne contenant une date, il extrait :
- **Titre** depuis `cells[0]`
- **Date** via regex : soit `YYYY-MM-DD` directement, soit forme écrite française comme `"15 mars 2026"` qui est convertie grâce à une table de correspondance nom de mois → numéro (`janvier=01`, `février=02`, etc.)
- **Nom du cours** correspondant aux noms de cours connus de la Phase 5

---

## Phase 7 — Liens de documents (sous-domaine Léa)

Navigue vers `cstj-lea.omnivox.ca` (note : **sous-domaine différent** du portail principal — les cookies de session sont transmis car ils ont été définis pour le domaine parent).

Analyse tous les liens `<a href>` de la page et de tous les frames. Après suppression des accents et mise en minuscules, il correspond à :
- `/documents?\s+distrib/` → type `document`
- `/enonc\w+\s+distrib/` → type `travaux`

Pour chaque lien trouvé, il tente aussi d'extraire le **code du cours** (format `XXX-XCXX-XX`) depuis :
1. L'URL `href` du lien (décodée)
2. En remontant l'arbre DOM via les frères précédents et les éléments parents

---

## Phase 8 — Scraping de chaque page de documents

Pour chaque lien document/travaux trouvé, le scraper navigue vers cette page et lit les lignes avec les IDs `#doc0`, `#doc1`, `#doc2`, etc. :

- **Titre** → texte du lien `td:nth-child(2) > div > a`
- **URL** → `href` de ce même élément `<a>`
- **Date** → regex sur le texte de la ligne : `"depuis le 15 mars 2026"` → converti en format ISO
- **Taille du fichier** → regex correspondant à `"Ko"`, `"Mo"`, `"KB"`, `"MB"`, etc.

Pour les lignes de type `travaux` ayant une date, une **entrée d'échéance** est aussi automatiquement créée (vérification de déduplication pour éviter d'ajouter le même titre+cours deux fois).

---

## Phase 9 — Téléchargement des PDFs

Pour chaque document découvert, l'**interception de route réseau** de Playwright (`page.route()`) est utilisée :

- Un gestionnaire de route est enregistré pour `**/*VisualiseDocument*`
- La page navigue vers l'URL du document
- Quand le navigateur ouvrirait normalement le visualiseur PDF de Chrome, le gestionnaire de route intercepte la requête **au niveau réseau** (avant le visualiseur PDF), la réémet via `route.fetch()` avec les cookies de session complets, et capture les octets bruts
- Les 4 premiers octets sont validés contre le magic number PDF (`%PDF` = `0x25 0x50 0x44 0x46`)
- Les PDFs valides sont sauvegardés dans `public/omnivox-docs/<CODE_COURS>/<titre>.pdf`
- Les fichiers déjà téléchargés sont ignorés (vérifiés avec `existsSync`)
- Les téléchargements s'exécutent **3 à la fois** (concurrence = 3) via `Promise.all` sur des lots

---

## Phase 10 — Analyse des PDFs Plan de Cours

Tout document dont le titre correspond à `/plan.?de.?cours/i` reçoit une passe supplémentaire : le PDF est analysé par un module séparé `parse-plan-de-cours` qui lit le fichier et extrait les dates d'évaluation depuis le plan de cours lui-même (dates d'examens, échéances de travaux, etc.). Ces données sont fusionnées dans la liste des échéances avec déduplication.

---

## Phase 11 — Résultat final

Toutes les données collectées sont stockées dans `session.data` :

```json
{
  "courses": [...],
  "events": [...],
  "deadlines": [...],
  "documents": [...],
  "meta": {
    "courseCount": 6,
    "eventCount": 14,
    "deadlineCount": 8,
    "documentCount": 23
  },
  "studentName": "Prénom Nom"
}
```

`session.status` est mis à `"complete"`. La prochaine fois que le frontend interroge `/status/:id`, il reçoit les données complètes et les stocke dans l'application EduStream.

---

## Résumé du flux complet

```
Utilisateur clique "Sync"
        ↓
POST /scrape → crée sessionId
        ↓
Vérification cookies sauvegardés
    ↓ valides          ↓ invalides
    |                  Navigation + login
    |                  Sélection rôle étudiant
    |                  Remplissage matricule/mot de passe
    |                  Attente MFA (screenshot en direct)
    |                  Soumission code MFA
    |                  Sauvegarde cookies
    ↓
Découverte des URLs HOR et LEA
        ↓
Scraping horaire (table.CelluleHoraire)
Scraping liste cours (table.tableau-notes)
        ↓
Scraping évaluations Léa (CVIE)
        ↓
Scraping liens documents (cstj-lea.omnivox.ca)
        ↓
Scraping pages de documents (#doc0, #doc1, ...)
        ↓
Téléchargement PDFs (interception réseau, 3 en parallèle)
        ↓
Analyse Plans de Cours (extraction dates évaluations)
        ↓
session.status = "complete"
        ↓
Frontend reçoit les données → affichage dans EduStream
```

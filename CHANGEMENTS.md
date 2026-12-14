# Changements — Gestion Hôpital (version améliorée)

Base de départ : dépôt `gestion-hopital`, commit `5312c4f` (14/12/2026).
Objectif : corriger les petits défauts **sans rien casser**. Les routes, les noms de champs et les réponses des exemples du guide restent identiques.

---

## En résumé

| | Avant | Après |
|---|---|---|
| Exemples du guide (51 requêtes) | OK | **OK, réponses identiques** (51/51) |
| Coupure de MySQL | L'API **s'arrête** | L'API répond 503, puis **repart seule** |
| Erreur du client (champ manquant…) | 500 + message SQL interne | **400** + message clair en français |
| Erreurs en page HTML avec pile d'appels | 6 cas | **0**, toujours du JSON |
| `PUT /prescriptions` sans `ancienne_prescription` | Écrase **toutes** les ordonnances | Refusé (400) s'il y en a plusieurs |
| PUT avec un champ oublié | Le champ est **effacé** | Le champ est **conservé** |
| Date du jour après 19 h (Haïti) | Date du **lendemain** | Bonne date |
| Lint du frontend | 4 erreurs, 4 avertissements | **0 erreur, 0 avertissement** |
| Tests automatiques | Aucun | `npm test` : 3 tests (tous OK) |

---

## 1. API (`api-gestion-hopital/api-gestion-hopital/`)

### 1.1 L'API ne plante plus si MySQL s'arrête — `db.js`
- Avant : une seule connexion MySQL. Si MySQL redémarrait, le serveur Node s'arrêtait (`PROTOCOL_CONNECTION_LOST`).
- Après : un **pool de connexions** (`mysql.createPool`). Il recrée les connexions tout seul. Pendant la coupure, l'API répond `503 { "error": "Base de données indisponible, réessayez plus tard" }`.
- Le code des routes ne change pas : on écrit toujours `db.query(sql, params, callback)`.

### 1.2 Configuration par `.env` (facultatif) — `config.js`, `.env.example`
- Les valeurs par défaut sont **exactement celles du guide** (localhost, root, sans mot de passe, gestion_hopital, port 3000). Sans `.env`, rien ne change.
- Pour les modifier : copier `.env.example` en `.env`. Aucun module à installer (fonction intégrée à Node.js 20.12 et plus).
- Réglages possibles : port, base de données, origine CORS autorisée, fuseau horaire.

### 1.3 Erreurs toujours en JSON, sans détails internes — `index.js`, `outils.js`
- Route inconnue : `404 { "error": "Route introuvable : GET /api/..." }`. Avant, c'était une page HTML.
- JSON mal formé : `400 { "error": "Corps JSON invalide" }`. Avant, c'était une page HTML avec la pile d'appels et les chemins du disque.
- Requête sans corps (ex. `DELETE /api/prescriptions` vide) : `400` avec un message clair. Avant, plantage `TypeError`, puis 500 en HTML.
- Les messages SQL (noms de tables, contraintes…) ne sont plus envoyés au client. Ils restent affichés dans le terminal du serveur.
- Erreurs MySQL traduites :
  - lien inexistant → 400 ou 404 ;
  - suppression bloquée par des éléments liés → **409** ;
  - valeur trop longue ou invalide → 400.
- En-tête `X-Powered-By: Express` retiré.

### 1.4 Validation simple des données (400 au lieu de 500)

| Module | Contrôles ajoutés |
|---|---|
| Identifiants d'URL (`/:id`) | Nombre entier positif, sinon 400 (avant : 500 « Unknown column 'NaN' ») |
| Connexion | `nomUtilisateur` et `motPasse` doivent être des textes |
| Utilisateurs | Nom et mot de passe requis. Rôle parmi Administrateur / Medecin / Secretaire. **Nom unique** (409 si déjà pris) |
| Patients | `Nom` et `Prenom` requis. Date au format AAAA-MM-JJ et réelle (refuse 2026-13-45). Email contenant « @ » |
| Consultations | `Id_Patient`, `Nom_Prenom_medecin` et `Telephone` requis. Poids et taille positifs. Date valide. Patient inexistant → 404 |
| Prescriptions | `no_consultation` requis. Texte non vide, 250 caractères maximum. Consultation inexistante → 404 |

### 1.5 Les PUT ne modifient que les champs envoyés
- Avant : un champ absent du corps était remis à NULL. Exemple testé : un PUT patient sans `Date_enregistrement` effaçait la date.
- Après : seuls les champs présents sont modifiés. Un PUT complet, comme dans le guide, donne **exactement le même résultat qu'avant**.
- Concerne `PUT /api/patients/:id`, `PUT /api/consultations/:no` et `PUT /api/utilisateurs/:id`.

### 1.6 Prescriptions protégées contre l'écrasement — `routes/prescription.js`
- `PUT` **sans** `ancienne_prescription` :
  - une seule prescription dans la consultation → modifiée, comme avant (le guide reste valable) ;
  - plusieurs prescriptions → **400** avec le message « précisez ancienne_prescription ». Avant, toutes étaient écrasées par le même texte.
- `PUT` et `DELETE` avec le texte exact : une seule ligne est touchée (`LIMIT 1`), même si la même ordonnance a été saisie deux fois.
- `DELETE` avec seulement `no_consultation` supprime toujours toutes les prescriptions de la consultation, comme dans le guide.

### 1.7 Date du jour au fuseau d'Haïti — `outils.js`
- Avant : `new Date().toISOString()` donne la date **UTC**. En Haïti (UTC−5), une saisie après 19 h était datée du lendemain.
- Après : la date est calculée dans le fuseau `America/Port-au-Prince`, modifiable dans `.env`.

### 1.8 Tests automatiques — `tests/guide.test.js`, `npm test`
- 3 tests avec l'outil de test intégré à Node.js, sans dépendance à installer :
  - parcours utilisateurs ;
  - parcours patient → consultation → prescriptions ;
  - erreurs JSON.
- Ils créent leurs propres données puis les suppriment.
- Ajout aussi de `npm run dev`, qui redémarre l'API à chaque modification.

## 2. Base de données (`gestion_hopital.sql`)

- **utf8mb4** pour les 4 tables. Avant, 3 tables sur 4 étaient en `latin1`. Les accents et tous les caractères sont gérés de la même façon partout.
- **`UNIQUE(nomUtilisateur)`** : impossible d'avoir deux comptes avec le même nom.
- **Clé primaire `id_prescription`** (auto-incrémentée) sur la table `prescription`, qui n'en avait pas. Les routes ne l'utilisent pas, les réponses de l'API ne changent donc pas.
- Le script s'importe sans erreur (MariaDB 10.4.32, version de XAMPP).
- **Compatibilité** : la nouvelle API fonctionne aussi sur une base importée avec l'**ancien** script. Vérifié : 51/51 requêtes du guide identiques.

## 3. Interface React (`frontend-hopital/`)

- **Lint corrigé** : 0 erreur et 0 avertissement (avant : 4 erreurs `set-state-in-effect`, 4 avertissements `exhaustive-deps`). Le chargement des listes se fait dans le `useEffect` lui-même ; un compteur `rafraichir` relance le chargement après un ajout, une modification ou une suppression.
- **API arrêtée** : un message clair s'affiche (« Impossible de joindre l'API… ») au lieu d'une page qui ne réagit pas. Voir la fonction `appelerApi` dans `src/config.js`.
- **Adresse de l'API centralisée** dans `src/config.js`, modifiable par `.env` (`VITE_API_URL`). Avant, elle était écrite en dur dans 7 endroits.
- **Date du jour locale** dans les formulaires Patients et Consultations, au lieu de la date UTC.
- Message de suppression : « éléments liés » seulement quand c'est vraiment le cas (409), sinon le message de l'API.
- Petite correction de nom : `handelsubmit` devient `handleSubmit`.
- Le README du front, qui était le modèle Vite en anglais, est remplacé par un README en français.

Aucun changement visuel : les écrans, les champs et les rôles affichés sont les mêmes.

---

## 4. Ce qui a été vérifié

Environnement : Node.js 24.12, MariaDB 10.4.32 (XAMPP), base de test séparée.

| Vérification | Résultat |
|---|---|
| Scénario « guide seul » (51 requêtes nominales), avant / après | ✅ **51/51 identiques** (code HTTP et contenu JSON) |
| Scénario complet (84 requêtes, dont 33 cas d'erreur) | ✅ 0 régression. Les 32 cas d'erreur modifiés sont les corrections voulues |
| Nouvelle API sur une base importée avec l'**ancien** SQL | ✅ 51/51 identiques |
| Arrêt de MySQL pendant que l'API tourne | ✅ 503 en JSON, l'API reste en vie, puis **repart seule** au redémarrage de MySQL |
| `npm test` (API) | ✅ 3/3 |
| `npm run lint` (front) | ✅ 0 erreur, 0 avertissement |
| `npm run build` (front) | ✅ OK |
| Interface dans le navigateur | ✅ Connexion admin, ajout d'un patient, listes Consultations / Prescriptions / Utilisateurs, aucune erreur console |
| `npm audit` | ✅ 0 vulnérabilité |

Dans le scénario complet, 6 réponses de lecture (listes) diffèrent. C'est normal : les données invalides de l'ancien scénario (utilisateur vide, rôle « SuperRoot », poids négatif, ordonnances écrasées…) ne sont plus enregistrées. Le scénario « guide seul » le confirme : sur données valides, tout est identique.

> ⚠️ Sous Windows, si le dossier du projet est placé dans un chemin très long (plus de 260 caractères au total), `npm run build` peut échouer avec `ERR_PACKAGE_IMPORT_NOT_DEFINED`. C'est une limite de Windows, pas du code : placez le projet dans un chemin court (ex. `C:\projets\gestion-hopital`).

---

## 5. Non modifié volontairement

- Le **guide .docx** n'a pas été modifié. Tout ce qu'il décrit fonctionne à l'identique. Il ne mentionne simplement pas les nouveaux codes 400, 409 et 503 (ils sont listés dans le README).
- Le format des dates renvoyées par les GET (ex. `"2026-12-08T05:00:00.000Z"`) n'a pas changé, pour garder les réponses identiques.

## 6. Améliorations proposées pour une étape suivante

Non faites ici, car elles changent le fonctionnement du login et de l'interface :

1. **Hachage des mots de passe** (bcrypt) : les comptes de test resteraient utilisables (`admin` / `admin123`…), mais il faudrait un petit script de migration pour hacher les mots de passe existants.
2. **Authentification par jeton (JWT)** : le login renverrait un jeton en plus de l'utilisateur, et l'interface l'enverrait à chaque requête. Le guide devrait être mis à jour (nouvel en-tête `Authorization`).
3. **Contrôle des rôles côté API** (ex. seul l'administrateur gère les utilisateurs). Il dépend du point 2.
4. Renvoyer les dates au format `AAAA-MM-JJ` (`dateStrings` dans mysql2). Ce serait plus simple, mais cela modifie la forme des réponses du guide.
5. Sortir les vidéos du dépôt git (Git LFS ou « Releases » GitHub) pour alléger le clonage (24 Mo).

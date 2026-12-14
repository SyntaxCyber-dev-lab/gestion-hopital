# Gestion Hôpital — Application Web (React + Node.js + MySQL)

Application complète de gestion hospitalière permettant de gérer les **Utilisateurs**, les **Patients**, les **Consultations** et les **Prescriptions** avec contrôle d'accès par rôle (`Administrateur`, `Medecin`, `Secretaire`).

## Structure du projet

- `gestion_hopital.sql` — Script SQL de création de la base `gestion_hopital` et des 4 tables (+ 3 comptes de test).
- `api-gestion-hopital/api-gestion-hopital/` — Backend API REST en Node.js, Express et MySQL (`http://localhost:3000/api`).
- `frontend-hopital/` — Frontend en React.js (Vite + React Router) (`http://localhost:5173`).
- `Guide_Utilisation_API_Gestion_Hopital.docx` — Documentation complète des routes de l'API.
- `videos_formation/` — Série de 5 vidéos explicatives HD avec audio :
  1. `01_Introduction_et_Programme.mp4` — Accueil & annonce du programme
  2. `02_Decouvrir_ReactJS.mp4` — C'est quoi React.js, usages, avantages & inconvénients
  3. `03_Comprendre_et_Construire_une_API.mp4` — C'est quoi une API REST & comment en construire une
  4. `04_Projet_Gestion_Hopital_Architecture_et_Pages.mp4` — Architecture du projet, rôles & liaisons des pages
  5. `05_Dans_le_Code_CRUD_GetSet_et_Pieges_a_Eviter.mp4` — Dans le code : `GET`/`SET`, CRUD & pièges de pro

## Comptes de test (pré-insérés dans `gestion_hopital.sql`)

| Rôle | Nom d'utilisateur | Mot de passe | Accès |
| :--- | :--- | :--- | :--- |
| **Administrateur** | `admin` | `admin123` | Patients, Consultations, Prescriptions, Utilisateurs |
| **Medecin** | `med` | `med123` | Patients (lecture), Consultations, Prescriptions |
| **Secretaire** | `secretaire` | `secret123` | Patients, Consultations |

## Installation et démarrage

### 1. Base de données MySQL (XAMPP)
1. Démarrez **MySQL** dans XAMPP Control Panel.
2. Importez `gestion_hopital.sql` via phpMyAdmin ou dans le Shell XAMPP :
   ```cmd
   mysql -u root < gestion_hopital.sql
   ```
3. Vérifiez `api-gestion-hopital/api-gestion-hopital/db.js` (`host: 'localhost'`, `user: 'root'`, `password: ''`, `database: 'gestion_hopital'`).

### 2. Lancer le serveur API (Terminal 1)
```cmd
cd api-gestion-hopital/api-gestion-hopital
npm install
npm start
```
L'API écoute sur `http://localhost:3000/api`.

### 3. Lancer l'interface React (Terminal 2)
```cmd
cd frontend-hopital
npm install
npm run dev
```
Ouvrez `http://localhost:5173` dans votre navigateur.

## Points techniques importants à retenir

- **Clés étrangères SQL** : impossible de supprimer un patient qui a des consultations, ou une consultation qui a des prescriptions — il faut supprimer les éléments liés d'abord.
- **Tailles de champs SQL** : `patient.Sexe` (`varchar(8)` : `Masculin` ou `Féminin`), `consultation.Telephone` (`varchar(15)`), `prescription.prescription` (`varchar(250)`).
- **Routes Prescriptions** : `PUT` et `DELETE` sur `/api/prescriptions` envoient un corps JSON (`no_consultation`, `prescription` / `ancienne_prescription`) avec `Content-Type: application/json`.

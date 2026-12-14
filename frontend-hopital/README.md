# Interface React — Gestion Hôpital

Interface web (React 19, Vite, React Router) qui utilise l'API `api-gestion-hopital`.

## Démarrer

```cmd
npm install
npm run dev
```

Ouvrez ensuite http://localhost:5173. L'API doit déjà tourner sur http://localhost:3000.

## Configuration

L'adresse de l'API est définie dans `src/config.js` (par défaut `http://localhost:3000/api`).
Pour la changer sans toucher au code, copiez `.env.example` en `.env` et modifiez `VITE_API_URL`.

## Pages et rôles

| Page | Administrateur | Medecin | Secretaire |
| :--- | :---: | :---: | :---: |
| Patients | gestion | lecture | gestion |
| Consultations | ✔ | ✔ | ✔ |
| Prescriptions | ✔ | ✔ | — |
| Utilisateurs | ✔ | — | — |

> Ces restrictions ne s'appliquent que dans l'interface. L'API ne les vérifie pas encore (voir `CHANGEMENTS.md`).

## Autres commandes

- `npm run lint` : vérifie la qualité du code (0 erreur attendue)
- `npm run build` : crée la version de production dans `dist/`

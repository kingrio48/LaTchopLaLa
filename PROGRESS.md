# Avancement

## M0 — Fondations

- **État :** terminé et validé par l’utilisateur le 2026-12-02.
- **Contenu :** monorepo TypeScript `backend/`, `frontend/`, `shared/`; configuration Zod; connexion Mongoose/Atlas; erreurs HTTP et journalisation structurée; utilitaires FCFA; textes français externalisés; fixtures de démonstration.
- **Vérification :** `npm test` — 11 tests passés; `npm run build` — shared, backend et frontend compilés; connexion Atlas et routes liveness/readiness vérifiées en HTTP (200).
- **Simplification :** les fixtures sont prévisualisables, mais ne sont pas insérées dans Mongo avant la création des modèles de catalogue en M2.
- **Commit :** géré par l’utilisateur.

## M1 — Utilisateurs et authentification

- **État :** terminé et validé par l’utilisateur le 2026-12-02.
- **Contenu :** authentification par téléphone et OTP, JWT, gestion des rôles et middleware d’accès, limitation des tentatives avec verrouillage après 5 erreurs; interface web provisoire de test.
- **Vérification :** `npm test` — 27 tests passés; `npm run build` — shared, backend et frontend compilés. Flux OTP/JWT et verrouillage également vérifiés contre MongoDB Atlas et via HTTP.
- **Simplification :** OTP affiché dans la console en développement; aucun fournisseur SMS réel connecté. L’interface est temporaire et sera remplacée après réception des maquettes.
- **Commit :** géré par l’utilisateur.

## Prochaine étape

- M2 — Restaurants et catalogue : en attente de proposition et d’approbation.

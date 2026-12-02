
# La Tchop Là Là

Plateforme web de commande et de livraison de repas à Douala, au Cameroun.  
Ce projet universitaire est réalisé en Génie Logiciel à l’ENSPD Douala.

La plateforme vise à réunir clients, restaurants, livreurs et équipe de support dans un même système. Elle doit permettre de commander des repas, suivre le traitement des commandes et mieux gérer les paiements et les livraisons.

## État du projet

Le développement avance module par module. Les modules M0 et M1 sont terminés et validés.

- **M0 — Fondations :** monorepo, configuration, connexion MongoDB Atlas, gestion des erreurs, journalisation, utilitaires FCFA, textes français et données de démonstration.
- **M1 — Utilisateurs et authentification :** authentification par téléphone avec OTP, JWT, rôles et contrôle des accès. Une interface web provisoire sert aux essais.
- **M2 à M10 :** à développer et valider progressivement.

L’OTP est affiché dans le terminal de l’API en développement. Aucun opérateur SMS réel n’est connecté pour le moment.

## Technologies

- **Frontend :** React, Vite, TypeScript et Tailwind CSS
- **Backend :** Node.js, Express et TypeScript
- **Base de données :** MongoDB Atlas avec Mongoose
- **Code partagé :** paquet `shared/` pour les types et éléments communs

## Organisation

```text
.
├── backend/    # API REST et accès à MongoDB
├── frontend/   # Interface web
├── shared/     # Types et éléments partagés
└── README.md
Prérequis
•
Node.js et npm
•
Un cluster MongoDB Atlas
•
Un fichier d’environnement backend configuré à partir de backend/.env.example
Ne placez jamais de secrets ou de chaînes de connexion réelles dans le dépôt.
Installation
npm install
Configurez ensuite les variables d’environnement nécessaires dans le fichier prévu par le backend.
Lancement en développement
Depuis la racine du monorepo, démarrez l’API et l’interface dans deux terminaux :
npm run dev:api
npm run dev:web
L’adresse locale du frontend est indiquée par Vite dans le terminal. En mode développement, le code OTP de test apparaît dans le terminal de l’API.
Tests et compilation
npm test
npm run build
Les tests couvrent les fonctionnalités déjà développées. Leur périmètre s’élargira avec les prochains modules.
Principes du projet
•
Les règles métier et le modèle de données suivent les documents de référence du projet.
•
Le développement est organisé module par module ; chaque module est testé et soumis à validation avant le suivant.
•
Les montants sont exprimés en FCFA entiers.
•
Les services externes, dont SMS et Mobile Money, seront intégrés derrière des interfaces remplaçables.
•
Les commits sont gérés par le propriétaire du dépôt.
Portée prévue du MVP
Le MVP vise à faire fonctionner le parcours principal :
commande → paiement → préparation → livraison → encaissement
Les affectations de courses sont manuelles dans cette première version. Les services SMS, Mobile Money et notifications externes ne sont pas encore connectés.

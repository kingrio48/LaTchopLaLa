# Décisions techniques et simplifications

- M0 conserve les répertoires existants `backend/` et `frontend/`, et ajoute `shared/` comme paquet workspace.
- Le backend charge `backend/.env`; les noms de variables à fournir sont documentés dans `backend/.env.example`, sans secret versionné.
- L’API est versionnée sous `/api/v1`; CORS utilise une liste d’origines configurée.
- Les montants FCFA sont arrondis au franc inférieur par `roundFcfaDown`; les montants négatifs et non finis sont rejetés.
- M0 fournit des fixtures de démonstration typées et une commande de prévisualisation. L’insertion Mongo est reportée à M2 pour utiliser les schémas de catalogue validés plutôt que d’écrire des documents sans modèle.
- Le seed de M0 est donc un aperçu de données, pas une initialisation persistante de la base.
- M1 conserve un fournisseur OTP console en développement; l’envoi via un opérateur SMS est reporté à une décision ultérieure de l’utilisateur.
- L’interface web d’authentification créée en M1 sert uniquement aux essais et sera adaptée aux maquettes fournies plus tard.

# DarijaConnect

Assistant conversationnel (darija, arabe standard, français) pour les services publics marocains.
Prototype académique : il ne représente aucune administration.

## Prérequis
Node.js 24 et npm.

## Lancer en local
Backend (http://localhost:3000, documentation sur http://localhost:3000/api/docs) :

    cd backend
    npm install
    npm run start:dev

Frontend (http://localhost:4200) :

    cd frontend
    npm install
    npm start

## Tests
- Backend : `npm test` et `npm run test:e2e`
- Frontend : `npm test -- --watch=false`

## Configuration
Copier `backend/.env.example` vers `backend/.env` et y mettre une clé Gemini (Google AI Studio).
Aucun secret dans Git.

## Organisation
- `frontend/` : Angular
- `backend/` : NestJS
- `data/` : liste blanche des sources et questions de test
- `docs/` : diagrammes

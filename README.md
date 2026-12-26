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

## Sources officielles (RAG)

1. Ajouter `DATABASE_URL` (PostgreSQL avec pgvector, par exemple Neon) dans `backend/.env`.
2. Dans `backend` : `npm run build` puis `npm run ingest`.

`data/corpus-sources.json` liste les pages collectées automatiquement (`robots.txt` est revérifié à chaque fois).
Les fiches et documents de l'équipe se déposent dans `data/documents/` (voir son README).

## Modèles et voix

Les modèles Gemini utilisent la même clé. Pour ajouter Groq ou OpenRouter, renseigner dans `backend/.env`
la clé (`GROQ_API_KEY`, `OPENROUTER_API_KEY`) et la liste des modèles (`GROQ_MODELS`, `OPENROUTER_MODELS`,
séparés par des virgules).

La transcription vocale envoie l'audio à Google ; il n'est pas conservé par l'application.
La lecture à voix haute utilise les voix installées dans le navigateur.

## Administration du corpus

Page http://localhost:4200/admin, protégée par `ADMIN_TOKEN` (dans `backend/.env`, 12 caractères au moins).
On y ajoute une fiche, un PDF ou une page web par thème, et on supprime un document.

Les pages construites en JavaScript sont lues avec Edge ou Chrome installé sur la machine (`BROWSER_PATH`
pour un autre chemin). Les sites qui refusent les robots ne sont jamais collectés.

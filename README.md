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

Les modèles Gemini utilisent la même clé. Groq, Mistral, Cohere et OpenRouter s'ajoutent dans `backend/.env` avec
leur clé (`MISTRAL_API_KEY`…) et leurs modèles séparés par des virgules (`MISTRAL_MODELS`…).
`DEFAULT_MODEL=fournisseur:modele` choisit le modèle proposé par défaut.

Dans `backend`, après `npm run build` :

    node scripts/bench-models.mjs liste mistral
    node scripts/bench-models.mjs mistral:modele,groq:modele ../docs/comparaison-fournisseurs.md

La dictée utilise la reconnaissance vocale du navigateur, sinon l'API Gemini. Dans les deux cas, l'audio peut être
traité par un service en ligne ; l'application ne le conserve pas.
L'assistant vocal (bouton « Parler ») écoute, répond à voix haute, puis écoute de nouveau. La voix est choisie ainsi :
Gemini TTS, la plus naturelle en darija mais au petit quota gratuit par jour, puis Azure Speech (`AZURE_SPEECH_KEY`,
`AZURE_SPEECH_REGION`), puis la voix marocaine du navigateur (Microsoft Edge). Le son est diffusé dès le premier morceau. Les nombres sont mis en lettres par le code (`backend/src/speech/spoken.ts`),
jamais par le modèle.

## Comptes et confidentialité

Le chat fonctionne sans compte ; dans ce cas, aucune discussion n'est enregistrée.
Dans `backend/.env` :

- `APP_SECRET` (obligatoire pour les comptes, 32 caractères au moins) chiffre l'historique. Le changer ou le perdre
  rend les anciennes discussions illisibles.
- `SMTP_USER` et `SMTP_PASS` envoient le code de connexion par email (Gmail : mot de passe d'application).
  Sans eux, en développement, le code s'affiche dans le terminal du backend.
- `GOOGLE_CLIENT_ID` active le bouton Google. Origine à autoriser : http://localhost:4200.

Emails envoyés : code d'activation ou de connexion, bienvenue, alerte de connexion depuis un nouveau navigateur,
suppression du compte, et nouvelles (seulement aux personnes qui les demandent, depuis la page d'administration).

L'historique est chiffré par le serveur (AES-256-GCM), pas de bout en bout : qui détient la base et `APP_SECRET`
peut le lire. Les questions sont envoyées au fournisseur du modèle choisi.

## Administration du corpus

Page http://localhost:4200/admin, réservée aux comptes connectés dont l'adresse figure dans `ADMIN_EMAILS`
(`backend/.env`, adresses séparées par des virgules).
On y ajoute une fiche, un PDF ou une page web par thème, et on supprime un document.

Les pages construites en JavaScript sont lues avec Edge ou Chrome installé sur la machine (`BROWSER_PATH`
pour un autre chemin). Les sites qui refusent les robots ne sont jamais collectés.

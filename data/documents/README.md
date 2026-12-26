# Documents et fiches de l'équipe

Pour les sites qu'on ne collecte pas automatiquement (CNSS, CNIE, tramway de Rabat...).
Lire la page officielle, puis résumer fidèlement ce qu'elle dit. Ne rien ajouter de mémoire.

## Fiche (`.md`)

    url: https://adresse-de-la-page-officielle
    organisme: DGSN
    theme: cin
    titre: Renouvellement de la CNIE
    date: 2026-12-26
    ---
    Texte de la fiche.

`theme` est l'identifiant d'un service de `backend/src/chat/catalog.ts` (cin, cnss, transport, passeport...).

## PDF officiel

Déposer `nom.pdf` et `nom.json` :

    { "url": "...", "organisme": "...", "theme": "...", "titre": "...", "date": "2026-12-26" }

Puis, dans `backend` : `npm run build` et `npm run ingest`.
Ne jamais déposer de document contenant des données personnelles.

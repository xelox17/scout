# Scout : plateforme d'analyse de matchs de foot amateur

Source de vérité du besoin : `docs/cadrage.html` (document de cadrage) et ce fichier.
En cas de conflit, **ce fichier l'emporte** (la stack ci-dessous remplace Gradio, cité dans le cadrage).

## Contexte

- Malek joue à l'AS Monastir (Tunisie). Matchs filmés avec **une seule caméra**, plan large, souvent 1080p, parfois mal cadrés.
- Objectif : un « Wyscout » local et gratuit. On téléverse un match, on donne numéro + couleurs du maillot, la plateforme
  retrouve le joueur, le suit, recadre en 9:16, repère ses actions avec timecode, calcule ses stats, exporte les clips
  et pré-monte un reel Instagram/TikTok.
- Fiabilité attendue en V1 (cadrage, à mesurer) : détection ~90 %, équipes ~85 %, suivi ~80 %, stats physiques ~75 %,
  numéro ~70 % (d'où le clic de confirmation), touches/tirs ~60 %, passes/dribbles ~50 %, issue passe/duel ~30 %.
  L'écran de validation humaine compense.

## Règles de travail

- Messages à l'utilisateur en **français** ; code, noms, commits en **anglais** ; commentaires en français si utile.
- Avant chaque étape : lire ce fichier, proposer un plan court (fichiers, questions), **attendre la validation**.
  Ne jamais enchaîner deux étapes sans validation.
- Fin d'étape : tests verts, `README.md` à jour, un commit propre, résumé de ce que l'utilisateur doit tester.
- **Ne jamais télécharger un modèle ou un dataset sans annoncer sa licence et sa taille.**
- Si une brique marche mal sur nos vidéos : le dire franchement, avec des chiffres mesurés, et proposer une alternative gratuite.
- Fichiers lourds (`data/`, modèles, vidéos) hors de Git.

## Contrainte absolue : zéro coût

- Uniquement du logiciel gratuit et open source ; préférer MIT / Apache 2.0 / BSD.
  **Signaler toute dépendance AGPL/GPL avant de l'ajouter** (attention : poids Ultralytics/YOLO = AGPL,
  y compris les modèles pré-entraînés de `roboflow/sports` ; certaines variantes RF-DETR ne sont pas en Apache 2.0).
- Aucune API payante, aucun cloud payant, **aucune clé d'API requise**. Tout tourne en local.
- GPU optionnel : détection auto CUDA → MPS → CPU, et adaptation (modèle plus léger, moins d'images/s analysées).
- `notebooks/colab_pipeline.ipynb` pour Colab/Kaggle gratuits, reprise par morceaux de 15 min.

## Stack

- **Frontend** `apps/web` : Next.js (App Router) + TypeScript + Tailwind + shadcn/ui + Framer Motion, TanStack Query,
  Recharts/visx, terrain et heatmap en SVG/Canvas, lecteur `<video>` maison, progression par SSE.
- **Backend** `apps/api` : Python 3.11+, FastAPI, Pydantic v2, SQLModel + SQLite (`data/scout.db`),
  file de tâches Huey (backend SQLite, pas de Redis), worker séparé. Vidéos/clips sur disque dans `data/`, jamais en base.
- **Pipeline** `apps/api/pipeline`, étapes idempotentes, chacune écrit sur disque et se relance seule :
  `ingest` (FFmpeg) → `detect` (RF-DETR affiné foot ; ballon via InferenceSlicer + interpolation) → `track` (ByteTrack/supervision)
  → `teams` (SigLIP + UMAP + KMeans) → `identify` (PARSeq, vote par trace) → `pitch` (points clés + homographie OpenCV)
  → `events` (règles V1, seuils en config) → `stats` (NumPy/pandas/mplsoccer) → `clips` → `reel` (librosa + FFmpeg).
- Données image par image en **Parquet**, pas en SQLite.
- Modèles : Player, Match, Track, Event (statut `a_valider` / `valide` / `rejete`), Clip, Reel, PlayerMatchStats.
- **Outillage** : monorepo, `uv` (Python), `pnpm` (front), `ruff` + `pytest`, ESLint + Prettier.

## Commandes

Projet dans `C:\dev\scout` (hors OneDrive). Windows : `just` (le `Makefile` est l'équivalent pour macOS/Linux).

- `just install` : dépendances (uv sync + pnpm install)
- `just dev` : API (127.0.0.1:8000) + worker Huey + front (0.0.0.0:3000), via `scripts/dev.py`
- `just api` / `just worker` / `just web` : un seul service
- `just test` : ruff + pytest (apps/api), puis typecheck + eslint + prettier (apps/web)
- `just hardware` : matériel détecté

## Notes techniques

- Next.js **16.5** : API différentes de l'habitude. Lire `apps/web/node_modules/next/dist/docs/` avant
  d'utiliser une fonctionnalité. `cacheComponents` est activé. `LayoutProps` vient de `next typegen`.
- Tailwind **v4** : pas de `tailwind.config`, tokens dans `apps/web/src/app/globals.css` (`@theme inline`).
  Noms à la shadcn : le bleu Apple est `primary`, `accent` = fond de survol.
- Le front appelle `/api/*`, réécrit par Next vers l'API : un seul port exposé (iPhone).
- Progression : le worker écrit dans la table `Job`, l'API la relit et la pousse en SSE (`/jobs/{id}/events`).
- SQLModel récent : dates en UTC avec fuseau (`datetime.now(UTC)`).
- Étapes du pipeline : sous-classer `pipeline.base.Stage` ; marqueur `stages/<nom>.done.json` = reprise.
- Matériel par défaut : CPU (pas de GPU détecté sur le PC de dev), Colab/Kaggle en secours.

## Logique métier clé

1. **Identification** : lire le numéro partout où il est lisible, voter par trace, propager ; 6 vignettes candidates
   à confirmer d'un clic ; recoller les traces cassées par apparence (embeddings) + continuité de position.
2. **Actions V1** : possession = joueur le plus proche du ballon sous un seuil (m) pendant N images ; passe = possession
   transmise à un coéquipier ; dribble = possession gardée en dépassant un adversaire proche ; tir = ballon rapide vers
   le but adverse ; accélération = vitesse > seuil pendant > 1 s. Tous les seuils dans un fichier de config.
3. **Recadrage 9:16** : position lissée (Kalman ou moyenne glissante ~1 s), légère avance dans le sens de la course,
   ballon gardé dans le cadre s'il est proche. Jamais de secousse.
4. **Reel** : 1080x1920, 60–75 s, une musique. Intro calme 0–15 s puis rafale stroboscopique (8–12 coupes de 0,1–0,2 s)
   + flash blanc sur le drop. Corps 15–65 s : actions de 1–3 s, 25–40 coupes/min, gestes jamais coupés, coupes sur
   les temps forts, flash blanc ~1 coupe sur 3, speed ramp sur le geste clé, cercle/flèche sur le joueur.
   Outro noir et blanc contrasté. Étalonnage chaud + grain film. Brouillon réordonnable avant export.

## Design : style Apple

- Police : `-apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Pro Text", "Inter", sans-serif`.
  Titres 600–700, interlettrage -0,02 à -0,03 em ; corps 400–500 ; interligne ~1,5.
- Clair : fonds `#FFFFFF` / `#F5F5F7`, texte `#1D1D1F` / `#6E6E73` / `#86868B`, séparateurs `#D2D2D7` 1 px,
  un seul accent `#0071E3`, avec parcimonie.
- Sombre : fonds `#000000` / `#161617`, texte `#F5F5F7`, accent `#2997FF`.
- Cartes blanches sur fond gris, rayons 18–28 px, ombre `0 14px 30px rgba(0,0,0,0.08)`, nav translucide avec `backdrop-filter`.
- Beaucoup d'espace, animations douces (ressorts discrets), respect de `prefers-reduced-motion`.
- **Interdit** : dégradés violets, couleurs criardes, bordures épaisses, ombres dures, emojis en icônes, look template IA.
- Responsive impeccable (validation depuis iPhone sur le réseau local).
- Tokens dans un seul endroit (`tailwind.config` + variables CSS) ; page `/design` qui montre tous les composants.

## Écrans

Accueil · Téléversement (upload par morceaux avec reprise) · Traitement (progression temps réel) · Confirmation du joueur ·
Match (lecteur, vue large / caméra isolée 9:16, timeline, validation : `V` valider, `R` rejeter, `←/→`, `Espace`) ·
Stats du match · Fiche joueur (+ export PDF) · Studio reel · Réglages.

## Étapes

0. Socle · 1. Import + détection/suivi/équipes sur 10 min · 2. Identification + caméra isolée · 3. Actions + validation + clips ·
4. Terrain + stats · 5. Studio reel · 6. Finitions premium · 7. V2 (dataset d'actions, modèle appris, multi-joueurs).

## Critères de validation

- Une commande pour tout lancer après installation, sans clé ni compte payant.
- Match 90 min 1080p traité jusqu'au bout, reprise si interruption.
- Caméra isolée stable, joueur dans le cadre la grande majorité du temps.
- Timecodes précis à la seconde ; clic sur la timeline = lecture de l'action.
- Stats plausibles (pas de 45 km/h, distance 6–12 km).
- Tests pytest sur règles d'actions, lissage du recadrage, conversion en mètres (données synthétiques) + un test de bout en bout.

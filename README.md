# Ondes Courtes

Jeu incrémental/idle personnel, non commercial, thème SIGNAL (détection de signaux radio).
HTML/CSS/JS vanilla — **aucun build, aucune dépendance**. UI 100 % en français.

## Lancer le jeu

Aucune installation. Depuis la racine du dossier :

```bash
python3 -m http.server 8000
```

Puis ouvrir <http://localhost:8000/> dans un navigateur (sourde ou mobile).

> Un serveur HTTP est nécessaire (les ES modules ne se chargent pas en `file://`).
> La sauvegarde est locale : `localStorage` + export/import JSON (section « Sauvegarde »
> en bas de page).

## Jouer

- **Accorder le récepteur** (+1 Signal) puis acheter des générateurs.
- Les **paliers** débloquent la Détection ; les **upgrades** doublent la production.
- À 1 M Signal : **Redéploiement** (prestige) → Fragments = production permanente.
- En fin de partie : upgrades d'**automatisation** (payés en Détection) — auto-achat
  et auto-clic.

## Tests

```bash
node --test
```

(30 tests : économie, prestige, save, polish. Node ≥ 22 — ne pas passer `tests`
comme argument, piège MODULE_NOT_FOUND sur Node 22.23.)

## Docs

- [`docs/GDD.md`](docs/GDD.md) — design complet (thème, gameplay, équilibrage).
- [`docs/WORKFLOW.md`](docs/WORKFLOW.md) — règles de développement + jalons M0→M3 (tous livrés).
- [`tools/sim.mjs`](tools/sim.mjs) — simulateur d'équilibrage (`node tools/sim.mjs [--prestiges N] [--seuil K]`).

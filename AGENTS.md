# AGENTS.md — Ondes Courtes (`incremental/`)

Jeu incrémental/idle personnel, **non commercial**, navigateur, local-first.
GDD validé le 2026-12-30 : `docs/GDD.md`. Workflow de développement : `docs/WORKFLOW.md`.

## Contexte indispensable (à lire en premier dans une nouvelle conversation)

1. `docs/GDD.md` — le design complet (thème SIGNAL, gameplay, équilibrage, style).
2. `docs/WORKFLOW.md` — règles de développement + spec du jalon en cours.
3. `git log --oneline -10` et `git tag` — où en est le projet.

## Règles du projet

- **Stack** : HTML/CSS/JS vanilla, ES modules, **aucun build, aucune dépendance**.
  Ouverture : `python3 -m http.server` à la racine du dossier.
- **UI 100 % en français.**
- **Économie pure** : `src/economy.js` et `src/data.js` sans DOM → testables en Node.
- **Tests** : `node --test` (auto-découverte depuis la racine) — un test par logique non
  triviale (coûts, production, prestige, save). Pas de framework. Piège Node 22.23 :
  l'argument répertoire `node --test tests` échoue (MODULE_NOT_FOUND).
- **Un jalon = une conversation = un commit tagué** (`m0`, `m1`, `m2`, `m3`). Ne pas
  commencer un jalon sans que l'utilisateur le demande.
- **Pas de sur-développement** : livrer strictement le jalon courant (cf. WORKFLOW §jalons).
- Sauvegarde : `localStorage`, clé versionnée `ondes-courtes.save.v1`, autosave ~10 s +
  `beforeunload`. Export/import JSON avec validation minimale (types + bornes).
- Équilibrage : coûts `base × 1.15^possédés`, premier prestige 60–120 min, run suivant
  ~40 % plus court. Les chiffres du GDD §4.3/§6 sont la référence.

## GitHub

- Dépôt : `https://github.com/LeSombre-os/ONDES-COURTES.git` (**public**), remote
  `origin`, branche `main`. Poussé le 2026-12-30 : `main` + tag `m0`.
- À chaque jalon : commit + tag localement, puis `git push origin main --tags`.
- Auth : HTTPS + token fine-grained stocké dans `~/.git-credentials` (compte
  `LeSombre-os`). En cas de **403 au push** : le token ne couvre pas ce repo ou son
  droit « Contents » est en lecture seule → GitHub → Settings → Developer settings →
  Fine-grained tokens → ajouter `ONDES-COURTES` + Contents **Read and write**.

## Structure

```
incremental/
├── index.html
├── src/{main,state,economy,ui,data}.js
├── tests/*.test.mjs        # node --test
└── docs/{GDD,WORKFLOW}.md
```

## État

- 2026-12-30 : GDD validé, squelette créé, **aucun code jeu**. Prochain jalon : **M0**
  (sur demande explicite de l'utilisateur).
- 2026-12-30 : **M0 livré** (tag `m0`) — squelette jouable : boucle 10 Hz, clic +1 Signal,
  2 générateurs (Récepteur artisanal, Parabole), coûts ×1,15, save localStorage
  (`ondes-courtes.save.v1`, autosave 10 s + beforeunload), 8 tests verts (`node --test`).
  Piège Node 22.23 : `node --test tests` (argument répertoire) échoue en MODULE_NOT_FOUND ;
  utiliser `node --test` ou `node --test 'tests/*.test.mjs'`. Prochain jalon : **M1**
  (sur demande explicite).
- 2026-12-30 : repo GitHub public `LeSombre-os/ONDES-COURTES` créé — `main` + tag `m0`
  poussés (remote `origin`, cf. § GitHub ci-dessus).
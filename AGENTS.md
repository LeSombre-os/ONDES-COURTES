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
├── src/{main,state,economy,ui,data,audio,spectrogram}.js
├── tests/*.test.mjs        # node --test
├── tools/sim.mjs           # simulateur d'équilibrage (bot glouton, CLI + exports)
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
- 2026-12-30 : **M1 livré** (tag `m1`) — économie complète : 8 générateurs (déverrouillage
  à 50 % du coût de base du précédent, coûts ×1,15), ressource **Détection** (10 % de la
  prod Signal, débloquée au palier 3), 36 upgrades (32 en Signal ×2 par générateur aux
  seuils 5/25/50/100, 4 globaux ×2 payés en Détection), 10 paliers (+5 % prod linéaire),
  offline progress (`temps × prod/s × 0,5`, plafonné 8 h, modal « Pendant votre absence… »
  si ≥ 60 s), notations abrégées K/M/B/T, UI onglets Générateurs/Upgrades/Paliers +
  empilement mobile <640 px. Save v1 migrée en douceur (champs M1 manquants → valeurs
  sûres ; ids d'upgrades inconnus filtrés). **18 tests verts** (`node --test`). Pacing :
  run simulé (bot glouton) boucle les 10 paliers en ~34 min → ~1 h avec friction UI réelle
  (critère M1 OK). Prochain jalon : **M2** (prestige + équilibrage, simulateur committé).
- 2026-12-31 : **M2 livré** (tag `m2`) — prestige « Redéploiement » : débloqué à 1 M Signal
  (`PRESTIGE_THRESHOLD`), gain de Fragments = `⌊(signalTotal / 1e9)^1⌋` — courbe affinée par
  le simulateur, la racine cubique du GDD donne des ratios ~0,9-1,2 (run 2 parfois plus
  lent), justification dans `data.js` ; +2 % de production permanente par fragment
  (`FRAGMENT_BONUS`), réinitialise Signal/générateurs/upgrades, conserve paliers/Détection/
  Fragments ; onglet « Redéploiement » (gains/pertes + bouton confirmation) ; **bands**
  débloquées au run 3 (`prestiges ≥ 2`) : boutons +/− réaffectent les fragments entre prod
  et Détection. `tools/sim.mjs` committé : bot glouton 10 Hz, `--seuil` (défaut 30
  fragments, stratégie de référence), judge `|ratio − 0,6| < 0,15`. Mesures finales :
  run 1 = 75 min ∈ [60–120] ✓, ratios 0,51 / 0,73 / 0,78 (runs monotonement plus courts,
  cible ~0,6 ±0,15). **25 tests verts** (`node --test`, dont 7 M2 dans
  `tests/prestige.test.mjs`). Prochain jalon : **M3** (sur demande explicite).
- 2026-12-31 : **M3 livré** (tag `m3`) — polish : spectrogramme canvas (unique élément
  animé, amplitude ∝ log(production), `prefers-reduced-motion` → rendu statique) ;
  audio Web Audio (bip oscillateur par achat + bouton mute persisté, zéro fichier) ;
  export/import JSON (copier/coller, validation `deserialize`, version inconnue → reset
  demandé via confirm, jamais de crash) ; automatisation late-game (table séparée
  `AUTOMATION_UPGRADES` : auto-achat du générateur le moins cher + auto-clic +10/s,
  payés en Détection — `UPGRADES`/bot simulateur inchangés, équilibrage M2 préservé) ;
  favicon inline (data URI). Test navigateur réel (headless chromium, portrait 390×844) :
  9 étapes passées, 0 erreur console, boutons ≥ 44 px vérifiés. **30 tests verts**
  (`node --test`, dont 5 M3 dans `tests/polish.test.mjs`). Jalon final du WORKFLOW —
  projet complet (M0→M3).
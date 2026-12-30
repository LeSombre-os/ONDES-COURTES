# WORKFLOW — Ondes Courtes

Objectif : **une conversation par jalon** pour économiser les crédits. Chaque jalon est
autoportant : une conversation fraîche peut le livrer sans contexte précédent, à condition
de lire les docs dans l'ordre.

## Comment reprendre (protocol de démarrage — toute nouvelle conversation)

1. Lire `AGENTS.md` (règles du projet) puis `docs/GDD.md` (design).
2. `git log --oneline -15` + `git tag` pour savoir où on en est.
3. Ouvrir la section du jalon ci-dessous (`## M0`…`## M3`) et suivre **strictement** :
   spec + critères de fin. Ne rien ajouter au-delà.
4. Terminer par : tests verts (`node --test`), commit, tag (`git tag m0`…), puis push
   (`git push origin main --tags` — cf. § GitHub d'`AGENTS.md`).
5. Mettre à jour la section « État » de `AGENTS.md` et la ligne du projet dans
   `PROJETS.md` (racine workspace).

## Prompt prêt à copier (une conversation par jalon)

> Dans le workspace, projet `incremental/` (jeu « Ondes Courtes »). Lis `AGENTS.md`,
> `docs/GDD.md` et `docs/WORKFLOW.md`, puis vérifie l'état avec git.
> Lance le développement du jalon **M[X]** selon la spec du WORKFLOW, sans dépasser le
> périmètre. Termine par tests + commit + tag.

---

## M0 — Squelette jouable

**Prompt** : « Lance le jalon M0 du projet `incremental/` (Ondes Courtes) selon
`docs/WORKFLOW.md`. »

**Périmètre exact** :
- `index.html` + `src/{main,state,economy,ui,data}.js` selon la structure du GDD §3.
- Boucle de jeu : tick 10 Hz (`requestAnimationFrame` ou `setInterval`, pas les deux).
- Ressource **Signal** + clic « Accorder le récepteur » (+1 Signal, avec palier +0,5
  débloqué plus tard — pas en M0).
- **2 générateurs** : `gen_0` Récepteur artisanal (coût 10, prod 0,1/s) et
  `gen_1` Parabole (coût 100, prod 1/s). Coûts `base × 1.15^possédés`.
- UI français minimale : compteur Signal, prod/s, liste des 2 générateurs avec coût
  et bouton d'achat (désactivé si insuffisant).
- **Save** : `localStorage` clé `ondes-courtes.save.v1`, autosave 10 s + `beforeunload`,
  chargement au démarrage. **Pas d'offline progress en M0.**
- Git : `git init` si nécessaire, commit initial, puis commit M0 + tag `m0`.

**Tests (node --test)** : coût générateur (×1,15), production totale, aller-retour
save/load (état sérialisable = JSON pur).

**Critère de fin** : ouvrir `index.html` via `python3 -m http.server`, jouer 5 min,
rafraîchir la page → progression conservée. Tests verts. Tag `m0` posé.

---

## M1 — Économie complète

**Prompt** : « Lance le jalon M1 du projet `incremental/` (Ondes Courtes) selon
`docs/WORKFLOW.md`. »

**Périmètre exact** :
- Les **8 générateurs** du GDD §4.3 (déblocage progressif : le générateur n-apparaît
  qu'au palier qui le précède, ou dès qu'on peut visionner son coût — choice : déverrouiller
  à 50 % du coût du précédent atteint une fois).
- Ressource secondaire **Détection**, débloquée au palier 3, produite à 10 % de la
  prod Signal (formule exacte à figer dans `economy.js` + test).
- **~30 upgrades** (`data.js`) : ×2 par générateur (seuils 5/25/50/100 possédés),
  quelques ×2 global en Détection.
- **Paliers** (milestones) : ~10 objectifs (atteindre X Signal, posséder N d'un
  générateur…) avec bonus +5 % de prod et déblocage de la ligne suivante.
- **Offline progress** : au chargement, `tempsécoulé × prod/s × 0,5`, plafonné 8 h,
  écran « Pendant votre absence… » (texte français).
- Notations abrégées des nombres (K, M, B, T…) — lisibilité >1000.
- UI : onglets Générateurs / Upgrades / Paliers, empilés sur mobile (<640 px).

**Tests** : coût ×1,15 sur les 8 générateurs, production avec upgrades, calcul offline
(0 s → 0, 8 h → plafonné, 1 h → demi-rythme), déblocage des paliers.

**Critère de fin** : premier run bouclable en ~1 h de jeu (simulé ou réel), tests verts,
tag `m1`.

---

## M2 — Prestige + équilibrage

**Prompt** : « Lance le jalon M2 du projet `incremental/` (Ondes Courtes) selon
`docs/WORKFLOW.md`. »

**Périmètre exact** :
- **Prestige « Redéploiement »** : débloqué à ~1 M Signal. Reset Signal/antennes/
  upgrades ; gain de **Fragments de réseau** = `⌊cubicRoot(signalTotal / 1e6)⌋`
  (affiner si la courbe est mauvaise — c'est le rôle du simulateur).
- Chaque fragment : **+2 % de production permanente** (appliqué dans `economy.js`).
- Écran de prestige : ce que je gagne, ce que je perds, bouton de confirmation.
- **Simulateur d'équilibrage** : script Node (`tests/sim.mjs` ou `tools/sim.mjs`) qui
  joue une partie « raisonnablement optimal » et mesure la durée de chaque run.
  Ajuster `data.js` pour : run 1 = 60–120 min, run 2 ≈ run 1 × 0,6, run 3 ≈ run 2 × 0,6.
- Mécanique de run 3 : « bands » — réaffecter des fragments entre prod et Détection
  (UI simple : deux sliders ou deux boutons +/−).

**Tests** : formule de fragments, bonus permanent, simulateur (durées dans les bornes).

**Critère de fin** : run 2 réellement plus rapide (mesuré par le simulateur), tests
verts, tag `m2`.

---

## M3 — Polish

**Prompt** : « Lance le jalon M3 du projet `incremental/` (Ondes Courtes) selon
`docs/WORKFLOW.md`. »

**Périmètre exact** :
- **Spectrogramme canvas** : unique élément animé (ondes du signal, fréquence au fil
  du temps), sobriome respecting `prefers-reduced-motion`.
- **Audio** : bip discret par achat (Web Audio, oscillateur, zéro fichier) + bouton mute.
- **Export/import JSON** : bouton « copier » / zone « coller », validation types+bornes,
  migration de version de save (conversion douce ou reset demandé, jamais de crash).
- **Automatisation** (récompense late-game) : auto-achat du générateur le moins cher,
  auto-clic — débloqués par upgrades.
- Validation mobile : boutons ≥ 44 px, portrait utilisable, test réel navigateur.
- Auto-achat : non en M3 si le temps manque — trancher à ce moment-là.

**Critère de fin** : jeu jouable au téléphone, save robuste (export→import→continuer),
tests verts, tag `m3`.

---

## Hors périmètre (ne jamais faire sans demande)

- Déploiement web, compte, classement, analytics.
- Thème 3D (écarté V1 — voir GDD en-tête).
- Refactorer un jalon terminé pour « améliorer » autre chose : noter dans une issue
  locale (`docs/TODO.md` si ça devient nécessaire) et continuer.
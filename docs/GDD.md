# GDD — **ONDES COURTES** (dossier : `incremental/`)

> Statut : **validé 2026-12-30** — thème A (SIGNAL) retenu, nom **Ondes Courtes**,
> multi-fichiers confirmé, UI en français. Rien n'est engagé côté code : le développement
> se fait jalon par jalon (voir `docs/WORKFLOW.md`).
> Jeu personnel, non commercial. Inspiré des conventions du genre idle/incremental
> (Cookie Clicker, Universal Paperclips, NGU, A Dark Room, Kittens Game, Sandcastle Builder).
> Note : une version 3D a été envisagée mais écartée pour la V1 ; piste future possible
> (moteur découplé des données, cf. §3).

---

## 1. Vision

Un jeu incrémental jouable dans le navigateur, **local-first, sans build ni dépendance**,
où le plaisir vient de la montée exponentielle : chaque clic initial devient un système,
chaque système devient une ressource, et le *prestige* relance la boucle avec un angle
nouveau. Objectif de session : 5–15 min de jeu actif, puis laisser tourner (offline),
revenir pour optimiser.

Différence avec `fragment-protocole/` (déjà dans le workspace) : celui-ci est un
incrémental **narratif** à fichier unique, ambiance protocole/factice. Ici on vise un
incrémental **système** : profondeur économique d'abord, narrative légère en habillage.

---

## 2. Thème — **SIGNAL** (retenu 2026-12-30)

On capte des signaux radio perdus. On clique pour « accorder » le récepteur, on construit
des antennes, des arrays, des stations orbitales, des sondes deep-space. Chaque palier
débloque une mécanique. Prestige = « Redéploiement du réseau ».

Pourquoi ça marche : la détection est naturellement exponentielle (plus d'antennes →
plus de signaux), univers neutre, imagery facile (ondes, spectrogrammes, canvas).

**Nom du jeu : « Ondes Courtes »** (règle du domaine radio, français, évocateur).
Le thème reste découplé du moteur : `data.js` portera les noms, le moteur ne connaît
que des identifiants (`gen_0`…`gen_7`, `res_signal`…).

---

## 3. Stack technique

Choix : **même philosophy que `fragment-protocole/` mais multi-fichiers, sans build.**

- **HTML + CSS + JS vanilla** (ES modules), zéro dépendance, zéro framework.
- **Pas de bundleur** : ouverture via un petit serveur statique (`python3 -m http.server`)
  ou fichier unique en fin de vie si tout tient dedans.
- **Sauvegarde** : `localStorage` (autosave ~10 s + avant fermeture), export/import JSON
  (même pattern zod-less que les autres projets du workspace, simple `JSON.parse` + garde-fous).
- **Progression offline** : horodatage de sauvegarde, calcul du rendement au retour,
  plafonné (ex. 8 h) — voir §6.
- **Structure prévue** :

```
incremental/
├── index.html
├── src/
│   ├── main.js        # boucle de jeu (requestAnimationFrame + tick 10 Hz)
│   ├── state.js       # état sérialisable, save/load, export/import
│   ├── economy.js     # formules : coûts, production, prestige (pur, testable)
│   ├── ui.js          # rendu DOM
│   └── data.js        # générateurs, upgrades, paliers (données pures)
├── tests/
│   └── economy.test.mjs   # node --test, sans framework
└── docs/GDD.md
```

`economy.js` et `data.js` sont **purjs sans DOM** → testables en Node, équilibrage simulable.

---

## 4. Gameplay complet

### 4.1 Boucle de base

```
Cliquer (action manuelle) → ressource principale → acheter générateurs
→ production/s → acheter upgrades (multiplicateurs, déblocages)
→ paliers (milestones) → prestige → multiplicateur permanent → boucle plus rapide
```

### 4.2 Ressources

- **Signal** (ressource principale, accumulée, produite par les antennes).
- **Détection** (ressource secondaire, « points de science », produite plus lentement,
  sert aux upgrades de bout de course). Débloquée au palier 3.
- **Antennes** (compteur de générateurs, achetable, coût croissant ×1.15).

### 4.3 Generators (8 au total, déblocage progressif)

| Palier | Générateur | Coût base | Prod/s base | Rôle |
|--------|-----------|-----------|-------------|------|
| 0 | Récepteur artisanal | 10 | 0,1 | tutoriel |
| 1 | Parabole | 100 | 1 | early |
| 2 | Array linéaire | 1 100 | 8 | mid-early |
| 3 | Station haute altitude | 12 000 | 47 | mid |
| 4 | Répartiteur orbital | 130 000 | 260 | mid-late |
| 5 | Sonde deep-space | 1,4 M | 1 400 | late |
| 6 | Constellation | 20 M | 7 800 | pre-prestige |
| 7 | Interféromètre planétaire | 330 M | 44 000 | prestige chase |

(Chiffres inspirés de la courbe Cookie Clicker : coût ×1,15^nb, prod ×~5,5 par palier.)

### 4.4 Upgrades

- ~30 upgrades : ×2 sur un générateur (débloqués à 5/25/50/100 possédés),
  ×2 global (coûteux, en Détection), déblocages de mécaniques (offline, auto-clic…).
- Chaque upgrade est une **décision** : coût en Signal vs coût en Détection.

### 4.5 Paliers (milestones)

Objectifs simples affichés (« atteindre 1 000 Signal », « posséder 25 Paraboles »)
qui débloquent la ligne suivante + donnent un petit bonus (±5 %). Rôle : structure
et sense of progress (référence : système de succès des incremental games).

### 4.6 Prestige — « Redéploiement »

- Débloqué à ~1 M Signal (premier run ≈ 1–2 h de jeu).
- On remet à zéro Signal/antennes/upgrades, on gagne des **Fragment de réseau**
  (-devise prestige) : `fragments = ⌊cubicRoot(signalTotal / 1e6)⌋` (formule à affiner).
- Chaque fragment : **+2 % de production permanente**.
- Objectif : run 2 ≈ 3× plus rapide, run 3 débloque une mécanique nouvelle
  (ex. « bands » : réaffecter des fragments entre production et Détection).

### 4.7 Offline progress

Au chargement : `tempsécoulé × prod/s × 0,5` (half-rate), plafonné à **8 h**,
avec un écran « Pendant votre absence… » (référence NGU/Anti-Idle). Pas de timer
punitif : le jeu doit rester jouable à son rythme.

### 4.8 Automatisation (late game)

Débloquée par upgrades : auto-achat du générateur le moins cher, auto-clic.
L'automatisation est une **récompense**, pas une obligation — le jeu reste jouable
en mode « je regarde monter les courbes ».

---

## 5. Style

- **Visuel** : sobre, terminal/oscilloscope — fond sombre (#0d1117-ish), vert phosphore
  unique + un accent ambre. Spectrogramme animé en canvas (l'onde du signal capté)
  comme unique élément décoratif animé.
- **Typo** : monospace système (`ui-monospace, monospace`), pas de police embarquée.
- **UI** : une colonne, trois zones — compteur principal en haut, liste générateurs
  au centre, upgrades/paliers en onglets à droite (empilé sur mobile). Pas d'art :
  des nombres et des formes. Lisibilité avant décoration.
- **Audio** : 1 bip discret par achat (Web Audio, oscillateur, zéro fichier). Option mute.
- **Responsive** : utilisable sur téléphone (jouable en portrait, boutons ≥ 44 px).

---

## 6. Équilibrage — formules de référence

- Coût générateur : `base × 1.15^possédés` (générique du genre).
- Production : `Σ (base_prod × nb × multiplicateurs) × (1 + 0.02 × fragments)`.
- Courbe cible : premier générateur à ~10 clics, premier prestige en 60–120 min,
  chaque prestige suivant ~40 % plus court.
- `economy.js` expose des fonctions pures → script de simulation Node pour vérifier
  les temps de run avant même de coder l'UI.

---

## 7. Sauvegarde & robustesse

- Autosave `localStorage` (clé `incremental.signal.save.v1`), versionné.
- Export/import : bouton « copier le JSON » / « coller un JSON » (validation minimale :
  types + bornes, jamais de `eval`).
- Migration : si la version de save change, conversion douce ou reset demandé
  (jamais de crash au load).
- Anti-triche local : non requis (jeu personnel, pas de classement).

---

## 8. Analyse du genre (synthèse de recherche)

Sources : Wikipedia « Incremental game », documentation Idle Game Maker (Orteil),
connaissance du domaine (r/incremental_games).

- **Naissance** : Progress Quest (2002), parodie de MMO → clic → auto → satisfaction.
- **Mécaniques clés** (Wikipedia) : accumulation incrémentale, coûts exponentiels
  croissants, automatisation, prestige (« New Game Plus »), succès/paliers pour la
  rétention, offline progress pour le respect du temps du joueur.
- **Pourquoi ça fonctionne** : le genre reproduit des patterns réels (« je reviens
  quand j'ai assez ») et donne de l'autonomie au joueur (PECORELLA, cité par Wikipédia).
- **Pièges à éviter** : grind sans décision (upgrades = choix, pas corvée),
  chiffres illisibles (>1e12 → notations abrégées K/M/B…), prestige trop rare.
- **Ce qu'oncopie** : la boucle Cookie Clicker, la clarté d'Universal Paperclips,
  l'offline de NGU, la tension « un seul chiffre qui monte » d'A Dark Room.

---

## 9. Roadmap prévue (pas engagée — le GDD d'abord)

| Jalon | Contenu | Critère de fin |
|-------|---------|----------------|
| **M0** | Squelette : état, tick, clic, 2 générateurs, save | On peut jouer 5 min et recharger sans perdre |
| **M1** | Économie complète : 8 générateurs, upgrades, paliers, offline | Premier run bouclé en ~1 h |
| **M2** | Prestige + fragments + simulation d'équilibrage Node | Run 2 plus rapide, chiffres tenus |
| **M3** | Polish : canvas, audio, export/import, mobile | Jouable au téléphone, save robuste |

---

## 10. Décisions actées (2026-12-30)

1. **Thème** : A — SIGNAL ✅
2. **Nom** : **Ondes Courtes** ✅ (choix agent, validé par session)
3. **Structure** : multi-fichiers ES modules ✅ (recommandé et retenu)
4. **Langue UI** : français ✅
5. **3D** : écartée pour la V1, possible plus tard (moteur découplé) ✅

Le développement suit `docs/WORKFLOW.md` : **une conversation par jalon** (M0, M1, M2, M3),
chaque jalon se termine par un commit Git tagué pour pouvoir reprendre froid.
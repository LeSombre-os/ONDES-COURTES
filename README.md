# 📡 Ondes Courtes

*Un jeu incrémental/idle dans le navigateur — thème SIGNAL, local-first, zéro dépendance.*

Vous captez des signaux radio perdus. Vous cliquez pour accorder le récepteur, vous
construisez des paraboles, des arrays, des stations orbitales, des sondes deep-space.
Chaque palier débloque une mécanique, chaque prestige relance la boucle avec un angle
nouveau. Session type : **5–15 min de jeu actif**, puis on laisse tourner (offline),
on revient pour optimiser.

- **Jouable en ligne** : aucun — le jeu est 100 % local (voir [Lancer](#-lancer-le-jeu)).
- **UI 100 % français**, style terminal/oscilloscope : fond sombre, vert phosphore,
  spectrogramme animé en canvas.
- HTML/CSS/JS vanilla, ES modules, **aucun build, aucune dépendance**.

---

## 🚀 Lancer le jeu

Aucune installation. Depuis la racine du dossier :

```bash
python3 -m http.server 8000
```

Puis ouvrir <http://localhost:8000/> — sur ordinateur comme sur mobile.

> ⚠️ Un serveur HTTP est nécessaire : les modules ES ne se chargent pas en `file://`.
> Toute dépendance est nulle, le dossier peut vivre sur une clé USB ou un NAS.

---

## 🕹️ Comment jouer

### La boucle de base

```
Cliquer « Accorder le récepteur » (+1 Signal)
   → acheter des générateurs → production/s
   → acheter des upgrades (multiplicateurs, déblocages)
   → franchir les paliers (mécaniques + bonus)
   → 1 M Signal : Redéploiement (prestige) → Fragments permanents
   → boucle suivante plus rapide
```

### Les ressources

| Ressource | Rôle |
|-----------|------|
| **Signal** | Ressource principale. Produite par les générateurs, sert à tout acheter. |
| **Détection** | « Points de science » (10 % de la prod Signal), débloquée au palier 3. Sert aux upgrades globaux et à l'automatisation. |
| **Fragments de réseau** | Devise prestige. Gagnés au Redéploiement, **+2 % de production permanente chacun**. |

### Les générateurs (8, déblocage progressif)

Un générateur apparaît dès que vous avez capté **50 % de son coût de base**. Coût :
`base × 1,15^possédés` — le classique du genre.

| # | Générateur | Coût base | Prod/s | Rôle |
|---|------------|-----------|--------|------|
| 1 | Récepteur artisanal | 10 | 0,1 | Tutoriel |
| 2 | Parabole | 100 | 1 | Début |
| 3 | Array linéaire | 1 100 | 8 | Milieu débutant |
| 4 | Station haute altitude | 12 000 | 47 | Milieu |
| 5 | Répartiteur orbital | 130 000 | 260 | Milieu-fin |
| 6 | Sonde deep-space | 1,4 M | 1 400 | Fin |
| 7 | Constellation | 20 M | 7 800 | Pré-prestige |
| 8 | Interféromètre planétaire | 330 M | 44 000 | Traque du prestige |

### Les paliers (10, +5 % de production chacun)

Des objectifs simples — « captter 100 Signal », « posséder 25 Paraboles » — qui
structurent la progression. Le **palier 3 (1 000 Signal)** débloque la ressource
**Détection**. Rien à stocker : les paliers se dérivent de votre état.

### Les upgrades (36)

- **32 upgrades par générateur** : ×2 sur sa production, débloqués à 5 / 25 / 50 /
  100 exemplaires possédés, payés en Signal.
- **4 upgrades globaux** : ×2 sur *toute* la production, payés en Détection
  (« Protocole d'analyse », « Bande passante élargie », « Réseau de capteurs »,
  « Interférométrie adaptative »).

Chaque upgrade est une **décision** : Signal ou Détection ? C'est là que se cache la
profondeur du jeu.

### Le prestige — « Redéploiement » 🔄

Débloqué à **1 M Signal** (premier run ≈ 1–2 h). Vous réinitialisez Signal,
générateurs et upgrades, mais vous conservez paliers, Détection et Fragments :

```
Fragments gagnés = ⌊ signalTotal / 1 000 000 000 ⌋
Chaque fragment  = +2 % de production permanente
```

La courbe a été **affinée par simulateur** (`tools/sim.mjs`) : la racine cubique du
GDD initial donnait des runs 2 parfois plus lents ; le linéaire avec un seuil de
30 fragments donne des runs nettement plus courts (run 1 = 75 min, puis 38 → 28 →
22 min en simulation).

**Run 3 et + : les bands.** À partir de 2 prestiges, vous pouvez réaffecter vos
Fragments entre production et Détection (boutons +/−) — un second levier
d'optimisation pour les runs avancés.

### Progression offline 💤

Vous fermez le jeu ? Au retour, un écran « Pendant votre absence… » crédite
`temps écoulé × prod/s × 0,5`, **plafonné à 8 h**. Pas de timer punitif : le jeu
reste jouable à votre rythme.

### Automatisation (late-game) 🤖

Une récompense, pas une obligation — le jeu reste excellent en mode « je regarde
monter les courbes ». Deux upgrades en Détection :

- **Pilote automatique** (500 Détection) : achète le générateur le moins cher dès
  que possible.
- **Doigt mécanique** (2 500 Détection) : accorde le récepteur automatiquement
  (+10 Signal/s).

---

## 💾 Sauvegarde

- **Autosave** dans `localStorage` (clé versionnée `ondes-courtes.save.v1`), toutes
  les ~10 s et à la fermeture.
- **Export/import JSON** : section « Sauvegarde » en bas de page — copiez le JSON,
  collez-le ailleurs ou sur un autre appareil. Validation complète au chargement :
  types, bornes, version — **jamais de crash**, un format inconnu demande un reset.

---

## 🧪 Tests & outillage

```bash
node --test                    # 30 tests (économie, prestige, save, polish)
node tools/sim.mjs              # simulateur d'équilibrage (bot 10 Hz)
node tools/sim.mjs --prestiges 4 --seuil 30   # 4 prestiges, seuil 30 fragments
```

- `src/economy.js` et `src/data.js` sont **sans DOM** → l'économie entière est
  testable et simulable en Node.
- Piège Node ≥ 22 : ne pas passer `tests` comme argument (`node --test tests` échoue
  en MODULE_NOT_FOUND) ; `node --test` seul fonctionne.

---

## 🗂️ Architecture

```
incremental/
├── index.html                  # page unique, favicon inline
├── src/
│   ├── main.js                 # boucle de jeu (tick 10 Hz)
│   ├── state.js                # état sérialisable, save/load, export/import
│   ├── economy.js              # formules pures : coûts, prod, prestige, autoBuy
│   ├── ui.js                   # rendu DOM (4 onglets)
│   ├── data.js                 # générateurs, upgrades, paliers (données pures)
│   ├── audio.js                # bip Web Audio + mute persisté (zéro fichier)
│   └── spectrogram.js          # onde canvas, reduced-motion → statique
├── tests/*.test.mjs            # node --test, sans framework
├── tools/sim.mjs               # simulateur d'équilibrage
└── docs/{GDD,WORKFLOW}.md      # design + règles de développement
```

Le thème est **découplé du moteur** : `data.js` ne connaît que des identifiants
(`gen_0`…`gen_7`), les noms vivent dans les données. Changer d'univers = changer un
fichier.

---

## 📖 Documentation

| Document | Contenu |
|----------|---------|
| [`docs/GDD.md`](docs/GDD.md) | Design complet : thème, gameplay, équilibrage, style, analyse du genre. |
| [`docs/WORKFLOW.md`](docs/WORKFLOW.md) | Règles de développement + jalons M0→M3 (tous livrés). |
| [`AGENTS.md`](AGENTS.md) | Contexte projet, état des jalons, procédure GitHub. |

---

## 📜 Licence & statut

Projet personnel, **non commercial**. Inspiré des conventions du genre idle/incremental
(Cookie Clicker, Universal Paperclips, NGU, A Dark Room). Développé jalon par jalon
(M0 squelette → M3 polish), chaque jalon tagué sur GitHub : `m0`, `m1`, `m2`, `m3`.

**Le jeu est complet — les 4 jalons sont livrés.** Bon signal. 📡
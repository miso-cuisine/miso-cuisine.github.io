# Modifier MISO

MISO est un site tout simple, hébergé gratuitement sur GitHub Pages : https://miso-cuisine.github.io
Il n'y a rien à installer ni à compiler. Une modification enregistrée sur GitHub est en ligne au bout d'une minute environ.

---

## 1. D'abord : est-ce que ça se fait dans l'appli, sans code ?

| Je veux… | Où dans l'appli |
|---|---|
| Ajouter une recette | bouton **+** en haut (par adresse, texte copié, photo ou à la main) |
| Modifier une de **mes** recettes (titre, photo, ingrédients, étapes…) | fiche de la recette → **Modifier** |
| Modifier une recette **du catalogue** | sa fiche → **Ma version** (crée ma copie modifiable) |
| Retirer une recette du catalogue que je n'aime pas | sa fiche → **Retirer du catalogue** ; pour la remettre : **Réglages** (roue dentée en haut) → **Tout remettre** |
| Changer la photo d'un plat | **Je l'ai faite** avec une photo (elle passe devant), ou **Modifier** → champ Photo |
| Noter, mettre en favori, écrire une note perso | sur la fiche de la recette |
| Mode Mambo / Thermomix / casserole | sur la fiche de la recette (il est retenu) |
| Envoyer une recette par WhatsApp, e-mail ou SMS | fiche de la recette → **Envoyer** (la personne l'ouvre dans MISO et peut l'enregistrer) |
| Envoyer l’appli à quelqu’un | **Réglages** → **Envoyer MISO à quelqu’un** |
| Mode robot par défaut, nombre de personnes par défaut, unité des liquides (ml / cl) | **Réglages** → Cuisine |
| Inviter quelqu’un dans la famille | **Réglages** (roue dentée en haut) → Famille → **Inviter quelqu'un** / **Envoyer MISO à quelqu'un** |
| Partage en famille | **Réglages** (roue dentée en haut) → Famille |
| Mon prénom ou pseudo (affiché sur mes recettes) | **Réglages** → Mon profil |
| Voir les recettes de la famille, ou d'une personne | Catalogue → **Famille**, puis la ligne **Par** (prénoms) |
| Sauvegarder ou remettre mes recettes | **Réglages** (roue dentée en haut) → Sauvegarder dans un fichier / Importer une sauvegarde |
| Changer l'adresse du relais Cloudflare | **Réglages** (roue dentée en haut) → Adresse du relais |

Si c'est dans ce tableau, inutile de toucher au code.

---

## 2. Modifier le code avec Claude (même la version gratuite)

1. Ouvrir une conversation avec Claude et **coller le message ci-dessous**, puis écrire sa demande.
2. Claude répond avec : **le fichier**, **le texte exact à chercher** et **le texte qui le remplace**.
3. Sur GitHub : ouvrir le dépôt `miso-cuisine/miso-cuisine.github.io`, cliquer sur le fichier, puis sur le **crayon** (Edit).
4. **Ctrl+F** (sur téléphone : menu ⋮ → Rechercher) pour trouver le texte, le remplacer, puis **Commit changes**.
5. Toujours aussi : dans `sw.js`, augmenter le numéro `miso-v…` de 1 (ex. `miso-v19` → `miso-v20`).
6. Attendre 1 à 2 minutes, puis vérifier l'onglet **Actions** du dépôt : rond **vert** = tout va bien ; **rouge** = cliquer dessus, le message dit quel fichier corriger (le coller à Claude).

### Message à coller au début de la conversation avec Claude

```
Tu m'aides à modifier MISO, mon appli de recettes (site statique sur GitHub Pages : https://miso-cuisine.github.io, dépôt miso-cuisine/miso-cuisine.github.io). Je ne suis pas développeur. Lis d'abord le guide : https://raw.githubusercontent.com/miso-cuisine/miso-cuisine.github.io/main/CLAUDE.md (et le fichier concerné en remplaçant CLAUDE.md par son nom, ex. js/catalogue.js). Si tu ne peux pas ouvrir ces liens, demande-moi de te coller le passage. Réponds en français simple. Pour chaque modification donne : le fichier, le texte exact à chercher avec Ctrl+F, et le texte complet qui le remplace. Ne me demande jamais de coller un fichier entier.
```

---

## 3. Les fichiers (où est quoi)

| Fichier | Contenu |
|---|---|
| `js/reglages.js` | **Réglages simples** : adresse du relais, taille des photos, Firebase |
| `js/recettes.js` | **Catalogue** : une ligne `B(...)` par recette (le format est expliqué en haut du fichier) |
| `miso.css` | Apparence : couleurs (au début : `--aub` pétrole, `--sun` jaune, `--tom` orange, `--leaf` vert), tailles, marges |
| `index.html` | Squelette de la page : barre du haut et ses boutons |
| `js/outils.js` | Catégories et leurs couleurs (`CATS`), viandes (`PROT`), budgets, saisons, légumes de saison (`SEASONAL`), icônes, dessins des plats |
| `js/catalogue.js` | Accueil et catalogue : titre « Ce soir, on cuisine quoi ? », filtres, tri, cartes |
| `js/fiche-recette.js` | Fiche d'une recette, mode pas à pas, commandes vocales (`voiceCmd`) |
| `js/minuteurs.js` | Minuteurs |
| `js/ajout-recette.js` | Formulaire d'ajout, lecture d'un texte de recette collé (`localParse`) |
| `js/frigo.js` | « Mon frigo » et idées Claude / Gemini (`askGemini`) |
| `js/remplacements.js` | Remplacements d'ingrédients (`SUBS`), mode casserole |
| `js/courses-menus.js` | Liste de courses et rayons (`RAY`), menus de la semaine |
| `js/robot-ingredients.js` | Conversion Thermomix → Mambo, lecture des quantités et unités (`UNIT`) |
| `js/partage-sauvegarde.js` | « Je l'ai faite », fiche image, sauvegarde |
| `js/appli-installee.js` | Appli installée : caméra, voix, import par adresse (`fromHTML`), photos, scan papier |
| `js/famille.js` | Partage en famille (Firebase) |
| `js/reglages-ecran.js` | Écran Réglages (roue dentée) |
| `js/profil.js` | Prénom, admin / invité, auteur des recettes, droits de modification |
| `js/envoyer.js` | Bouton Envoyer (recette par lien), invitations, liens reçus `#recette=` et `#famille=` |
| `js/routeur.js` | Navigation entre écrans et réaction aux boutons |
| `js/donnees.js` | Enregistrement des données sur le téléphone |
| `sw.js` | Hors connexion et mises à jour (`VERSION` à augmenter, liste `CORE`) |
| `relais-cloudflare.js` | Copie du code du relais Cloudflare (le vrai est sur dash.cloudflare.com) |

---

## 4. Demandes courantes

| Demande | Fichier | Texte à chercher (Ctrl+F) |
|---|---|---|
| Ajouter une recette au catalogue | `js/recettes.js` | ajouter une ligne `B(...)` tout à la fin du fichier (Claude l'écrit) |
| Corriger une recette du catalogue | `js/recettes.js` | son titre, ex. `Blanquette de veau` |
| Changer une couleur | `miso.css` | `--aub:` (ou `--sun:`, `--tom:`, `--leaf:`) |
| Changer un texte de l'accueil | `js/catalogue.js` | le texte affiché |
| Ajouter un remplacement d'ingrédient | `js/remplacements.js` | `const SUBS=[` |
| Ranger un ingrédient dans un autre rayon | `js/courses-menus.js` | `const RAY=[` |
| Mettre ou enlever une recette du filtre Healthy | `js/reglages.js` | `healthyAjouter` / `healthyRetirer` (y mettre l'identifiant, le nom après `#r-` dans l'adresse) |
| Ajouter un légume de saison | `js/outils.js` | `const SEASONAL=` |
| Ajouter un mot pour la commande vocale | `js/fiche-recette.js` | `function voiceCmd` |
| Ajouter une unité (ex. « gobelet ») | `js/robot-ingredients.js` | `const UNIT=` |
| Ajouter une page ou un fichier js | nouveau fichier dans `js/` + une ligne `<script src="js/…"></script>` dans `index.html` + l'ajouter dans `CORE` de `sw.js` | |

---

## 5. Si quelque chose casse

- **L'appli affiche une page blanche** : regarder l'onglet **Actions** (le message rouge dit quel fichier). Sinon, sur GitHub, ouvrir le fichier modifié → **History** → dernière modification → bouton **…** → *Revert* (ou demander à Claude de réécrire le passage d'avant).
- **La modification n'apparaît pas sur le téléphone** : vérifier que `miso-v…` a bien été augmenté dans `sw.js`, puis fermer et rouvrir l'appli (deux fois si besoin).
- **Les données ne risquent rien** : recettes, notes et menus sont sur le téléphone (et dans Firebase pour la famille), pas dans le code.

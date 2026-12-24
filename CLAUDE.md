# MISO : consignes pour Claude (à lire en premier)

Appli web de recettes de Gabriel LAVEAU (kinésithérapeute, **pas développeur**), pour lui et sa famille.
Site **statique** sur GitHub Pages : https://miso-cuisine.github.io (dépôt `miso-cuisine/miso-cuisine.github.io`, branche `main`).
**Ni compilation, ni npm, ni framework** : HTML, CSS et JavaScript « classique » (pas de modules) servis tels quels.
Gabriel modifie les fichiers dans l'éditeur de GitHub, souvent sur téléphone, parfois avec Claude gratuit (pas d'accès au dépôt : il donne un lien « Raw » ou colle un passage).

## Règles absolues
1. **Répondre en français simple.**
2. **D'abord vérifier si ça se fait dans l'appli, sans code** (MODIFIER.md, partie 1). Si oui, expliquer où appuyer.
3. **Modifications chirurgicales** : pour chaque changement, donner le fichier, le **texte exact à chercher** (Ctrl+F) et le **texte complet qui le remplace**. Ne jamais demander de coller un fichier entier (`js/recettes.js` fait plus de 120 Ko).
4. Avant de proposer une modification, **lire le passage concerné** (lien Raw : `https://raw.githubusercontent.com/miso-cuisine/miso-cuisine.github.io/main/<fichier>`, ou demander à Gabriel de coller les lignes autour du texte cherché). Ne jamais inventer le contenu d'un fichier.
5. Après chaque modification : **augmenter `const V='miso-vNN'` dans `sw.js`** de 1.
6. **Tout doit rester gratuit** (pas de service payant, pas de clé payante).
7. Garder le visuel actuel (couleurs du logo : pétrole `#0f3036`, jaune, orange, vert, fond crème). Pas de refonte graphique.
8. Ne jamais écrire de mot de passe, de clé secrète ni de code de connexion dans le code. La clé Gemini est un secret du relais Cloudflare (`GEMINI_KEY`), jamais dans le dépôt.
9. La vérification automatique (onglet **Actions**, « Vérifier le site », script `.github/verifier.mjs`) contrôle la syntaxe de chaque fichier, la liste des fichiers et le format du catalogue. Si elle est rouge, son message dit quoi corriger.

## Fonctionnement à connaître
- La page `index.html` charge les fichiers `js/*.js` **dans l'ordre** des balises `<script src>` ; ils partagent les mêmes noms (constantes et fonctions de haut niveau). Un nom ne doit **jamais** être déclaré deux fois. Un fichier ne peut utiliser **au chargement** qu'un nom déclaré dans un fichier précédent (dans une fonction appelée plus tard, n'importe quel nom).
- La même page sert aussi de version claude.ai (artefact) : `const PWA=!(window.claude&&window.claude.use)` vaut `true` sur le site installé. La version claude.ai est fabriquée par Claude (abonnement payant) en réunissant les fichiers ; Gabriel n'a pas à s'en occuper.
- Données de l'utilisateur : sur le téléphone (`localStorage`, clés `rtop.*` ; photos du catalogue dans IndexedDB `miso-photos`) ; en famille : Firestore `familles/<code>/items` (projet Firebase gratuit `miso-famille`). Le code ne contient aucune donnée personnelle.
- Relais Cloudflare (`REGLAGES.relais`) : `GET ?url=…` renvoie une page web (import par adresse, photos) ; `POST {prompt}` interroge Gemini. Seul `https://miso-cuisine.github.io` y a droit (à recoller sur dash.cloudflare.com après chaque modification de `relais-cloudflare.js`).
- État global : objet `S` (`js/donnees.js`). Recettes : `BASE` (catalogue, `js/recettes.js`) + `S.mine` (recettes de l'utilisateur). `get(id)`, `all()`, `saveRecipe(o)`, `saveMeta(id,patch)` (note, favori, `hide`…).
- Profils (`js/profil.js`) : pas de compte ; chaque téléphone a un identifiant `ME` et un prénom (`lsGet('nom')`, unique dans la famille). En famille, un document `kind:'u'` par membre (`role` : `admin` = celui qui a créé la famille, sinon `invite`). Les recettes ajoutées portent `by` (prénom) et `byId`. Modifier ou supprimer une recette de la famille : son auteur ou l'admin (`canEdit`).
- Écrans : `route()` dans `js/routeur.js` lit l'adresse (`#`, `#r-<id>`, `#semaine`, `#courses`, `#frigo`, `#importer`, `#nouvelle`, `#modifier-<id>`) ; les clics passent par des attributs `data-a`, `data-k`… traités dans `js/routeur.js`.
- Petits outils : `$`, `$$`, `esc()` (toujours échapper le texte inséré en HTML), `toast(texte)`, `I('icone')`, `lsGet/lsSet`.
- Format d'une recette du catalogue : expliqué en commentaire en haut de `js/recettes.js`. Recettes en français, quantités précises, étapes courtes ; robot : notation « 5 min / 100°C / vitesse 1 ».

## Carte des fichiers
Voir **MODIFIER.md**, parties 3 (fichiers) et 4 (demandes courantes avec le texte à chercher).

# Vitrine « Devenir testeur » (Vite, JS sans framework)

Source de la page https://byzirtox.github.io/jeux-krimolux-pages/testeurs/ ; le build écrit dans `../testeurs/`.

- `npm ci` puis `npm run build` : vide `../testeurs/` (sauf `jeux.json` et `compteurs.json`) et régénère la page. Il faut committer aussi le contenu de `testeurs/`.
- `npm run verifier` : Chromium, 5 tailles d'écran, 46 langues, liens, compteurs, filtres, bouton iPhone (écrit dans `../sortie/`, ignoré par git).
- Textes : `public/langues/<code>.json` (mêmes clés que `en.json` dans les 46 langues, sinon `verifier` échoue). Images : `public/images/`, `public/icones/`.
- Données : `../testeurs/jeux.json` se modifie à la main, sans rebuild. **Lien iPhone : champ `iphone` de chaque jeu (URL `https://` App Store ou TestFlight), vide = pas de bouton iPhone ; dès qu'il est rempli, le bouton « Sur iPhone » apparaît sur la carte et la FAQ iPhone change.**
- Images facultatives branchées si elles existent dans `public/images/` : `hero-paysage.webp` + `hero-portrait.webp`, `etape-groupe|testeur|installe|garde.webp`, `objectif-atteint.webp`, `erreur-chargement.webp`, `partage.jpg` (jamais de texte écrit dans ces images).

## Direction B « studio sombre, côté BD » = LA VERSION EN LIGNE (choisie par Tedy le 19/12, teinte or)

- Noir chaud + UNE couleur d'accent : `TEINTE=or` (défaut, c'est la teinte publiée), `TEINTE=cuivre` ou `TEINTE=menthe` possibles au build (`data-teinte` sur `<html>`, variables dans `src/style.css`). `APERCU=1` ajouterait un petit sélecteur de teinte en bas de page (aperçu seulement, JAMAIS pour la page publiée : build de production = `npm run build` sans `APERCU`).
- Polices hébergées avec la page (`public/fonts/`) : Archivo (texte) et Bricolage Grotesque (titres, noms, chiffres ; instance figée opsz 72, graisse 600-800, largeur 80-100 %), découpées latin / latin-ext / vietnamien ; les écritures complexes gardent la police du système.
- Une mise en scène par rubrique : planche de BD en cases coupées en biais (ouverture, chaque case mène au jeu), page « papier » imprimée pour les 4 étapes (cartouches, ombres pleines, raccourcis vers les jeux, 14 cases des 14 jours), fiche de sortie sur aplat d'accent (production), grandes fiches à glisser (vedettes), double page de magazine (jeux à tester : une grande fiche couchée puis deux debout, en alternance), lignes (bientôt, complets), bulles de BD (questions).
- Rien n'est caché en attendant le défilement (plus de `.reveal`). Mouvement = transform seulement, coupé par `prefers-reduced-motion`.
- Piège du build : les propriétés logiques (`margin-inline-start`…) sont traduites d'après la LANGUE de la page (`:lang(ar)` → droite). Dans un îlot `dir="ltr"` (la planche) utiliser des propriétés physiques (`margin-left`).
- `outils/verifier.mjs` : le carrousel (`.defile`) et la barre de filtres (`.filtres-cadre`) défilent horizontalement, ils sont exclus du contrôle de débordement ; port 4179.
- Build publié : `TEINTE=or npm run build` (sans `APERCU`), puis `npm run verifier` doit être vert avant de committer `testeurs/`.

# Vitrine « Devenir testeur » (Vite, JS sans framework)

Source de la page https://byzirtox.github.io/jeux-krimolux-pages/testeurs/ ; le build écrit dans `../testeurs/`.

- `npm ci` puis `npm run build` : vide `../testeurs/` (sauf `jeux.json` et `compteurs.json`) et régénère la page. Il faut committer aussi le contenu de `testeurs/`.
- `npm run verifier` : Chromium, 5 tailles d'écran, 46 langues, liens, compteurs, filtres, bouton iPhone (écrit dans `../sortie/`, ignoré par git).
- Textes : `public/langues/<code>.json` (mêmes clés que `en.json` dans les 46 langues, sinon `verifier` échoue). Images : `public/images/`, `public/icones/`.
- Données : `../testeurs/jeux.json` se modifie à la main, sans rebuild. **Lien iPhone : champ `iphone` de chaque jeu (URL `https://` App Store ou TestFlight), vide = pas de bouton iPhone ; dès qu'il est rempli, le bouton « Sur iPhone » apparaît sur la carte et la FAQ iPhone change.**
- Images facultatives branchées si elles existent dans `public/images/` : `hero-paysage.webp` + `hero-portrait.webp`, `etape-groupe|testeur|installe|garde.webp`, `objectif-atteint.webp`, `erreur-chargement.webp`, `partage.jpg` (jamais de texte écrit dans ces images).

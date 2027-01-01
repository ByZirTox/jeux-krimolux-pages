// Assemble index.html à partir de src/ et de jeux.json.
//   node outils/assembler.mjs                 (la page est dans ce dossier)
//   node outils/assembler.mjs ../testeurs     (dans le dépôt : sources dans src-testeurs/, page servie dans testeurs/)
// On ne modifie jamais index.html à la main : on modifie src/ (ou jeux.json), puis on relance ce script.
// Aucune dépendance : Node seul.
//
// iPhone : chaque jeu de jeux.json a « "ios": { "lien": "", "etat": "bientot" } ». Quand le lien public
// TestFlight du jeu marche : mettre le lien (https://testflight.apple.com/join/…) et « "etat": "ouvert" ».
// jeux.json est relu par la page en ligne ; relancer quand même ce script (instantané et page sans script).
import { readFileSync, writeFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const racine = join(dirname(fileURLToPath(import.meta.url)), '..');
// « servi » = le dossier mis en ligne : jeux.json, images/, icones/, polices/ et l'index.html fabriqué.
const servi = process.argv[2] ? resolve(process.argv[2]) : racine;
const lire = (p) => readFileSync(join(racine, p), 'utf8');
const erreurs = [];
const alertes = [];

const gabarit = lire('src/page.html');
const style = lire('src/style.css');
const script = lire('src/app.js');
const textes = JSON.parse(lire('src/textes.json'));
const donnees = JSON.parse(readFileSync(join(servi, 'jeux.json'), 'utf8'));

// ---------- contrôles des textes ----------
const clesFr = Object.keys(textes.fr), clesEn = Object.keys(textes.en);
for (const k of clesFr) if (!(k in textes.en)) erreurs.push(`texte « ${k} » absent en anglais`);
for (const k of clesEn) if (!(k in textes.fr)) erreurs.push(`texte « ${k} » absent en français`);
const emoji = /[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]/u;
for (const [lg, t] of Object.entries(textes)) {
  for (const [k, v] of Object.entries(t)) {
    if (emoji.test(v)) erreurs.push(`emoji dans ${lg}.${k}`);
    if (/\b(IA|AI)\b/.test(v)) erreurs.push(`mot interdit (IA) dans ${lg}.${k}`);
    if (/—/.test(v)) alertes.push(`tiret long dans ${lg}.${k}`);
  }
}

// ---------- images présentes (la page ne cite jamais un fichier absent) ----------
const fichiers = {};
for (const dossier of ['images', 'icones']) {
  for (const f of readdirSync(join(servi, dossier))) if (/\.webp$/.test(f)) fichiers[`${dossier}/${f}`] = 1;
}

// ---------- instantané des jeux : même forme que jeux.json, français et anglais seulement ----------
const deux = (o) => (o && typeof o === 'object' ? { fr: o.fr || o.en || '', en: o.en || o.fr || '' } : o);
const alleger = (j) => {
  const c = { ...j };
  if ('genre' in c) c.genre = deux(c.genre);
  if ('accroche' in c) c.accroche = deux(c.accroche);
  return c;
};
const visibles = (donnees.jeux || []).filter((j) => j && j.masque !== true);
const instantane = {
  maj: donnees.maj,
  objectif: donnees.objectif,
  groupe: donnees.groupe,
  production: (donnees.production || []).map(alleger),
  jeux: visibles.map(alleger),
};
for (const j of [...instantane.jeux, ...instantane.production]) {
  for (const champ of ['icone', 'image', 'imageEn']) {
    if (j[champ] && !fichiers[j[champ]]) alertes.push(`${j.nom} : fichier ${j[champ]} introuvable`);
  }
  for (const champ of ['inscription', 'play', 'web']) {
    if (j[champ] && !/^https:\/\//.test(j[champ])) alertes.push(`${j.nom} : ${champ} n'est pas une adresse https (ignoré par la page)`);
  }
}
// ---------- liens iPhone : un lien qui n'est pas un lien public TestFlight arrête tout ----------
const testflight = (u) => typeof u === 'string' && /^https:\/\/testflight\.apple\.com\/join\/[A-Za-z0-9]+$/.test(u);
const iosOuvert = (j) => (j.ios && j.ios.etat === 'ouvert' && testflight(j.ios.lien) ? j.ios.lien : null);
for (const j of [...(donnees.jeux || []), ...(donnees.production || [])]) {
  if (!j) continue;
  if ('iphone' in j) alertes.push(`${j.nom} : champ « iphone » ignoré, le remplacer par « ios »`);
  if (!j.ios) { alertes.push(`${j.nom} : pas de champ « ios » (affiché « Bientôt sur iPhone »)`); continue; }
  if (j.ios.lien && !testflight(j.ios.lien)) erreurs.push(`${j.nom} : lien iPhone refusé, il doit commencer par https://testflight.apple.com/join/`);
  if (!['bientot', 'ouvert'].includes(j.ios.etat)) erreurs.push(`${j.nom} : ios.etat doit valoir « bientot » ou « ouvert »`);
  if (j.ios.etat === 'ouvert' && !j.ios.lien) erreurs.push(`${j.nom} : test iPhone « ouvert » sans lien`);
}
const enTrop = [...(donnees.jeux || []), ...(donnees.production || [])].filter((j) => ['genre', 'accroche'].some((c) => j && j[c] && typeof j[c] === 'object' && Object.keys(j[c]).some((l) => l !== 'fr' && l !== 'en')));
if (enTrop.length) alertes.push(`jeux.json : ${enTrop.length} jeu(x) avec des langues jamais affichées, à ranger dans src-testeurs/traductions-jeux.json`);
if (donnees.groupe && !/^https:\/\//.test(donnees.groupe)) alertes.push('groupe : adresse non https (ignorée par la page)');

// ---------- page de secours (sans JavaScript, ou script cassé) ----------
const ech = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const typo = (s) => String(s).replace(/ ([:;?!»])/g, '\u00a0$1').replace(/« /g, '«\u00a0');
const https = (u) => (typeof u === 'string' && /^https:\/\/[^\s"'<>\\]+$/.test(u) ? u : null);
const lignes = [];
lignes.push(`    <h1>${typo('Deviens testeur des jeux Bylux Studio')}</h1>`);
lignes.push(`    <p>${typo('Deux gestes sur ton téléphone Android, avec le même compte Google :')}</p>`);
lignes.push('    <ol>');
if (https(donnees.groupe)) lignes.push(`      <li><a href="${ech(donnees.groupe)}">Rejoins le groupe des testeurs</a> (une seule fois, pour tous nos jeux).</li>`);
lignes.push(`      <li>${typo('Ouvre le lien de test d\'un jeu ci-dessous, touche « Devenir testeur », puis installe-le depuis Google Play.')}</li>`);
lignes.push('    </ol>');
lignes.push('    <ul>');
for (const j of visibles) {
  const lien = j.bientot === true ? null : https(j.inscription);
  lignes.push(lien
    ? `      <li><a href="${ech(lien)}">${ech(j.nom)}</a></li>`
    : `      <li>${ech(j.nom)}${typo(' : bientôt')}</li>`);
}
lignes.push('    </ul>');
lignes.push(`    <p>${typo('Garde le jeu installé 14 jours : Google ne nous laisse le sortir que si 12 testeurs restent inscrits 14 jours de suite.')}</p>`);
lignes.push('    <p lang="en">In English: on your Android phone, with the same Google account, join the testers group (first link), then open a game\'s test link, tap “Become a tester” and install it from Google Play. Keep it installed for 14 days.</p>');
lignes.push('    <h2>Sur iPhone ou iPad</h2>');
lignes.push('    <ol>');
lignes.push('      <li><a href="https://apps.apple.com/app/testflight/id899247664">Installe TestFlight</a>, l\'appli de test d\'Apple.</li>');
const surIos = [...visibles, ...(donnees.production || [])].filter(iosOuvert);
lignes.push(surIos.length
  ? `      <li>${typo('Rejoins le test d\'un jeu : ')}${surIos.map((j) => `<a href="${ech(iosOuvert(j))}">${ech(j.nom)}</a>`).join(', ')}.</li>`
  : `      <li>${typo('Rejoins le test d\'un jeu : bientôt, aucun test iPhone n\'est encore ouvert.')}</li>`);
lignes.push('      <li>Joue et donne ton avis.</li>');
lignes.push('    </ol>');
lignes.push('    <p lang="en">On iPhone or iPad: install TestFlight, then join a game\'s test (soon if no link is listed), play and send your feedback.</p>');
const secours = lignes.join('\n');

// ---------- assemblage ----------
const cssCourt = style
  .replace(/\/\*[\s\S]*?\*\//g, '')
  .split('\n').map((l) => l.trim()).filter(Boolean).join(' ')
  .replace(/\s*([{};,])\s*/g, '$1')
  .replace(/;}/g, '}');
// Dans un <script>, « </ » fermerait la balise : on l'écrit autrement dans les données.
const json = (o) => JSON.stringify(o).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
// Les commentaires sur leurs propres lignes et l'indentation ne servent qu'à src/ : la page servie s'en passe.
const scriptCourt = script
  .replace(/^[ \t]*\/\*[\s\S]*?\*\/[ \t]*\r?\n/gm, '')
  .split('\n').map((l) => l.replace(/^\s+/, '').replace(/\s+$/, '')).filter(Boolean).join('\n');
const js = scriptCourt
  .replace('/*@@TEXTES@@*/', () => json(textes))
  .replace('/*@@INSTANTANE@@*/', () => json(instantane))
  .replace('/*@@FICHIERS@@*/', () => json(fichiers));
if (/<\/script/i.test(js)) erreurs.push('le script contient « </script » : la page serait coupée');

let html = gabarit
  .replace('/*@@STYLE@@*/', () => cssCourt)
  .replace('/*@@SECOURS@@*/', () => secours)
  .replace('/*@@SCRIPT@@*/', () => js);
const reste = html.match(/\/\*@@\w+@@\*\//g);
if (reste) erreurs.push(`repères non remplacés : ${reste.join(', ')}`);
if (/[\u{1F000}-\u{1FAFF}]/u.test(html)) erreurs.push('emoji dans la page assemblée');

if (erreurs.length) {
  console.error('Assemblage refusé :\n- ' + erreurs.join('\n- '));
  process.exit(1);
}
writeFileSync(join(servi, 'index.html'), html);

// ---------- poids ----------
const poids = (p) => (existsSync(join(servi, p)) ? statSync(join(servi, p)).size : 0);
const gz = (p) => (existsSync(join(servi, p)) ? gzipSync(readFileSync(join(servi, p))).length : 0);
const ko = (n) => (n / 1024).toFixed(1).padStart(7) + ' Ko';
const avantImages = ['index.html', 'jeux.json', 'compteurs.json', ...readdirSync(join(servi, 'polices')).map((f) => 'polices/' + f)];
let total = 0, totalReseau = 0;
console.log('Poids avant images (fichier / envoyé sur le réseau, compressé) :');
for (const f of avantImages) {
  const brut = poids(f);
  // les polices woff2 sont déjà compressées : le réseau envoie le fichier tel quel
  const reseau = /\.woff2$/.test(f) ? brut : gz(f);
  total += brut; totalReseau += reseau;
  console.log(`  ${f.padEnd(34)} ${ko(brut)}   ${ko(reseau)}`);
}
console.log(`  ${'TOTAL'.padEnd(34)} ${ko(total)}   ${ko(totalReseau)}`);
const LIMITE = 300 * 1024;
if (total > LIMITE) { console.error(`TROP LOURD : ${ko(total)} avant images (limite 300 Ko).`); process.exitCode = 1; }
else console.log(`  sous la limite de 300 Ko : oui (marge ${ko(LIMITE - total).trim()})`);

const test = visibles.filter((j) => j.bientot !== true && https(j.inscription)).length;
console.log(`Jeux : ${test} en test, ${visibles.length - test} « bientôt », ${(donnees.production || []).length} sortis, ${(donnees.jeux || []).length - visibles.length} masqué(s).`);
for (const a of alertes) console.warn('À vérifier : ' + a);
console.log('index.html assemblé.');

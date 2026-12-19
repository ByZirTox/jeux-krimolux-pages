import { LANGUES, RTL, COMPLEXES, EN } from 'virtuel:langues';
import { IMAGES } from 'virtuel:images';

const racine = document.documentElement;
const CODES = LANGUES.map(([c]) => c);
let langue = CODES.includes(racine.lang) ? racine.lang : 'en';
let T = EN; // textes de la langue courante, complétés par l'anglais
let donnees = null;

const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];

/** Texte traduit, avec {variables} ; repli sur l'anglais, jamais sur le français. */
function t(cle, vars) {
  const s = T[cle] ?? EN[cle] ?? '';
  return vars ? s.replace(/\{(\w+)\}/g, (m, v) => (vars[v] ?? m)) : s;
}
/** Champ multilingue de jeux.json : { "fr": …, "en": …, "de": … } → langue courante, sinon anglais. */
function loc(o) {
  if (typeof o === 'string') return o;
  if (!o || typeof o !== 'object') return '';
  return o[langue] || o[langue.split('-')[0]] || o.en || '';
}

/** Crée un élément : h('a', { class: 'x', href }, enfant1, 'texte'…) — jamais d'innerHTML pour les données. */
function h(tag, attrs, ...enfants) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === null || v === undefined || v === false) continue;
    el.setAttribute(k, v === true ? '' : v);
  }
  for (const e of enfants.flat()) {
    if (e === null || e === undefined || e === false) continue;
    el.append(e instanceof Node ? e : document.createTextNode(String(e)));
  }
  return el;
}

/** Texte lu par les lecteurs d'écran seulement (ex. « — Casino Bylux » après « Installer »). */
const cache = (txt) => h('span', { class: 'vh' }, ` — ${txt}`);

/** Images facultatives présentes au build (public/images/) : on ne référence jamais un fichier absent. */
const DISPO = new Set(IMAGES);
const dispo = (p) => (DISPO.has(p) ? p : null);
/** Identifiant court d'un jeu, tiré du nom de son icône (icones/casino.webp → casino). */
const slug = (j) => { const m = /^icones\/([\w-]+)\.webp$/.exec(j.icone || ''); return m ? m[1] : null; };
/** Une date « maj » de plus de 3 jours n'est plus affichée (des chiffres vieux font douter de la page). */
const MAJ_MAX_JOURS = 3;

const sur = (url) => (typeof url === 'string' && /^https:\/\//.test(url) ? url : null);
const local = (p) => (typeof p === 'string' && /^[\w./-]+$/.test(p) && !p.includes('..') ? p : null);

/** Petit trophée (« Objectif atteint ») : image commandée si elle existe, sinon rien (pas de dessin maison). */
function trophee() {
  const img = dispo('images/objectif-atteint.webp');
  return img ? h('img', { class: 'trophee', src: img, alt: '', width: 20, height: 20, decoding: 'async' }) : null;
}

/** Apparition au défilement : la classe .vu est posée quand l'élément entre à l'écran (sans observateur : tout visible tout de suite). */
const observateur = 'IntersectionObserver' in window
  ? new IntersectionObserver((entrees) => {
    for (const e of entrees) if (e.isIntersecting) { e.target.classList.add('vu'); observateur.unobserve(e.target); }
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.05 })
  : null;
function reveler(el) {
  if (!observateur) { el.classList.add('vu'); return; }
  if (!el.classList.contains('vu')) observateur.observe(el);
}
$$('.reveal').forEach(reveler);

/* ---------- Pictos des étapes : images commandées si elles existent, sinon les dessins actuels ---------- */
const PICTOS = { groupe: 'etape-groupe', testeur: 'etape-testeur', installe: 'etape-installe', avis: 'etape-garde' };
for (const [etape, nom] of Object.entries(PICTOS)) {
  const img = dispo(`images/${nom}.webp`);
  const picto = document.querySelector(`.etape[data-etape="${etape}"] .picto`);
  if (img && picto) picto.replaceChildren(h('img', { src: img, alt: '', width: 96, height: 96, decoding: 'async' }));
}

/* ---------- Parcours en étapes (état mémorisé dans le navigateur) ---------- */
const CLE_ETAPES = 'bylux-etapes';
let faits = {};
try { faits = JSON.parse(localStorage.getItem(CLE_ETAPES)) || {}; } catch (e) { faits = {}; }
function marquer(etape, valeur = true) {
  if (valeur) faits[etape] = 1; else delete faits[etape];
  try { localStorage.setItem(CLE_ETAPES, JSON.stringify(faits)); } catch (e) { /* navigation privée */ }
  majEtapes();
}

function majEtapes() {
  const groupe = sur(donnees && donnees.groupe);
  const lis = $$('.etape');
  lis.forEach((li) => { if (li.dataset.etape === 'groupe') li.hidden = !groupe; });
  if (groupe) $('#btn-groupe').href = groupe;
  const visibles = lis.filter((li) => !li.hidden);
  const n = visibles.length;
  let x = 0;
  visibles.forEach((li, i) => {
    const fait = !!faits[li.dataset.etape];
    if (fait) x++;
    li.classList.toggle('fait', fait);
    li.querySelector('.etape__num').textContent = String(i + 1);
    const b = li.querySelector('.coche');
    b.classList.toggle('coche--on', fait);
    b.querySelector('.coche__txt').textContent = fait ? t('fait') : t('marquer');
    let vh = b.querySelector('.vh');
    if (!vh) b.append(vh = h('span', { class: 'vh' }));
    vh.textContent = ` — ${li.querySelector('h3').textContent}`;
  });
  $('#etapes').style.setProperty('--n', String(n));
  $('#t-etapes').textContent = t('etapesT', { n });
  $('#progres-txt').textContent = t('progres', { x, n });
  $$('#progres-barre span').forEach((s, i) => {
    s.hidden = i >= n;
    s.classList.toggle('on', !!(visibles[i] && faits[visibles[i].dataset.etape]));
  });
  $('#bravo').hidden = x < n;
  $$('[data-si-groupe]').forEach((el) => { el.hidden = !groupe; });
  $('#r1').innerHTML = t(groupe ? 'r1g' : 'r1');
}

$('#etapes').addEventListener('click', (e) => {
  const coche = e.target.closest('.coche');
  if (coche) {
    const etape = coche.closest('.etape').dataset.etape;
    marquer(etape, !faits[etape]);
    return;
  }
  if (e.target.closest('#btn-groupe')) marquer('groupe');
  if (e.target.closest('#btn-avis')) {
    e.preventDefault();
    const aide = $('#aide');
    aide.open = true;
    const cible = $('#aide-avis');
    cible.classList.remove('eclair');
    void cible.offsetWidth; // relance l'animation
    cible.classList.add('eclair');
    cible.scrollIntoView({ block: 'center' });
    cible.focus({ preventScroll: true });
  }
});

/* ---------- Textes statiques ---------- */
function traduire() {
  racine.lang = langue;
  racine.dir = RTL.includes(langue) ? 'rtl' : 'ltr';
  document.title = t('titre');
  $('meta[name="description"]').setAttribute('content', t('description'));
  $$('[data-t]').forEach((el) => {
    const v = T[el.dataset.t] ?? EN[el.dataset.t];
    if (v !== undefined) el.innerHTML = v; // textes internes (public/langues/*.json, <b> seulement), pas de données externes
  });
  $('#langue').value = langue;
  majEtapes();
}

/* ---------- Date de mise à jour (lue dans jeux.json) ---------- */
// Affichage discret : « Compteurs mis à jour : 17/11 · Google Play ». Caché si la date a plus de MAJ_MAX_JOURS jours.
function texteMaj(brut) {
  const m = /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{1,2}):(\d{2}))?$/.exec(String(brut || '').trim());
  if (!m) return '';
  const d = new Date(+m[1], +m[2] - 1, +m[3], +(m[4] || 0), +(m[5] || 0));
  if (Date.now() - d.getTime() > MAJ_MAX_JOURS * 864e5) return '';
  let date;
  try { date = new Intl.DateTimeFormat(langue, { day: 'numeric', month: 'numeric' }).format(d); } catch (e) { date = d.toLocaleDateString(); }
  return `${t('maj', { date })} · Google Play`;
}

/* ---------- Cartes ---------- */
/** Bannière du jeu : champ "image" de jeux.json, sinon images/<jeu>-800.webp si elle a été livrée. */
const banniere = (j) => local(j.image) || (slug(j) && dispo(`images/${slug(j)}-800.webp`)) || null;

/** Repli sans bannière : bandeau décoratif aux couleurs du studio, sans icône ni texte (l'icône est juste en dessous). */
const repli = (j) => h('div', { class: 'carte__repli', 'aria-hidden': 'true', style: local(j && j.icone) ? `--ico:url("${local(j.icone)}")` : null });

/** Zone visuelle de la carte (bannière ou repli) + badges. */
function media(j, premier, badges) {
  const img = banniere(j);
  const zone = h('div', { class: 'carte__media' + (img ? '' : ' carte__media--sans') });
  if (img) {
    const petit = img.replace(/-800\.webp$/, '-480.webp');
    const aPetit = petit !== img && (DISPO.has(petit) || !DISPO.has(img));
    const el = h('img', {
      class: 'carte__banniere', src: img, alt: t('altBanniere', { nom: j.nom }),
      srcset: aPetit ? `${petit} 480w, ${img} 800w` : null,
      sizes: aPetit ? '(min-width: 1100px) 360px, (min-width: 760px) 50vw, 100vw' : null,
      width: 800, height: 391, loading: premier ? 'eager' : 'lazy', decoding: 'async', fetchpriority: premier ? 'high' : null,
    });
    // Filet de sécurité : une bannière introuvable laisse place au repli, jamais une image cassée.
    el.addEventListener('error', () => { zone.classList.add('carte__media--sans'); el.replaceWith(repli(j)); }, { once: true });
    zone.append(el);
  } else {
    zone.append(repli(j));
  }
  zone.append(h('div', { class: 'carte__badges' }, badges));
  return zone;
}

function tete(j, premier) {
  const icone = local(j.icone);
  return [
    h('div', { class: 'carte__tete' },
      icone && h('img', { class: 'carte__icone', src: icone, alt: '', width: 64, height: 64, loading: premier ? 'eager' : 'lazy', decoding: 'async' }),
      h('div', { class: 'carte__titres' },
        h('h3', { class: 'carte__nom', dir: 'auto' }, j.nom),
        j.genre && h('p', { class: 'carte__genre' }, loc(j.genre)))),
    j.accroche && h('p', { class: 'carte__accroche' }, loc(j.accroche)),
  ];
}

const btnWeb = (j, lien) => (lien
  ? h('a', { class: 'btn btn--web', href: lien, target: '_blank', rel: 'noopener' }, h('span', {}, t('btnWebCourt')), ' ', h('small', { dir: 'ltr' }, t('btnWebSous')), cache(j.nom))
  : h('span', { class: 'btn btn--off', 'aria-disabled': 'true' }, h('span', {}, t('btnWebCourt')), ' ', h('small', {}, t('bientot'))));

/** Lien iPhone d'un jeu (champ "iphone" de jeux.json : App Store ou TestFlight, https seulement) : le bouton n'existe que si le lien est rempli. */
const nomStore = (lien) => (/^https:\/\/testflight\.apple\.com\//.test(lien) ? 'TestFlight' : 'App Store');
const btnIphone = (j, lien) => (lien
  ? h('a', { class: 'btn btn--iphone', href: lien, target: '_blank', rel: 'noopener' }, h('span', {}, t('btnIphone')), ' ', h('small', { dir: 'ltr' }, nomStore(lien)), cache(j.nom))
  : null);

/** « Bientôt » : on réutilise le mot déjà traduit dans les 46 langues (clé "bientot"), avec une majuscule initiale. */
const MOT_BIENTOT = () => { const m = t('bientot'); return m.charAt(0).toLocaleUpperCase(langue) + m.slice(1); };
const estBientot = (j) => j.bientot === true;

const idCarte = (j) => (slug(j) ? `jeu-${slug(j)}` : null);

function carteProd(j, i) {
  const lienPlay = sur(j.play);
  const lienWeb = sur(j.web);
  return h('article', { class: 'carte carte--prod reveal' + (banniere(j) ? '' : ' carte--sans-image'), id: idCarte(j), style: `--i:${i}` },
    media(j, i === 0, [
      h('span', { class: 'badge badge--live' }, h('span', { class: 'point', 'aria-hidden': 'true' }), t('enLigne')),
      j.age && h('span', { class: 'badge badge--age', 'aria-label': t('ageMin', { age: j.age }) }, j.age)]),
    h('div', { class: 'carte__corps' },
      tete(j, i === 0),
      h('div', { class: 'actions' },
        lienPlay && h('a', { class: 'btn btn--principal', href: lienPlay, target: '_blank', rel: 'noopener' }, t('btnPlay'), cache(j.nom)),
        lienWeb && btnWeb(j, lienWeb),
        btnIphone(j, sur(j.iphone)))));
}

const nbTesteurs = (j) => Math.max(0, Number(j.testeurs) || 0);

/**
 * Ordre d'affichage : 1) les jeux « vedette » ("vedette": true), dans l'ordre du fichier ; 2) les autres jeux qui cherchent encore
 * des testeurs (du plus proche de l'objectif au plus loin) ; 3) les jeux « Bientôt » ; 4) les jeux complets, derrière le séparateur.
 */
function trier(jeux, objectif) {
  const complet = (j) => nbTesteurs(j) >= objectif;
  const rang = (j) => (j.vedette === true ? 0 : estBientot(j) ? 2 : complet(j) ? 3 : 1);
  return jeux.map((j, i) => ({ j, i })).sort((a, b) => {
    const ra = rang(a.j);
    const rb = rang(b.j);
    if (ra !== rb) return ra - rb;
    if (ra === 1 && nbTesteurs(a.j) !== nbTesteurs(b.j)) return nbTesteurs(b.j) - nbTesteurs(a.j);
    return a.i - b.i;
  }).map((x) => x.j);
}

/** Carte d'un jeu pas encore en test : aucun compteur, aucun lien (ni inscription, ni Play), badge « Bientôt ». */
function carteBientot(j, i, premier) {
  return h('article', { class: 'carte carte--bientot reveal' + (banniere(j) ? '' : ' carte--sans-image'), id: idCarte(j), 'data-etat': 'bientot', style: `--i:${i}` },
    media(j, premier, [
      j.age && h('span', { class: 'badge badge--age', 'aria-label': t('ageMin', { age: j.age }) }, j.age),
      h('span', { class: 'badge badge--soon' }, MOT_BIENTOT())]),
    h('div', { class: 'carte__corps' },
      tete(j, premier),
      h('div', { class: 'actions' },
        h('span', { class: 'btn btn--off btn--soon', 'aria-disabled': 'true' }, MOT_BIENTOT()))));
}

function carte(j, i, objectif) {
  if (estBientot(j)) return carteBientot(j, i, i === 0);
  const n = nbTesteurs(j);
  const complet = n >= objectif;
  const pct = Math.min(100, Math.round((n / objectif) * 100));
  const reste = Math.max(0, objectif - n);
  const img = banniere(j);
  // Mise en avant : la 1re carte de la liste (jeu vedette), seulement si elle a une vraie bannière.
  const une = i === 0 && !!img;
  const premier = i === 0;
  const lienInscription = sur(j.inscription);
  const lienPlay = sur(j.play);
  const lienWeb = sur(j.web);
  // Jeu complet : « Installer » devient le bouton plein, « Devenir testeur » passe en contour.
  const btnTesteur = lienInscription && h('a', { class: 'btn ' + (complet ? 'btn--contour' : 'btn--principal'), 'data-etape': 'testeur', href: lienInscription, target: '_blank', rel: 'noopener' }, t('btnTesteur'), cache(j.nom));
  const btnInstaller = lienPlay && h('a', { class: 'btn ' + (complet ? 'btn--principal' : 'btn--contour'), 'data-etape': 'installe', href: lienPlay, target: '_blank', rel: 'noopener' }, t('btnInstaller'), cache(j.nom));

  return h('article', { class: 'carte reveal' + (une ? ' carte--une' : '') + (complet ? ' carte--complet' : '') + (img ? '' : ' carte--sans-image'), id: idCarte(j), 'data-etat': complet ? 'complet' : 'test', 'data-web': lienWeb ? '1' : null, style: `--i:${i}` },
    media(j, premier, [
      j.age && h('span', { class: 'badge badge--age', 'aria-label': t('ageMin', { age: j.age }) }, j.age)]),
    h('div', { class: 'carte__corps' },
      tete(j, premier),
      h('div', { class: 'compteur' },
        h('div', { class: 'compteur__ligne' },
          h('span', { class: 'compteur__nb' }, h('b', { dir: 'ltr' }, `${n}/${objectif}`), ' ', t('testeurs')),
          h('span', { class: 'compteur__etat' + (complet ? ' ok' : '') }, complet && trophee(), complet ? t('complet') : t('reste', { n: reste }))),
        h('div', { class: 'jauge', role: 'progressbar', 'aria-label': t('jauge', { nom: j.nom }), 'aria-valuemin': 0, 'aria-valuemax': objectif, 'aria-valuenow': Math.min(n, objectif) },
          h('span', { style: `--p:${pct}%` }))),
      h('div', { class: 'actions' },
        complet ? [btnInstaller, btnTesteur] : [btnTesteur, btnInstaller],
        btnWeb(j, lienWeb),
        btnIphone(j, sur(j.iphone)))));
}

/** Mur d'icônes du héros : trois colonnes (trois rangées sur mobile) qui défilent en sens contraires ; chaque icône mène à la carte de son jeu. */
function murIcones(jeux) {
  const avecIcone = jeux.filter((j) => local(j.icone));
  const cols = [[], [], []];
  avecIcone.forEach((j, i) => cols[i % 3].push(j));
  const item = (j, copie) => h('li', { class: copie ? 'copie' : null },
    h('a', { class: 'mur__jeu', href: idCarte(j) ? `#${idCarte(j)}` : '#jeux', tabindex: copie ? '-1' : null, 'aria-hidden': copie ? 'true' : null },
      h('img', { src: local(j.icone), alt: copie ? '' : j.nom, width: 104, height: 104, decoding: 'async' })));
  return cols.filter((c) => c.length).map((c, i) => h('ul', { class: `mur__col mur__col--${i}` }, c.map((j) => item(j, false)), c.map((j) => item(j, true))));
}

/* ---------- Filtres de la liste ---------- */
let filtre = 'tous';
function filtres(jeux, objectif) {
  const cat = (j) => (estBientot(j) ? 'bientot' : nbTesteurs(j) >= objectif ? 'complet' : 'test');
  const n = (f) => jeux.filter((j) => (f === 'web' ? !estBientot(j) && sur(j.web) : f === 'tous' || cat(j) === f)).length;
  const defs = [['tous', t('fTous')], ['test', t('fTest')], ['bientot', MOT_BIENTOT()], ['complet', t('complet')], ['web', t('btnWebCourt')]].filter(([f]) => f === 'tous' || n(f) > 0);
  if (!defs.some(([f]) => f === filtre)) filtre = 'tous';
  const zone = $('#filtres');
  zone.hidden = defs.length < 3;
  zone.setAttribute('aria-label', t('fFiltres'));
  zone.replaceChildren(...defs.map(([f, nom]) => {
    const b = h('button', { type: 'button', class: 'filtre', 'aria-pressed': String(f === filtre), 'data-f': f }, nom);
    b.addEventListener('click', () => { filtre = f; $$('.filtre').forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.f === filtre))); appliquerFiltre(); });
    return b;
  }));
  appliquerFiltre();
}
function appliquerFiltre() {
  const zone = $('#cartes');
  zone.classList.toggle('cartes--filtre', filtre !== 'tous');
  [...zone.children].forEach((c) => {
    if (c.classList.contains('cartes__separateur')) { c.hidden = filtre !== 'tous'; return; }
    if (!c.dataset.etat) return;
    c.hidden = !(filtre === 'tous' || c.dataset.etat === filtre || (filtre === 'web' && c.dataset.web === '1'));
  });
}

// « Devenir testeur » et « Installer » sur une carte cochent l'étape correspondante.
$('#cartes').addEventListener('click', (e) => {
  const a = e.target.closest('a[data-etape]');
  if (a) marquer(a.dataset.etape);
});

function afficher() {
  if (!donnees) return;
  const objectif = Number(donnees.objectif) || 12;
  // "masque": true dans jeux.json = le jeu n'est affiché nulle part (carte, icône du haut, compteur).
  const jeux = trier((Array.isArray(donnees.jeux) ? donnees.jeux : []).filter((j) => j && j.masque !== true), objectif);
  const prod = Array.isArray(donnees.production) ? donnees.production : [];
  $('#cartes-prod').replaceChildren(...prod.map(carteProd));
  $('#prod').hidden = !prod.length;
  const cartes = jeux.map((j, i) => carte(j, i, objectif));
  // Séparateur avant les jeux complets (en bas de liste), seulement s'il y a aussi des jeux à compléter.
  // Les vedettes (en tête, quel que soit leur état) et les jeux « Bientôt » ne comptent pas pour ce séparateur.
  const premierComplet = jeux.findIndex((j) => j.vedette !== true && !estBientot(j) && nbTesteurs(j) >= objectif);
  if (premierComplet > 0) cartes.splice(premierComplet, 0, h('p', { class: 'cartes__separateur' }, trophee(), t('complet')));
  $('#cartes').replaceChildren(...cartes);
  $('#cartes').removeAttribute('aria-busy');
  filtres(jeux, objectif);
  $$('#cartes .reveal, #cartes-prod .reveal').forEach(reveler);
  $('#hero-jeux').replaceChildren(...murIcones([...prod, ...jeux]));
  // Dès qu'un lien iPhone est rempli dans jeux.json, la FAQ cesse de dire « pas d'iPhone ».
  $('#r2').innerHTML = ([...prod, ...jeux].some((j) => sur(j.iphone)) ? t('r2i', { iphone: t('btnIphone'), web: t('btnWebCourt') }) : t('r2'));
  $('#maj').textContent = texteMaj(donnees.maj);
  // Nombre de jeux réellement en test : calculé (ni masqués, ni « Bientôt »).
  $('#nb-jeux').textContent = String(jeux.filter((j) => !estBientot(j)).length);
  majEtapes();
}

function erreur() {
  const illus = dispo('images/erreur-chargement.webp');
  const reessayer = h('button', { class: 'btn btn--contour', type: 'button' }, t('reessayer'));
  reessayer.addEventListener('click', () => {
    $('#cartes').setAttribute('aria-busy', 'true');
    chargerDonnees(json('jeux.json'), json('compteurs.json').catch(() => null));
  });
  $('#cartes').replaceChildren(h('div', { class: 'erreur' },
    illus && h('img', { src: illus, alt: '', width: 240, height: 160, decoding: 'async' }),
    h('p', {}, t('erreur')), reessayer));
  $('#cartes').removeAttribute('aria-busy');
}

/**
 * Compteurs relevés automatiquement : testeurs/compteurs.json (facultatif), format
 *   { "maj": "2026-11-17T08:00", "testeurs": { "com.krimolux.mokaminou": 6, … } }
 * Chaque valeur valide (entier de 0 à 500) remplace le compteur du même paquet dans jeux.json ;
 * "maj" remplace la date. Fichier absent ou invalide : on garde jeux.json tel quel.
 */
function fusionnerCompteurs(d, c) {
  if (!d || !c || typeof c !== 'object' || !c.testeurs || typeof c.testeurs !== 'object') return d;
  const ok = (v) => Number.isInteger(v) && v >= 0 && v <= 500;
  let n = 0;
  const jeux = (Array.isArray(d.jeux) ? d.jeux : []).map((j) => {
    const v = c.testeurs[j.paquet];
    if (!ok(v)) return j;
    n++;
    return Object.assign({}, j, { testeurs: v });
  });
  if (!n) return d;
  // La date du relevé ne remplace celle de jeux.json que si elle est plus récente (formats AAAA-MM-JJ[THH:MM] : l'ordre texte = l'ordre des dates).
  const majC = typeof c.maj === 'string' ? c.maj.trim() : '';
  const maj = majC && String(d.maj || '') < majC ? majC : d.maj;
  return Object.assign({}, d, { jeux, maj });
}

/* ---------- Langue ---------- */
const json = (u) => fetch(u, { cache: 'no-cache' }).then((r) => (r.ok ? r.json() : Promise.reject(r.status)));

function appliquer(code, textes) {
  langue = code;
  T = Object.assign({}, EN, textes || {});
  racine.classList.toggle('cplx', COMPLEXES.includes(code));
  traduire();
  afficher();
  racine.classList.remove('attente');
}

$('#langue').addEventListener('change', (e) => {
  const code = CODES.includes(e.target.value) ? e.target.value : 'en';
  try { localStorage.setItem('bylux-lang', code); } catch (err) { /* navigation privée */ }
  (code === 'en' ? Promise.resolve(null) : json(`langues/${code}.json`))
    .then((tx) => appliquer(code, tx))
    .catch(() => appliquer('en', null));
});

/* ---------- Démarrage ---------- */
// Les requêtes sont lancées dès le <head> (index.html) ; repli si ce script tourne seul.
const textes = langue === 'en' ? Promise.resolve(null) : (window.__textes || json(`langues/${langue}.json`));
textes
  .then((tx) => appliquer(langue, tx))
  .catch(() => appliquer('en', null));

function chargerDonnees(jeux, compteurs) {
  Promise.all([jeux, compteurs])
    .then(([d, c]) => textes.catch(() => null).then(() => { donnees = fusionnerCompteurs(d, c); afficher(); }))
    .catch(() => textes.catch(() => null).then(erreur));
}
chargerDonnees(window.__jeux || json('jeux.json'), (window.__compteurs || json('compteurs.json')).catch(() => null));

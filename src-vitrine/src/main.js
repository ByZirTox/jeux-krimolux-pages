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

// Aucun contenu n'est masqué en attendant le défilement : navigateurs intégrés, impression, mouvement réduit, tout reste lisible.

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
    li.dataset.pos = String(i + 1);
    const b = li.querySelector('.coche');
    b.classList.toggle('coche--on', fait);
    b.querySelector('.coche__txt').textContent = fait ? t('fait') : t('marquer');
    let vh = b.querySelector('.vh');
    if (!vh) b.append(vh = h('span', { class: 'vh' }));
    vh.textContent = ` — ${li.querySelector('h3').textContent}`;
  });
  $('#etapes').dataset.n = String(n);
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
// Chaque rubrique a sa propre mise en scène :
//  - la sortie « en production » en fiche de sortie (icône sur un aplat d'accent) ;
//  - les vedettes en grand, visuel et fiche côte à côte, qu'on fait glisser ;
//  - les jeux qui cherchent des testeurs en double page de magazine (grands visuels de tailles alternées) ;
//  - les jeux « Bientôt » et « Objectif atteint » hors vedettes en lignes compactes.
// Les classes lues par outils/verifier.mjs restent les mêmes (.carte, .carte__nom, .compteur__nb, .jauge, .btn--web…).

/** Bannière du jeu : champ "image" de jeux.json, sinon images/<jeu>-800.webp si elle a été livrée. */
const banniere = (j) => local(j.image) || (slug(j) && dispo(`images/${slug(j)}-800.webp`)) || null;

/** Icône seule (repli quand la bannière manque ou ne se charge pas). */
const iconeSeule = (j) => (local(j.icone)
  ? h('img', { class: 'carte__icone-seule', src: local(j.icone), alt: '', width: 96, height: 96, loading: 'lazy', decoding: 'async' })
  : null);

/** Zone visuelle : la bannière (480 / 800 selon la place), sinon l'icône du jeu sur un fond uni — jamais d'image cassée. */
function media(j, { premier = false, sizes = '100vw' } = {}) {
  const zone = h('div', { class: 'carte__media' });
  const img = banniere(j);
  if (!img) {
    zone.classList.add('sans-image');
    zone.append(iconeSeule(j) || '');
    return zone;
  }
  const petit = img.replace(/-800\.webp$/, '-480.webp');
  const aPetit = petit !== img && (DISPO.has(petit) || !DISPO.has(img));
  const el = h('img', {
    class: 'carte__banniere', src: img, alt: t('altBanniere', { nom: j.nom }),
    srcset: aPetit ? `${petit} 480w, ${img} 800w` : null,
    sizes: aPetit ? sizes : null,
    width: 800, height: 391, loading: premier ? 'eager' : 'lazy', decoding: 'async', fetchpriority: premier ? 'high' : null,
  });
  el.addEventListener('error', () => { zone.classList.add('sans-image'); el.replaceWith(iconeSeule(j) || ''); }, { once: true });
  zone.append(el);
  return zone;
}

/** Ligne « genre · âge » (l'âge est lu en entier par les lecteurs d'écran). */
const meta = (j) => h('p', { class: 'carte__meta' },
  j.genre && h('span', { class: 'carte__genre' }, loc(j.genre)),
  j.age && h('span', { class: 'carte__age' }, h('span', { 'aria-hidden': 'true' }, j.age), h('span', { class: 'vh' }, t('ageMin', { age: j.age }))));

const infos = (j, { accroche = true } = {}) => h('div', { class: 'carte__infos' },
  h('h3', { class: 'carte__nom', dir: 'auto' }, j.nom),
  meta(j),
  accroche && j.accroche && h('p', { class: 'carte__accroche' }, loc(j.accroche)));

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
/** Étiquette « Bientôt » posée dans la fiche (jamais sur l'image : un visuel grisé passe pour une image cassée). */
const etiquetteBientot = () => h('p', { class: 'etiquette' }, MOT_BIENTOT());

const idCarte = (j) => (slug(j) ? `jeu-${slug(j)}` : null);
const nbTesteurs = (j) => Math.max(0, Number(j.testeurs) || 0);

/** Compteur : « 9/12 testeurs », ce qu'il reste à trouver, et une case par testeur (vide = encadrée, pleine = accent). */
function compteur(j, n, objectif) {
  const complet = n >= objectif;
  const nbMarques = Math.min(objectif, 30);
  const pleines = Math.round((Math.min(n, objectif) / objectif) * nbMarques);
  return h('div', { class: 'compteur' + (complet ? ' compteur--complet' : '') },
    h('p', { class: 'compteur__ligne' },
      h('span', { class: 'compteur__nb' }, h('b', { dir: 'ltr' }, h('span', { class: 'compteur__n' }, String(n)), `/${objectif}`), ' ', h('span', { class: 'compteur__mot' }, t('testeurs'))),
      h('span', { class: 'compteur__etat' + (complet ? ' ok' : '') }, complet && trophee(), complet ? t('complet') : t('reste', { n: Math.max(0, objectif - n) }))),
    h('div', { class: 'jauge', role: 'progressbar', 'aria-label': t('jauge', { nom: j.nom }), 'aria-valuemin': 0, 'aria-valuemax': objectif, 'aria-valuenow': Math.min(n, objectif) },
      Array.from({ length: nbMarques }, (_, k) => h('i', { class: k < pleines ? 'on' : null }))));
}

/** Boutons d'un jeu en test. Jeu complet : « Installer » devient le bouton principal, « Devenir testeur » passe en contour. */
function actions(j, complet) {
  const lienInscription = sur(j.inscription);
  const lienPlay = sur(j.play);
  const btnTesteur = lienInscription && h('a', { class: 'btn ' + (complet ? 'btn--contour' : 'btn--principal'), 'data-etape': 'testeur', href: lienInscription, target: '_blank', rel: 'noopener' }, t('btnTesteur'), cache(j.nom));
  const btnInstaller = lienPlay && h('a', { class: 'btn ' + (complet ? 'btn--principal' : 'btn--contour'), 'data-etape': 'installe', href: lienPlay, target: '_blank', rel: 'noopener' }, t('btnInstaller'), cache(j.nom));
  return h('div', { class: 'actions' },
    h('div', { class: 'actions__play' }, complet ? [btnInstaller, btnTesteur] : [btnTesteur, btnInstaller]),
    h('div', { class: 'actions__autres' }, btnWeb(j, sur(j.web)), btnIphone(j, sur(j.iphone))));
}

const etatDe = (j, objectif) => (estBientot(j) ? 'bientot' : nbTesteurs(j) >= objectif ? 'complet' : 'test');

/** Attributs communs à toutes les fiches de jeux en test (lus par les filtres). */
function attributs(j, i, objectif, classe) {
  const etat = etatDe(j, objectif);
  const img = banniere(j);
  return {
    class: `carte ${classe}`
      + (i === 0 && img ? ' carte--une' : '')
      + (etat === 'complet' ? ' carte--complet' : '')
      + (etat === 'bientot' ? ' carte--bientot' : '')
      + (img ? '' : ' carte--sans-image'),
    id: idCarte(j),
    'data-etat': etat,
    'data-web': etat !== 'bientot' && sur(j.web) ? '1' : null,
  };
}

/** Jeu vedette : diapositive (grand visuel, fiche à côté sur ordinateur, dessous sur téléphone). « Bientôt » : ni compteur ni lien. */
function diapo(j, i, objectif) {
  const etat = etatDe(j, objectif);
  return h('article', attributs(j, i, objectif, 'diapo'),
    media(j, { premier: i === 0, sizes: '(min-width: 1000px) 720px, 86vw' }),
    h('div', { class: 'carte__corps' },
      h('p', { class: 'diapo__num', 'aria-hidden': 'true', dir: 'ltr' }, String(i + 1).padStart(2, '0')),
      infos(j),
      etat === 'bientot' ? etiquetteBientot() : h('div', { class: 'carte__suite' }, compteur(j, nbTesteurs(j), objectif), actions(j, etat === 'complet'))));
}

/** Jeu qui cherche des testeurs : affiche de la double page (grand visuel, fiche, compteur, actions). */
function affiche(j, i, objectif) {
  return h('article', attributs(j, i, objectif, 'affiche'),
    media(j, { premier: i === 0, sizes: '(min-width: 1000px) 700px, (min-width: 700px) 50vw, 100vw' }),
    h('div', { class: 'carte__corps' },
      h('div', { class: 'affiche__tete' }, infos(j), compteur(j, nbTesteurs(j), objectif)),
      actions(j, false)));
}

/** Jeu « Bientôt » ou complet hors vedettes : ligne compacte (icône, fiche, compteur et actions si le jeu est déjà testable). */
function ligne(j, i, objectif) {
  const etat = etatDe(j, objectif);
  const icone = local(j.icone);
  return h('article', attributs(j, i, objectif, 'ligne'),
    icone ? h('img', { class: 'ligne__icone', src: icone, alt: '', width: 72, height: 72, loading: 'lazy', decoding: 'async' }) : media(j, { sizes: '96px' }),
    infos(j),
    etat === 'bientot' ? null : compteur(j, nbTesteurs(j), objectif),
    etat === 'bientot' ? null : actions(j, etat === 'complet'));
}

/** Jeu sorti : fiche de sortie (icône sur un aplat d'accent, statut « En ligne », Google Play en premier). */
function carteProd(j) {
  const lienPlay = sur(j.play);
  const lienWeb = sur(j.web);
  const icone = local(j.icone);
  return h('article', { class: 'carte carte--prod', id: idCarte(j) },
    h('div', { class: 'prod__visuel' },
      icone ? h('img', { class: 'prod__icone', src: icone, alt: t('altIcone', { nom: j.nom }), width: 256, height: 256, loading: 'lazy', decoding: 'async' })
        : media(j, { sizes: '240px' })),
    h('div', { class: 'carte__corps' },
      h('p', { class: 'prod__etat' }, h('span', { class: 'point', 'aria-hidden': 'true' }), t('enLigne')),
      infos(j)),
    h('div', { class: 'actions' },
      lienPlay && h('a', { class: 'btn btn--principal', href: lienPlay, target: '_blank', rel: 'noopener' }, t('btnPlay'), cache(j.nom)),
      lienWeb && btnWeb(j, lienWeb),
      btnIphone(j, sur(j.iphone))));
}

/**
 * Ordre d'affichage : 1) les jeux « vedette » ("vedette": true), dans l'ordre du fichier ; 2) les autres jeux qui cherchent encore
 * des testeurs (du plus proche de l'objectif au plus loin) ; 3) les jeux « Bientôt » ; 4) les jeux complets.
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

/* ---------- Vedettes : diapositives qu'on fait glisser ---------- */
// Défilement natif (doigt, pavé tactile, molette + Maj) avec arrêt sur chaque diapositive ; sous les diapositives, les noms des
// jeux servent d'onglets (aucun texte à traduire : ce sont des noms propres) et deux flèches font avancer. Rien ne défile tout seul.
let suiviDiapo = null;
function carrousel(diapos) {
  const defile = h('div', { class: 'defile', id: 'defile' }, diapos);
  const aller = (d) => {
    const doux = !matchMedia('(prefers-reduced-motion: reduce)').matches;
    defile.scrollTo({ left: d.offsetLeft - defile.firstElementChild.offsetLeft, behavior: doux ? 'smooth' : 'auto' });
  };
  const noms = diapos.map((d, k) => {
    const b = h('button', { type: 'button', class: 'vedettes__nom', 'data-k': k, dir: 'auto' }, d.querySelector('.carte__nom').textContent);
    b.addEventListener('click', () => aller(d));
    return b;
  });
  let courante = 0;
  const visibles = () => diapos.filter((d) => !d.hidden);
  const pas = (s) => {
    const v = visibles();
    const k = Math.max(0, v.indexOf(diapos[courante]));
    const d = v[Math.min(v.length - 1, Math.max(0, k + s))];
    if (d) aller(d);
  };
  // Flèches : symboles seuls (aucun texte à traduire), le nom lu est celui du jeu suivant / précédent.
  const rtl = racine.dir === 'rtl';
  const prec = h('button', { type: 'button', class: 'vedettes__fleche', 'data-s': '-1', 'aria-hidden': 'true', tabindex: '-1' }, rtl ? '→' : '←');
  const suiv = h('button', { type: 'button', class: 'vedettes__fleche', 'data-s': '1', 'aria-hidden': 'true', tabindex: '-1' }, rtl ? '←' : '→');
  prec.addEventListener('click', () => pas(-1));
  suiv.addEventListener('click', () => pas(1));
  const pos = h('p', { class: 'vedettes__pos', 'aria-hidden': 'true', dir: 'ltr' }, h('b', {}, '1'), ` / ${diapos.length}`);
  const nav = h('div', { class: 'vedettes__nav' }, h('div', { class: 'vedettes__noms' }, noms), h('div', { class: 'vedettes__fleches' }, prec, pos, suiv));
  if (suiviDiapo) suiviDiapo.disconnect();
  if ('IntersectionObserver' in window) {
    suiviDiapo = new IntersectionObserver((entrees) => {
      for (const e of entrees) {
        if (!e.isIntersecting || e.intersectionRatio < 0.6) continue;
        const k = diapos.indexOf(e.target);
        courante = k;
        noms.forEach((b, x) => b.setAttribute('aria-current', String(x === k)));
        const v = visibles();
        pos.firstChild.textContent = String(Math.max(1, v.indexOf(e.target) + 1));
        pos.lastChild.textContent = ` / ${v.length}`;
        prec.disabled = v.indexOf(e.target) <= 0;
        suiv.disabled = v.indexOf(e.target) >= v.length - 1;
      }
    }, { root: defile, threshold: 0.6 });
    diapos.forEach((d) => suiviDiapo.observe(d));
  }
  noms[0]?.setAttribute('aria-current', 'true');
  prec.disabled = true;
  return h('div', { class: 'vedettes' }, defile, nav);
}

/* ---------- Double page : grandes fiches couchées et fiches debout en alternance ---------- */
// 1re fiche (la plus proche de l'objectif) couchée sur toute la largeur, puis deux fiches debout, puis une couchée (visuel de
// l'autre côté)… Une fiche debout restée seule à la fin passe couchée. Recalculé à chaque filtre.
function placerAffiches() {
  for (const zone of $$('#cartes .affiches')) {
    const vues = [...zone.querySelectorAll('.affiche')].filter((x) => !x.hidden);
    let couchees = 0;
    vues.forEach((x, k) => {
      const cycle = k % 3;
      if (cycle === 0 || (cycle === 1 && k === vues.length - 1)) {
        x.dataset.taille = 'large';
        x.dataset.cote = couchees++ % 2 ? 'fin' : 'debut';
      } else {
        x.dataset.taille = 'debout';
        x.removeAttribute('data-cote');
      }
    });
  }
}

/* ---------- Filtres de la liste ---------- */
let filtre = 'tous';
function filtres(jeux, objectif) {
  const n = (f) => jeux.filter((j) => (f === 'web' ? !estBientot(j) && sur(j.web) : f === 'tous' || etatDe(j, objectif) === f)).length;
  const defs = [['tous', t('fTous')], ['test', t('fTest')], ['bientot', MOT_BIENTOT()], ['complet', t('complet')], ['web', t('btnWebCourt')]].filter(([f]) => f === 'tous' || n(f) > 0);
  if (!defs.some(([f]) => f === filtre)) filtre = 'tous';
  const zone = $('#filtres');
  zone.hidden = defs.length < 3;
  zone.setAttribute('aria-label', t('fFiltres'));
  zone.replaceChildren(...defs.map(([f, nom]) => {
    const b = h('button', { type: 'button', class: 'filtre', 'aria-pressed': String(f === filtre), 'data-f': f }, h('span', {}, nom), h('span', { class: 'filtre__n', 'aria-hidden': 'true', dir: 'ltr' }, String(n(f))));
    b.addEventListener('click', () => {
      filtre = f;
      $$('.filtre').forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.f === filtre)));
      appliquerFiltre();
      b.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    });
    return b;
  }));
  appliquerFiltre();
}
function appliquerFiltre() {
  const zone = $('#cartes');
  zone.classList.toggle('cartes--filtre', filtre !== 'tous');
  zone.querySelectorAll('.carte').forEach((c) => {
    if (!c.dataset.etat) return;
    c.hidden = !(filtre === 'tous' || c.dataset.etat === filtre || (filtre === 'web' && c.dataset.web === '1'));
  });
  // Les vedettes et chaque groupe disparaissent s'ils n'ont plus rien à montrer ; les onglets suivent les diapositives visibles.
  const v = zone.querySelector('.vedettes');
  if (v) {
    const diapos = [...v.querySelectorAll('.carte')];
    const visibles = diapos.filter((d) => !d.hidden);
    v.hidden = !visibles.length;
    v.querySelectorAll('.vedettes__nom').forEach((b, k) => { b.hidden = !!diapos[k]?.hidden; });
    v.querySelector('.vedettes__nav').hidden = visibles.length < 2;
    v.querySelector('.defile').scrollLeft = 0;
  }
  zone.querySelectorAll('.groupe').forEach((g) => { g.hidden = !g.querySelector('.carte:not([hidden])'); });
  placerAffiches();
}

// « Devenir testeur » et « Installer » sur une fiche cochent l'étape correspondante.
$('#cartes').addEventListener('click', (e) => {
  const a = e.target.closest('a[data-etape]');
  if (a) marquer(a.dataset.etape);
});

/** Planche d'ouverture : chaque case porte le nom de son jeu et mène à sa fiche ; un jeu masqué ou absent de jeux.json disparaît. */
function majScene(tous) {
  const parSlug = new Map(tous.map((j) => [slug(j), j]));
  $$('.case[data-jeu]').forEach((f) => {
    const j = parSlug.get(f.dataset.jeu);
    f.hidden = !j;
    f.querySelector('.case__nom').textContent = j ? j.nom : '';
  });
  $$('.planche__rang').forEach((r) => {
    const n = r.querySelectorAll('.case:not([hidden])').length;
    r.hidden = !n;
    r.classList.toggle('planche__rang--seul', n === 1);
  });
}

function afficher() {
  if (!donnees) return;
  const objectif = Number(donnees.objectif) || 12;
  // "masque": true dans jeux.json = le jeu n'est affiché nulle part (fiche, planche du haut, compteur).
  const jeux = trier((Array.isArray(donnees.jeux) ? donnees.jeux : []).filter((j) => j && j.masque !== true), objectif);
  const prod = Array.isArray(donnees.production) ? donnees.production : [];
  $('#cartes-prod').replaceChildren(...prod.map(carteProd));
  $('#prod').hidden = !prod.length;
  // Les vedettes sont en tête de liste (tri) ; le reste se répartit en groupes : à tester (double page), bientôt, complets (lignes).
  const nbVedettes = jeux.findIndex((j) => j.vedette !== true);
  const coupe = nbVedettes < 0 ? jeux.length : nbVedettes;
  const diapos = jeux.slice(0, coupe).map((j, i) => diapo(j, i, objectif));
  const reste = jeux.slice(coupe);
  const groupe = (classe, titre, conteneur, liste) => (liste.length
    ? h('div', { class: `groupe groupe--${classe}` }, h('p', { class: 'cartes__separateur' }, ...titre), h('div', { class: conteneur }, liste))
    : null);
  const aTester = reste.filter((j) => etatDe(j, objectif) === 'test');
  const bientot = reste.filter((j) => etatDe(j, objectif) === 'bientot');
  const complets = reste.filter((j) => etatDe(j, objectif) === 'complet');
  let k = coupe;
  const fiches = (liste, f) => liste.map((j) => f(j, k++, objectif));
  $('#cartes').replaceChildren(...[
    diapos.length ? carrousel(diapos) : null,
    groupe('test', [t('fTest'), h('span', { class: 'filtre__n', dir: 'ltr' }, String(aTester.length))], 'affiches', fiches(aTester, affiche)),
    groupe('bientot', [MOT_BIENTOT()], 'lignes', fiches(bientot, ligne)),
    groupe('complet', [trophee(), t('complet')], 'lignes', fiches(complets, ligne)),
  ].filter(Boolean));
  $('#cartes').removeAttribute('aria-busy');
  filtres(jeux, objectif);
  majScene([...prod, ...jeux]);
  // Dès qu'un lien iPhone est rempli dans jeux.json, la FAQ cesse de dire « pas d'iPhone ».
  $('#r2').innerHTML = ([...prod, ...jeux].some((j) => sur(j.iphone)) ? t('r2i', { iphone: t('btnIphone'), web: t('btnWebCourt') }) : t('r2'));
  $('#maj').textContent = texteMaj(donnees.maj);
  $('#nb-objectif').textContent = String(objectif);
  // Étape « Deviens testeur » : les icônes des jeux les plus proches de l'objectif, chacune mène à sa fiche.
  const raccourcis = aTester.filter((j) => local(j.icone) && idCarte(j)).slice(0, 5)
    .map((j) => h('a', { class: 'raccourci', href: `#${idCarte(j)}` }, h('img', { src: local(j.icone), alt: j.nom, width: 52, height: 52, loading: 'lazy', decoding: 'async' })));
  $('#raccourcis').replaceChildren(...raccourcis);
  $('#raccourcis').hidden = !raccourcis.length;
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
    .catch((e) => { console.error(e); return textes.catch(() => null).then(erreur); });
}
chargerDonnees(window.__jeux || json('jeux.json'), (window.__compteurs || json('compteurs.json')).catch(() => null));

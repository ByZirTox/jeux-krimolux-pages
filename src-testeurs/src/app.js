/* Page des testeurs Bylux Studio (25/12).
   Écrit pour de vieux navigateurs intégrés (TikTok, Instagram) : pas de « ?. », pas de « ?? »,
   pas de .at(), pas de replaceChildren. Aucun cookie, aucun stockage : l'état tient dans l'adresse
   (?jeu=lockdown, ?lang=en, ?g=1 quand le lien du groupe a été ouvert, 2 quand le lien de test l'a été,
   3 pour les deux, ?c=0 quand Chrome n'a pas répondu depuis le navigateur d'une appli).
   Deux parcours : Android (Google Play) et iPhone ou iPad (TestFlight). La page suit l'appareil ;
   ?iphone ou #iphone (?android ou #android) impose un parcours, comme le choix en haut de page. */
(function () {
  'use strict';

  var TEXTES = /*@@TEXTES@@*/;
  var INSTANTANE = /*@@INSTANTANE@@*/;
  var FICHIERS = /*@@FICHIERS@@*/;

  /* Un compteur de testeurs plus vieux que ça n'est pas affiché : un vieux chiffre serait faux. */
  var FRAICHEUR_JOURS = 7;

  /* Dans le navigateur d'une appli (TikTok, Instagram…) sur Android, les deux gestes essaient d'abord
     de s'ouvrir dans Chrome, où le compte Google du téléphone est connecté. Si TikTok le prend mal
     sur un vrai téléphone : mettre false, les gestes s'ouvrent alors sur place comme avant. */
  var CHROME_SUR_GESTES = true;
  var ATTENTE_CHROME = 1100;

  /* La seule appli à installer sur iPhone. Un lien de test iPhone qui n'est pas un lien public TestFlight
     est refusé : le jeu reste « Bientôt sur iPhone ». */
  var APPLI_TESTFLIGHT = 'https://apps.apple.com/app/testflight/id899247664';
  var LIEN_TESTFLIGHT = /^https:\/\/testflight\.apple\.com\/join\/[A-Za-z0-9]+$/;

  var doc = document;
  var racine = doc.documentElement;
  var page = doc.getElementById('page');
  var NS = 'http://www.w3.org/2000/svg';

  var etat = {
    langue: 'fr',
    langueForcee: false,
    jeu: null,
    /* « ios » ou « android » : le parcours affiché. telImpose : le même, quand le visiteur ou l'adresse l'a choisi. */
    tel: 'android',
    telImpose: null,
    g: 0,
    c: null,
    vient: 0,
    copie: null,
    copieOu: null,
    ouverts: {},
    donnees: null
  };

  /* ---------- petits outils ---------- */

  function possede(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }

  function ajouter(el, e) {
    var i;
    if (e === null || e === undefined || e === false || e === '') return;
    if (Array.isArray(e)) { for (i = 0; i < e.length; i++) ajouter(el, e[i]); return; }
    el.appendChild(e.nodeType ? e : doc.createTextNode(String(e)));
  }

  /* h('a', { class: 'x', href: u }, enfant, 'texte'…) : jamais d'innerHTML, donc rien à échapper. */
  function h(tag, attrs) {
    var el = doc.createElement(tag), k, v, i;
    if (attrs) {
      for (k in attrs) {
        if (!possede(attrs, k)) continue;
        v = attrs[k];
        if (v === null || v === undefined || v === false) continue;
        el.setAttribute(k, v === true ? '' : String(v));
      }
    }
    for (i = 2; i < arguments.length; i++) ajouter(el, arguments[i]);
    return el;
  }

  function vider(el) { while (el.firstChild) el.removeChild(el.firstChild); }

  function trait(l, vb, chemin) {
    var s = doc.createElementNS(NS, 'svg'), p = doc.createElementNS(NS, 'path');
    s.setAttribute('viewBox', vb);
    s.setAttribute('width', l);
    s.setAttribute('height', l);
    s.setAttribute('aria-hidden', 'true');
    s.setAttribute('focusable', 'false');
    p.setAttribute('d', chemin);
    p.setAttribute('fill', 'none');
    p.setAttribute('stroke', 'currentColor');
    p.setAttribute('stroke-width', '2.6');
    p.setAttribute('stroke-linecap', 'round');
    p.setAttribute('stroke-linejoin', 'round');
    s.appendChild(p);
    return s;
  }
  function flecheSortie() { return trait(20, '0 0 24 24', 'M7 17 17 7M9 7h8v8'); }
  function flecheHaut() { return trait(20, '0 0 24 24', 'M12 19V5m0 0-6 6m6-6 6 6'); }
  function flecheBas() { return trait(20, '0 0 24 24', 'M12 5v14m0 0-6-6m6 6 6-6'); }
  function coche(l) { return trait(l || 16, '0 0 24 24', 'm5 12.5 4.5 4.5L19 7.5'); }
  /* Un pion ; « legende » écrit un mot dessous (le pion jaune : « toi »). */
  function pion(classe, legende) {
    var s = doc.createElementNS(NS, 'svg'), u = doc.createElementNS(NS, 'use');
    s.setAttribute('viewBox', '0 0 20 26');
    s.setAttribute('aria-hidden', 'true');
    s.setAttribute('focusable', 'false');
    u.setAttribute('href', '#pion');
    u.setAttributeNS('http://www.w3.org/1999/xlink', 'xlink:href', '#pion');
    s.appendChild(u);
    return h('span', { 'class': classe || null }, s, legende ? h('b', null, legende) : null);
  }

  /* ---------- textes ---------- */

  /* Espaces insécables du français, pour ne jamais laisser un « : » seul en début de ligne. */
  function typo(s) {
    return String(s).replace(/ ([:;?!»])/g, '\u00a0$1').replace(/« /g, '«\u00a0');
  }

  function t(cle, vars) {
    var s = TEXTES[etat.langue] ? TEXTES[etat.langue][cle] : undefined;
    if (s === undefined) s = TEXTES.fr[cle];
    if (s === undefined) return '';
    if (vars) {
      s = s.replace(/\{(\w+)\}/g, function (m, k) { return vars[k] === undefined ? m : String(vars[k]); });
    }
    return etat.langue === 'fr' ? typo(s) : s;
  }

  /* **gras** et ==surligné== : les deux seules mises en forme des textes. */
  function riche(s) {
    var frag = doc.createDocumentFragment(), re = /(\*\*|==)(.+?)\1/g, i = 0, m;
    while ((m = re.exec(s))) {
      if (m.index > i) frag.appendChild(doc.createTextNode(s.slice(i, m.index)));
      frag.appendChild(m[1] === '**' ? h('b', null, m[2]) : h('span', { 'class': 'fluo' }, m[2]));
      i = m.index + m[0].length;
    }
    if (i < s.length) frag.appendChild(doc.createTextNode(s.slice(i)));
    return frag;
  }

  /* Champ multilingue de jeux.json ({ "fr": …, "en": … }) : langue de la page, sinon anglais. */
  function loc(o) {
    var s = '';
    if (typeof o === 'string') s = o;
    else if (o && typeof o === 'object') s = o[etat.langue] || o.en || o.fr || '';
    return etat.langue === 'fr' ? typo(s) : String(s);
  }

  /* Le nom que Google Play montrera : nomEn en anglais quand le jeu en a un. */
  function nomDe(j) { return etat.langue === 'en' && j.nomEn ? j.nomEn : j.nom; }

  function langueDuTelephone() {
    var l = navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || navigator.userLanguage || ''];
    var i, c;
    for (i = 0; i < l.length; i++) {
      c = String(l[i] || '').toLowerCase();
      if (c.indexOf('fr') === 0) return 'fr';
      if (c.indexOf('en') === 0) return 'en';
    }
    return 'en';
  }

  /* ---------- appareil ---------- */

  var app = (function () {
    var ua = navigator.userAgent || '';
    var ios = /iPhone|iPad|iPod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    var android = /Android/i.test(ua);
    var appli = null;
    if (/musical_ly|BytedanceWebview|ByteLocale|TikTok|trill_/i.test(ua)) appli = 'TikTok';
    else if (/Instagram/i.test(ua)) appli = 'Instagram';
    else if (/FBAN|FBAV|FB_IAB|FB4A|FBIOS/i.test(ua)) appli = 'Facebook';
    else if (/Snapchat/i.test(ua)) appli = 'Snapchat';
    else if (/\bLine\//i.test(ua)) appli = 'Line';
    else if (/Twitter/i.test(ua)) appli = 'X';
    else if (android && /; wv\)/.test(ua)) appli = '?';
    else if (ios && /AppleWebKit/i.test(ua) && !/Safari\//i.test(ua)) appli = '?';
    return { ios: ios, android: android, mobile: ios || android || /Mobi/i.test(ua), appli: appli };
  })();

  /* ---------- données ---------- */

  function https(u) { return typeof u === 'string' && /^https:\/\/[^\s"'<>\\]+$/.test(u) ? u : null; }
  /* jeux.json : "ios": { "lien": "", "etat": "bientot" | "ouvert" }. Ouvert seulement avec un vrai lien. */
  function lienIos(o) {
    return o && o.etat === 'ouvert' && typeof o.lien === 'string' && LIEN_TESTFLIGHT.test(o.lien) ? o.lien : null;
  }
  function local(p) { return typeof p === 'string' && /^[\w.\/-]+$/.test(p) && p.indexOf('..') < 0 && p.charAt(0) !== '/' ? p : null; }

  /* « Lockdown: Extraction » → « lockdownextraction » ; « Têtes Vives » → « tetesvives ». */
  function cle(s) {
    s = String(s === null || s === undefined ? '' : s).toLowerCase();
    try { s = s.normalize('NFD').replace(/[\u0300-\u036f]/g, ''); } catch (e) { /* vieux navigateur : tant pis pour les accents */ }
    return s.replace(/[^a-z0-9]+/g, '');
  }

  function dateMaj(maj) {
    var m = /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{1,2}):(\d{2}))?/.exec(String(maj || ''));
    if (!m) return null;
    return new Date(+m[1], +m[2] - 1, +m[3], +(m[4] || 12), +(m[5] || 0));
  }

  /* compteurs.json (facultatif, écrit par un relevé automatique) remplace les compteurs de jeux.json. */
  function fusionner(d, c) {
    var jeux, majC, vus = 0;
    if (!d || !c || typeof c !== 'object' || !c.testeurs || typeof c.testeurs !== 'object') return d;
    jeux = (Array.isArray(d.jeux) ? d.jeux : []).map(function (j) {
      var n = j && j.paquet ? c.testeurs[j.paquet] : undefined, copie, k;
      if (typeof n !== 'number' || n < 0 || n > 500 || n !== Math.floor(n)) return j;
      vus++;
      copie = {};
      for (k in j) if (possede(j, k)) copie[k] = j[k];
      copie.testeurs = n;
      return copie;
    });
    if (!vus) return d;
    majC = typeof c.maj === 'string' ? c.maj : '';
    return { maj: majC && String(d.maj || '') < majC ? majC : d.maj, objectif: d.objectif, groupe: d.groupe, production: d.production, jeux: jeux };
  }

  /* Un champ multilingue réduit au français et à l'anglais, comme dans l'instantané de la page :
     jeux.json a 46 langues, et sans cela le fichier relu ne serait jamais « identique » à l'instantané. */
  function deux(o) {
    if (!o || typeof o !== 'object') return typeof o === 'string' ? o : '';
    return { fr: String(o.fr || o.en || ''), en: String(o.en || o.fr || '') };
  }

  function normaliser(d) {
    var jeux = [], vus = {}, d2 = d && typeof d === 'object' ? d : {};
    var maj = dateMaj(d2.maj), age = maj ? (Date.now() - maj.getTime()) / 864e5 : 1e9;
    /* Relevé trop vieux : ses chiffres ne s'affichent pas, donc on ne les garde pas non plus.
       L'instantané de la page et le fichier relu sont alors identiques : rien n'est redessiné. */
    var frais = !!maj && age >= -1 && age <= FRAICHEUR_JOURS;

    function prendre(j, sorti) {
      var m, slug, inscription, cles, paquet;
      if (!j || typeof j !== 'object' || j.masque === true || !j.nom) return;
      m = /^icones\/([\w-]+)\.webp$/.exec(j.icone || '');
      slug = m ? m[1].toLowerCase() : cle(j.nom);
      if (!slug || vus[slug]) return;
      vus[slug] = 1;
      inscription = https(j.inscription);
      paquet = typeof j.paquet === 'string' ? j.paquet : '';
      cles = [cle(slug), cle(j.nom)];
      if (j.nomEn) cles.push(cle(j.nomEn));
      if (paquet) { cles.push(cle(paquet)); cles.push(cle(paquet.split('.').pop())); }
      jeux.push({
        slug: slug,
        nom: String(j.nom),
        nomEn: typeof j.nomEn === 'string' ? j.nomEn : '',
        /* Un lien absent reste « bientôt » : on n'invente jamais un lien de test. */
        etat: sorti ? 'sorti' : (j.bientot === true || !inscription ? 'bientot' : 'test'),
        inscription: inscription,
        play: https(j.play),
        web: https(j.web),
        ios: lienIos(j.ios),
        confidentialite: https(j.confidentialite),
        age: typeof j.age === 'string' && /^\d{1,2}\+$/.test(j.age) ? j.age : null,
        icone: local(j.icone),
        image: local(j.image),
        imageEn: local(j.imageEn),
        genre: deux(j.genre),
        accroche: deux(j.accroche),
        vedette: j.vedette === true,
        testeurs: frais && typeof j.testeurs === 'number' ? Math.max(0, Math.floor(j.testeurs)) : null,
        cles: cles
      });
    }

    (Array.isArray(d2.jeux) ? d2.jeux : []).forEach(function (j) { prendre(j, false); });
    (Array.isArray(d2.production) ? d2.production : []).forEach(function (j) { prendre(j, true); });

    return {
      jeux: jeux,
      groupe: https(d2.groupe),
      objectif: Math.max(1, Math.floor(Number(d2.objectif) || 12)),
      maj: frais ? maj : null
    };
  }

  /* ?jeu=lockdown, ?jeu=realm-looters, ?jeu=com.byzirtox.lockdown, ?jeu=vortex… */
  function trouver(v) {
    var k = cle(v), jeux = etat.donnees.jeux, i, n, debut = [];
    if (!k) return null;
    for (i = 0; i < jeux.length; i++) if (jeux[i].cles.indexOf(k) >= 0) return jeux[i];
    if (k.length < 4) return null;
    for (i = 0; i < jeux.length; i++) {
      for (n = 0; n < jeux[i].cles.length; n++) {
        if (jeux[i].cles[n].indexOf(k) === 0) { debut.push(jeux[i]); break; }
      }
    }
    return debut.length === 1 ? debut[0] : null;
  }

  function jeuCourant() {
    var jeux = etat.donnees.jeux, i;
    if (!etat.jeu) return null;
    for (i = 0; i < jeux.length; i++) if (jeux[i].slug === etat.jeu) return jeux[i];
    return null;
  }

  /* ---------- adresse (le seul endroit où la page garde un état) ---------- */

  function lireUrl() {
    var p = null, l, jeu, g;
    try { p = new URLSearchParams(location.search); } catch (e) { p = null; }
    l = String((p && p.get('lang')) || '').toLowerCase().slice(0, 2);
    etat.langueForcee = l === 'fr' || l === 'en';
    etat.langue = etat.langueForcee ? l : langueDuTelephone();
    jeu = trouver(p && p.get('jeu'));
    etat.jeu = jeu ? jeu.slug : null;
    lireTel();
    g = parseInt((p && p.get('g')) || '', 10);
    etat.g = g >= 1 && g <= 3 ? g : 0;
    etat.c = p && p.get('c') === '0' ? 0 : null;
  }

  /* L'adresse (#iphone, ?iphone) passe avant l'appareil détecté. */
  function lireTel() {
    var m = /^#(iphone|ios|android)$/i.exec(location.hash || '') || /[?&](iphone|ios|android)(?=[=&]|$)/i.exec(location.search || '');
    etat.telImpose = m ? (m[1].toLowerCase() === 'android' ? 'android' : 'ios') : null;
    etat.tel = etat.telImpose || (app.ios ? 'ios' : 'android');
  }
  function parIphone() { return etat.tel === 'ios'; }
  function iosOuverts() { return etat.donnees.jeux.filter(function (x) { return !!x.ios; }); }

  /* g : 1 = lien du groupe ouvert, 2 = lien de test ouvert, 3 = les deux. */
  function groupeOuvert() { return etat.g === 1 || etat.g === 3; }
  function testOuvert() { return etat.g >= 2; }

  function requete(jeu, lang, g, c, tel) {
    var p = [];
    if (tel) p.push(tel === 'ios' ? 'iphone' : 'android');
    if (jeu) p.push('jeu=' + encodeURIComponent(jeu));
    if (lang) p.push('lang=' + lang);
    if (g) p.push('g=' + g);
    if (c === 0) p.push('c=0');
    return p.length ? '?' + p.join('&') : '';
  }

  function ecrireUrl(pousser) {
    var q = requete(etat.jeu, etat.langueForcee ? etat.langue : null, etat.g, etat.c, etat.telImpose);
    try { history[pousser ? 'pushState' : 'replaceState'](null, '', q || location.pathname); } catch (e) { /* adresse figée : pas grave */ }
  }

  /* Lien vers un autre jeu : on garde « groupe ouvert », pas « test ouvert » (propre à un jeu). */
  function lienJeu(slug) {
    return requete(slug, etat.langueForcee ? etat.langue : null, groupeOuvert() ? 1 : 0, etat.c, etat.telImpose) || location.pathname;
  }

  /* L'adresse à copier ou à envoyer : le jeu et la langue choisie, jamais l'état des gestes ni le
     parcours : une seule adresse pour tout le monde, chaque téléphone reçoit le sien. */
  function adressePartage() {
    return location.href.split(/[?#]/)[0] + requete(etat.jeu, etat.langueForcee ? etat.langue : null, 0);
  }

  /* La même adresse, à ouvrir dans Chrome depuis le navigateur d'une appli Android.
     L'adresse de repli sert si Chrome n'est pas installé. */
  function versChrome(u) {
    var m = /^(https?):\/\/([^#]+)$/.exec(String(u || ''));
    if (!m) return null;
    return 'intent://' + m[2] + '#Intent;scheme=' + m[1] + ';package=com.android.chrome;S.browser_fallback_url=' + encodeURIComponent(u) + ';end';
  }

  /* Le message d'une copie ne s'affiche qu'à côté du bouton qui l'a demandée. */
  function messageCopie(k) { return etat.copie && etat.copieOu === k ? t(etat.copie) : null; }

  /* ---------- morceaux d'affichage ---------- */

  function image(j, grande) {
    var src = (etat.langue === 'en' && j.imageEn) || j.image, petite, a;
    if (!src) return null;
    petite = src.replace(/-800\.webp$/, '-480.webp');
    if (petite === src || !FICHIERS[petite]) petite = null;
    a = {};
    if (grande && petite) {
      a.sizes = '(min-width: 960px) 540px, 100vw';
      a.srcset = petite + ' 480w, ' + src + ' 800w';
    }
    a.src = grande || !petite ? src : petite;
    a.alt = grande ? t('altVisuel', { nom: nomDe(j) }) : '';
    a.width = 800;
    a.height = 391;
    a.decoding = 'async';
    if (grande) a.fetchpriority = 'high'; else a.loading = 'lazy';
    return h('img', a);
  }

  function tampon(j) {
    /* Sur iPhone, le tampon dit où en est le test TestFlight, pas celui de Google Play. */
    var e = parIphone() ? (j.ios ? 'test' : 'bientot') : j.etat;
    return h('span', { 'class': 'tampon tampon--' + e },
      t(e === 'test' ? 'tamponTest' : e === 'bientot' ? 'tamponBientot' : 'tamponSorti'));
  }

  function lienExterne(classe, href, texte, extra) {
    var a = { 'class': classe, href: href, target: '_blank', rel: 'noopener' }, k;
    if (extra) for (k in extra) if (possede(extra, k)) a[k] = extra[k];
    return h('a', a, h('span', null, texte), flecheSortie());
  }

  function compteur(j) {
    var d = etat.donnees, date;
    if (!j || j.etat !== 'test' || !d.maj || j.testeurs === null) return null;
    try { date = new Intl.DateTimeFormat(etat.langue, { day: 'numeric', month: 'long' }).format(d.maj); }
    catch (e) { date = d.maj.toLocaleDateString(); }
    return { n: Math.min(j.testeurs, d.objectif), o: d.objectif, date: date };
  }

  /* ---------- avis « navigateur intégré » ---------- */

  function rendreAvis() {
    var boite = doc.getElementById('avis'), titre, chrome = null, message;
    vider(boite);
    var j = jeuCourant();
    if (!app.appli) return;
    /* Un iPhone n'a pas besoin de cet avis tant qu'il n'y a aucun lien TestFlight à ouvrir ; un iPhone
       sur le parcours Android non plus : le compte Google n'y change rien. */
    if (parIphone() ? !(app.ios && (j ? j.ios : iosOuverts().length)) : app.ios) return;
    titre = app.appli === '?' ? t('avisTitreAutre') : t('avisTitre', { app: app.appli });
    if (app.android && !parIphone()) chrome = versChrome(adressePartage());
    message = messageCopie('copier-avis');
    /* Un toucher suffit pour « Ouvrir dans Chrome » : il passe devant. « Copier le lien » reste le secours. */
    boite.appendChild(h('div', { 'class': 'avis', role: 'region', 'aria-label': titre },
      h('div', { 'class': 'cadre' },
        h('p', { 'class': 'avis__t' }, titre),
        h('p', { 'class': 'avis__p' }, riche(t(parIphone() ? 'avisIos' : chrome ? 'avisChrome' : 'avisAutre'))),
        h('div', { 'class': 'avis__actions' },
          chrome && h('a', { 'class': 'btn btn--encre', href: chrome, 'data-k': 'chrome' }, h('span', null, t('ouvrirChrome')), flecheSortie()),
          h('button', { type: 'button', 'class': 'btn' + (chrome ? '' : ' btn--encre'), 'data-copier': '1', 'data-k': 'copier-avis' }, t('copier'))),
        message && h('p', { 'class': 'avis__etat' }, message))));
  }

  function rendreBandeau() {
    var autre = etat.langue === 'fr' ? 'en' : 'fr', l = doc.getElementById('langue');
    var saut = doc.getElementById('saut'), sous = doc.getElementById('marque-sous');
    if (l) {
      l.textContent = t('langueAutre');
      l.setAttribute('href', requete(etat.jeu, autre, etat.g, etat.c, etat.telImpose));
      l.setAttribute('lang', autre);
      l.setAttribute('hreflang', autre);
      l.setAttribute('data-k', 'langue');
    }
    if (saut) saut.textContent = t(parIphone() ? 'sautIos' : 'saut');
    if (sous) sous.textContent = t('marqueSous');
  }

  /* « J'ai un iPhone » / « J'ai un Android » : le parcours affiché est toujours visible, et se change. */
  function rendreChoixTel() {
    var nav = doc.getElementById('tel'), boite;
    function choix(tel, cleTexte) {
      return h('a', {
        'class': 'tel__choix', href: requete(etat.jeu, etat.langueForcee ? etat.langue : null, etat.g, etat.c, tel),
        'data-tel': tel, 'data-k': 'tel-' + tel, 'aria-current': etat.tel === tel ? 'true' : null
      }, t(cleTexte));
    }
    if (!nav) return;
    vider(nav);
    nav.setAttribute('aria-label', t('telAria'));
    boite = h('div', { 'class': 'tel__in' }, choix('ios', 'telIos'), choix('android', 'telAndroid'));
    nav.appendChild(h('div', { 'class': 'cadre' }, boite));
    nav.hidden = false;
  }

  /* ---------- la carte de testeur ---------- */

  /* o : fait, titre, texte, bouton, apres, tampon (mot du tampon), attente (tampon gris « Bientôt »). */
  function geste(n, o) {
    var mot = o.fait ? h('span', { 'class': 'tampon tampon--fait' }, t(o.tampon || 'ouvert'))
      : (o.attente ? h('span', { 'class': 'tampon tampon--bientot' }, t('tamponBientot')) : null);
    return h('li', { 'class': 'geste' + (o.fait ? ' geste--fait' : '') + (o.fait && etat.vient === n ? ' vient' : '') },
      h('div', { 'class': 'geste__tete' },
        h('span', { 'class': 'geste__num', 'aria-hidden': 'true' }, o.fait ? coche(20) : String(n)),
        h('h3', null, h('span', { 'class': 'vh' }, t('gesteN', { n: n })), o.titre),
        mot && h('span', { 'class': 'geste__tampon' }, mot)),
      o.bouton,
      h('p', { 'class': 'geste__p' }, riche(o.texte)),
      o.apres);
  }

  function corpsGestes(c, j) {
    var gp = etat.donnees.groupe, n = 0, liste, rejoint = groupeOuvert(), ouvert = testOuvert();
    var bientot = !!j && j.etat === 'bientot', message;
    if (bientot) {
      /* Le visiteur venait tester ce jeu : on lui en propose un autre tout de suite, avant toute explication. */
      c.appendChild(h('h2', null, t('carteTitreBientot')));
      c.appendChild(h('div', { 'class': 'carte__actions carte__actions--haut' },
        h('a', { 'class': 'btn btn--encre', href: '#jeux', 'data-k': 'autre' }, h('span', null, t('autreJeu')), flecheBas())));
      c.appendChild(h('p', { 'class': 'carte__p' }, t(gp ? 'bientotTexte' : 'bientotTexteSeul')));
    } else {
      c.appendChild(h('h2', null, t(gp ? 'carteTitre' : 'carteTitreUn')));
    }
    liste = h('ol', { 'class': 'gestes', role: 'list', style: 'list-style:none;margin:0;padding:0' });

    if (gp) {
      n++;
      /* Le tampon dit « Ouvert », pas « Fait » : la page sait que le lien a été ouvert, pas que le groupe est rejoint. */
      liste.appendChild(geste(n, {
        fait: rejoint, titre: t('g1Titre'), texte: t('g1Texte'),
        bouton: lienExterne('btn' + (rejoint || bientot ? '' : ' btn--encre'), gp, t(rejoint ? 'g1Rouvrir' : 'g1Bouton'), { 'data-geste': '1', 'data-k': 'g1' })
      }));
    }

    n++;
    if (!j) {
      liste.appendChild(geste(n, {
        titre: t('g2TitreChoix'), texte: t('g2TexteChoix'),
        bouton: h('a', { 'class': 'btn' + (rejoint || !gp ? ' btn--encre' : ''), href: '#jeux', 'data-k': 'g2' }, h('span', null, t('g2Choix')), flecheHaut())
      }));
    } else if (bientot) {
      liste.appendChild(geste(n, { titre: t('g2Titre', { nom: nomDe(j) }), texte: t('g2Bientot'), attente: true }));
    } else {
      liste.appendChild(geste(n, {
        fait: ouvert, titre: t('g2Titre', { nom: nomDe(j) }), texte: t('g2Texte'),
        bouton: lienExterne('btn' + ((rejoint || !gp) && !ouvert ? ' btn--encre' : ''), j.inscription, t('g2Bouton'), { 'data-geste': '2', 'data-k': 'g2' })
      }));
    }
    c.appendChild(liste);

    if (ouvert && j && j.etat === 'test') {
      if (gp && !rejoint) {
        c.appendChild(h('p', { 'class': 'note note--merci' }, t('sansGroupe')));
      } else {
        c.appendChild(h('p', { 'class': 'note note--merci' }, t('merci')));
        /* Ce testeur est déjà dans le groupe : un autre jeu ne lui coûte plus qu'un toucher, et il peut passer la page à un ami. */
        message = messageCopie('partager-merci');
        c.appendChild(h('div', { 'class': 'carte__actions' },
          h('a', { 'class': 'btn btn--encre', href: '#jeux', 'data-k': 'autre-merci' }, h('span', null, t('merciAutre')), flecheBas()),
          h('button', { type: 'button', 'class': 'btn', 'data-partager': '1', 'data-k': 'partager-merci' }, h('span', null, t('merciPartage')), flecheSortie()),
          message && h('p', { 'class': 'carte__etat' }, message)));
      }
    }
    c.appendChild(h('p', { 'class': 'compte' }, riche(t('compte'))));
    if (!app.mobile) {
      c.appendChild(h('p', { 'class': 'note' }, t('ordi')));
      if (j && j.web) {
        c.appendChild(h('div', { 'class': 'carte__actions' },
          h('p', { 'class': 'geste__p' }, t('ordiWeb', { nom: nomDe(j) })),
          lienExterne('btn', j.web, t('webBouton'), { 'data-k': 'web' })));
      }
    }
  }

  /* Les trois gestes iPhone : TestFlight, rejoindre, jouer et donner son avis.
     Un test fermé n'a pas de bouton : un tampon « Bientôt », jamais un bouton mort. */
  function gestesIphone(j, ouverts) {
    var liste = h('ol', { 'class': 'gestes', role: 'list', style: 'list-style:none;margin:0;padding:0' });
    var ouvert = j ? !!j.ios : ouverts > 0, g2;
    liste.appendChild(geste(1, {
      titre: t('i1Titre'), texte: t('i1Texte'),
      bouton: lienExterne('btn' + (ouvert ? ' btn--encre' : ''), APPLI_TESTFLIGHT, t('i1Bouton'), { 'data-k': 'testflight' })
    }));
    if (!ouvert) {
      g2 = { titre: j ? t('i2Titre', { nom: nomDe(j) }) : t('i2TitreChoix'), texte: t('i2Bientot'), attente: true };
    } else if (j) {
      g2 = {
        titre: t('i2Titre', { nom: nomDe(j) }), texte: t('i2Texte'),
        bouton: lienExterne('btn btn--encre', j.ios, t('i2Bouton'), { 'data-k': 'rejoindre' })
      };
    } else {
      g2 = {
        titre: t('i2TitreChoix'), texte: t('i2TexteChoix'),
        bouton: h('a', { 'class': 'btn', href: '#jeux', 'data-k': 'g2' }, h('span', null, t('g2Choix')), flecheBas())
      };
    }
    liste.appendChild(geste(2, g2));
    liste.appendChild(geste(3, { titre: t('i3Titre'), texte: t('i3Texte') }));
    return liste;
  }

  function corpsIphone(c, j) {
    var message = messageCopie('partager'), ouverts = iosOuverts().length;
    var ouvert = j ? !!j.ios : ouverts > 0;
    c.appendChild(h('h2', null, t(ouvert ? 'iosCarteTitre' : 'iosCarteTitreBientot')));
    if (!ouvert) {
      c.appendChild(h('p', { 'class': 'carte__p' }, j ? t('iosBientotJeu', { nom: nomDe(j) }) : t('iosBientotTous')));
      if (j && j.web) {
        c.appendChild(h('p', { 'class': 'carte__p' }, t('iosWeb', { nom: nomDe(j) })));
        c.appendChild(h('div', { 'class': 'carte__actions' },
          lienExterne('btn btn--encre', j.web, t('safariBouton'), { 'data-k': 'web' })));
        if (app.appli) c.appendChild(h('p', { 'class': 'note' }, t('iphoneAppli')));
      }
      if (j && ouverts) {
        c.appendChild(h('div', { 'class': 'carte__actions' },
          h('a', { 'class': 'btn', href: '#jeux', 'data-k': 'autre' }, h('span', null, t('iosAutres')), flecheBas())));
      }
      c.appendChild(h('p', { 'class': 'carte__p' }, t('iosAvance')));
    }
    c.appendChild(gestesIphone(j, ouverts));
    if (ouvert && j && j.web) {
      c.appendChild(h('div', { 'class': 'carte__actions' },
        h('p', { 'class': 'geste__p' }, t('iosWeb', { nom: nomDe(j) })),
        lienExterne('btn', j.web, t('safariBouton'), { 'data-k': 'web' })));
    }
    if (!app.ios) c.appendChild(h('p', { 'class': 'note' }, t('iosOrdi')));
    c.appendChild(h('p', { 'class': 'note' }, t('iosCompte')));
    c.appendChild(h('div', { 'class': 'carte__actions' },
      h('button', { type: 'button', 'class': 'btn', 'data-partager': '1', 'data-k': 'partager' }, h('span', null, t('partager')), flecheSortie()),
      message && h('p', { 'class': 'carte__etat' }, message)));
  }

  function corpsSorti(c, j) {
    var boutons = h('div', { 'class': 'carte__actions' });
    c.appendChild(h('h2', null, t('sortiTitre')));
    c.appendChild(h('p', { 'class': 'carte__p' }, t('sortiTexte')));
    if (j.play) boutons.appendChild(lienExterne('btn btn--encre', j.play, t('sortiBouton'), { 'data-k': 'play' }));
    if (j.web) boutons.appendChild(lienExterne('btn', j.web, t('webBouton'), { 'data-k': 'web' }));
    if (boutons.firstChild) c.appendChild(boutons);
    c.appendChild(h('p', { 'class': 'note' }, t('sortiAide')));
    c.appendChild(h('div', { 'class': 'carte__actions' },
      h('a', { 'class': 'btn', href: '#jeux', 'data-k': 'autre' }, h('span', null, t('sortiAutre')), flecheBas())));
  }

  function carte(j) {
    var c = h('div', { 'class': 'carte', id: 'carte' });
    c.appendChild(h('p', { 'class': 'carte__tete' },
      h('span', { 'class': 'carte__etiquette' }, t('carteEtiquette')),
      h('span', { 'class': 'carte__studio', 'aria-hidden': 'true' }, 'Bylux Studio')));
    if (parIphone()) { corpsIphone(c, j); return c; }
    if (j && j.etat === 'sorti') { corpsSorti(c, j); return c; }
    corpsGestes(c, j);
    return c;
  }

  /* ---------- le poste : jeu choisi + carte ---------- */

  function rendrePoste(j) {
    var sec = h('section', { 'class': 'poste' + (j ? '' : ' poste--choix'), id: 'poste', 'aria-labelledby': 'titre' });
    var col = h('div', { 'class': 'poste__jeu' }), grille = h('div', { 'class': 'poste__grille' });
    var img, acc, genre, meta, n, cleTitre;
    if (j) {
      /* Sur iPhone, le titre ne promet pas un test que la carte refuse juste en dessous. */
      cleTitre = parIphone() ? (j.ios ? 'h1Test' : 'h1IosBientot') : j.etat === 'bientot' ? 'h1Bientot' : j.etat === 'sorti' ? 'h1Sorti' : 'h1Test';
      img = image(j, true);
      if (img) {
        col.appendChild(h('div', { 'class': 'tirage' },
          h('span', { 'class': 'ruban ruban--a', 'aria-hidden': 'true' }),
          h('span', { 'class': 'ruban ruban--b', 'aria-hidden': 'true' }),
          img,
          h('p', { 'class': 'tirage__tampon' }, tampon(j))));
      } else {
        col.appendChild(h('p', { 'class': 'fiche__tampon' }, tampon(j)));
      }
      col.appendChild(h('div', { 'class': 'fiche__nom' },
        j.icone && h('img', { 'class': 'fiche__icone', src: j.icone, alt: '', width: 54, height: 54, decoding: 'async' }),
        h('h1', { id: 'titre', tabindex: '-1' }, t(cleTitre, { nom: nomDe(j) }))));
      acc = loc(j.accroche);
      if (acc) col.appendChild(h('p', { 'class': 'fiche__accroche' }, acc));
      genre = loc(j.genre);
      n = j.age ? parseInt(j.age, 10) : 0;
      meta = h('p', { 'class': 'fiche__meta' }, genre,
        n ? h('span', { 'class': 'fiche__age', title: t('age', { n: n }) }, h('span', { 'aria-hidden': 'true' }, j.age), h('span', { 'class': 'vh' }, t('age', { n: n }))) : null,
        ' ',
        h('a', { href: '#jeux', 'data-k': 'changer' }, t('changer')));
      col.appendChild(meta);
    } else {
      n = parIphone() ? iosOuverts().length : 1;
      col.appendChild(h('h1', { id: 'titre', tabindex: '-1' }, t(n ? 'h1Choix' : 'h1IosChoixBientot')));
      col.appendChild(h('p', { 'class': 'fiche__accroche' }, t(!parIphone() ? 'sousChoix' : n ? 'sousChoixIos' : 'sousChoixIosBientot')));
    }
    grille.appendChild(col);
    if (j) grille.appendChild(h('div', { 'class': 'poste__carte' }, carte(j)));
    sec.appendChild(h('div', { 'class': 'cadre' }, grille));
    return sec;
  }

  function rendreCarteSeule() {
    return h('section', { 'class': 'poste poste--suite', 'aria-label': t('carteEtiquette') },
      h('div', { 'class': 'cadre' }, h('div', { style: 'max-width:620px' }, carte(null))));
  }

  /* ---------- pourquoi 14 jours ---------- */

  function rendrePourquoi(j) {
    var d = etat.donnees, c = compteur(j), pions = h('div', { 'class': 'pions', role: 'img', 'aria-label': t('pqPions') });
    var regle = h('div', { 'class': 'regle', role: 'img', 'aria-label': t('pqRegle') }), i, classe;
    /* Avec un relevé frais : les inscrits en plein, puis toi. Sans relevé : toi, et onze places en pointillés
       (on ne sait pas combien sont prises, on ne dessine donc pas onze places vides). */
    for (i = 0; i < d.objectif; i++) {
      if (c) classe = i < c.n ? 'plein' : (i === c.n ? 'toi' : '');
      else classe = i === 0 ? 'toi' : 'vide';
      pions.appendChild(pion(classe, classe === 'toi' ? t('toi') : null));
    }
    for (i = 1; i <= 14; i++) regle.appendChild(h('i', { 'aria-hidden': 'true' }, String(i)));
    return h('section', { 'class': 'pourquoi', id: 'pourquoi', 'aria-labelledby': 't-pourquoi' },
      h('div', { 'class': 'cadre' },
        h('div', { 'class': 'pourquoi__grille' },
          h('div', { 'class': 'pourquoi__texte' },
            h('h2', { id: 't-pourquoi' }, t((j && j.etat !== 'test') || app.ios ? 'pqTitreAutre' : 'pqTitre')),
            h('p', { 'class': 'pourquoi__p' }, riche(t('pqTexte'))),
            h('p', { 'class': 'pourquoi__p' }, t('pqRetour'))),
          h('div', { 'class': 'pourquoi__mesures' },
            h('div', { 'class': 'mesure' }, pions,
              h('span', { 'class': 'mesure__nom', 'aria-hidden': 'true' }, d.objectif + ' ' + t('pqTesteurs')),
              c && h('p', { 'class': 'pourquoi__compte' }, t('compteur', c))),
            h('div', { 'class': 'mesure' }, regle,
              h('span', { 'class': 'mesure__nom', 'aria-hidden': 'true' }, '14 ' + t('pqJours')))))));
  }

  /* ---------- les jeux ---------- */

  function etiquettes(x, avecEtat) {
    var e = [], ios = parIphone();
    if (x.slug === etat.jeu) e.push(h('span', { 'class': 'etiquette etiquette--choisi' }, t('choisi')));
    /* Sur iPhone, un test ouvert se voit à son bouton « Rejoindre » : seul « Bientôt » a une étiquette. */
    if (avecEtat && (ios ? !x.ios : x.etat === 'bientot')) e.push(h('span', { 'class': 'etiquette etiquette--bientot' }, t(ios ? 'etIosBientot' : 'etBientot')));
    if (avecEtat && !ios && x.etat === 'sorti') e.push(h('span', { 'class': 'etiquette etiquette--sorti' }, t('etSorti')));
    /* « Version web » n'aide que ceux qui ne peuvent pas installer : iPhone et ordinateur. */
    if (x.web && (ios || !app.mobile)) e.push(h('span', { 'class': 'etiquette etiquette--web' }, t('etWeb')));
    return e;
  }

  /* Virgule lue mais pas vue : un lecteur d'écran dit « Last Bastion, Tower defense, Bientôt » au lieu de tout coller. */
  function virgule() { return h('span', { 'class': 'vh' }, ', '); }
  function avecVirgules(e) {
    var r = [], i;
    for (i = 0; i < e.length; i++) { r.push(virgule()); r.push(e[i]); }
    return r;
  }

  function rangee(x) {
    var e = etiquettes(x, true), ios = parIphone();
    /* Sur iPhone, « Bientôt sur iPhone » est long : les étiquettes passent sous le genre, et un test
       ouvert a son bouton « Rejoindre » à côté de la rangée. */
    return h('li', { 'class': ios && x.ios ? 'rangee-ios' : null },
      h('a', { 'class': 'rangee', href: lienJeu(x.slug), 'data-jeu': x.slug, 'data-k': 'jeu-' + x.slug, 'aria-current': x.slug === etat.jeu ? 'true' : null },
        x.icone && h('img', { 'class': 'rangee__icone', src: x.icone, alt: '', width: 56, height: 56, loading: 'lazy', decoding: 'async' }),
        h('span', { 'class': 'rangee__texte' },
          h('span', { 'class': 'rangee__nom' }, nomDe(x)),
          virgule(),
          h('span', { 'class': 'rangee__genre' }, loc(x.genre)),
          ios && e.length ? h('span', { 'class': 'rangee__sous' }, avecVirgules(e)) : null),
        ios ? null : h('span', { 'class': 'rangee__etats' }, avecVirgules(e))),
      ios && x.ios ? h('a', {
        'class': 'rejoindre', href: x.ios, target: '_blank', rel: 'noopener', 'data-k': 'rejoindre-' + x.slug,
        'aria-label': t('i2Aria', { nom: nomDe(x) })
      }, t('i2Court')) : null);
  }

  function tuile(x) {
    var e = etiquettes(x, true);
    return h('li', null, h('a', { 'class': 'photo', href: lienJeu(x.slug), 'data-jeu': x.slug, 'data-k': 'jeu-' + x.slug, 'aria-current': x.slug === etat.jeu ? 'true' : null },
      h('span', { 'class': 'photo__cadre' }, image(x, false)),
      h('span', { 'class': 'photo__nom' }, nomDe(x)),
      virgule(),
      h('span', { 'class': 'photo__genre' }, loc(x.genre)),
      avecVirgules(e.slice(0, 1))));
  }

  function enAvant(x) { return x.etat === 'test' && x.vedette && !!x.image; }

  /* iPhone : une seule liste, les tests ouverts d'abord, puis les jeux jouables dans Safari, puis le reste. */
  function rendreJeuxIphone(j) {
    var tous = etat.donnees.jeux, cadre = h('div', { 'class': 'cadre' }), ul = h('ul', { 'class': 'liste', role: 'list' });
    function rang(x) { return x.ios ? 0 : x.web ? 1 : 2; }
    tous.map(function (x, i) { return { x: x, i: i }; })
      .sort(function (a, b) { return rang(a.x) - rang(b.x) || a.i - b.i; })
      .forEach(function (r) { ul.appendChild(rangee(r.x)); });
    cadre.appendChild(h('h2', { id: 't-jeux' }, t(j ? 'jeuxTitreAutres' : 'jeuxTitreIos')));
    cadre.appendChild(h('p', { 'class': 'jeux__sous' }, t('jeuxSousIos')));
    cadre.appendChild(ul);
    return h('section', { 'class': 'jeux', id: 'jeux', tabindex: '-1', 'aria-labelledby': 't-jeux' }, cadre);
  }

  function rendreJeux(j) {
    var tous = etat.donnees.jeux;
    if (parIphone()) return rendreJeuxIphone(j);
    /* En avant : seulement des jeux qu'on peut tester tout de suite. Un « bientôt » n'y prend pas une place. */
    var vedettes = tous.filter(enAvant);
    var reste = tous.filter(function (x) { return x.etat !== 'sorti' && !enAvant(x); });
    var sortis = tous.filter(function (x) { return x.etat === 'sorti'; });
    var cadre = h('div', { 'class': 'cadre' }), ul, ouverts, rangs;
    /* Dans la liste : les tests ouverts d'abord, les « bientôt » ensuite, sans changer l'ordre du fichier. */
    ouverts = reste.filter(function (x) { return x.etat === 'test'; });
    /* Avec un relevé frais, les jeux qui manquent le plus de testeurs passent devant (à égalité : l'ordre du fichier). */
    if (etat.donnees.maj) {
      rangs = ouverts.map(function (x, i) { return { x: x, i: i }; });
      rangs.sort(function (a, b) { return (a.x.testeurs || 0) - (b.x.testeurs || 0) || a.i - b.i; });
      ouverts = rangs.map(function (r) { return r.x; });
    }
    reste = ouverts.concat(reste.filter(function (x) { return x.etat !== 'test'; }));

    /* Sans jeu choisi, le grand titre de la page (« Choisis un jeu à tester ») suffit : pas de second titre. */
    if (j) {
      cadre.appendChild(h('h2', { id: 't-jeux' }, t('jeuxTitreAutres')));
      cadre.appendChild(h('p', { 'class': 'jeux__sous' }, t('jeuxSous')));
    }
    if (vedettes.length) {
      ul = h('ul', { 'class': 'vedettes', role: 'list' });
      vedettes.forEach(function (x) { ul.appendChild(tuile(x)); });
      cadre.appendChild(ul);
    }
    if (reste.length) {
      ul = h('ul', { 'class': 'liste', role: 'list' });
      reste.forEach(function (x) { ul.appendChild(rangee(x)); });
      cadre.appendChild(ul);
    }
    if (sortis.length) {
      /* Sans jeu choisi il n'y a pas de titre « Tous nos jeux » au-dessus : celui-ci monte d'un niveau. */
      cadre.appendChild(h(j ? 'h3' : 'h2', { 'class': 'jeux__sortis' }, t('sortisTitre')));
      ul = h('ul', { 'class': 'liste', role: 'list' });
      sortis.forEach(function (x) { ul.appendChild(rangee(x)); });
      cadre.appendChild(ul);
    }
    return h('section', { 'class': 'jeux' + (j ? '' : ' jeux--choix'), id: 'jeux', tabindex: '-1', 'aria-labelledby': j ? 't-jeux' : null, 'aria-label': j ? null : t('jeuxTitre') }, cadre);
  }

  /* ---------- ça bloque ? ---------- */

  function question(k, q, reponse) {
    return h('details', { 'data-d': k, open: etat.ouverts[k] ? true : null },
      h('summary', { 'data-k': 'q-' + k }, h('span', null, q)),
      h('div', { 'class': 'bloc__r' }, reponse));
  }

  function rendreAide(j) {
    var bloc = h('div', { 'class': 'bloc' });
    function copierIci() {
      return [
        h('button', { type: 'button', 'class': 'btn', 'data-copier': '1', 'data-k': 'copier-aide' }, t('copier')),
        messageCopie('copier-aide') && h('p', { style: 'margin-top:8px;font-weight:700' }, messageCopie('copier-aide'))
      ];
    }
    function section() {
      return h('section', { 'class': 'aide', id: 'aide', 'aria-labelledby': 't-aide' },
        h('div', { 'class': 'cadre' }, h('h2', { id: 't-aide' }, t('aideTitre')), bloc));
    }
    if (parIphone()) {
      bloc.appendChild(question('i1', t('ai1q'), h('p', null, t('ai1r'))));
      bloc.appendChild(question('i2', t('ai2q'), h('p', null, t('ai2r'))));
      bloc.appendChild(question('i3', t('a4q'), [h('p', null, t('ai3r')), copierIci()]));
      bloc.appendChild(question('i4', t('a5q'), h('p', null, t('ai4r'))));
      bloc.appendChild(question('i5', t('a6q'), h('p', null, t('a6r'))));
      return section();
    }
    bloc.appendChild(question('a1', t('a1q'), h('p', null, t('a1r'))));
    bloc.appendChild(question('a2', t('a2q'), [
      h('p', null, t('a2r')),
      j && j.etat === 'test' && j.play && h('a', { href: j.play, target: '_blank', rel: 'noopener', 'data-k': 'fiche' }, t('a2lien', { nom: nomDe(j) }))
    ]));
    bloc.appendChild(question('a3', t('a3q'), h('p', null, t('a3r'))));
    bloc.appendChild(question('a4', t('a4q'), [h('p', null, t('a4r')), copierIci()]));
    bloc.appendChild(question('a5', t('a5q'), h('p', null, t('a5r'))));
    bloc.appendChild(question('a6', t('a6q'), h('p', null, t('a6r'))));
    return section();
  }

  function rendrePied(j) {
    var pied = doc.getElementById('pied');
    vider(pied);
    pied.appendChild(h('div', { 'class': 'cadre' },
      h('p', null, t('piedQui')),
      h('p', null, t('piedVie')),
      h('p', null, t('piedSouci')),
      /* Le lien mène à la confidentialité du jeu choisi. Sans jeu, ou sans page connue pour lui : pas de lien. */
      j && j.confidentialite && h('p', null, h('a', { href: j.confidentialite, target: '_blank', rel: 'noopener', 'data-k': 'conf' }, t('piedConf', { nom: nomDe(j) }))),
      h('p', { 'class': 'pied__tapis', 'aria-hidden': 'true' }, t('piedTapis'))));
  }

  /* ---------- tout redessiner ---------- */

  function rendre(focus) {
    var j = jeuCourant(), actif = doc.activeElement, cleFocus = focus || null, blocs, i, md, el;
    if (!cleFocus && actif && actif.getAttribute) cleFocus = actif.getAttribute('data-k');
    racine.lang = etat.langue;
    doc.title = t('titre');
    md = doc.querySelector('meta[name="description"]');
    if (md) md.setAttribute('content', t('desc'));

    rendreAvis();
    rendreBandeau();
    rendreChoixTel();
    blocs = [rendrePoste(j)];
    /* « 12 testeurs, 14 jours » est une règle de Google : le parcours iPhone n'en parle pas, et sans jeu
       choisi il montre ses trois gestes avant la liste. */
    if (parIphone()) {
      if (!j) blocs.push(rendreCarteSeule());
      blocs.push(rendreJeux(j));
    } else if (j) { blocs.push(rendrePourquoi(j)); blocs.push(rendreJeux(j)); }
    else { blocs.push(rendreJeux(null)); blocs.push(rendreCarteSeule()); blocs.push(rendrePourquoi(null)); }
    blocs.push(rendreAide(j));
    vider(page);
    for (i = 0; i < blocs.length; i++) page.appendChild(blocs[i]);
    rendrePied(j);

    if (cleFocus) {
      el = doc.querySelector('[data-k="' + cleFocus + '"]');
      if (el) { try { el.focus({ preventScroll: true }); } catch (e) { el.focus(); } }
    }
  }

  function annoncer(texte) {
    var a = doc.getElementById('annonce');
    if (a) { a.textContent = ''; window.setTimeout(function () { a.textContent = texte; }, 60); }
  }

  /* ---------- gestes de l'utilisateur ---------- */

  function choisir(slug) {
    var j, titre, poste;
    etat.jeu = slug;
    etat.g = groupeOuvert() ? 1 : 0;
    j = jeuCourant();
    if (!j) { etat.jeu = null; return; }
    ecrireUrl(true);
    rendre('aucun');
    annoncer(t('annonceJeu', { nom: nomDe(j) }));
    poste = doc.getElementById('poste');
    titre = doc.getElementById('titre');
    /* Remonter tout de suite, sans défilement animé : le visiteur doit voir le jeu choisi à l'instant. */
    racine.style.scrollBehavior = 'auto';
    window.scrollTo(0, poste ? Math.max(0, poste.getBoundingClientRect().top + (window.pageYOffset || 0) - 60) : 0);
    window.setTimeout(function () { racine.style.scrollBehavior = ''; }, 0);
    if (titre) { try { titre.focus({ preventScroll: true }); } catch (e) { titre.focus(); } }
  }

  /* Le visiteur vient d'ouvrir le lien d'un geste : on tamponne, une fois la page Google partie.
     Au retour du geste 1, la page descend sur le geste 2 : sinon il reste hors de l'écran d'un petit téléphone. */
  function marquer(n) {
    var fini = false, retour;
    function tamponner() {
      if (fini) return;
      fini = true;
      etat.vient = n;
      rendre();
      etat.vient = 0;
    }
    if (n !== 1 && n !== 2) return;
    if (n === 1 ? groupeOuvert() : testOuvert()) return;
    etat.g += n;
    ecrireUrl(false);
    window.setTimeout(tamponner, 450);
    if (n !== 1) return;
    retour = function () {
      var cible;
      if (doc.visibilityState !== 'visible') return;
      doc.removeEventListener('visibilitychange', retour);
      tamponner();
      cible = testOuvert() ? null : doc.querySelector('[data-k="g2"]');
      if (!cible) return;
      try { cible.scrollIntoView({ block: 'center' }); } catch (e) { cible.scrollIntoView(); }
    };
    doc.addEventListener('visibilitychange', retour);
  }

  /* Navigateur d'une appli sur Android : le lien d'un geste part d'abord vers Chrome.
     Trois issues. Chrome s'ouvre : la page passe en arrière-plan, tout va bien. Rien ne se passe :
     on ouvre le lien sur place, comme avant. L'appli affiche une erreur : la page s'en va, et
     « c=0 » reste dans l'adresse pour qu'au retour les gestes s'ouvrent sur place sans réessayer. */
  function tenterChrome(url, n) {
    var parti = false, quitte = false, cible = versChrome(url);
    function vu() { if (doc.visibilityState === 'hidden') parti = true; }
    function part() { quitte = true; }
    if (!cible) { marquer(n); return; }
    etat.c = 0;
    ecrireUrl(false);
    marquer(n);
    doc.addEventListener('visibilitychange', vu);
    window.addEventListener('pagehide', part);
    window.setTimeout(function () {
      doc.removeEventListener('visibilitychange', vu);
      window.removeEventListener('pagehide', part);
      if (quitte) return;
      if (parti) { etat.c = null; ecrireUrl(false); return; }
      location.href = url;
    }, ATTENTE_CHROME);
    location.href = cible;
  }

  function changerTel(tel) {
    etat.tel = etat.telImpose = tel;
    ecrireUrl(false);
    rendre('tel-' + tel);
    annoncer(t(tel === 'ios' ? 'annonceIos' : 'annonceAndroid'));
  }

  function changerLangue() {
    etat.langue = etat.langue === 'fr' ? 'en' : 'fr';
    etat.langueForcee = true;
    ecrireUrl(false);
    rendre('langue');
  }

  function copier(cleFocus, cleReussi) {
    var u = adressePartage();
    function fin(ok) {
      etat.copie = ok ? (cleReussi || (app.ios ? 'copieIphone' : 'copie')) : 'copieEchec';
      etat.copieOu = cleFocus;
      rendre(cleFocus);
      annoncer(t(etat.copie));
    }
    function repli() {
      var ta, ok = false;
      try {
        ta = h('textarea', { readonly: true, 'aria-hidden': 'true', tabindex: '-1', style: 'position:fixed;top:0;left:0;width:1px;height:1px;opacity:0' });
        ta.value = u;
        doc.body.appendChild(ta);
        ta.select();
        ta.setSelectionRange(0, u.length);
        ok = doc.execCommand('copy');
        doc.body.removeChild(ta);
      } catch (e) { ok = false; }
      return ok;
    }
    /* La vieille méthode d'abord : elle répond tout de suite, même dans un navigateur intégré. */
    if (repli()) { fin(true); return; }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(u).then(function () { fin(true); }, function () { fin(false); });
    } else {
      fin(false);
    }
  }

  /* Le partage du téléphone quand il existe ; sinon on copie le lien et on dit quoi en faire. */
  function partager(cleFocus) {
    if (navigator.share) {
      /* Annulé par le visiteur : rien à dire. Refusé par le navigateur (appli, vieux téléphone) : on copie. */
      navigator.share({ title: t('titre'), url: adressePartage() }).then(null, function (e) {
        if (!e || e.name !== 'AbortError') copier(cleFocus, 'copiePartage');
      });
    } else {
      copier(cleFocus, 'copiePartage');
    }
  }

  function modifie(ev) { return ev.defaultPrevented || ev.button > 0 || ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey; }

  doc.addEventListener('click', function (ev) {
    var c = ev.target, el, n;
    if (!c || !c.closest) return;
    if ((el = c.closest('a[data-jeu]'))) {
      if (modifie(ev)) return;
      ev.preventDefault();
      choisir(el.getAttribute('data-jeu'));
      return;
    }
    if ((el = c.closest('a[data-tel]'))) {
      if (modifie(ev)) return;
      ev.preventDefault();
      changerTel(el.getAttribute('data-tel'));
      return;
    }
    if ((el = c.closest('#langue'))) {
      if (modifie(ev)) return;
      ev.preventDefault();
      changerLangue();
      return;
    }
    if ((el = c.closest('[data-geste]'))) {
      n = parseInt(el.getAttribute('data-geste'), 10);
      if (CHROME_SUR_GESTES && app.appli && app.android && etat.c !== 0 && !modifie(ev)) {
        ev.preventDefault();
        tenterChrome(el.getAttribute('href'), n);
      } else {
        marquer(n);
      }
      return;
    }
    if ((el = c.closest('[data-copier]'))) { copier(el.getAttribute('data-k')); return; }
    if ((el = c.closest('[data-partager]'))) { partager(el.getAttribute('data-k')); return; }
    if ((el = c.closest('a[href="#jeux"]'))) {
      /* L'ancre fait défiler ; on pose aussi le focus sur la liste pour le clavier et les lecteurs d'écran. */
      window.setTimeout(function () {
        var s = doc.getElementById('jeux');
        if (s) { try { s.focus({ preventScroll: true }); } catch (e) { /* rien */ } }
      }, 0);
    }
  });

  /* « toggle » ne remonte pas : on l'écoute en capture pour retenir les questions ouvertes. */
  doc.addEventListener('toggle', function (ev) {
    var d = ev.target, k = d && d.getAttribute ? d.getAttribute('data-d') : null;
    if (k) etat.ouverts[k] = !!d.open;
  }, true);

  /* #iphone est rangé en ?iphone dès la lecture : sinon la première ancre suivie (#jeux) l'effacerait. */
  function rangerAncre() { if (/^#(iphone|ios|android)$/i.test(location.hash || '')) ecrireUrl(false); }

  window.addEventListener('popstate', function () { lireUrl(); rangerAncre(); rendre('aucun'); });

  /* ---------- données à jour, sans reconstruire la page ---------- */

  function charger() {
    function json(u) {
      return fetch(u, { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw new Error(String(r.status)); return r.json(); });
    }
    if (!window.fetch || !window.Promise) return;
    Promise.all([json('jeux.json'), json('compteurs.json').then(null, function () { return null; })]).then(function (r) {
      var neuf = normaliser(fusionner(r[0], r[1]));
      if (!neuf.jeux.length) return;
      if (JSON.stringify(neuf) === JSON.stringify(etat.donnees)) return;
      etat.donnees = neuf;
      if (etat.jeu && !jeuCourant()) etat.jeu = null;
      rendre();
    }).then(null, function () { /* hors ligne ou fichier absent : l'instantané de la page suffit */ });
  }

  /* ---------- départ ---------- */

  try {
    etat.donnees = normaliser(INSTANTANE);
    lireUrl();
    rangerAncre();
    rendre('aucun');
    window.__pageTesteurs = true;
    /* Les données à jour passent après l'affichage : elles ne doivent rien ralentir. */
    if (doc.readyState === 'complete') window.setTimeout(charger, 600);
    else window.addEventListener('load', function () { window.setTimeout(charger, 600); });
  } catch (e) {
    /* Le script a cassé : on rend la main à la page de secours, qui a tous les liens. */
    racine.className = racine.className.replace(/\bjs\b/, '');
    if (window.console && console.error) console.error(e);
  }
})();

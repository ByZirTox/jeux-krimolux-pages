// Captures et contrôles de la page, sans rien ouvrir à l'écran (Edge sans fenêtre).
//   node outils/captures.cjs [dossier de sortie] [filtre]
//   filtre : rien = tout ; « vues » = les captures seules ; « gestes » = les gestes seuls ; sinon un bout de nom (« 360- », « tiktok »…)
// Sert la copie locale sur 127.0.0.1 (port libre), ouvre la page dans les trois tailles demandées
// (360×640, 412×915, 1280×800) et sur iPhone et TikTok imités, enregistre les captures, écrit mesures.json
// et affiche ce qui cloche : erreurs, débordement, image cassée, cookie, appel extérieur.
// Aucune page extérieure n'est réellement ouverte : dans les gestes, les liens Google reçoivent une page vide.
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('C:/dev/casino-play/node_modules/playwright-core');

const racine = path.join(__dirname, '..');
// SERVI=<dossier> pour contrôler une autre copie de la page (par exemple testeurs/ dans le dépôt).
const servi = process.env.SERVI ? path.resolve(process.env.SERVI) : racine;
const sortie = path.resolve(process.argv[2] || path.join(racine, 'captures', 'apres'));
const filtre = process.argv[3] || '';
fs.mkdirSync(sortie, { recursive: true });

const TYPES = { '.html': 'text/html; charset=utf-8', '.json': 'application/json', '.webp': 'image/webp', '.woff2': 'font/woff2', '.js': 'text/javascript', '.css': 'text/css' };
const serveur = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]);
  if (p.endsWith('/')) p += 'index.html';
  const f = path.join(servi, p);
  if (!f.startsWith(servi) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end('absent'); return; }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
  fs.createReadStream(f).pipe(res);
});

const UA = {
  android: 'Mozilla/5.0 (Linux; Android 14; SM-S921B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36',
  tiktok: 'Mozilla/5.0 (Linux; Android 14; SM-S921B; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/131.0.0.0 Mobile Safari/537.36 trill_370205 JsSdk/1.0 NetType/WIFI Channel/googleplay AppName/musical_ly app_version/37.2.5 ByteLocale/fr ByteFullLocale/fr-FR Region/FR BytedanceWebview/d8a21c6',
  iphone: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1',
  pc: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 Edg/131.0.0.0',
};

// Les trois tailles demandées, avec les mêmes vues dans chacune : nom, adresse, pleine page ?
const TAILLES = [[360, 640, 'android'], [412, 915, 'android'], [1280, 800, 'pc']];
const ETATS = [
  ['choix', '', true],
  ['lockdown', '?jeu=lockdown', true],
  ['nouveau', '?jeu=stonetostars', false],
  ['casino', '?jeu=casino', false],
  ['sorti', '?jeu=dragonnet', false],
  ['groupe-rejoint', '?jeu=realm&g=1', false],
  // g=3 : les deux liens ouverts (les captures « avant » ont été prises avec l'ancienne notation, g=2).
  ['test-ouvert', '?jeu=realm&g=3', true],
];
// nom, largeur, hauteur, appareil, langue, adresse, pleine page ?
const VUES = [];
for (const [w, hgt, appareil] of TAILLES) {
  for (const [nom, adresse, pleine] of ETATS) VUES.push([`${w}-${nom}`, w, hgt, appareil, 'fr-FR', adresse, pleine]);
}
VUES.push(
  ['360-tiktok', 360, 640, 'tiktok', 'fr-FR', '?jeu=lockdown', false],
  ['412-tiktok', 412, 915, 'tiktok', 'fr-FR', '?jeu=lockdown', false],
  ['390-iphone-web', 390, 844, 'iphone', 'fr-FR', '?jeu=lockdown', true],
  ['390-iphone-sans-web', 390, 844, 'iphone', 'fr-FR', '?jeu=trading', false],
  ['390-iphone-choix', 390, 844, 'iphone', 'fr-FR', '', true],
  ['390-iphone-en', 390, 844, 'iphone', 'en-US', '?jeu=lockdown', true],
  ['1280-adresse-iphone', 1280, 800, 'pc', 'fr-FR', '?iphone', true],
  ['360-anglais', 360, 640, 'android', 'en-GB', '?jeu=trading', false],
  ['412-scrapkings-en', 412, 915, 'android', 'en-US', '?jeu=scrapkings', false],
  // La page n'a que le français et l'anglais : un téléphone en arabe doit recevoir l'anglais, sans rien casser.
  ['360-arabe-choix', 360, 640, 'android', 'ar-EG', '', true],
  ['412-arabe-stone', 412, 915, 'android', 'ar-EG', '?jeu=stonetostars', true],
  ['1280-arabe-prise', 1280, 800, 'pc', 'ar-EG', '?jeu=prise', true],
  ['1280-sorti-en', 1280, 800, 'pc', 'en-US', '?jeu=supernova', false],
);

(async () => {
  await new Promise((ok) => serveur.listen(0, '127.0.0.1', ok));
  const base = `http://127.0.0.1:${serveur.address().port}/`;
  // CHROME_EXE=<chrome-headless-shell.exe> s'il est donné, sinon Edge sans fenêtre.
  const nav = await chromium.launch(process.env.CHROME_EXE ? { executablePath: process.env.CHROME_EXE, headless: true } : { channel: 'msedge', headless: true });
  const soucis = [];
  const mesures = {};
  const note = (vue, texte) => { soucis.push(`${vue} : ${texte}`); };
  // Sur un PC chargé, Edge peut mettre plus de 30 s à charger une page ou à rendre une capture : on lui en laisse 120.
  const contexte = async (o) => { const c = await nav.newContext(o); c.setDefaultNavigationTimeout(120000); c.setDefaultTimeout(120000); return c; };

  for (const [nom, w, hgt, appareil, langue, adresse, pleine] of VUES) {
    if (filtre === 'gestes') break;
    if (filtre && filtre !== 'vues' && !nom.includes(filtre)) continue;
    const mobile = appareil !== 'pc';
    const ctx = await contexte({
      viewport: { width: w, height: hgt }, userAgent: UA[appareil], locale: langue,
      deviceScaleFactor: mobile ? 2 : 1, isMobile: mobile, hasTouch: mobile,
    });
    const page = await ctx.newPage();
    const exterieurs = [];
    let rendus = 0;
    page.on('console', (m) => { if (m.type() === 'error') note(nom, 'console : ' + m.text()); });
    page.on('pageerror', (e) => note(nom, 'erreur de script : ' + e.message));
    page.on('requestfailed', (r) => note(nom, 'requête échouée : ' + r.url()));
    page.on('request', (r) => { if (!r.url().startsWith(base) && !r.url().startsWith('data:')) exterieurs.push(r.url()); });
    page.on('response', (r) => { if (r.status() >= 400) note(nom, `réponse ${r.status()} : ${r.url()}`); });

    // Compter, dès le départ, les fois où la page se dessine en entier : une fois au chargement, et il n'en faut pas d'autre.
    await page.addInitScript(() => {
      window.__rendus = 0;
      new MutationObserver((l) => { if (l.some((m) => m.target.id === 'page' && m.removedNodes.length)) window.__rendus++; })
        .observe(document, { childList: true, subtree: true });
    });
    await page.goto(base + adresse, { waitUntil: 'networkidle' });
    await page.evaluate(() => document.fonts && document.fonts.ready);
    // Les données à jour sont relues 0,6 s après le chargement : on attend qu'elles soient passées.
    await page.waitForTimeout(1300);
    rendus = Math.max(0, (await page.evaluate(() => window.__rendus)) - 1);
    if (rendus) note(nom, `la page s'est redessinée ${rendus} fois après son premier affichage`);
    await page.screenshot({ path: path.join(sortie, nom + '.png') });

    const etat = await page.evaluate(() => {
      const visible = (el) => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== 'hidden'; };
      const petits = [];
      document.querySelectorAll('a, button, summary').forEach((el) => {
        if (!visible(el) || el.closest('details:not([open])') && el.tagName !== 'SUMMARY') return;
        const r = el.getBoundingClientRect();
        if (r.height < 44 || r.width < 44) petits.push(`${el.tagName.toLowerCase()} « ${(el.textContent || '').trim().slice(0, 30)} » ${Math.round(r.width)}×${Math.round(r.height)}`);
      });
      const bas = (s) => { const e = document.querySelector(s); return e ? Math.round(e.getBoundingClientRect().bottom) : null; };
      const haut = (s) => { const e = document.querySelector(s); return e ? Math.round(e.getBoundingClientRect().top) : null; };
      const avis = document.querySelector('.avis');
      return {
        lang: document.documentElement.lang,
        titre: document.title,
        h1: (document.querySelector('h1') || {}).textContent,
        deborde: document.documentElement.scrollWidth - window.innerWidth,
        hauteur: document.documentElement.scrollHeight,
        mots: (document.body.innerText || '').trim().split(/\s+/).length,
        petits,
        premierBouton: bas('#carte a.btn, #carte button.btn'),
        hautGeste2: haut('[data-k="g2"]'),
        premierJeu: haut('#jeux a[data-jeu]'),
        avis: avis ? Math.round(avis.getBoundingClientRect().height) : 0,
        stockage: (() => { try { return localStorage.length + sessionStorage.length; } catch (e) { return -1; } })(),
        cookie: document.cookie,
        secours: !!document.getElementById('secours'),
        liens: [...document.querySelectorAll('a[href^="http"], a[href^="intent:"]')].map((a) => a.getAttribute('href')),
      };
    });

    if (pleine) {
      // faire venir les images paresseuses avant la capture pleine page
      await page.evaluate(async () => {
        document.documentElement.style.scrollBehavior = 'auto';
        for (let y = 0; y < document.documentElement.scrollHeight; y += 500) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 60)); }
        window.scrollTo(0, 0);
      });
      await page.waitForLoadState('networkidle');
      // Sur un PC chargé, les dernières images paresseuses arrivent tard : on les attend (15 s au plus) avant de les juger.
      await page.waitForFunction(() => [...document.images].every((i) => i.complete && i.naturalWidth), null, { timeout: 15000 }).catch(() => null);
      await page.waitForTimeout(200);
      await page.screenshot({ path: path.join(sortie, nom + '-page.png'), fullPage: true });
      const cassees = await page.evaluate(() => [...document.images].filter((i) => !i.complete || !i.naturalWidth).map((i) => i.getAttribute('src')));
      if (cassees.length) note(nom, 'images cassées : ' + cassees.join(', '));
    }

    if (etat.deborde > 0) note(nom, `déborde en largeur de ${etat.deborde} px`);
    if (etat.petits.length) note(nom, 'zones à toucher trop petites : ' + etat.petits.join(' | '));
    if (etat.stockage !== 0) note(nom, 'stockage local utilisé : ' + etat.stockage);
    if (etat.cookie) note(nom, 'cookie posé : ' + etat.cookie);
    if ((await ctx.cookies()).length) note(nom, 'cookie dans le navigateur');
    if (exterieurs.length) note(nom, 'appels vers l\'extérieur : ' + exterieurs.join(', '));
    if (etat.secours) note(nom, 'la page de secours est restée affichée');
    const attendue = langue.startsWith('fr') ? 'fr' : 'en';
    if (etat.lang !== attendue) note(nom, `langue ${etat.lang} au lieu de ${attendue}`);
    mesures[nom] = {
      ecran: `${w}x${hgt}`, hauteur: etat.hauteur, ecrans: +(etat.hauteur / hgt).toFixed(1), mots: etat.mots,
      basPremierBouton: etat.premierBouton, hautGeste2: etat.hautGeste2, hautPremierJeu: etat.premierJeu,
      hauteurAvis: etat.avis, redessinsApresAffichage: rendus, liensSortants: new Set(etat.liens).size,
    };
    console.log(`${nom.padEnd(22)} ${String(w).padStart(4)}×${hgt} ${etat.lang} | h1 « ${etat.h1} » | ${mesures[nom].ecrans} écrans, ${etat.mots} mots | bas du 1er bouton : ${etat.premierBouton} px | 1er jeu : ${etat.premierJeu} px | avis : ${etat.avis} px | redessins : ${rendus}`);
    await ctx.close();
  }
  if (Object.keys(mesures).length) fs.writeFileSync(path.join(sortie, 'mesures.json'), JSON.stringify(mesures, null, 1));

  // ---------- gestes : choisir un jeu, changer de langue, ouvrir les liens, revenir, copier ----------
  if (!filtre || filtre === 'gestes') {
    const dehors = async (ctx) => ctx.route((u) => !u.href.startsWith(base), (r) => r.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html><title>dehors</title>' }));
    const verifier = (ok, texte) => { console.log(`  ${ok ? 'OK ' : 'NON'} ${texte}`); if (!ok) note('gestes', texte); };
    // Imite le départ vers une autre appli, puis le retour sur la page.
    const allerRetour = (page) => page.evaluate(() => {
      const etat = (v) => { Object.defineProperty(document, 'visibilityState', { value: v, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); };
      etat('hidden'); etat('visible');
    });

    const ctx = await contexte({ viewport: { width: 412, height: 915 }, userAgent: UA.android, locale: 'fr-FR', isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
    await dehors(ctx);
    const page = await ctx.newPage();
    page.on('pageerror', (e) => note('gestes', 'erreur de script : ' + e.message));
    await page.goto(base, { waitUntil: 'networkidle' });
    verifier((await page.$$eval('h1, h2', (l) => l.filter((e) => /jeux? à tester/i.test(e.textContent)).length)) === 1, 'sans jeu choisi : un seul titre parle des jeux à tester');
    verifier((await page.$$eval('.vedettes a[data-jeu]', (l) => l.map((a) => a.getAttribute('data-jeu')))).sort().join() === 'abyss,bastion,prise,tetesvives', 'les quatre jeux mis en avant : Abyss Angler, Têtes Vives, Last Bastion, PRISE!');
    await page.click('a[data-jeu="bastion"]');
    await page.waitForTimeout(700);
    verifier(page.url().endsWith('?jeu=bastion'), 'toucher Last Bastion met ?jeu=bastion dans l\'adresse : ' + page.url().replace(base, ''));
    verifier((await page.textContent('h1')).includes('Last Bastion'), 'le titre passe à Last Bastion');
    verifier(await page.evaluate(() => window.scrollY < 40), 'la page remonte en haut après le choix');
    verifier((await page.getAttribute('#carte a[data-geste="2"]', 'href')) === 'https://play.google.com/apps/testing/com.krimolux.dernierbastion', 'le geste 2 pointe sur le lien de test de Last Bastion');
    await page.click('#langue');
    verifier((await page.getAttribute('html', 'lang')) === 'en' && page.url().includes('lang=en'), 'le lien de langue passe en anglais et le garde dans l\'adresse');
    verifier((await page.textContent('h1')).startsWith('Test '), 'titre en anglais : ' + (await page.textContent('h1')));
    await page.click('#langue');
    verifier(!(await page.$('[data-bascule]')), 'plus de case « J\'ai rejoint le groupe » : un seul état à comprendre');
    await page.goto(base + '?jeu=casino', { waitUntil: 'networkidle' });
    verifier((await page.textContent('h1')).includes('est déjà sorti') && !(await page.$('#carte a[data-geste]')), 'Casino Bylux est présenté comme sorti, sans les gestes de test');
    for (const [slug, paquet] of [['prise', 'com.krimolux.prise'], ['dice', 'com.byzirtox.dicerealm'], ['scrapkings', 'com.byzirtox.scrapkings'], ['stonetostars', 'com.byzirtox.stonetostars'], ['apothicaire', 'com.byzirtox.apothicaire'], ['remede', 'com.byzirtox.remedeoulegende'], ['visetboulons', 'com.byzirtox.visetboulons']]) {
      await page.goto(base + '?jeu=' + slug, { waitUntil: 'domcontentloaded' });
      verifier((await page.getAttribute('#carte a[data-geste="2"]', 'href')) === 'https://play.google.com/apps/testing/' + paquet, `${slug} : lien de test ouvert vers ${paquet}`);
    }
    for (const [slug, n] of [['abyss', 11], ['tetesvives', 9], ['lockdown', 12]]) {
      await page.goto(base + '?jeu=' + slug, { waitUntil: 'networkidle' });
      await page.waitForTimeout(1200);
      const c = await page.textContent('.pourquoi__compte').catch(() => '');
      verifier(c.startsWith(n + ' inscrits sur 12') && /26.décembre/.test(c), `${slug} : « ${c} »`);
    }
    for (const slug of ['scrapkings', 'stonetostars', 'apothicaire', 'remede', 'visetboulons']) {
      await page.goto(base + '?jeu=' + slug, { waitUntil: 'networkidle' });
      await page.waitForTimeout(1200);
      verifier(!(await page.$('.pourquoi__compte')), `${slug} : pas de compteur sans relevé`);
    }
    for (const [param, attendu] of [['realm-looters', 'Realm Looters'], ['com.byzirtox.lockdown', 'Lockdown'], ['T%C3%AAtes%20Vives', 'Têtes Vives'], ['vortex', 'Vortex Hunger'], ['supernova', 'Supernova Breaker']]) {
      await page.goto(base + '?jeu=' + param, { waitUntil: 'domcontentloaded' });
      verifier((await page.textContent('h1')).includes(attendu), `?jeu=${decodeURIComponent(param)} affiche ${attendu}`);
    }
    await page.goto(base + '?jeu=inconnu', { waitUntil: 'domcontentloaded' });
    verifier(!!(await page.$('.poste--choix')), 'un jeu inconnu retombe sur le choix du jeu');
    await ctx.close();

    // Le parcours du short, sur un petit téléphone : geste 1, retour, geste 2, puis la suite.
    const petit = await contexte({ viewport: { width: 360, height: 640 }, userAgent: UA.android, locale: 'fr-FR', isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
    await dehors(petit);
    const p1 = await petit.newPage();
    p1.on('pageerror', (e) => note('gestes', 'erreur de script : ' + e.message));
    await p1.goto(base + '?jeu=lockdown', { waitUntil: 'networkidle' });
    const [groupe] = await Promise.all([petit.waitForEvent('page'), p1.click('#carte a[data-geste="1"]')]);
    await groupe.close();
    await allerRetour(p1);
    await p1.waitForTimeout(900);
    verifier(p1.url().includes('g=1'), 'ouvrir le groupe note g=1 dans l\'adresse');
    verifier(/Ouvert/i.test(await p1.textContent('.geste--fait .tampon')), 'le tampon du geste 1 dit « Ouvert » (la page ne sait pas si le groupe est rejoint)');
    const vu = await p1.evaluate(() => { const r = document.querySelector('[data-k="g2"]').getBoundingClientRect(); return { haut: Math.round(r.top), bas: Math.round(r.bottom), y: Math.round(window.scrollY), h: window.innerHeight }; });
    verifier(vu.haut >= 0 && vu.bas <= vu.h, `au retour de Google, le geste 2 est à l'écran (bouton de ${vu.haut} à ${vu.bas} px sur ${vu.h}, page descendue de ${vu.y} px)`);
    await p1.screenshot({ path: path.join(sortie, 'gestes-retour-du-groupe.png') });
    const [test] = await Promise.all([petit.waitForEvent('page'), p1.click('#carte a[data-geste="2"]')]);
    verifier(test.url().startsWith('https://play.google.com/apps/testing/com.byzirtox.lockdown'), 'le geste 2 ouvre le lien de test de Lockdown');
    await test.close();
    await p1.waitForTimeout(700);
    verifier(p1.url().includes('g=3'), 'ouvrir le test après le groupe note g=3 dans l\'adresse : ' + p1.url().replace(base, ''));
    verifier(!!(await p1.$('#carte a[data-k="autre-merci"]')) && !!(await p1.$('#carte [data-partager]')), 'après le geste 2 : « tester un autre jeu » et « envoyer la page » sont proposés');
    // Le partage du téléphone, imité : la page lui donne l'adresse du jeu, sans l'état des gestes.
    await p1.evaluate(() => { navigator.share = (d) => { window.__partage = d; return Promise.resolve(); }; });
    await p1.click('#carte [data-partager]');
    const envoye = await p1.evaluate(() => (window.__partage || {}).url || '');
    verifier(envoye.endsWith('?jeu=lockdown'), '« envoyer la page » passe au partage du téléphone l\'adresse du jeu, sans l\'état des gestes : ' + envoye.replace(base, ''));
    // Partage refusé (navigateur d'une appli, vieux téléphone) : la page copie le lien et le dit.
    await p1.evaluate(() => { navigator.share = () => Promise.reject(new DOMException('refusé', 'NotAllowedError')); });
    await p1.click('#carte [data-partager]');
    await p1.waitForTimeout(400);
    verifier(!!(await p1.$('#carte .carte__etat')), 'partage refusé : « envoyer la page » copie le lien et le dit : ' + (await p1.textContent('#carte .carte__etat').catch(() => '')));
    await p1.evaluate(() => document.querySelector('.note--merci').scrollIntoView({ block: 'start' }));
    await p1.waitForTimeout(500);
    await p1.screenshot({ path: path.join(sortie, 'gestes-apres-le-test.png') });
    await p1.click('a[data-jeu="moka"]');
    await p1.waitForTimeout(500);
    verifier(p1.url().includes('jeu=moka') && p1.url().includes('g=1'), 'changer de jeu garde le groupe ouvert et remet le geste 2 à faire');
    await p1.goBack();
    await p1.waitForTimeout(300);
    verifier((await p1.textContent('h1')).includes('Lockdown'), 'le bouton Retour revient au jeu précédent');
    await petit.close();

    // TikTok sur Android : le bandeau, puis un geste touché sans passer par le bandeau.
    const tk = await contexte({ viewport: { width: 360, height: 640 }, userAgent: UA.tiktok, locale: 'fr-FR', isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
    await dehors(tk);
    const p2 = await tk.newPage();
    p2.on('pageerror', (e) => note('gestes', 'erreur de script : ' + e.message));
    await p2.goto(base + '?jeu=lockdown', { waitUntil: 'networkidle' });
    const boutons = await p2.$$eval('.avis__actions .btn', (l) => l.map((b) => ({ k: b.getAttribute('data-k'), plein: b.className.includes('btn--encre'), href: b.getAttribute('href') || '' })));
    verifier(boutons.length === 2 && boutons[0].k === 'chrome' && boutons[0].plein && !boutons[1].plein, 'TikTok : « Ouvrir dans Chrome » est le premier bouton, plein ; « Copier le lien » vient après');
    verifier(/^intent:\/\/.+#Intent;scheme=https?;package=com\.android\.chrome;S\.browser_fallback_url=http[^;]+;end$/.test(boutons[0].href), 'TikTok : le lien vers Chrome a une adresse de repli');
    await p2.click('.avis [data-copier]');
    await p2.waitForTimeout(400);
    const etatCopie = await p2.textContent('.avis__etat').catch(() => null);
    verifier(!!etatCopie, 'TikTok : « Copier le lien » répond : ' + etatCopie);
    await p2.screenshot({ path: path.join(sortie, 'gestes-tiktok-copie.png') });
    // Edge ne sait pas ouvrir intent:// : c'est le cas « Chrome ne s'ouvre pas », la page doit ouvrir le lien elle-même.
    await p2.click('#carte a[data-geste="1"]');
    await p2.waitForURL((u) => u.href.startsWith('https://groups.google.com/'), { timeout: 6000 }).catch(() => null);
    verifier(p2.url().startsWith('https://groups.google.com/'), 'TikTok : si Chrome ne s\'ouvre pas, le geste 1 ouvre quand même le groupe : ' + p2.url().slice(0, 44));
    await p2.goBack();
    await p2.waitForTimeout(500);
    verifier(p2.url().includes('g=1') && p2.url().includes('c=0'), 'TikTok : au retour, la page se souvient que le groupe est ouvert et que Chrome n\'a pas répondu : ' + p2.url().replace(base, ''));
    await tk.close();

    // ---------- iPhone : parcours, adresses, garde-fou ----------
    const TESTFLIGHT = 'https://apps.apple.com/app/testflight/id899247664';
    const brut = fs.readFileSync(path.join(servi, 'jeux.json'), 'utf8');
    const avecIos = (liens) => {
      const d = JSON.parse(brut);
      for (const j of [...d.jeux, ...d.production]) if (liens[j.paquet]) j.ios = { lien: liens[j.paquet], etat: 'ouvert' };
      return JSON.stringify(d);
    };
    const appareil = async (ua, w, hgt, liens) => {
      const c = await contexte({ viewport: { width: w, height: hgt }, userAgent: ua, locale: 'fr-FR', isMobile: ua !== UA.pc, hasTouch: ua !== UA.pc });
      await dehors(c);
      if (liens) await c.route('**/jeux.json', (r) => r.fulfill({ contentType: 'application/json', body: avecIos(liens) }));
      const p = await c.newPage();
      p.on('pageerror', (e) => note('gestes', 'erreur de script : ' + e.message));
      return [c, p];
    };
    const aller = async (p, adresse) => { await p.goto(base + adresse, { waitUntil: 'networkidle' }); await p.waitForTimeout(1200); };
    const parcours = (p) => p.getAttribute('.tel a[aria-current=true]', 'data-tel');
    const hrefs = (p) => p.$$eval('#page a[href^="http"]', (l) => l.map((a) => a.getAttribute('href')));

    let [c, p] = await appareil(UA.iphone, 390, 844);
    await aller(p, '?jeu=lockdown');
    verifier((await parcours(p)) === 'ios', 'un iPhone arrive sur le parcours iPhone');
    verifier((await p.textContent('h1')).includes('bientôt sur iPhone'), 'test fermé : « bientôt sur iPhone » dans le titre');
    let h = await hrefs(p);
    verifier(h.includes(TESTFLIGHT) && h.includes('https://lockdown.dragonnet.online/') && !h.some((u) => /testflight\.apple\.com|play\.google|groups\.google/.test(u)), 'test fermé : TestFlight et Safari, aucun lien Google ni lien de test : ' + h.join(' '));
    verifier(!(await p.$('#carte a[data-k="rejoindre"]')) && !(await p.$('#pourquoi')), 'test fermé : pas de bouton « Rejoindre », pas de « 12 testeurs »');
    await p.click('.tel a[data-tel="android"]');
    await p.waitForTimeout(300);
    verifier((await parcours(p)) === 'android' && p.url().includes('?android&jeu=lockdown') && !!(await p.$('#carte a[data-geste="2"]')), '« J\'ai un Android » montre les deux gestes et le garde dans l\'adresse : ' + p.url().replace(base, ''));
    verifier((await p.evaluate(() => document.activeElement.getAttribute('data-tel'))) === 'android', 'le focus reste sur le choix touché');
    await p.focus('.tel a[data-tel="ios"]');
    await p.keyboard.press('Enter');
    await p.waitForTimeout(300);
    verifier((await parcours(p)) === 'ios', 'au clavier (Entrée), retour au parcours iPhone');
    await p.click('#langue');
    verifier((await parcours(p)) === 'ios' && p.url().includes('iphone') && p.url().includes('lang=en'), 'changer de langue garde le parcours : ' + p.url().replace(base, ''));
    await p.evaluate(() => { navigator.share = (d) => { window.__partage = d; return Promise.resolve(); }; });
    await p.click('#carte [data-partager]');
    const adresseEnvoyee = await p.evaluate(() => (window.__partage || {}).url || '');
    verifier(adresseEnvoyee.endsWith('?jeu=lockdown&lang=en'), 'l\'adresse envoyée ne fige pas le parcours : ' + adresseEnvoyee.replace(base, ''));
    await c.close();

    for (const [ua, nomUa] of [[UA.android, 'Android'], [UA.pc, 'ordinateur']]) {
      for (const adresse of ['?iphone', '#iphone']) {
        [c, p] = await appareil(ua, 390, 844);
        await aller(p, adresse);
        verifier((await parcours(p)) === 'ios' && p.url().endsWith('?iphone'), `${nomUa} avec ${adresse} : parcours iPhone, adresse ${p.url().replace(base, '')}`);
        await p.click('a[href="#jeux"]').catch(() => null);
        await p.click('a[data-jeu="moka"]');
        await p.waitForTimeout(300);
        verifier((await parcours(p)) === 'ios', `${nomUa} avec ${adresse} : le parcours tient après une ancre et un choix de jeu : ${p.url().replace(base, '')}`);
        await c.close();
      }
    }

    // Tests ouverts (faux liens), et le garde-fou : un lien qui n'est pas TestFlight est refusé par la page.
    const LIENS = { 'com.byzirtox.lockdown': 'https://testflight.apple.com/join/ESSAI1', 'com.krimolux.tetesvives': 'https://testflight.apple.com/join/ESSAI2', 'com.krimolux.gunlight': 'https://exemple.invalide/join/ESSAI3', 'com.krimolux.mokaminou': 'javascript:alert(1)', 'com.krimolux.prise': 'https://testflight.apple.com.exemple.invalide/join/X' };
    [c, p] = await appareil(UA.iphone, 390, 844, LIENS);
    await aller(p, '');
    const rej = await p.$$eval('#jeux .rejoindre', (l) => l.map((a) => a.getAttribute('href')));
    verifier(rej.join() === 'https://testflight.apple.com/join/ESSAI1,https://testflight.apple.com/join/ESSAI2', 'seuls les vrais liens TestFlight ont un bouton « Rejoindre », en tête de liste : ' + rej.join(' '));
    await p.screenshot({ path: path.join(sortie, 'iphone-ouvert-choix.png'), fullPage: true });
    await aller(p, '?jeu=lockdown');
    verifier((await p.getAttribute('#carte a[data-k="rejoindre"]', 'href')) === LIENS['com.byzirtox.lockdown'] && (await p.textContent('h1')).startsWith('Teste '), 'test ouvert : le geste 2 « Rejoindre » pointe sur TestFlight');
    await p.screenshot({ path: path.join(sortie, 'iphone-ouvert-lockdown.png'), fullPage: true });
    for (const slug of ['gunlight', 'moka', 'prise']) {
      await aller(p, '?jeu=' + slug);
      verifier(!(await p.$('#carte a[data-k="rejoindre"]')) && (await p.textContent('h1')).includes('bientôt sur iPhone'), `${slug} : faux lien refusé, « bientôt sur iPhone »`);
    }
    await c.close();

    [c, p] = await appareil(UA.iphone.replace('Version/18.1 ', '').replace('Safari/604.1', 'Instagram 300.0'), 390, 844, LIENS);
    await aller(p, '?jeu=lockdown');
    verifier((await p.textContent('.avis').catch(() => '')).includes('TestFlight') && !(await p.$('.avis a[data-k="chrome"]')), 'Instagram sur iPhone : avis TestFlight, sans bouton Chrome');
    await c.close();

    const sans = await contexte({ viewport: { width: 360, height: 640 }, userAgent: UA.android, locale: 'fr-FR', javaScriptEnabled: false, isMobile: true, deviceScaleFactor: 2 });
    const p3 = await sans.newPage();
    await p3.goto(base, { waitUntil: 'load' });
    const n = await p3.$$eval('#secours a[href^="https://play.google.com/apps/testing/"]', (a) => a.length);
    verifier(n > 0, `sans JavaScript : la page de secours donne ${n} liens de test`);
    await p3.screenshot({ path: path.join(sortie, 'sans-script.png') });
    await sans.close();
  }

  await nav.close();
  serveur.close();
  console.log(soucis.length ? '\nÀ CORRIGER :\n- ' + soucis.join('\n- ') : '\nAucun souci relevé.');
  process.exitCode = soucis.length ? 1 : 0;
})().catch((e) => { console.error(e); serveur.close(); process.exit(1); });

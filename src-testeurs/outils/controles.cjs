// Contrôles d'accessibilité et de poids au premier affichage, sans rien ouvrir à l'écran.
//   node outils/controles.cjs
// 1. axe-core (règles WCAG A et AA) sur les principaux états de la page ;
// 2. parcours au clavier (Tab) : chaque arrêt doit avoir un nom et un contour visible ;
// 3. poids réellement chargé au premier écran d'un téléphone (avant de faire défiler).
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('C:/dev/casino-play/node_modules/playwright-core');

const AXE = 'C:/dev/jeux-krimolux-pages/src-vitrine/node_modules/axe-core/axe.min.js';
const racine = path.join(__dirname, '..');
// SERVI=<dossier> pour contrôler une autre copie de la page (par exemple testeurs/ dans le dépôt).
const servi = process.env.SERVI ? path.resolve(process.env.SERVI) : racine;
const TYPES = { '.html': 'text/html; charset=utf-8', '.json': 'application/json', '.webp': 'image/webp', '.woff2': 'font/woff2' };
const serveur = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]);
  if (p.endsWith('/')) p += 'index.html';
  const f = path.join(servi, p);
  if (!f.startsWith(servi) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' });
  fs.createReadStream(f).pipe(res);
});
const ANDROID = 'Mozilla/5.0 (Linux; Android 14; SM-S921B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36';
const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1';
const TIKTOK = ANDROID.replace('SM-S921B)', 'SM-S921B; wv)') + ' musical_ly BytedanceWebview/d8a21c6';

(async () => {
  await new Promise((ok) => serveur.listen(0, '127.0.0.1', ok));
  const base = `http://127.0.0.1:${serveur.address().port}/`;
  // CHROME_EXE=<chrome-headless-shell.exe> s'il est donné, sinon Edge sans fenêtre.
  const nav = await chromium.launch(process.env.CHROME_EXE ? { executablePath: process.env.CHROME_EXE, headless: true } : { channel: 'msedge', headless: true });
  let soucis = 0;
  // Sur un PC chargé, le premier affichage d'Edge peut dépasser 30 s : on en laisse 90 à chaque page.
  const contexte = async (o) => { const c = await nav.newContext(o); c.setDefaultNavigationTimeout(90000); return c; };

  // ---------- 1. axe-core ----------
  if (fs.existsSync(AXE)) {
    const axe = fs.readFileSync(AXE, 'utf8');
    const etats = [
      ['jeu en test (Android)', ANDROID, '?jeu=lockdown'],
      ['groupe ouvert (Android)', ANDROID, '?jeu=realm&g=1'],
      ['test ouvert (Android)', ANDROID, '?jeu=realm&g=3'],
      ['choix du jeu (Android)', ANDROID, ''],
      ['nouveau jeu, en anglais', ANDROID, '?jeu=scrapkings&lang=en'],
      ['déjà sorti', ANDROID, '?jeu=dragonnet'],
      ['iPhone', IPHONE, '?jeu=lockdown'],
      ['iPhone, choix du jeu', IPHONE, ''],
      ['iPhone, en anglais', IPHONE, '?jeu=trading&lang=en'],
      ['iPhone, tests ouverts', IPHONE, '?jeu=lockdown', true],
      ['iPhone, liste ouverte', IPHONE, '', true],
      ['TikTok', TIKTOK, '?jeu=lockdown'],
    ];
    for (const [nom, ua, adresse, iosOuvert] of etats) {
      const ctx = await contexte({ viewport: { width: 390, height: 844 }, userAgent: ua, locale: 'fr-FR', isMobile: true, hasTouch: true });
      // Faux liens TestFlight, donnés à la page par un jeux.json modifié : rien n'est écrit dans le dépôt.
      if (iosOuvert) await ctx.route('**/jeux.json', (r) => r.fulfill({ contentType: 'application/json', body: fs.readFileSync(path.join(servi, 'jeux.json'), 'utf8').replace(/"lien": "", "etat": "bientot"/g, '"lien": "https://testflight.apple.com/join/ESSAI", "etat": "ouvert"') }));
      const page = await ctx.newPage();
      await page.goto(base + adresse, { waitUntil: 'networkidle' });
      await page.waitForTimeout(1300);
      await page.evaluate(() => document.querySelectorAll('details').forEach((d) => { d.open = true; }));
      await page.addScriptTag({ content: axe });
      const r = await page.evaluate(() => window.axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'] } }));
      console.log(`axe · ${nom.padEnd(26)} ${r.violations.length ? r.violations.length + ' règle(s) en défaut' : 'aucun défaut'} (${r.passes.length} règles passées)`);
      for (const v of r.violations) {
        soucis++;
        console.log(`   ${v.impact} · ${v.id} : ${v.help}`);
        for (const n of v.nodes.slice(0, 4)) console.log('      ' + n.target.join(' ') + ' → ' + (n.failureSummary || '').replace(/\s+/g, ' ').slice(0, 220));
      }
      await ctx.close();
    }
  } else {
    console.log('axe-core introuvable (' + AXE + ') : contrôle sauté.');
  }

  // ---------- 2. clavier ----------
  {
    const ctx = await contexte({ viewport: { width: 1280, height: 800 }, locale: 'fr-FR' });
    const page = await ctx.newPage();
    await page.goto(base + '?jeu=lockdown', { waitUntil: 'networkidle' });
    const arrets = [];
    for (let i = 0; i < 14; i++) {
      await page.keyboard.press('Tab');
      arrets.push(await page.evaluate(() => {
        const e = document.activeElement, s = getComputedStyle(e);
        return { nom: (e.getAttribute('aria-label') || e.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 44), balise: e.tagName.toLowerCase(), contour: s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) >= 2 };
      }));
    }
    console.log('clavier · ordre des arrêts : ' + arrets.map((a) => a.nom || '(sans nom)').join(' › '));
    const sans = arrets.filter((a) => !a.nom || !a.contour);
    if (sans.length) { soucis++; console.log('   arrêts sans nom ou sans contour : ' + JSON.stringify(sans)); }
    else console.log('clavier · chaque arrêt a un nom et un contour visible');
    fs.mkdirSync(path.join(racine, 'captures', 'apres'), { recursive: true });
    await page.screenshot({ path: path.join(racine, 'captures', 'apres', 'clavier-focus.png') });
    await ctx.close();
  }

  // ---------- 3. poids du premier écran ----------
  for (const [nom, adresse] of [['lien direct d\'un short (?jeu=lockdown)', '?jeu=lockdown'], ['sans jeu (choix)', '']]) {
    const ctx = await contexte({ viewport: { width: 412, height: 915 }, userAgent: ANDROID, locale: 'fr-FR', isMobile: true, hasTouch: true, deviceScaleFactor: 2.6 });
    const page = await ctx.newPage();
    const lus = [];
    page.on('response', async (r) => {
      try { const b = await r.body(); lus.push([r.url().replace(base, '').split('?')[0] || 'index.html', b.length]); } catch (e) { /* réponse sans corps */ }
    });
    const t0 = Date.now();
    await page.goto(base + adresse, { waitUntil: 'networkidle' });
    const duree = Date.now() - t0;
    // les données à jour partent 0,6 s après l'affichage : on les attend pour les compter
    await page.waitForTimeout(1500);
    await page.waitForLoadState('networkidle');
    const par = { page: 0, polices: 0, donnees: 0, images: 0 };
    for (const [u, n] of lus) {
      if (/\.woff2$/.test(u)) par.polices += n; else if (/\.json$/.test(u)) par.donnees += n; else if (/\.webp$/.test(u)) par.images += n; else par.page += n;
    }
    const ko = (n) => (n / 1024).toFixed(0) + ' Ko';
    const avant = par.page + par.polices + par.donnees;
    console.log(`poids · ${nom} : ${lus.length} fichiers, page ${ko(par.page)} + polices ${ko(par.polices)} + données ${ko(par.donnees)} = ${ko(avant)} avant images ; images du premier écran ${ko(par.images)} (${lus.filter(([u]) => /\.webp$/.test(u)).length} fichiers) ; ${duree} ms en local`);
    if (avant > 300 * 1024) { soucis++; console.log('   TROP LOURD avant images'); }
    await ctx.close();
  }

  await nav.close();
  serveur.close();
  console.log(soucis ? `\n${soucis} point(s) à corriger.` : '\nAucun point à corriger.');
  process.exitCode = soucis ? 1 : 0;
})().catch((e) => { console.error(e); serveur.close(); process.exit(1); });

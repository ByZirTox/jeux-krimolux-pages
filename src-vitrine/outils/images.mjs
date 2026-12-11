// Convertit les vraies bannières des jeux (dépôts du KVM) en WebP légers pour la vitrine.
// Usage : npm run images   (à relancer seulement si une bannière change)
import sharp from 'sharp';
import { mkdirSync, statSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const H = homedir();
const ici = dirname(fileURLToPath(import.meta.url));
const sortie = join(ici, '..', 'public', 'images');
mkdirSync(sortie, { recursive: true });

const BANNIERES = {
  casino: `${H}/vitrine-assets/casino-banniere.png`,
  bazaar: `${H}/vitrine-assets/bazaar-banniere.png`,
  bastion: `${H}/dernier-bastion/store/banniere-en-IN.png`,
  abyss: `${H}/pecheur-des-abysses/store/banniere-en-US.png`,
  evasion: `${H}/evasion-idle/store/banniere-1024x500.png`,
  moka: `${H}/moka-minou/store/banniere-1024x500.png`,
  gunlight: `${H}/gunlight/store/banniere-1024-500.png`,
};
// Ajouts du 11/12/2026 (sources sur le PC de Tedy). Une entrée = { src, crop } : crop = zone { left, top, width, height }
// découpée AVANT réduction (jamais d'agrandissement : la zone est toujours >= 800 px de large).
const D = 'C:/dev';
const BANNIERES_1112 = {
  lockdown: { src: `${D}/lockdown-v066/store/banniere-1024x500.png` },
  trading: { src: `${D}/A REGARDER - Trading Simulator/play-store/banniere-1024x500.png` },
  realm: { src: `${D}/realm-looters/assets/ui/menu/ecran_titre.webp`, crop: { left: 64, top: 0, width: 2211, height: 1080 } },
  dice: { src: `${D}/story-testeurs/v6/frames/dice_accueil.png`, crop: { left: 0, top: 70, width: 1080, height: 527 } },
  prise: { src: `${D}/_commun/rendus-kvm/prise-0.13/fiche/captures/fr-FR/03_calanques.png`, crop: { left: 0, top: 700, width: 1080, height: 527 } },
};
// Icônes 192 px (WebP) : jamais agrandies (sources >= 512 px).
const ICONES_1112 = {
  trading: `${D}/A REGARDER - Trading Simulator/play-store/icone-512.png`,
  realm: `${D}/rl-noel-c35d/store/icone-voleuse/v2/voleuse-v2-2-1024.png`,
  dice: `${D}/dice-realm-godot/assets/icon.svg`,
  prise: `${D}/_commun/rendus-kvm/prise-0.13/fiche/icone_play_512.png`,
};
const LARGEURS = [480, 800];
const MAX = 120 * 1024;
const SEULEMENT = process.argv.slice(2); // ex. : node outils/images.mjs 1112  → seulement les ajouts du 11/12
const NOUVEAUX = SEULEMENT.includes('1112');

if (NOUVEAUX) {
  const icones = join(ici, '..', 'public', 'icones');
  mkdirSync(icones, { recursive: true });
  for (const [nom, def] of Object.entries(BANNIERES_1112)) {
    for (const l of LARGEURS) {
      const dest = join(sortie, `${nom}-${l}.webp`);
      let q = 78;
      do {
        let img = sharp(def.src);
        if (def.crop) img = img.extract(def.crop);
        await img.resize({ width: l, withoutEnlargement: true }).webp({ quality: q, effort: 6 }).toFile(dest);
        q -= 6;
      } while (statSync(dest).size > MAX && q > 30);
      console.log(dest, Math.round(statSync(dest).size / 1024) + ' Ko');
    }
  }
  for (const [nom, src] of Object.entries(ICONES_1112)) {
    const dest = join(icones, `${nom}.webp`);
    await sharp(src, { density: 384 }).resize(192, 192).webp({ quality: 86, effort: 6 }).toFile(dest);
    console.log(dest, Math.round(statSync(dest).size / 1024) + ' Ko');
  }
  process.exit(0);
}

for (const [nom, src] of Object.entries(BANNIERES)) {
  for (const l of LARGEURS) {
    const dest = join(sortie, `${nom}-${l}.webp`);
    let q = 74;
    do {
      await sharp(src).resize({ width: l }).webp({ quality: q, effort: 6 }).toFile(dest);
      q -= 6;
    } while (statSync(dest).size > MAX && q > 30);
    console.log(dest, Math.round(statSync(dest).size / 1024) + ' Ko');
  }
}

// Logo Bylux Studio (vrai logo du dépôt stone-to-stars)
for (const l of [96, 192]) {
  const dest = join(sortie, `logo-bylux-${l}.webp`);
  await sharp(`${H}/stone-to-stars/branding/bylux-studio-logo.png`).resize(l, l).webp({ quality: 82 }).toFile(dest);
  console.log(dest, Math.round(statSync(dest).size / 1024) + ' Ko');
}

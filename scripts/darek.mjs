// Zašifruje odkaz na dárek kódem ze šifry a zapíše výsledek do src/data/darek.ts.
// Použití: npm run darek -- "KÓD" "https://drive.google.com/…"
// Kód ani odkaz se do repozitáře nedostanou v čitelné podobě: web jen zkusí
// odkaz rozšifrovat tím, co návštěvník zadá. Špatný kód = rozšifrování selže.
import { webcrypto as crypto } from 'node:crypto';
import { writeFile } from 'node:fs/promises';

const [kod, odkaz] = process.argv.slice(2);
if (!kod || !odkaz) {
  console.error('Použití: npm run darek -- "KÓD" "https://drive.google.com/…"');
  process.exit(1);
}

// Musí odpovídat normalizuj() v src/components/Darek.astro
const normalizuj = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]/gi, '').toUpperCase();
const ITERACE = 250000;
const b64 = (u8) => Buffer.from(u8).toString('base64');

const sul = crypto.getRandomValues(new Uint8Array(16));
const iv = crypto.getRandomValues(new Uint8Array(12));
const zaklad = await crypto.subtle.importKey('raw', new TextEncoder().encode(normalizuj(kod)), 'PBKDF2', false, ['deriveKey']);
const klic = await crypto.subtle.deriveKey(
  { name: 'PBKDF2', salt: sul, iterations: ITERACE, hash: 'SHA-256' },
  zaklad,
  { name: 'AES-GCM', length: 256 },
  false,
  ['encrypt'],
);
const data = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, klic, new TextEncoder().encode(odkaz)));

const soubor = `// Vygenerováno skriptem scripts/darek.mjs (npm run darek -- "KÓD" "odkaz"). Neupravovat ručně.
// Odkaz na dárek zašifrovaný kódem ze šifry (PBKDF2-SHA256 + AES-GCM).
export const darek = {
  iterace: ${ITERACE},
  sul: '${b64(sul)}',
  iv: '${b64(iv)}',
  data: '${b64(data)}',
};
`;
await writeFile(new URL('../src/data/darek.ts', import.meta.url), soubor);
console.log(`Hotovo: kód „${normalizuj(kod)}“ odemyká ${odkaz}`);

/** Lässt Node die App-Logik direkt laden: TypeScript, "@/"-Pfade, JSON und require.context. Ohne zusätzliche Pakete. */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import ts from 'typescript';

const WURZEL = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const finde = (p) => [p, `${p}.ts`, `${p}.tsx`, path.join(p, 'index.ts')].find((x) => existsSync(x) && path.extname(x));
const KONTEXT = (ordner) => {
  const dateien = readdirSync(ordner).filter((f) => f.endsWith('.json')).map((f) => [`./${f}`, JSON.parse(readFileSync(path.join(ordner, f), 'utf8'))]);
  return `(() => { const d = new Map(${JSON.stringify(dateien)}); const f = (k) => d.get(k); f.keys = () => [...d.keys()]; return f; })()`;
};
registerHooks({
  resolve(name, kontext, weiter) {
    const p = name.startsWith('@/') ? path.join(WURZEL, 'src', name.slice(2)) : name.startsWith('.') && kontext.parentURL?.startsWith('file:') ? path.resolve(path.dirname(fileURLToPath(kontext.parentURL)), name) : null;
    const datei = p && !kontext.parentURL?.includes('node_modules') && finde(p);
    return datei ? { url: pathToFileURL(datei).href, shortCircuit: true } : weiter(name, kontext);
  },
  load(url, kontext, weiter) {
    if (!url.startsWith('file:') || url.includes('node_modules')) return weiter(url, kontext);
    const datei = fileURLToPath(url);
    if (datei.endsWith('.json')) return { format: 'module', shortCircuit: true, source: `export default ${readFileSync(datei, 'utf8')}` };
    if (!/\.tsx?$/.test(datei)) return weiter(url, kontext);
    const text = readFileSync(datei, 'utf8').replace(/require\.context\('([^']+)'[^)]*\)/g, (_, o) => KONTEXT(path.resolve(path.dirname(datei), o)));
    return { format: 'module', shortCircuit: true, source: ts.transpileModule(text, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX } }).outputText };
  },
});

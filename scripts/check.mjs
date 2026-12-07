// Verificações do repositório. As mensagens de erro dizem exatamente como corrigir:
// são escritas para a pessoa ou o agente que for ler o log.
import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const erros = [];
const falha = (msg) => erros.push(msg);
const ler = (f) => readFileSync(f, 'utf8');
function sintaxe(codigo, nome) {
  const f = join(mkdtempSync(join(tmpdir(), 'chk-')), 'x.js');
  writeFileSync(f, codigo);
  try { execSync(`node --check ${f}`, { stdio: 'pipe' }); }
  catch (e) { falha(`${nome}: erro de sintaxe JS.\n${String(e.stderr).split('\n').slice(1, 4).join('\n').slice(0, 400)}`); }
}
function scriptsInline(html, nome) {
  [...html.matchAll(/<script(?![^>]*\bsrc=)([^>]*)>([\s\S]*?)<\/script>/g)].forEach((m, i) => {
    const tipo = (m[1].match(/type="([^"]+)"/) || [])[1];
    if (tipo && !/javascript|module/.test(tipo)) { if (/json/.test(tipo)) { try { JSON.parse(m[2]); } catch (e) { falha(`${nome} <script type="${tipo}"> #${i + 1}: JSON inválido (${e.message.slice(0, 80)}).`); } } return; }
    sintaxe(m[2], `${nome} <script> #${i + 1}`);
  });
}

for (const f of ['src/engine.js', 'src/app.js']) sintaxe(ler(f), f);
const antes = ler('index.html');
execSync('python3 build.py', { stdio: 'pipe' });
if (ler('index.html') !== antes) falha('index.html estava desatualizado em relação a src/. Rode `python3 build.py` e faça commit do index.html junto com src/. Nunca edite index.html à mão.');
scriptsInline(ler('index.html'), 'index.html');
const t = ler('src/template.html');
for (const tag of ['og:image', 'rel="canonical"', 'google-site-verification']) if (!t.includes(tag)) falha(`src/template.html perdeu ${tag} (SEO/Search Console). Restaure a tag no <head>.`);

if (erros.length) { console.error('✗ ' + erros.join('\n✗ ')); process.exit(1); }
console.log('✓ todas as verificações passaram');

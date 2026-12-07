# AGENTS.md — Quinteto

Jogo de navegador (montar time de lendas da NBA/Olimpíadas). HTML+JS puro, sem dependências.
Produção: https://dreamteam-quinteto.vercel.app (Vercel, deploy automático no push da `main`).

## Onde mexer
| Área | Arquivo |
|---|---|
| Regras do jogo, dados, sorteio | `src/engine.js` |
| Interface, gamificação, localStorage | `src/app.js` |
| HTML, CSS, meta tags/SEO | `src/template.html` |
| Gerado — **nunca editar à mão** | `index.html` (sai de `python3 build.py`) |

## Regras
- Edite só `src/`; depois rode `python3 build.py`. O CI falha se `index.html` estiver desatualizado.
- localStorage: nunca renomear chave sem migrar a antiga (ver `par` de migração em `src/app.js`).
- Falha do localStorage (modo privado, cota) não pode quebrar o jogo: sempre `try/catch`.
- Toda chamada externa e todo dado salvo precisam de caminho infeliz (vazio, corrompido, versão velha).

## Antes de entregar (checklist)
1. Escreva em uma frase o que deve mudar e como vai provar (hipótese antes do código).
2. Rode `node scripts/check.mjs` — precisa passar.
3. Teste no navegador real, inclusive celular (390px) e **com dados antigos já salvos** no localStorage, não só com dados novos.
4. Pergunte: "o que teria de ser verdade para isto estar errado?" — e teste isso.
5. Um commit por mudança, mensagem em português. Push na `main` publica na Vercel automaticamente.

## Memória
Todo erro corrigido vira regra: anote aqui (seção Regras) ou transforme em verificação no `scripts/check.mjs`.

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

## Conta opcional e contagem de jogadores
- Botão de conta no topo (`#contaBtn`, código em `src/app.js`, seção "conta opcional"): só apelido, sem senha; id aleatório em `localStorage['quinteto.conta']`.
- `api/entrar.js` grava `jogadores/<id>.json` no Vercel Blob privado (`quinteto-jogadores`, env `BLOB_READ_WRITE_TOKEN`). `api/stats.js?key=STATS_KEY` dá os totais; `&apagar=<id>` remove um registro.
- Na VM: `/opt/data/scripts/quinteto_stats.sh` (a chave fica em `/opt/data/secrets/`, nunca no repositório). CSP precisa manter `connect-src 'self'`.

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

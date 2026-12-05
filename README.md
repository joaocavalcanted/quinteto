# Quinteto

Monte o seu time de lendas do basquete: sorteie times de qualquer temporada da NBA (1949-50 a 2025-26) ou seleções olímpicas (1952 a 2024), escale um quinteto com dois reservas e tente vencer os playoffs sem perder nenhum jogo.

**Jogar:** https://dreamteam-quinteto.vercel.app

## Recursos
- Modo NBA e modo Olimpíadas, clássico (com números) e almanaque (só nomes)
- Desafio do dia e desafio da semana, iguais para todo mundo
- Modos especiais: década sorteada, franquia única, sem estrelas, teto salarial
- Nível e XP, sequência de dias, 21 conquistas e álbum de figurinhas
- Duelo: link que dá a um amigo os mesmos times, adversários e sorte

## Estrutura
- `src/engine.js` — lógica pura do jogo (sorteio, força, simulação)
- `src/app.js` — interface
- `src/template.html` — marcação, CSS e os dados das duas ligas
- `build.py` — junta tudo em `index.html`, um arquivo único sem dependências

```
python3 build.py      # gera index.html
```

Site estático, publicado na Vercel. Dados: Basketball-Reference, Olympedia e Wikipédia. Projeto de fã, sem vínculo com a NBA, a FIBA ou o COI.

Cada push na `main` publica o site automaticamente na Vercel.

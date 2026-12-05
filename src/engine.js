
/* 16-0 game engine — pure logic, shared by the page and the calibration script. */
(function (root) {
  'use strict';
  var POS = ['PG', 'SG', 'SF', 'PF', 'C', 'VER'];
  // O modo olímpico não tem a posição de todo mundo: quem não se sabe entra como Versátil,
  // que serve em qualquer vaga com um desconto fixo, em vez de o jogo chutar uma posição.
  var VERSATIL = 5;
  var SLOTS = ['PG', 'SG', 'SF', 'PF', 'C', 'R1', 'R2'];
  var FIT = [0, -1, -4, -8, -13];
  var ATTR = ['tres', 'meia', 'll', 'perto', 'enterrada', 'passe', 'drible', 'def_per', 'def_int', 'roubo', 'toco', 'reb_of', 'reb_def', 'velocidade', 'impulsao', 'forca', 'folego'];
  var BENCH_W = 0.35;
  var CFG = {
    // S, CHEM e TIERS vêm de MODES via setMode(): não edite aqui, edite MODES.
    HOME: 0.9,         // home-court edge in power points
    INJ: 0.007,        // per starter, per game
    SUB_OVR: 60,       // replacement-level player: cobre vaga de titular ou de banco vazia
    REROLLS: 1,
    // roll weights by the best player on the rolled team; each extra 90+ player multiplies by STAR_EXTRA
    STAR_W: { superstar: 0.4, star: 0.65, good: 1.0, none: 1.4 },
    STAR_EXTRA: 0.75
  };
  /* Dificuldade por liga e por modo, calibrada por simulação (calibrate.js). O clássico
   * mostra todos os números, então enfrenta adversários mais fortes; o almanaque esconde
   * os números, e o mesmo bônus de entrosamento ali seria muito mais pesado.
   * As duas ligas precisam de números próprios porque a força dos times se espalha de
   * formas diferentes: na NBA vai de 69 a 88, nas Olimpíadas de 64 a 95, então os mesmos
   * quantis de adversário dariam oponentes muito mais fortes no modo olímpico.
   * Alvos: clássico ~25% de título para quem "joga bem", almanaque ~22% para o perfil "fã". */
  var MODES = {
    nba: {
      classic: { S: 4.0, CHEM: 2.0, TIERS: [[0.65, 0.85], [0.85, 0.95], [0.95, 0.99], [0.99, 1.0001]] },
      alm: { S: 3.0, CHEM: 0.5, TIERS: [[0.40, 0.70], [0.70, 0.88], [0.88, 0.97], [0.97, 1.0001]] }
    },
    oly: {
      classic: { S: 6.0, CHEM: 2.0, TIERS: [[0.15, 0.32], [0.32, 0.44], [0.44, 0.54], [0.54, 0.62]] },
      alm: { S: 5.0, CHEM: 0.5, TIERS: [[0.10, 0.25], [0.25, 0.36], [0.36, 0.46], [0.46, 0.54]] }
    }
  };
  var CURMODE = 'classic';
  function setMode(m) {
    CURMODE = (m === 'alm') ? 'alm' : 'classic';
    var c = MODES[LEAGUE][CURMODE];
    CFG.MODE = CURMODE; CFG.S = c.S; CFG.CHEM = c.CHEM; CFG.TIERS = c.TIERS;
  }
  var ROUNDS_NBA = ['Primeira rodada', 'Semifinal de conferência', 'Final de conferência', 'Finais da NBA'];
  var ROUNDS_OLY = ['Primeira fase', 'Quartas de final', 'Semifinal', 'Final olímpica'];
  var ROUNDS = ROUNDS_NBA.slice();

  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function hashStr(s) {
    var h = 2166136261;
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  var FIT_VER = -2;  // entre o encaixe perfeito (0) e o errado por uma vaga (-1 a -4)
  function fit(pos, slot) { return slot >= 5 ? 0 : pos === VERSATIL ? FIT_VER : FIT[Math.abs(pos - slot)]; }
  function homeCourt(userPower, opp) { return userPower >= opp.power; }

  // ---- data helpers ----
  function starLevel(t) { // from the 10 listed players
    var o = t.r.map(function (r) { return r[2]; }).sort(function (a, b) { return b - a; }).slice(0, 10);
    var n90 = o.filter(function (v) { return v >= 90; }).length;
    return { top: o[0], n90: n90, level: o[0] >= 95 ? 'superstar' : o[0] >= 90 ? 'star' : o[0] >= 85 ? 'good' : 'none' };
  }
  function rollWeight(t) { var s = t.star; return CFG.STAR_W[s.level] * Math.pow(CFG.STAR_EXTRA, Math.max(0, s.n90 - 1)); }
  function rollShare(D) { // probability of each team-season per roll (franchise uniform, season weighted)
    var p = new Array(D.t.length).fill(0);
    D.byFr.forEach(function (list) {
      var tot = list.reduce(function (a, ti) { return a + rollWeight(D.t[ti]); }, 0);
      list.forEach(function (ti) { p[ti] = rollWeight(D.t[ti]) / tot / D.byFr.length; });
    });
    return p;
  }
  function prepare(D) {
    // As cidades-sede vêm nos próprios dados. Guardar aqui evita a ordem errada: setLeague()
    // precisa vir antes de prepare() (a força depende da química), então quem chama setLeague
    // ainda não tem os dados em mão.
    if (D && D.sede) SEDE = D.sede;
    D.byFr = D.fr.map(function () { return []; });
    D.t.forEach(function (t) { t.star = starLevel(t); });
    D.t.forEach(function (t, i) { D.byFr[t.f].push(i); var v = opponentView(D, i, {}); t.p = v.base + v.fit; });
    var ps = D.t.map(function (t) { return t.p; }).sort(function (a, b) { return a - b; });
    D.pct = function (p) { // percentile of a power value
      var lo = 0, hi = ps.length;
      while (lo < hi) { var m = (lo + hi) >> 1; if (ps[m] < p) lo = m + 1; else hi = m; }
      return lo / ps.length;
    };
    D.t.forEach(function (t) { t.q = D.pct(t.p); });
    return D;
  }
  function shownKs(D, ti) { // os 10 jogadores que o jogo lista para um time sorteado
    var t = D.t[ti];
    return t.r.map(function (_, k) { return k; })
      .sort(function (a, b) { return t.r[b][2] - t.r[a][2] || a - b; })
      .slice(0, 10);
  }
  function seasonLabel(y) {
    if (LEAGUE === 'oly') return (SEDE && SEDE[y] ? SEDE[y] + ' ' : '') + y;
    var a = y - 1; return a + '-' + String(y).slice(2);
  }
  function decode(s) { var a = []; for (var i = 0; i < ATTR.length; i++) a.push(s.charCodeAt(i) - 23); return a; }
  function cats(a) {
    return { arr: .45 * a[0] + .40 * a[1] + .15 * a[2], fin: .6 * a[3] + .4 * a[4], arm: .5 * a[5] + .5 * a[6],
      def: .35 * a[7] + .35 * a[8] + .15 * a[9] + .15 * a[10], reb: .4 * a[11] + .6 * a[12],
      atl: .3 * a[13] + .3 * a[14] + .2 * a[15] + .2 * a[16] };
  }
  function player(D, teamIdx, k) { // roster entry -> object
    var t = D.t[teamIdx], r = t.r[k];
    if (!r.cache) {
      // Não existe dado de arremesso, passe ou defesa dos torneios olímpicos. Em vez de
      // inventar as 17 características, o registro vem sem elas e a tela não as mostra.
      var vazio = !r[6];
      var a = vazio ? NEUTRO : decode(r[6]);
      r.cache = { a: a, c: cats(a), semAttr: vazio };
    }
    return { pid: r[0], name: D.pl[r[0]], pos: r[1], ovr: r[2], pts: r[3], reb: r[4], ast: r[5],
      team: teamIdx, a: r.cache.a, c: r.cache.c, semAttr: r.cache.semAttr, e: r };
  }
  var NEUTRO = ATTR.map(function () { return 55; });   // placeholder, nunca exibido
  var FILLER_A = NEUTRO;
  // Vaga vazia (titular lesionado sem reserva, ou banco desfalcado) vale um jogador de reposição,
  // nunca "nada": sem isso, perder gente aumentaria a média do time.
  function filler(slot) {
    return { pid: -1, ovr: CFG.SUB_OVR, pos: Math.max(0, Math.min(4, slot | 0)), name: 'Reserva', a: FILLER_A, c: cats(FILLER_A), isFiller: true };
  }
  function padRoster(list) { // completa até 7 com jogadores de reposição
    for (var i = list.length; i < 7; i++) list.push(filler(i));
    return list;
  }

  // ---- team fit (encaixe): what the starting five covers ----
  var FITS_NBA = [
    { k: 'arm', label: 'Armador', need: 'um titular com Armação 82+', ok: 0.8, bad: -1.2,
      ev: function (S) { var m = Math.max.apply(null, S.map(function (p) { return p.c.arm; })); return m >= 82 ? 1 : m < 70 ? -1 : 0; } },
    { k: 'arr', label: 'Espaçamento', need: 'três titulares com Arremesso 75+', ok: 0.8, bad: -1.2,
      ev: function (S) { var n = S.filter(function (p) { return p.c.arr >= 75; }).length; return n >= 3 ? 1 : n <= 1 ? -1 : 0; } },
    { k: 'aro', label: 'Proteção do aro', need: 'um titular com Defesa de garrafão 85+', ok: 0.8, bad: -1.2,
      ev: function (S) { var m = Math.max.apply(null, S.map(function (p) { return p.a[8]; })); return m >= 85 ? 1 : m < 72 ? -1 : 0; } },
    { k: 'reb', label: 'Rebote', need: 'um titular com Rebote 85+', ok: 0.6, bad: -1.0,
      ev: function (S) { var m = Math.max.apply(null, S.map(function (p) { return p.c.reb; })); return m >= 85 ? 1 : m < 70 ? -1 : 0; } },
    { k: 'per', label: 'Defesa de perímetro', need: 'média 80+ dos três melhores em Defesa de perímetro', ok: 0.6, bad: -0.8,
      ev: function (S) { var v = S.map(function (p) { return p.a[7]; }).sort(function (a, b) { return b - a; }).slice(0, 3);
        var m = v.reduce(function (x, y) { return x + y; }, 0) / v.length; return m >= 80 ? 1 : m < 68 ? -1 : 0; } }
  ];
  /* Química do modo olímpico. O modo NBA pergunta pelas 17 características; esses torneios
   * não têm esse dado, então cada critério aqui olha um fato real do registro:
   * e[8] fatia dos pontos, e[9] altura menos a mediana da edição, e[10] medalha da seleção,
   * e[11] presença em % dos jogos, e[12] quantas Olimpíadas o jogador disputou. */
  var OLY = { PPG: 3, G: 4, FONTE: 5, NBA: 7, FATIA: 8, DZ: 9, MED: 10, PRES: 11, EDI: 12 };
  function ocampo(p, i, padrao) {   // jogador de reposição não tem registro: vale o padrão
    var v = p.e && p.e[i];
    return (v === undefined || v === null) ? padrao : v;
  }
  function odz(p) { var v = ocampo(p, OLY.DZ, 0); return v === 99 ? 0 : v; }   // 99 = altura desconhecida
  function omax(S, f) { var m = -Infinity; for (var i = 0; i < S.length; i++) m = Math.max(m, f(S[i])); return m; }
  function oconta(S, f) { var n = 0; for (var i = 0; i < S.length; i++) if (f(S[i])) n++; return n; }
  var FITS_OLY = [
    { k: 'cest', label: 'Cestinha', need: 'um titular com 20% ou mais dos pontos da seleção dele', ok: 0.8, bad: -1.2,
      ev: function (S) { var m = omax(S, function (p) { return ocampo(p, OLY.FATIA, 10); }); return m >= 20 ? 1 : m < 14 ? -1 : 0; } },
    { k: 'alt', label: 'Garrafão', need: 'um titular 8 cm acima da mediana da edição dele', ok: 0.8, bad: -1.2,
      ev: function (S) { var m = omax(S, odz); return m >= 8 ? 1 : m < 2 ? -1 : 0; } },
    { k: 'rod', label: 'Rodagem', need: 'quatro titulares que jogaram o torneio inteiro', ok: 0.6, bad: -1.0,
      ev: function (S) { var n = oconta(S, function (p) { return ocampo(p, OLY.PRES, 100) >= 100; }); return n >= 4 ? 1 : n <= 2 ? -1 : 0; } },
    { k: 'med', label: 'Pódio', need: 'dois titulares de seleção que subiu ao pódio', ok: 0.6, bad: -0.8,
      ev: function (S) { var n = oconta(S, function (p) { return ocampo(p, OLY.MED, 0) > 0; }); return n >= 2 ? 1 : n === 0 ? -1 : 0; } },
    { k: 'exp', label: 'Veterania olímpica', need: 'um titular com três Olimpíadas ou mais', ok: 0.6, bad: -0.8,
      ev: function (S) { var m = omax(S, function (p) { return ocampo(p, OLY.EDI, 1); }); return m >= 3 ? 1 : m <= 1 ? -1 : 0; } }
  ];
  var FITS = FITS_NBA.slice();
  var LEAGUE = 'nba', SEDE = null;
  /* Troca a liga. Precisa vir ANTES de prepare(D): a força de cada time depende do encaixe
   * e da química, que são diferentes nas duas ligas. */
  function setLeague(l, D) {
    LEAGUE = l === 'oly' ? 'oly' : 'nba';
    var fs = LEAGUE === 'oly' ? FITS_OLY : FITS_NBA, rs = LEAGUE === 'oly' ? ROUNDS_OLY : ROUNDS_NBA;
    FITS.length = 0; fs.forEach(function (f) { FITS.push(f); });
    ROUNDS.length = 0; rs.forEach(function (r) { ROUNDS.push(r); });
    if (D && D.sede) SEDE = D.sede;
    if (LEAGUE === 'nba') SEDE = null;
    setMode(CURMODE);              // os números de dificuldade são próprios de cada liga
    return LEAGUE;
  }
  function league() { return LEAGUE; }
  function teamFit(starters) { // starters: array of player objects (any length); penalties only once all five are in
    var S = starters.filter(Boolean), complete = S.length >= 5, total = 0;
    var items = FITS.map(function (F) {
      var st = S.length ? F.ev(S) : 0;
      if (!complete && st < 0) st = 0;
      var d = st > 0 ? F.ok : st < 0 ? F.bad : 0;
      total += d;
      return { k: F.k, label: F.label, need: F.need, state: st, delta: d, pending: !complete && st <= 0 };
    });
    return { items: items, total: total, complete: complete };
  }

  // ---- rolls ----
  function Roller(seed) { this.rng = mulberry32(seed ^ 0x9E3779B9); this.seen = {}; }
  Roller.prototype.next = function (D) {
    var i, ti;
    for (var guard = 0; guard < 50; guard++) {
      var f = Math.floor(this.rng() * D.fr.length);
      var list = D.byFr[f], tot = 0;
      for (i = 0; i < list.length; i++) tot += rollWeight(D.t[list[i]]);
      var x = this.rng() * tot;
      ti = list[list.length - 1];
      for (i = 0; i < list.length; i++) { x -= rollWeight(D.t[list[i]]); if (x <= 0) { ti = list[i]; break; } }
      if (!this.seen[ti]) { this.seen[ti] = 1; return ti; }
    }
    // Nunca devolve repetido: varre tudo em ordem de peso e pega a primeira temporada inédita.
    var rest = [];
    for (i = 0; i < D.t.length; i++) if (!this.seen[i]) rest.push(i);
    if (!rest.length) return ti;
    rest.sort(function (a, b) { return rollWeight(D.t[b]) - rollWeight(D.t[a]) || a - b; });
    ti = rest[Math.floor(this.rng() * Math.min(rest.length, 30))];
    this.seen[ti] = 1;
    return ti;
  };

  // ---- strength ----
  function lineupDetail(lineup) { // lineup: array(7) of player | null ; slots 0-4 starters, 5-6 reserves
    var s = 0, w = 0;
    for (var i = 0; i < 7; i++) {
      var p = lineup[i];
      if (!p) continue;
      if (i < 5) { s += p.ovr + fit(p.pos, i); w += 1; }
      else { s += BENCH_W * p.ovr; w += BENCH_W; }
    }
    var base = w ? s / w : 0, tf = teamFit(lineup.slice(0, 5));
    return { base: base, fit: tf, power: base + tf.total };
  }
  function lineupPower(lineup) { return lineupDetail(lineup).power; }
  // Time desfalcado por lesão nunca rende mais que o time inteiro, nem quando o reserva
  // "encaixa" melhor: senão a lesão viraria bônus e a mensagem na tela mentiria.
  function activePower(active, fullPower) { return Math.min(lineupPower(active), fullPower); }
  function rotationPower(players) {
    var s = 0, w = 0;
    for (var i = 0; i < 7; i++) {
      var p = players[i] || filler(i), k = i < 5 ? 1 : BENCH_W;
      s += k * p.ovr; w += k;
    }
    return s / w;
  }
  function capAt(p, ovr) { // quem entra no lugar de alguém não rende mais do que quem saiu
    if (p.ovr <= ovr) return p;
    var q = {}; for (var k in p) if (Object.prototype.hasOwnProperty.call(p, k)) q[k] = p[k];
    q.ovr = ovr; return q;
  }
  function rotationOf(D, ti) { // os 7 que mais jogaram naquela temporada (data.json vem em ordem de minutos)
    var t = D.t[ti], rot = [];
    for (var i = 0; i < 7; i++) rot.push(i < t.r.length ? player(D, ti, i) : filler(i));
    return rot;
  }
  function opponentView(D, ti, takenPids) { // rotação real menos os jogadores que o usuário levou
    var t = D.t[ti], full = rotationOf(D, ti), rot = [], missing = [], next = 7, i;
    for (i = 0; i < 7; i++) {
      var p = full[i];
      if (!takenPids[p.pid]) { rot.push(p); continue; }
      missing.push(p.name);
      var sub = null;
      while (next < t.r.length) { // o próximo da rotação que ainda está no time
        var c = player(D, ti, next++);
        if (!takenPids[c.pid]) { sub = c; break; }
      }
      rot.push(capAt(sub || filler(i), p.ovr));
    }
    var base = rotationPower(rot), tf = teamFit(rot.slice(0, 5));
    // Perder jogador nunca pode fortalecer: o encaixe também não passa do time completo.
    var fitTotal = missing.length ? Math.min(tf.total, teamFit(full.slice(0, 5)).total) : tf.total;
    return { team: ti, base: base, fit: fitTotal, fitItems: tf.items.map(function (x) { return x.state; }),
      power: base + fitTotal + CFG.CHEM, missing: missing };
  }

  // ---- opponents ----
  function pickOpponents(D, seed, takenPids) {
    var rng = mulberry32(seed ^ 0x51ED270B), used = {}, out = [];
    CFG.TIERS.forEach(function (tier) {
      var pool = [];
      D.t.forEach(function (t, i) { if (t.q >= tier[0] && t.q < tier[1] && !used[i]) pool.push(i); });
      var ti = pool[Math.floor(rng() * pool.length)];
      used[ti] = 1;
      out.push(opponentView(D, ti, takenPids || {}));
    });
    return out;
  }

  // ---- simulation ----
  function gauss(rng) { var u = 1 - rng(), v = rng(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }

  // Distribui os reservas pelas vagas lesionadas maximizando o total, em vez de atender
  // as vagas na ordem (que mandava um pivô reserva jogar de armador).
  function bestSubs(lineup, injuredSlots) {
    var res = [], best = { score: -Infinity, map: [] }, i;
    for (i = 5; i < 7; i++) if (lineup[i]) res.push(i);
    var n = Math.min(res.length, injuredSlots.length);
    if (!n) return [];
    var usedR = [], usedS = [], map = [];
    (function rec(k, score) {
      if (k === n) { if (score > best.score) best = { score: score, map: map.slice() }; return; }
      for (var a = 0; a < res.length; a++) {
        if (usedR[a]) continue;
        for (var b = 0; b < injuredSlots.length; b++) {
          if (usedS[b]) continue;
          usedR[a] = 1; usedS[b] = 1;
          map.push({ ri: res[a], slot: injuredSlots[b] });
          rec(k + 1, score + lineup[res[a]].ovr + fit(lineup[res[a]].pos, injuredSlots[b]));
          map.pop(); usedR[a] = 0; usedS[b] = 0;
        }
      }
    })(0, 0);
    return best.map;
  }

  function simulate(D, lineup, opps, seed) {
    var rng = mulberry32(seed ^ 0xC2B2AE35);
    lineup = padRoster(lineup.slice(0, 7)); // escalação incompleta vira reposição, nunca null
    var injured = [0, 0, 0, 0, 0], full = lineupPower(lineup);
    var rounds = [], W = 0, L = 0, alive = true;
    for (var r = 0; r < 4 && alive; r++) {
      var opp = opps[r], games = [], w = 0, l = 0, finalsPts = {}, hca = homeCourt(full, opp);
      while (w < 4 && l < 4) {
        var g = games.length; // 0-based game number
        var hcaGame = (g === 0 || g === 1 || g === 4 || g === 6), home = hca ? hcaGame : !hcaGame;
        var events = [];
        // injuries
        for (var s = 0; s < 5; s++) {
          if (injured[s] > 0) continue;
          if (rng() < CFG.INJ) {
            injured[s] = 1 + Math.floor(rng() * 3);
            events.push({ type: 'inj', slot: s, name: lineup[s].name, games: injured[s] });
          }
        }
        // escalação do jogo: os reservas cobrem os lesionados, no melhor arranjo possível
        var active = lineup.slice(0, 5), reservesLeft = [5, 6], subs = [], injuredSlots = [];
        for (var s2 = 0; s2 < 5; s2++) if (injured[s2] > 0) injuredSlots.push(s2);
        bestSubs(lineup, injuredSlots).forEach(function (m) {
          active[m.slot] = lineup[m.ri];
          reservesLeft.splice(reservesLeft.indexOf(m.ri), 1);
          subs.push({ slot: m.slot, name: lineup[m.ri].name });
        });
        injuredSlots.forEach(function (s2) { if (active[s2] === lineup[s2]) active[s2] = filler(s2); });
        var lu = padRoster(active.concat(reservesLeft.map(function (ri) { return lineup[ri]; })));
        var pu = subs.length || injuredSlots.length ? activePower(lu, full) : lineupPower(lu);
        var delta = pu - opp.power + (home ? CFG.HOME : -CFG.HOME);
        var p = 1 / (1 + Math.exp(-delta / CFG.S));
        var win = rng() < p;
        // score
        var hi = Math.round(Math.max(84, Math.min(138, 108 + 10 * gauss(rng))));
        var margin = 1 + Math.min(31, Math.floor(-Math.log(1 - rng()) * 7.5));
        hi = Math.max(hi, 78 + margin); // nem numa surra o perdedor faz menos de 78
        var ot = margin <= 3 && rng() < 0.3;
        if (ot) hi += 6 + Math.floor(rng() * 6);
        var us = win ? hi : hi - margin, them = win ? hi - margin : hi;
        // top scorer
        var cands = [], tw = 0;
        lu.forEach(function (pl, i) {
          if (!pl || pl.isFiller) return;
          var base = Math.max(pl.pts || (pl.ovr - 50) * 0.55, 4);
          var wt = Math.pow(base, 1.6) * (i < 5 ? 1 : 0.3);
          cands.push([pl, base, wt]); tw += wt;
        });
        var x = rng() * tw, top = cands[0];
        for (var c = 0; c < cands.length; c++) { x -= cands[c][2]; if (x <= 0) { top = cands[c]; break; } }
        var tpts = Math.max(8, Math.min(81, Math.round(top[1] * (0.75 + 0.75 * rng()) * (win ? 1.08 : 0.95))));
        tpts = Math.min(tpts, us - 10);
        if (r === 3) {
          var key = String(top[0].pid);
          finalsPts[key] = finalsPts[key] || { name: top[0].name, pts: 0 };
          finalsPts[key].pts += tpts;
        }
        games.push({ n: g + 1, home: home, win: win, us: us, them: them, ot: ot, p: p, top: { name: top[0].name, pts: tpts }, events: events, subs: subs });
        if (win) { w++; W++; } else { l++; L++; }
        for (var s3 = 0; s3 < 5; s3++) if (injured[s3] > 0) injured[s3]--;
      }
      var won = w === 4;
      var mvp = null;
      if (r === 3 && won) {
        var bestP = -1;
        Object.keys(finalsPts).forEach(function (k) { if (finalsPts[k].pts > bestP) { bestP = finalsPts[k].pts; mvp = finalsPts[k].name; } });
      }
      rounds.push({ round: r, name: ROUNDS[r], opp: opp, hca: hca, games: games, w: w, l: l, won: won, mvp: mvp });
      if (!won) alive = false;
    }
    return { rounds: rounds, W: W, L: L, champion: alive && rounds.length === 4 };
  }

  var api = { POS: POS, SLOTS: SLOTS, ROUNDS: ROUNDS, CFG: CFG, ATTR: ATTR, FITS: FITS, mulberry32: mulberry32, hashStr: hashStr, fit: fit, OLY: OLY, VERSATIL: VERSATIL,
    setLeague: setLeague, league: league,
    teamFit: teamFit, lineupDetail: lineupDetail, cats: cats, homeCourt: homeCourt, MODES: MODES, setMode: setMode, rollShare: rollShare,
    BENCH_W: BENCH_W, FIT: FIT,
    filler: filler, padRoster: padRoster, bestSubs: bestSubs, shownKs: shownKs, starLevel: starLevel, rotationOf: rotationOf,
    activePower: activePower,
    prepare: prepare, seasonLabel: seasonLabel, player: player, Roller: Roller, lineupPower: lineupPower,
    rotationPower: rotationPower, opponentView: opponentView, pickOpponents: pickOpponents, simulate: simulate };
  setMode('classic');
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Engine = api;
})(typeof window !== 'undefined' ? window : this);



(function () {
  'use strict';
  var E = window.Engine;
  /* Duas ligas, dois conjuntos de dados, o mesmo motor. A força de cada time depende do
   * encaixe e da química da liga, então setLeague() tem de vir ANTES de prepare(). Cada
   * liga é preparada uma vez e guardada: os valores ficam em cache nos próprios times. */
  var DATASETS = {};
  var liga = 'nba', D = null;
  function dataset(l) {
    if (!DATASETS[l]) {
      var el = document.getElementById(l === 'oly' ? 'oly-data' : 'nba-data');
      var raw = JSON.parse(el.textContent);
      E.setLeague(l, raw);
      DATASETS[l] = E.prepare(raw);
    }
    return DATASETS[l];
  }
  function setLiga(l) {
    liga = l === 'oly' ? 'oly' : 'nba';
    D = dataset(liga);
    E.setLeague(liga, D);          // reaplica rótulos, rodadas e química da liga em uso
    return liga;
  }
  function oly() { return liga === 'oly'; }
  var REDUCED = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var nf1 = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  var SLOT_NAME = ['Armador', 'Ala-armador', 'Ala', 'Ala-pivô', 'Pivô', 'Reserva', 'Reserva'];
  var SLOT_AB = ['PG', 'SG', 'SF', 'PF', 'C', 'RES', 'RES'];
  var SPOT_XY = [[50, 84], [86, 50], [14, 50], [66, 23], [34, 23]];
  var EXAMPLES = {
    nba: { ex: [['UTA', 1995, 'John Stockton'], ['CHI', 1996, 'Michael Jordan'], ['CHI', 1996, 'Scottie Pippen'], ['CHI', 1996, 'Dennis Rodman'], ['DET', 2003, 'Ben Wallace'], ['CHI', 1996, 'Steve Kerr'], ['SAS', 2005, 'Robert Horry']],
      sign: ['CHI', 1996], card: ['CHI', 1996, 'Dennis Rodman'], ficha: ['GSW', 2016, 'Stephen Curry'],
      revela: [['CHI', 1996, 'Michael Jordan'], ['LAL', 2001, 'Kobe Bryant'], ['DET', 2004, 'Ben Wallace']],
      opp: [['BOS', 1986], ['LAL', 1987], ['GSW', 2017], ['CHI', 1996]],
      tags: ['1ª rodada', 'Semi conf.', 'Final conf.', 'Finais'],
      fits: [['Armador', 1, '+0,8'], ['Espaçamento', -1, '−1,2'], ['Proteção do aro', 1, '+0,8'], ['Rebote', 1, '+0,6'], ['Defesa de perímetro', 0, '0']] },
    oly: { ex: [['USA', 1960, 'Oscar Robertson'], ['ARG', 2004, 'Manu Ginóbili'], ['YUG', 1980, 'Dražen Dalipagić'], ['BRA', 1988, 'Oscar Schmidt'], ['URS', 1988, 'Arvydas Sabonis'], ['ESP', 2008, 'Pau Gasol'], ['SRB', 2024, 'Nikola Jokić']],
      sign: ['USA', 1992], card: ['BRA', 1988, 'Oscar Schmidt'], ficha: ['BRA', 1988, 'Oscar Schmidt'],
      revela: [['YUG', 1980, 'Dražen Dalipagić'], ['USA', 1992, 'Michael Jordan'], ['LTU', 1992, 'Arvydas Sabonis']],
      opp: [['FRA', 2024], ['URS', 1988], ['YUG', 1980], ['USA', 2012]],
      tags: ['1ª fase', 'Quartas', 'Semi', 'Final'],
      fits: [['Cestinha', 1, '+0,8'], ['Garrafão', -1, '−1,2'], ['Rodagem', 1, '+0,6'], ['Pódio', 1, '+0,6'], ['Veterania olímpica', 0, '0']] }
  };
  function exConf() { return EXAMPLES[liga] || EXAMPLES.nba; }
  // Apoio ao desenvolvedor. Enquanto os dois campos estiverem vazios, o botão "Apoiar" não aparece,
  // para a página não prometer uma doação que não existe.
  // USE SOMENTE CHAVE ALEATÓRIA: e-mail, telefone e CPF ficam no código-fonte público desta página,
  // e qualquer chave PIX revela seu nome, seu banco e parte do seu CPF a quem inicia o pagamento.
  var SUPPORT = {
    pix: '',        // chave PIX aleatória (os 32 caracteres que o banco gera)
    link: '',       // link https de doação: Ko-fi, Buy Me a Coffee, Livepix, Apoia.se...
    linkLabel: ''   // nome da plataforma no botão, ex.: 'Ko-fi'
  };
  // Só https. O botão de apoio leva a uma página de doação: mandar alguém para http
  // seria entregar a navegação dele a qualquer um no caminho.
  function safeLink(u) { return /^https:\/\//i.test(String(u || '')) ? String(u) : ''; }
  function hasSupport() { return !!(SUPPORT.pix || safeLink(SUPPORT.link)); }
  var POS_NAME = ['Armador', 'Ala-armador', 'Ala', 'Ala-pivô', 'Pivô', 'Versátil'];
  // No modo olímpico a posição de 30% dos jogadores é documentada; o resto é estimado pela
  // altura (ou nem isso). A tela diz qual é qual em vez de fingir que sabe.
  var FONTE_POS = ['', ' · posição estimada', ' · posição desconhecida'];
  function posName(p) {
    var extra = oly() && p.e ? (FONTE_POS[p.e[E.OLY.FONTE]] || '') : '';
    return (POS_NAME[p.pos] || 'Versátil') + extra;
  }
  var PREF = 'quinteto.pref', STORE = 'quinteto.v2', GAME = 'quinteto.game', VIVO = 'quinteto.vivo';
  // O jogo se chamava 16a0. Uma vez só, as chaves antigas são copiadas para as novas,
  // para ninguém perder estatística nem partida em andamento na troca de nome.
  try {
    [['16a0.pref', PREF], ['16a0.v2', STORE], ['16a0.game', GAME]].forEach(function (par) {
      var antigo = localStorage.getItem(par[0]);
      if (antigo !== null && localStorage.getItem(par[1]) === null) localStorage.setItem(par[1], antigo);
    });
  } catch (e) { naoSalvou(); }
  // ---------- quando o navegador recusa o localStorage ----------
  // Aba anônima, cookies bloqueados ou iframe sem permissão: nada é salvo. Antes isso era
  // mudo — dava para jogar uma campanha inteira e perdê-la num F5 sem nunca ser avisado.
  // Declarado ANTES de qualquer função que o leia. Com `var` no fim do bloco o hoisting
  // salvava por acidente: naoSalvou() rodando no caminho de leitura da preferência, acima,
  // lia `undefined` e funcionava por sorte, não por desenho.
  var aviso = '';
  function mostraAviso(texto) {
    if (aviso === texto) return;
    aviso = texto;
    var el = document.getElementById('semSalvar');
    if (!el) return;
    el.textContent = texto;
    el.hidden = !texto;
  }
  var AVISO_STORAGE = 'Este navegador não está deixando o Quinteto salvar nada: a partida, '
    + 'as estatísticas e o tema vão se perder se você recarregar a página. Costuma ser aba '
    + 'anônima ou bloqueio de cookies e dados de site.';
  // Item 5 da 3ª rodada: a aba que perdeu a vez seguia jogando sem nada na tela dizendo que
  // a campanha não entraria nos números. O painel avisava uma vez e sumia ao fechar.
  var AVISO_VEZ = 'Outra aba assumiu a partida salva. Você pode jogar aqui até o fim, mas esta '
    + 'campanha não entra nos seus números nem é salva: recarregue a página para voltar à '
    + 'partida que está valendo.';
  var semSalvar = false;
  function naoSalvou() {
    if (semSalvar) return;
    semSalvar = true;
    // O aviso de storage é o mais grave dos dois: se os dois valem, ele fica.
    mostraAviso(AVISO_STORAGE);
  }
  // Só a falha do próprio localStorage conta: JSON corrompido é outro assunto, não vira aviso.
  function leChave(key) {
    try { return localStorage.getItem(key); } catch (e) { naoSalvou(); return null; }
  }
  function plainObject(v) { return v && typeof v === 'object' && !Array.isArray(v) ? v : null; }
  function readStore(key) { // valor adulterado ou de outro tipo é descartado, não trava a gravação
    try { return plainObject(JSON.parse(leChave(key))) || {}; } catch (e) { return {}; }
  }
  function loadPref() { return readStore(PREF); }
  function savePref(p) { try { localStorage.setItem(PREF, JSON.stringify(p)); } catch (e) { naoSalvou(); } }
  var pref = loadPref();

  // ---------- tema claro / escuro ----------
  // Sem escolha gravada a página segue o sistema (a media query do CSS). O clique grava uma
  // escolha explícita em data-theme, que vence a media query.
  var SVG_SOL = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4.2"/>'
    + '<path d="M12 2.6v2.3M12 19.1v2.3M2.6 12h2.3M19.1 12h2.3M5.4 5.4l1.6 1.6M17 17l1.6 1.6M18.6 5.4L17 7M7 17l-1.6 1.6"/></svg>';
  var SVG_LUA = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.6 14.4A8.7 8.7 0 0 1 9.6 3.4a8.7 8.7 0 1 0 11 11z"/></svg>';
  var temaBtn = document.getElementById('themeBtn');
  function escuroNoSistema() {
    try { return !!(window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches); }
    catch (e) { return false; }
  }
  function temaAtual() {
    var t = document.documentElement.getAttribute('data-theme');
    return (t === 'dark' || t === 'light') ? t : (escuroNoSistema() ? 'dark' : 'light');
  }
  function pintaBotaoTema() {
    var escuro = temaAtual() === 'dark';
    temaBtn.setAttribute('aria-pressed', escuro ? 'true' : 'false');
    temaBtn.setAttribute('aria-label', escuro ? 'Mudar para o tema claro' : 'Mudar para o tema escuro');
    temaBtn.innerHTML = escuro ? SVG_SOL : SVG_LUA; // constante do próprio arquivo, nada vem de fora
  }
  pintaBotaoTema(); // o atributo já veio posto pelo script que roda antes da primeira pintura
  temaBtn.addEventListener('click', function () {
    var novo = temaAtual() === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', novo);
    pref.tema = novo; savePref(pref); pintaBotaoTema();
  });
  // Enquanto não há escolha gravada, mudar o tema do sistema troca o ícone junto.
  try {
    var mq = window.matchMedia('(prefers-color-scheme: dark)');
    var ouve = function () {
      if (pref.tema === 'dark' || pref.tema === 'light') return; // escolha explícita vence o sistema
      document.documentElement.setAttribute('data-theme', escuroNoSistema() ? 'dark' : 'light');
      pintaBotaoTema();
    };
    if (mq.addEventListener) mq.addEventListener('change', ouve); else if (mq.addListener) mq.addListener(ouve);
  } catch (e) { /* matchMedia indisponível */ }

  setLiga(pref.liga);
  // A home já mostra números que dependem do modo (entrosamento, força dos adversários).
  E.setMode(pref.alm ? 'alm' : 'classic');
  var LAUNCH = Date.UTC(2026, 9, 29);
  // Impressão digital dos dados: se o data.json for refeito, uma partida salva aponta para
  // outros jogadores, então ela é descartada em vez de mostrar o time errado. A liga entra
  // na digital para uma partida da NBA nunca ser restaurada no modo olímpico.
  function fingerprint() {
    return liga + '|' + D.t.length + 'x' + D.pl.length + 'x' + (D.t[0] ? D.t[0].r.length : 0);
  }
  // Cada aba se identifica para reconhecer a gravação da outra.
  var ABA = 'a' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
  var perdeuAVez = false; // outra aba assumiu a partida salva: esta para de gravar
  // Declarado aqui, e não no fim do arquivo: deskKey() e render() leem esta variável, e lá
  // embaixo ela só funcionava pelo hoisting do `var` — lido como `undefined` antes da linha.
  var deOutraAba = null; // partida que outra aba está jogando neste momento
  // O ÚNICO ponto que escreve ou apaga quinteto.game. Enquanto eram quatro pontos espalhados,
  // dois ficaram fora do guarda perdeuAVez e o home() de uma aba apagava a campanha da outra.
  function gravaPartida(valor) {
    if (perdeuAVez) return; // a dona da chave agora é outra aba
    try {
      if (valor == null) {
        if (!souDono()) return; // apagar partida alheia foi o defeito que criou esta função
        localStorage.removeItem(GAME);
      } else localStorage.setItem(GAME, JSON.stringify(valor));
    } catch (e) { naoSalvou(); }
  }
  // Sem chave, ou chave sem carimbo de aba (versão antiga do jogo), a partida é tratada como
  // desta aba: só uma gravação de OUTRA aba viva é intocável.
  function souDono() {
    try {
      var v = leChave(GAME);
      if (v == null) return true;
      var o = JSON.parse(v);
      return !o || typeof o.aba !== 'string' || o.aba === ABA;
    } catch (e) { return true; }
  }
  // Guardável: tudo que não é a home, inclusive a campanha encerrada — o F5 na tela de
  // resultado apagava o cartão e o texto de compartilhar antes de o jogador copiar.
  // Recontar não é risco: record() só roda com state.counted falso, e ele vem gravado.
  function guardavel() { return !!(state && state.phase !== 'home'); }
  // Em andamento: o que ainda está sendo jogado. Serve para UMA coisa só: decidir se trocar
  // de tela precisa perguntar antes. NÃO serve para decidir posse: a tela de resultado é
  // guardada no localStorage, então também tem de ser defendida, ou uma aba nova restaura o
  // resultado alheio, vira dona da chave e apaga o cartão da aba que ganhou a campanha.
  function emAndamento() { return guardavel() && !(state.sim && finished()); }
  function saveGame() {
    gravaPartida(guardavel() ? { fp: fingerprint(), aba: ABA, state: state } : null);
  }

  // ---------- batida: quem está com uma partida aberta agora ----------
  // Sem isso, abrir uma aba nova restaurava a partida da aba viva e as duas se atropelavam.
  // A aba que tem QUALQUER coisa guardável na tela — inclusive o resultado final — carimba a
  // hora a cada 3s; a aba que nasce vê o carimbo fresco e não assume nada sem o jogador
  // mandar. Posse acompanha exatamente o que é gravado (guardavel()), nunca um subconjunto:
  // foi a diferença entre os dois que deixou a campanha encerrada sem dono.
  // Um acordo só, num lugar só: carimbo a cada BATIDA_MS, e carimbo mais velho que
  // BATIDA_VALE_MS é de uma aba que já morreu. A folga de 3x cobre uma aba ocupada.
  var BATIDA_MS = 3000, BATIDA_VALE_MS = BATIDA_MS * 3;
  var batida = null;
  function marcaViva() {
    try { localStorage.setItem(VIVO, JSON.stringify({ aba: ABA, t: Date.now() })); } catch (e) { naoSalvou(); }
  }
  function cuidaDaBatida() {
    if (guardavel() && !perdeuAVez) {
      if (!batida) { marcaViva(); batida = setInterval(marcaViva, BATIDA_MS); }
      return;
    }
    if (batida) { clearInterval(batida); batida = null; }
    try {
      var v = JSON.parse(leChave(VIVO) || 'null');
      if (v && v.aba === ABA) localStorage.removeItem(VIVO); // só apaga o próprio carimbo
    } catch (e) { naoSalvou(); }
  }
  function outraAbaViva() {
    try {
      var v = JSON.parse(leChave(VIVO) || 'null');
      if (!v || typeof v.aba !== 'string' || v.aba === ABA || typeof v.t !== 'number' || !isFinite(v.t)) return false;
      // Math.abs: um relógio que andou para trás (fuso, ajuste de hora, carimbo adulterado)
      // deixava um carimbo no futuro, e `agora - t` negativo é sempre menor que a folga —
      // ou seja, uma aba fantasma travava o jogo para sempre.
      return Math.abs(Date.now() - v.t) < BATIDA_VALE_MS;
    } catch (e) { return false; }
  }
  function loadGame() {
    var o = readStore(GAME);
    return o.fp === fingerprint() ? validState(o.state) : null;
  }

  // ---------- helpers ----------
  function h(tag, attrs, kids) {
    var el = document.createElement(tag);
    if (attrs) for (var k in attrs) {
      if (!Object.prototype.hasOwnProperty.call(attrs, k)) continue;
      var v = attrs[k];
      if (v == null || v === false) continue;
      if (k === 'class') el.className = v;
      else if (k === 'text') el.textContent = v;           // só texto: nunca HTML cru
      else if (k.slice(0, 2) === 'on') el.addEventListener(k.slice(2), v);
      else el.setAttribute(k, v === true ? '' : v);
    }
    (kids || []).forEach(function (c) { if (c != null) el.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    return el;
  }
  function tier(o) { return o >= 90 ? 't90' : o >= 80 ? 't80' : ''; }
  function f1(x) { return x == null ? '–' : nf1.format(x); }
  function statLine(p) { return oly() ? statLineOly(p) : f1(p.pts) + ' pts · ' + f1(p.reb) + ' reb · ' + f1(p.ast) + ' ast'; }
  function lastName(n) {
    var parts = n.split(' ');
    if (parts.length > 2 && /^(Jr\.?|Sr\.?|II|III|IV)$/.test(parts[parts.length - 1])) parts.pop();
    return parts.length > 1 ? parts.slice(1).join(' ') : n;
  }
  function shortName(n) { var p = n.split(' '); return p.length > 1 ? p[0][0] + '. ' + p.slice(1).join(' ') : n; }
  function teamLabel(ti) { var t = D.t[ti]; return t.n + (oly() ? ' · ' : ' ') + E.seasonLabel(t.y); }
  // Linha de campanha da seleção/franquia: a NBA tem vitórias e derrotas, a Olimpíada tem
  // colocação final e medalha.
  var MEDALHA = ['', 'ouro', 'prata', 'bronze'];
  // comBadge: a placa já mostra o selo "Ouro" ao lado, então o texto não repete a medalha.
  function recordLine(t, comBadge) {
    if (!oly()) return t.w + '-' + t.l + (t.c && !comBadge ? ' · campeão' : '');
    var m = t.md && !(comBadge && t.md === 1) ? ' · ' + MEDALHA[t.md] : '';
    return t.rk + 'º de ' + t.nt + m;
  }
  // Estatística do jogador: na NBA é por jogo na temporada; na Olimpíada é o torneio inteiro.
  function statLineOly(p) {
    return f1(p.e[E.OLY.PPG]) + ' pts/jogo · ' + p.e[E.OLY.G] + (p.e[E.OLY.G] === 1 ? ' jogo' : ' jogos')
      + ' · ' + p.e[E.OLY.FATIA] + '% dos pontos';
  }
  function load() {
    var s = readStore(STORE);
    // A NBA fica na raiz (compatível com quem já jogou) e as Olimpíadas em s.oly.
    saneia(s);
    s.oly = plainObject(s.oly) || {};
    saneia(s.oly);
    return s;
  }
  function saneia(r) {
    var n = function (v) { return typeof v === 'number' && isFinite(v) ? v : 0; };
    r.played = n(r.played); r.titles = n(r.titles); r.perfect = n(r.perfect);
    r.alm = plainObject(r.alm) || {};
    r.alm.played = n(r.alm.played); r.alm.titles = n(r.alm.titles); r.alm.perfect = n(r.alm.perfect);
    r.daily = plainObject(r.daily) || {}; r.dailyAlm = plainObject(r.dailyAlm) || {};
    r.alm.daily = plainObject(r.alm.daily) || {};
    return r;
  }
  function raizLiga(all) { return oly() ? (all.oly = saneia(plainObject(all.oly) || {})) : all; }
  function statsDe(all, alm) { var r = raizLiga(all); return alm ? r.alm : r; }
  function diarioDe(all, alm) { var r = raizLiga(all); return r[alm ? 'dailyAlm' : 'daily']; }
  function save(s) { try { localStorage.setItem(STORE, JSON.stringify(s)); } catch (e) { naoSalvou(); } }
  function todayKey() { var d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function dayNo(key) { var p = key.split('-'); return Math.max(1, Math.floor((Date.UTC(+p[0], +p[1] - 1, +p[2]) - LAUNCH) / 864e5) + 1); }
  function fmtDate(key) { var p = key.split('-'); return p[2] + '/' + p[1] + '/' + p[0]; }
  function findTeam(a, y) { for (var i = 0; i < D.t.length; i++) if (D.t[i].a === a && D.t[i].y === y) return i; return -1; }
  function findK(ti, name) { var r = D.t[ti].r; for (var k = 0; k < r.length; k++) if (D.pl[r[k][0]] === name) return k; return -1; }
  function randSeed() {
    try { var a = new Uint32Array(1); crypto.getRandomValues(a); return a[0]; } catch (e) { return Math.floor(Math.random() * 4294967295); }
  }

  // ---------- progresso: nível, sequência, conquistas e álbum ----------
  // Fica numa chave própria (quinteto.prog) para não mexer no formato de quinteto.v2: quem
  // já jogava não perde nada, e um progresso corrompido não derruba as estatísticas.
  var PROG = 'quinteto.prog';
  function loadProg() {
    var p = readStore(PROG);
    p.xp = typeof p.xp === 'number' && isFinite(p.xp) && p.xp >= 0 ? p.xp : 0;
    p.ach = plainObject(p.ach) || {};
    p.album = plainObject(p.album) || {};
    p.album.nba = plainObject(p.album.nba) || {};
    p.album.oly = plainObject(p.album.oly) || {};
    p.bestStreak = typeof p.bestStreak === 'number' && isFinite(p.bestStreak) ? p.bestStreak : 0;
    return p;
  }
  function saveProg(p) { try { localStorage.setItem(PROG, JSON.stringify(p)); } catch (e) { naoSalvou(); } }
  var NIVEIS = [[0, 'Novato'], [150, 'Reserva'], [400, 'Sexto homem'], [800, 'Titular'], [1500, 'All-Star'],
    [2600, 'Craque'], [4200, 'MVP'], [6500, 'Lenda'], [10000, 'Hall da Fama']];
  function nivel(xp) {
    var i = 0;
    while (i + 1 < NIVEIS.length && xp >= NIVEIS[i + 1][0]) i++;
    var prox = NIVEIS[i + 1];
    return { n: i + 1, nome: NIVEIS[i][1], base: NIVEIS[i][0], prox: prox ? prox[0] : null, proxNome: prox ? prox[1] : null };
  }
  function diaKey(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function diaAnterior(key) { var p = key.split('-'); return diaKey(new Date(+p[0], +p[1] - 1, +p[2] - 1)); }
  // Um dia conta para a sequência se QUALQUER desafio do dia foi jogado: NBA ou Olimpíadas,
  // clássico ou almanaque. Sem jogar hoje a sequência ainda está viva, mas não cresce.
  function sequencia(all) {
    var dias = {};
    [all.daily, all.dailyAlm, all.oly && all.oly.daily, all.oly && all.oly.dailyAlm].forEach(function (d) {
      if (d) for (var k in d) if (Object.prototype.hasOwnProperty.call(d, k)) dias[k] = 1;
    });
    var hoje = todayKey(), k = dias[hoje] ? hoje : diaAnterior(hoje), n = 0;
    while (dias[k] && n < 4000) { n++; k = diaAnterior(k); }
    return { n: n, hoje: !!dias[hoje] };
  }
  // Semana começa na segunda. A chave é a data dessa segunda.
  function weekKey() { var d = new Date(); return diaKey(new Date(d.getFullYear(), d.getMonth(), d.getDate() - (d.getDay() + 6) % 7)); }

  // ---- regras (modos especiais e desafio da semana) ----
  var TETO = 560, TETO_MIN = 72, SEM_ESTRELA = 85;
  function franquiasDaRegra() { // só franquias/seleções com temporadas suficientes para 7 escolhas
    var n = {}, out = [];
    D.t.forEach(function (t) { n[t.f] = (n[t.f] || 0) + 1; });
    D.fr.forEach(function (f, i) { if (n[i] >= 9 && f[0] !== 'EXT') out.push(i); });
    return out;
  }
  function decadas() { return oly() ? [1950, 1960, 1970, 1980, 1990, 2000, 2010, 2020] : [1950, 1960, 1970, 1980, 1990, 2000, 2010, 2020]; }
  function naDecada(y, v) { return oly() ? (y >= v && y <= v + 9) : (y >= v + 1 && y <= v + 10); }
  function decLabel(v) { return 'Só anos ' + (v < 2000 ? String(v).slice(2) : String(v)); }
  function regraNome(r) {
    if (!r) return '';
    if (r.k === 'dec') return decLabel(r.v);
    if (r.k === 'fr') return (oly() ? 'Seleção única: ' : 'Franquia única: ') + (D.fr[r.v] ? D.fr[r.v][1] : '?');
    if (r.k === 'sem') return 'Sem estrelas';
    if (r.k === 'teto') return 'Teto salarial';
    return '';
  }
  function regraDesc(r) {
    if (!r) return '';
    if (r.k === 'dec') return oly() ? 'Só saem seleções das Olimpíadas da década de ' + r.v + '.' : 'Só saem temporadas de ' + (r.v) + '-' + String(r.v + 1).slice(2) + ' a ' + (r.v + 9) + '-' + String(r.v + 10).slice(2) + '.';
    if (r.k === 'fr') return 'Todos os sorteios são ' + (oly() ? 'edições olímpicas da mesma seleção.' : 'temporadas da mesma franquia.');
    if (r.k === 'sem') return 'Nenhum jogador com nota ' + SEM_ESTRELA + ' ou mais pode ser escolhido.';
    if (r.k === 'teto') return 'A soma das notas dos 7 jogadores não pode passar de ' + TETO + ' (média de ' + f1(TETO / 7) + ').';
    return '';
  }
  // Sem estrelas e teto salarial precisam dos números à vista: no almanaque a própria regra
  // entregaria quem é bom. Essas duas sempre rodam no clássico.
  function regraForcaClassico(r) { return !!r && (r.k === 'sem' || r.k === 'teto'); }
  function sorteiaRegra(rng, k) {
    var tipos = ['dec', 'fr', 'sem', 'teto'];
    k = k || tipos[Math.floor(rng() * tipos.length)];
    if (k === 'dec') { var ds = decadas(); return { k: 'dec', v: ds[Math.floor(rng() * ds.length)] }; }
    if (k === 'fr') { var fs = franquiasDaRegra(); return { k: 'fr', v: fs[Math.floor(rng() * fs.length)] }; }
    return { k: k, v: 0 };
  }
  function regraDaSemana(wk) { return sorteiaRegra(E.mulberry32(E.hashStr('quinteto|regra|' + liga + '|' + wk))); }
  function regraValida(r) {
    if (r == null) return true;
    if (!plainObject(r) || ['dec', 'fr', 'sem', 'teto'].indexOf(r.k) < 0 || typeof r.v !== 'number' || !isFinite(r.v)) return false;
    if (r.k === 'fr') return franquiasDaRegra().indexOf(r.v) >= 0;
    if (r.k === 'dec') return decadas().indexOf(r.v) >= 0;
    return true;
  }
  function elegivel(ti, r) {
    var t = D.t[ti];
    if (r.k === 'dec') return naDecada(t.y, r.v);
    if (r.k === 'fr') return t.f === r.v;
    return true;
  }
  // Mesmo espírito do sorteio normal (franquia uniforme, temporada com estrela sai menos),
  // só que dentro do que a regra permite. Determinístico pela semente: o desafio da semana
  // e o link de duelo dão a mesma sequência para todo mundo.
  function RuleRoller(seed, r) {
    this.rng = E.mulberry32(seed ^ 0x2545F491); this.seen = {}; this.ok = [];
    for (var i = 0; i < D.t.length; i++) if (elegivel(i, r)) this.ok.push(i);
  }
  RuleRoller.prototype.next = function () {
    var seen = this.seen, pool = this.ok.filter(function (ti) { return !seen[ti]; });
    if (!pool.length) pool = this.ok;
    var byF = {}, fs = [];
    pool.forEach(function (ti) { var f = D.t[ti].f; if (!byF[f]) { byF[f] = []; fs.push(f); } byF[f].push(ti); });
    var list = byF[fs[Math.floor(this.rng() * fs.length)]], peso = function (ti) {
      var s = D.t[ti].star; return E.CFG.STAR_W[s.level] * Math.pow(E.CFG.STAR_EXTRA, Math.max(0, s.n90 - 1));
    }, tot = 0, i;
    for (i = 0; i < list.length; i++) tot += peso(list[i]);
    var x = this.rng() * tot, ti = list[list.length - 1];
    for (i = 0; i < list.length; i++) { x -= peso(list[i]); if (x <= 0) { ti = list[i]; break; } }
    this.seen[ti] = 1;
    return ti;
  };
  function gastoTeto() { var s = 0; state.lineup.forEach(function (e) { if (e) s += D.t[e.ti].r[e.k][2]; }); return s; }
  // Motivo para um jogador não poder ser escolhido pela regra da partida ('' = pode).
  function bloqueio(p) {
    var r = state.rule;
    if (!r) return '';
    if (r.k === 'sem' && p.ovr >= SEM_ESTRELA) return 'Acima do limite da regra (' + SEM_ESTRELA + '+)';
    if (r.k === 'teto') {
      var faltam = 7 - picksMade();
      if (gastoTeto() + p.ovr + TETO_MIN * (faltam - 1) > TETO) return 'Não cabe no teto salarial';
    }
    return '';
  }

  // ---- conquistas ----
  var FANTASMA = null; // franquias extintas (NBA) ou seleções fora das Olimpíadas desde antes de 1996
  function fantasma(f) {
    if (!FANTASMA) {
      FANTASMA = {};
      if (oly()) { var ult = {}; D.t.forEach(function (t) { ult[t.f] = Math.max(ult[t.f] || 0, t.y); }); for (var k in ult) if (ult[k] < 1996) FANTASMA[k] = 1; }
      else D.fr.forEach(function (x, i) { if (x[0] === 'EXT') FANTASMA[i] = 1; });
    }
    return !!FANTASMA[f];
  }
  var CONQ = [
    ['estreia', '🏀', 'Estreia', 'Termine a sua primeira campanha.'],
    ['campeao', '🏆', 'Campeão', 'Ganhe um título.'],
    ['perfeito', '💎', 'Perfeito', 'Faça a campanha perfeita: 16-0.'],
    ['varrida', '🧹', 'Varrida', 'Ganhe a série final por 4-0.'],
    ['jogo7', '😮‍💨', 'Jogo 7', 'Vença uma série no sétimo jogo.'],
    ['zebra', '🦓', 'Zebra', 'Elimine um adversário mais forte que o seu time.'],
    ['garimpeiro', '⛏️', 'Garimpeiro', 'Seja campeão com média de notas abaixo de 80.'],
    ['tempo', '⏳', 'Máquina do tempo', 'Escale cinco titulares de cinco décadas diferentes.'],
    ['fantasma', '👻', 'Time fantasma', 'Escale alguém de uma franquia extinta (NBA) ou de uma seleção que sumiu das Olimpíadas antes de 1996.'],
    ['almanaque', '📖', 'Almanaque vivo', 'Seja campeão no modo almanaque.'],
    ['memoria', '🧠', 'Memória de elefante', 'Acerte 7 de 7 no draft do almanaque.'],
    ['olimpico', '🥇', 'Ouro olímpico', 'Seja campeão no modo Olimpíadas.'],
    ['dupla', '🌎', 'Dupla coroa', 'Tenha títulos na NBA e nas Olimpíadas.'],
    ['regra', '📜', 'Dentro da regra', 'Seja campeão num modo especial.'],
    ['semana', '📅', 'Rei da semana', 'Seja campeão no desafio da semana.'],
    ['duelo', '⚔️', 'Duelista', 'Vença um duelo de um amigo.'],
    ['seq3', '🔥', 'Aquecendo', 'Jogue o desafio do dia 3 dias seguidos.'],
    ['seq7', '🔥', 'Em chamas', 'Jogue o desafio do dia 7 dias seguidos.'],
    ['seq30', '☄️', 'Imparável', 'Jogue o desafio do dia 30 dias seguidos.'],
    ['album100', '📒', 'Colecionador', 'Tenha 100 jogadores no álbum.'],
    ['album500', '📚', 'Enciclopédia', 'Tenha 500 jogadores no álbum.']
  ];
  function conqDe(id) { for (var i = 0; i < CONQ.length; i++) if (CONQ[i][0] === id) return CONQ[i]; return null; }
  function avaliaConquistas(all, prog, seq) {
    var sim = state.sim, ps = lineupPlayers(), ok = {}, eu = E.lineupPower(ps);
    var tit = function (r) { return (r.titles || 0) + ((r.alm && r.alm.titles) || 0); };
    ok.estreia = true;
    ok.campeao = sim.champion;
    ok.perfeito = sim.champion && sim.L === 0;
    ok.varrida = sim.champion && sim.rounds[3].games.length === 4;
    ok.jogo7 = sim.rounds.some(function (R) { return R.won && R.games.length === 7; });
    ok.zebra = sim.rounds.some(function (R, i) { return R.won && state.opps[i].power > eu; });
    ok.garimpeiro = sim.champion && E.lineupDetail(ps).base < 80;
    var dec = {}; ps.slice(0, 5).forEach(function (p) { dec[Math.floor((oly() ? D.t[p.team].y : D.t[p.team].y - 1) / 10)] = 1; });
    ok.tempo = Object.keys(dec).length === 5;
    ok.fantasma = ps.some(function (p) { return fantasma(D.t[p.team].f); });
    ok.almanaque = state.alm && sim.champion;
    ok.memoria = state.alm && almHits() === 7;
    ok.olimpico = oly() && sim.champion;
    ok.dupla = tit(all) > 0 && tit(saneia(plainObject(all.oly) || {})) > 0;
    ok.regra = !!state.rule && state.mode === 'free' && sim.champion;
    ok.semana = state.mode === 'week' && sim.champion;
    ok.duelo = !!state.vs && placarDuelo(sim) > placarDuelo(state.vs);
    ok.seq3 = seq >= 3; ok.seq7 = seq >= 7; ok.seq30 = seq >= 30;
    var nAlb = Object.keys(prog.album.nba).length + Object.keys(prog.album.oly).length;
    ok.album100 = nAlb >= 100; ok.album500 = nAlb >= 500;
    return CONQ.map(function (c) { return c[0]; }).filter(function (id) { return ok[id] && !prog.ach[id]; });
  }
  function placarDuelo(r) { return r.W * 10 - r.L; }
  function xpDaCampanha(sim) {
    var x = sim.W * 5;
    sim.rounds.forEach(function (R) { if (R.won) x += 20; });
    if (sim.champion) x += 60;
    if (sim.champion && sim.L === 0) x += 100;
    if (state.alm) x += almHits() * 5;
    if (state.mode === 'daily' || state.mode === 'week') x += 20;
    if (state.rule) x += 15;
    return x;
  }
  // Chamado por record(), só para campanha que conta (nem rejogada, nem aba sem a vez).
  function registraProgresso(all) {
    var prog = loadProg(), sim = state.sim, antes = prog.xp;
    var alb = prog.album[liga], novosNoAlbum = 0;
    lineupPlayers().forEach(function (p) { if (!alb[p.pid]) { alb[p.pid] = 1; novosNoAlbum++; } });
    var seq = sequencia(all).n;
    if (seq > prog.bestStreak) prog.bestStreak = seq;
    var xp = xpDaCampanha(sim), novas = avaliaConquistas(all, prog, seq);
    novas.forEach(function (id) { prog.ach[id] = todayKey(); });
    xp += novas.length * 50;
    prog.xp = antes + xp;
    saveProg(prog);
    var na = nivel(antes), nd = nivel(prog.xp);
    state.ganho = { xp: xp, nivel: nd.n > na.n ? nd.nome : '', novas: novas, album: novosNoAlbum, seq: state.mode === 'daily' ? seq : 0 };
  }
  // Índice do álbum: quem pode sair em cada franquia (os 10 listados de cada temporada).
  var ALBUM_IDX = null; // zerado por limpaCaches()
  function albumIdx() {
    if (!ALBUM_IDX) {
      ALBUM_IDX = D.fr.map(function () { return {}; });
      D.t.forEach(function (t, ti) { E.shownKs(D, ti).forEach(function (k) { ALBUM_IDX[t.f][t.r[k][0]] = 1; }); });
    }
    return ALBUM_IDX;
  }
  function abreConquistas() {
    var prog = loadProg(), n = Object.keys(prog.ach).filter(function (id) { return conqDe(id); }).length;
    openDialog('Conquistas · ' + n + ' de ' + CONQ.length, [
      h('ul', { class: 'conq' }, CONQ.map(function (c) {
        var tem = prog.ach[c[0]];
        return h('li', { class: tem ? 'on' : 'off' }, [h('span', { class: 'em', 'aria-hidden': 'true', text: tem ? c[1] : '🔒' }),
          h('span', { style: 'min-width:0' }, [h('b', { text: c[2] }), h('small', { text: c[3] + (typeof tem === 'string' ? ' · ' + fmtDate(tem) : '') })])]);
      }))
    ], { largo: true });
  }
  function abreAlbum() {
    var prog = loadProg(), alb = prog.album[liga], idx = albumIdx(), tot = 0, tem = 0;
    var linhas = D.fr.map(function (f, i) {
      var ids = Object.keys(idx[i]), n = ids.filter(function (pid) { return alb[pid]; }).length;
      tot += ids.length; tem += n;
      return { nome: f[1], n: n, t: ids.length };
    }).filter(function (x) { return x.t; }).sort(function (a, b) { return b.n / b.t - a.n / a.t || a.nome.localeCompare(b.nome); });
    openDialog('Álbum ' + (oly() ? 'olímpico' : 'da NBA'), [
      h('p', { class: 'lede', text: 'Cada jogador que você leva até o fim de uma campanha vira figurinha. Você tem ' + tem + ' de ' + tot + ' (' + f1(tot ? tem / tot * 100 : 0) + '%).' }),
      h('ul', { class: 'album' }, linhas.map(function (x) {
        return h('li', null, [h('span', { text: x.nome }), h('i', { style: '--v:' + (x.t ? x.n / x.t * 100 : 0).toFixed(1) + '%' }), h('b', { text: x.n + '/' + x.t })]);
      }))
    ], { largo: true });
  }
  // ---- duelo entre amigos: a semente vai no link ----
  function linkDuelo() {
    var r = state.rule ? state.rule.k + (state.rule.k === 'dec' || state.rule.k === 'fr' ? state.rule.v : '') : '';
    var cod = [state.seed.toString(36), liga, state.alm ? 1 : 0, r, state.sim.W + '-' + state.sim.L].join('_');
    return location.origin + location.pathname + '?duelo=' + cod;
  }
  function leDuelo() {
    var m = /[?&]duelo=([a-z0-9_-]+)/i.exec(location.search || '');
    if (!m) return null;
    var p = m[1].split('_');
    if (p.length !== 5) return null;
    var seed = parseInt(p[0], 36), wl = /^(\d{1,2})-(\d{1,2})$/.exec(p[4]), rm = /^(dec|fr|sem|teto)(\d*)$/.exec(p[3]);
    if (!isFinite(seed) || seed < 0 || seed > 4294967295 || !wl || (p[1] !== 'nba' && p[1] !== 'oly')) return null;
    var W = +wl[1], L = +wl[2];
    if (W > 16 || L > 16) return null;
    return { seed: seed, liga: p[1], alm: p[2] === '1', rule: rm ? { k: rm[1], v: rm[2] ? +rm[2] : 0 } : null, vs: { W: W, L: L } };
  }
  function limpaUrl() { try { history.replaceState(null, '', location.pathname); } catch (e) { /* sem history */ } }
  function copyDuelo() {
    var txt = shareText() + '\n\nConsegue fazer melhor? Mesmos times, mesmos adversários, mesma sorte:\n' + linkDuelo();
    copiar(txt, 'share', 'toast', 'Desafio copiado. Mande para um amigo!');
  }

  // ---------- state ----------
  var state, roller = null, timers = [];
  function fresh() {
    return { v: 3, alm: false, flashAll: false, phase: 'home', mode: null, seed: 0, day: '', rolls: [], rerolls: E.CFG.REROLLS, team: null, sel: null, spinning: false,
      lineup: [null, null, null, null, null, null, null], opps: null, sim: null, rev: { r: 0, g: 0 }, counted: false, flash: -1,
      rule: null, wk: '', vs: null, ganho: null };
  }
  function clearTimers() { timers.forEach(clearTimeout); timers = []; }
  function getRoller() {
    if (!roller) {
      roller = state.rule && (state.rule.k === 'dec' || state.rule.k === 'fr') ? new RuleRoller(state.seed, state.rule) : new E.Roller(state.seed);
      for (var i = 0; i < state.rolls.length; i++) roller.next(D);
    }
    return roller;
  }
  function lineupPlayers() { return state.lineup.map(function (e) { return e ? E.player(D, e.ti, e.k) : null; }); }
  function takenPids() { var o = {}; state.lineup.forEach(function (e) { if (e) o[D.t[e.ti].r[e.k][0]] = 1; }); return o; }
  function picksMade() { return state.lineup.filter(Boolean).length; }
  function hiddenNums() { return state.phase === 'home' ? !!pref.alm : state.alm && state.phase === 'draft'; }
  function shownKs(ti) { return E.shownKs(D, ti); }
  function almHits() { return state.lineup.filter(function (e) { return e && D.t[e.ti].r[e.k][2] >= e.bo; }).length; }

  // ÚNICO portão para descartar a partida atual, seja para voltar ao início ou para começar
  // outra. Enquanto cada botão decidia por si, cada rodada de revisão fechou uma porta e
  // deixou a vizinha aberta: o "Jogar agora" de dentro do "Como jogar" reiniciava a partida
  // por trás do painel aberto, sem perguntar nada. A regra agora é da função, não do chamador.
  function trocaDeTela(acao, titulo, rotulo) {
    fecharPainel();                       // nenhuma tela nova nasce atrás de um painel aberto
    if (emAndamento()) { askLeave(acao, titulo, rotulo); return; }
    acao();
  }
  // opts (opcional): { rule, seed, vs, alm } — modos especiais e duelo de amigo.
  function start(mode, opts) {
    trocaDeTela(function () { comecaPartida(mode, opts); }, 'Começar outra partida?', 'Começar a partida nova');
  }
  function comecaPartida(mode, opts) {
    opts = opts || {};
    clearTimers();
    state = fresh();
    roller = null;
    state.mode = mode;
    if (mode === 'week') { state.wk = weekKey(); state.rule = regraDaSemana(state.wk); }
    else if (opts.rule) state.rule = opts.rule;
    state.alm = regraForcaClassico(state.rule) ? false : (opts.alm != null ? !!opts.alm : !!pref.alm);
    if (opts.vs) state.vs = opts.vs;
    E.setMode(state.alm ? 'alm' : 'classic');
    // A semente guarda a string antiga de propósito: trocá-la reembaralharia todos os
    // desafios do dia, inclusive os que já foram jogados e registrados.
    if (mode === 'daily') { state.day = todayKey(); state.seed = E.hashStr('16a0|' + (oly() ? 'oly|' : '') + (state.alm ? 'alm|' : '') + state.day); }
    else if (mode === 'week') state.seed = E.hashStr('quinteto|semana|' + liga + '|' + (state.alm ? 'alm|' : '') + state.wk);
    else state.seed = typeof opts.seed === 'number' ? opts.seed : randSeed();
    state.phase = 'draft';
    render();
    scrollTop();
  }
  function pulaSorteio() {
    if (!state.spinning) return;
    clearTimers(); state.spinning = false; render();
  }
  function roll(isReroll) {
    if (state.spinning) return;
    if (isReroll) { if (state.rerolls <= 0 || state.team == null) return; state.rerolls--; }
    var ti = getRoller().next(D);
    state.rolls.push(ti);
    state.sel = null;
    say('Sorteado: ' + teamLabel(ti) + '. Campanha ' + D.t[ti].w + '-' + D.t[ti].l + '.');
    if (REDUCED) { state.team = ti; render(); return; }
    state.spinning = true; state.team = ti;
    render();
    var placaEl = document.getElementById('sign');
    var frames = 15, i = 0;
    (function tick() {
      if (!placaEl || !placaEl.isConnected) { state.spinning = false; render(); return; }
      if (i >= frames) { state.spinning = false; render(); return; }
      var fake = D.t[Math.floor(Math.random() * D.t.length)];
      placaEl.querySelector('.yr').textContent = E.seasonLabel(fake.y);
      placaEl.querySelector('.nm').textContent = fake.n;
      i++;
      timers.push(setTimeout(tick, 35 + i * i * 1.6));
    })();
  }
  function select(k) {
    if (state.sel !== k && bloqueio(E.player(D, state.team, k))) return;
    state.sel = state.sel === k ? null : k; render();
  }
  function place(slot) {
    if (state.team == null || state.sel == null || state.lineup[slot]) return;
    if (bloqueio(E.player(D, state.team, state.sel))) return;
    var taken = takenPids(), bk = -1, bo = -1, tr = D.t[state.team].r;
    shownKs(state.team).forEach(function (k) { if (!taken[tr[k][0]] && tr[k][2] > bo) { bo = tr[k][2]; bk = k; } });
    state.lineup[slot] = { ti: state.team, k: state.sel, bk: bk, bo: bo };
    state.team = null; state.sel = null; state.flash = slot;
    if (picksMade() === 7) {
      state.opps = E.pickOpponents(D, state.seed, takenPids());
      state.phase = 'bracket';
      if (state.alm) state.flashAll = true;
    }
    render();
    state.flash = -1; state.flashAll = false;
    // Antes isto saltava para o topo a cada escolha: sete subidas e sete descidas por partida,
    // com o botão seguinte sempre fora da tela. Agora só garante que a próxima ação esteja
    // visível — e não mexe na página quando ela já está.
    // scrollIntoView('nearest') ainda arrancava quase uma tela inteira a 360px, porque a barra
    // fixa cobre o alvo e o navegador conta a tela toda como área visível. Aqui a conta é
    // explícita: desconta a barra, rola só o que falta e NÃO rola quando já dá para ver.
    if (window.innerWidth <= 860) {
      var proxima = document.querySelector('#desk .row');
      var barra = document.querySelector('.bar');
      if (proxima) {
        var r = proxima.getBoundingClientRect();
        var teto = (barra ? barra.getBoundingClientRect().bottom : 0) + 12;
        var falta = 0;
        if (r.top < teto) falta = r.top - teto;
        else if (r.bottom > window.innerHeight - 12) {
          falta = Math.min(r.bottom - window.innerHeight + 12, r.top - teto);
        }
        if (Math.abs(falta) > 8) window.scrollBy({ top: falta, behavior: REDUCED ? 'auto' : 'smooth' });
      }
    }
  }
  function playoffs() {
    state.sim = E.simulate(D, lineupPlayers(), state.opps, state.seed);
    state.phase = 'playoffs';
    state.rev = { r: 0, g: 0 };
    render();
    runReveal();
  }
  function seriesDone() { var R = state.sim.rounds[state.rev.r]; return state.rev.g >= R.games.length; }
  function finished() {
    var R = state.sim.rounds[state.rev.r];
    return seriesDone() && (!R.won || state.rev.r === 3);
  }
  function runReveal() {
    clearTimers();
    if (state.phase !== 'playoffs') return;
    if (seriesDone()) { onSeriesEnd(); return; }
    if (REDUCED) { state.rev.g = state.sim.rounds[state.rev.r].games.length; render(); onSeriesEnd(); return; }
    timers.push(setTimeout(function () {
      state.rev.g++;
      var g = state.sim.rounds[state.rev.r].games[state.rev.g - 1];
      if (g) say('Jogo ' + g.n + ': ' + (g.win ? 'vitória' : 'derrota') + ' por ' + g.us + ' a ' + g.them + '.');
      render(); runReveal();
    }, state.rev.g === 0 ? 350 : 720));
  }
  function skipSeries() { clearTimers(); state.rev.g = state.sim.rounds[state.rev.r].games.length; render(); onSeriesEnd(); }
  function nextSeries() { if (!seriesDone() || finished()) return; state.rev.r++; state.rev.g = 0; render(); runReveal(); }
  function onSeriesEnd() {
    if (finished() && !state.counted) {
      state.counted = true; record(); render();
      say(headline(state.sim) + '. Campanha ' + state.sim.W + '-' + state.sim.L + '.');
    }
  }
  function dailyKey() { return state.alm ? 'dailyAlm' : 'daily'; }
  function dailyDone(all, day) { var d = diarioDe(all, state.alm); return !!(d && d[day || state.day]); }
  // Desafio da semana: registro próprio por liga, chave = segunda-feira (+ 'a' no almanaque).
  function semanal(all) { var r = raizLiga(all); r.week = plainObject(r.week) || {}; return r.week; }
  function weekDone(all, wk, alm) { return !!semanal(all)[(wk || state.wk) + ((alm != null ? alm : state.alm) ? 'a' : '')]; }
  function record() {
    if (perdeuAVez) return; // a outra aba é a dona da partida salva
    var all = load(), sim = state.sim, dk = dailyKey();
    // Rejogada do mesmo desafio não entra nos números: só a primeira tentativa do dia conta.
    var replay = (state.mode === 'daily' && dailyDone(all)) || (state.mode === 'week' && weekDone(all));
    var s = statsDe(all, state.alm), diario = raizLiga(all);
    if (!replay) {
      if (state.alm) { var hits = almHits(); if (s.bestHits == null || hits > s.bestHits) s.bestHits = hits; }
      s.played = (s.played || 0) + 1;
      if (sim.champion) s.titles = (s.titles || 0) + 1;
      if (sim.champion && sim.L === 0) s.perfect = (s.perfect || 0) + 1;
      if (sim.champion && (s.bestL == null || sim.L < s.bestL)) s.bestL = sim.L;
      if (state.mode === 'daily') diario[dk][state.day] = { W: sim.W, L: sim.L, c: sim.champion ? 1 : 0, r: sim.rounds.length, h: state.alm ? almHits() : null };
      if (state.mode === 'week') semanal(all)[state.wk + (state.alm ? 'a' : '')] = { W: sim.W, L: sim.L, c: sim.champion ? 1 : 0 };
    }
    state.replay = replay;
    save(all);
    if (!replay) registraProgresso(all);
    saveGame();
  }

  // ---------- result text ----------
  var QUEDA = {
    nba: ['Eliminado na primeira rodada', 'Caiu na semifinal de conferência', 'Caiu na final de conferência', 'Vice-campeão'],
    oly: ['Eliminado na primeira fase', 'Caiu nas quartas de final', 'Caiu na semifinal', 'Medalha de prata']
  };
  function headline(sim) {
    if (sim.champion && sim.L === 0) return 'Campanha perfeita';
    if (sim.champion) return oly() ? 'Campeão olímpico' : 'Campeão da NBA';
    return (QUEDA[liga] || QUEDA.nba)[sim.rounds.length - 1];
  }
  function shareText() {
    var sim = state.sim, lines = [];
    lines.push('Quinteto 🏀 ' + (oly() ? 'Olimpíadas · ' : '') + (state.alm ? 'Almanaque · ' : '') + (state.mode === 'daily'
      ? 'Desafio #' + dayNo(state.day) + ' (' + fmtDate(state.day) + ')' + (state.replay ? ' · rejogada' : '')
      : state.mode === 'week' ? 'Desafio da semana (' + fmtDate(state.wk).slice(0, 5) + ')' + (state.replay ? ' · rejogada' : '')
      : state.vs ? 'Duelo' : 'Jogo livre'));
    if (state.rule) lines.push('Regra: ' + regraNome(state.rule));
    if (state.alm) lines.push('Draft: ' + almHits() + '/7 acertos');
    lines.push(headline(sim) + ' · ' + sim.W + '-' + sim.L + (sim.champion ? ' 🏆' : ''));
    var tags = exConf().tags;
    sim.rounds.forEach(function (R, i) {
      lines.push(R.games.map(function (g) { return g.win ? '🟩' : '🟥'; }).join('') + ' ' + tags[i]);
    });
    if (state.ganho && state.ganho.seq >= 2) lines.push('🔥 ' + state.ganho.seq + ' dias seguidos');
    return lines.join('\n');
  }
  // Um copiador só para os dois botões. writeText pode ser recusado (iframe, permissão) e
  // pode simplesmente nunca responder, então em 1,5s o texto é selecionado para a pessoa
  // copiar à mão — o botão nunca fica mudo.
  // Os dois elementos são conferidos na entrada. Antes, um id errado só aparecia no fim, no
  // caminho de erro, como "toast is null" — justamente quando o jogador já tinha falhado em
  // copiar e precisava do aviso.
  function copiar(texto, alvoId, toastId, ok) {
    var toast = document.getElementById(toastId), alvo = document.getElementById(alvoId), done = false;
    if (!toast || !alvo) return false;
    function aMao() {
      if (done) return; done = true;
      try {
        var r = document.createRange(); r.selectNodeContents(alvo);
        var sel = window.getSelection(); sel.removeAllRanges(); sel.addRange(r);
      } catch (e) { /* seleção indisponível: resta o aviso */ }
      toast.className = 'toast warn';
      toast.textContent = 'Não consegui copiar. O texto está selecionado: use Ctrl+C ou segure o dedo.';
    }
    setTimeout(aMao, 1500);
    try {
      navigator.clipboard.writeText(texto).then(function () {
        if (done) return; done = true; toast.className = 'toast'; toast.textContent = ok;
      }, aMao);
    } catch (e) { aMao(); }
    return true;
  }
  function copyShare() { copiar(shareText(), 'share', 'toast', 'Resultado copiado.'); }

  // ---------- render ----------
  // Quando a tela muda de assunto, os botões novos ficam "frios" por um instante: assim o
  // segundo toque de um clique duplo não cai no botão que acabou de nascer naquele lugar.
  var armTime = 0, lastKey = '';
  // A chave existe para saber quando a TELA trocou de assunto (e rearmar os 700ms do #desk).
  // Faltavam dois assuntos: a animação do sorteio, que troca os botões da tela, e a oferta de
  // assumir a partida de outra aba, que nasce e morre na home sem mudar mais nada.
  function deskKey() {
    return [liga, state.phase, state.alm ? 'a' : 'c', picksMade(), state.team == null ? 'n' : 't',
      state.sim ? state.rev.r : '', state.sim && finished() ? 'fim' : '',
      state.spinning ? 'gira' : '', deOutraAba ? 'outra' : ''].join('|');
  }
  function armed(ms) { return Date.now() - armTime >= (ms || 500); }
  function guard(fn, ms) {
    return function (ev) { if (!armed(ms)) { if (ev && ev.preventDefault) ev.preventDefault(); return; } fn(ev); };
  }
  function say(msg) { var el = document.getElementById('crier'); if (el) el.textContent = msg; }
  // ---------- foco entre dois renders ----------
  // Durante a revelação render() roda a cada 720ms e troca o #desk inteiro. Jogar o foco no
  // h2 toda vez deixava "Mostrar a série inteira" inalcançável pelo teclado (nascia e perdia
  // o foco antes do Tab) e fazia o leitor de tela reanunciar o cabeçalho a cada jogo.
  var FOCAVEL = 'button, a[href], input, select, textarea, [tabindex]:not([tabindex="-1"])';
  function marcaFoco(desk) {
    var el = document.activeElement;
    if (!el || el === document.body || !desk.contains(el)) return null;
    return { id: /^[A-Za-z][\w-]*$/.test(el.id || '') ? el.id : '',
             txt: (el.textContent || '').trim().slice(0, 40), tag: el.tagName };
  }
  function devolveFoco(desk, marca) {
    if (!marca) return false;
    var alvo = marca.id ? desk.querySelector('[id="' + marca.id + '"]') : null;
    if (!alvo && marca.txt) {
      var cs = desk.querySelectorAll(FOCAVEL);
      for (var i = 0; i < cs.length; i++) {
        if (cs[i].tagName === marca.tag && (cs[i].textContent || '').trim().slice(0, 40) === marca.txt) { alvo = cs[i]; break; }
      }
    }
    if (!alvo || !alvo.focus) return false;
    alvo.focus({ preventScroll: true });
    return document.activeElement === alvo;
  }
  function render() {
    var fn = document.getElementById('fonte-nba'), fo = document.getElementById('fonte-oly');
    if (fn) fn.hidden = oly();
    if (fo) fo.hidden = !oly();
    var key = deskKey();
    if (key !== lastKey) { lastKey = key; armTime = Date.now(); }
    cuidaDaBatida();
    var desk = document.getElementById('desk');
    var marca = marcaFoco(desk);
    renderHud();
    renderCourt();
    desk.replaceChildren(({ home: deskHome, draft: deskDraft, bracket: deskBracket, playoffs: deskPlayoffs })[state.phase]());
    // Teclado e leitor de tela não podem ficar perdidos no <body> a cada ação. O cabeçalho é
    // o último recurso: só quando o elemento focado sumiu mesmo da tela nova.
    if (marca && !devolveFoco(desk, marca)) {
      var head = desk.querySelector('h1, h2');
      if (head) { head.setAttribute('tabindex', '-1'); head.focus({ preventScroll: true }); }
    }
    saveGame();
  }
  function renderHud() {
    var hud = document.getElementById('hud'), items = [];
    if (state.phase === 'home') items.push(oly() ? ['Seleções', '1952–2024'] : ['Lendas', '1950–2026']);
    else {
      items.push([state.mode === 'daily' ? 'Desafio' : 'Modo', state.mode === 'daily' ? '#' + dayNo(state.day) : 'Livre']);
      if (state.mode === 'week') items[0] = ['Semana', fmtDate(state.wk).slice(0, 5)];
      if (state.vs) items[0] = ['', 'Duelo'];
      if (state.alm) items.push(['', 'Almanaque']);
      if (state.rule) items.push(['', regraNome(state.rule)]);
      if (state.phase === 'draft') {
        items.push(['Escolha', Math.min(picksMade() + 1, 7) + '/7']); items.push(['Trocas', String(state.rerolls)]);
        if (state.rule && state.rule.k === 'teto') items.push(['Teto', String(TETO - gastoTeto())]);
      }
      if (state.phase === 'playoffs' && state.sim) {
        var W = 0, L = 0;
        state.sim.rounds.forEach(function (R, i) {
          var upto = i < state.rev.r ? R.games.length : i === state.rev.r ? state.rev.g : 0;
          R.games.slice(0, upto).forEach(function (g) { if (g.win) W++; else L++; });
        });
        items.push([oly() ? 'Caminhada' : 'Campanha', W + '-' + L]);
      }
    }
    hud.replaceChildren.apply(hud, items.map(function (it) { return h('span', null, [it[0] ? it[0] + ' ' : null, h('b', { text: it[1] })]); }));
  }

  function renderCourt() {
    var spots = document.getElementById('spots'), bench = document.getElementById('bench');
    var example = state.phase === 'home';
    var placing = state.phase === 'draft' && state.team != null && state.sel != null && !state.spinning;
    var selP = placing ? E.player(D, state.team, state.sel) : null;
    var lu = example ? exampleLineup() : lineupPlayers(), hide = hiddenNums();
    document.getElementById('stamp').textContent = example ? 'Exemplo de time' : '';
    spots.replaceChildren.apply(spots, [0, 1, 2, 3, 4].map(function (s) {
      var p = lu[s], xy = SPOT_XY[s];
      var target = placing && !p;
      var cls = 'spot' + (p ? '' : ' empty') + (target ? ' target' : '') + (state.flash === s || state.flashAll ? ' flash' : '');
      var kids;
      if (p && hide) {
        var pen0 = E.fit(p.pos, s);
        kids = [h('span', { class: 'o hid', text: '?' }),
          h('span', { class: 'n', text: lastName(p.name), title: p.name + ' · ' + teamLabel(p.team) }),
          h('span', { class: 's' }, [SLOT_AB[s], pen0 ? h('span', { class: 'pen', text: String(pen0) }) : null])];
      } else if (p) {
        var pen = E.fit(p.pos, s);
        kids = [h('span', { class: 'o ' + tier(p.ovr + pen), text: String(p.ovr + pen) }),
          h('span', { class: 'n', text: lastName(p.name), title: p.name + ' · ' + teamLabel(p.team) }),
          h('span', { class: 's' }, [SLOT_AB[s], pen ? h('span', { class: 'pen', text: String(pen) }) : null])];
      } else if (target) {
        var v = selP.ovr + E.fit(selP.pos, s), pn = E.fit(selP.pos, s);
        kids = hide ? [h('span', { class: 'o', text: SLOT_AB[s] }), h('span', { class: 'n', text: SLOT_NAME[s] + (pn ? ' · ' + pn : '') })]
          : [h('span', { class: 'o', text: String(v) }), h('span', { class: 'n', text: SLOT_NAME[s] + ' · ' + SLOT_AB[s] })];
      } else {
        kids = [h('span', { class: 'o', text: SLOT_AB[s] }), h('span', { class: 's', text: SLOT_NAME[s] })];
      }
      var el = h(target ? 'button' : 'div', { class: cls, style: 'left:' + xy[0] + '%;top:' + xy[1] + '%', type: target ? 'button' : null,
        'aria-label': target ? 'Colocar ' + selP.name + ' como ' + SLOT_NAME[s] : null,
        onclick: target ? function () { place(s); } : null }, kids);
      return el;
    }));
    var seats = [5, 6].map(function (s) {
      var p = lu[s], target = placing && !p;
      if (p) return h('div', { class: 'seat' }, [h('span', { class: hide ? 'o hid' : 'o ' + tier(p.ovr), text: hide ? '?' : String(p.ovr) }),
        h('span', { style: 'min-width:0' }, [h('b', { text: p.name }), h('small', { text: teamLabel(p.team) })])]);
      if (target) return h('button', { class: 'seat target', type: 'button', onclick: function () { place(s); } },
        [h('span', { class: hide ? 'o sm' : 'o', text: hide ? 'RES' : String(selP.ovr) }), h('span', null, [h('b', { text: 'Reserva' }), h('small', { text: 'Toque para colocar aqui' })])]);
      return h('div', { class: 'seat empty' }, [h('span', { class: 'o', text: 'RES' }), h('span', null, [h('b', { text: 'Reserva' }), h('small', { text: 'Vaga livre' })])]);
    });
    bench.replaceChildren.apply(bench, [h('span', { class: 'lbl', text: 'Banco' })].concat(seats));
    // meter
    var meter = document.getElementById('meter');
    var filled = lu.filter(Boolean).length, det = E.lineupDetail(lu), pw = filled ? det.power : 0;
    var pct = filled ? Math.max(0, Math.min(100, (pw - escalaMedidor()[0]) / (escalaMedidor()[1] - escalaMedidor()[0]) * 100)) : 0;
    if (hide) {
      meter.replaceChildren(
        h('span', { class: 'k', text: example ? 'Força do exemplo' : 'Força do time' }),
        h('span', { class: 'v', text: '?' }),
        h('span', { class: 'track' }, [h('i', { style: 'width:0%' })]),
        h('p', { text: 'Modo almanaque: overall, estatísticas e características ficam escondidos. Tudo aparece quando o time fechar.' }));
      renderFit(det.fit, filled, true);
      return;
    }
    meter.replaceChildren(
      h('span', { class: 'k', text: example ? 'Força do exemplo' : filled < 7 ? 'Força parcial' : 'Força do time' }),
      h('span', { class: 'v', text: filled ? f1(pw) : '–' }),
      h('span', { class: 'track' }, [h('i', { style: 'width:' + pct.toFixed(1) + '%' })]),
      h('p', { text: (filled ? 'Notas ' + f1(det.base) + ' · encaixe ' + sign(det.fit.total) + '. ' : '') + 'Média dos titulares (com desconto fora da posição), reservas com peso de ' + Math.round(E.BENCH_W * 100) + '% e o encaixe do time. ' + (oly() ? 'As seleções campeãs olímpicas ficam entre ' : 'Os campeões reais da história ficam entre ') + f1(champRange()[0]) + ' e ' + f1(champRange()[1]) + '.' })
    );
    renderFit(det.fit, filled);
  }
  function sign(x) { return (x > 0 ? '+' : x < 0 ? '−' : '') + f1(Math.abs(x)); }
  // A barra e a frase logo abaixo dela têm de contar a mesma história. Enquanto a barra tinha
  // a faixa escrita à mão, recalibrar CFG/MODES fazia as duas divergirem sem erro nenhum.
  function escalaMedidor() {
    var c = champRange();
    return [c[0] - 8, c[1] + 4]; // começa abaixo do pior campeão e sobra um pouco acima do melhor
  }
  var CHAMP_RANGE = null; // zerado por limpaCaches(), nunca à mão
  function champRange() { // faixa real dos campeões, para o texto nunca mentir após recalibrar
    if (!CHAMP_RANGE) {
      var lo = Infinity, hi = -Infinity;
      D.t.forEach(function (t) { if (t.c) { lo = Math.min(lo, t.p); hi = Math.max(hi, t.p); } });
      CHAMP_RANGE = [lo, hi];
    }
    return CHAMP_RANGE;
  }
  function renderFit(tf, filled, hide) {
    var box = document.getElementById('fitbox');
    if (hide) {
      box.replaceChildren(h('h3', null, ['Encaixe do time', h('b', { text: '?' })]), h('ul', { class: 'fits' }, tf.items.map(function (it) {
        return h('li', { class: 'pend' }, [h('span', { class: 'ic', 'aria-hidden': 'true', text: '?' }),
          h('span', { style: 'min-width:0' }, [h('b', { text: it.label }), h('small', { text: 'Bônus com ' + it.need + '.' })]),
          h('span', { class: 'dv', text: 'no fim' })]);
      })));
      return;
    }
    var rows = tf.items.map(function (it) {
      var cls = it.state > 0 ? 'ok' : it.pending ? 'pend' : it.state < 0 ? 'bad' : 'neu';
      var ic = it.state > 0 ? '✓' : it.pending ? '·' : it.state < 0 ? '✕' : '–';
      var dv = it.state > 0 || it.state < 0 ? sign(it.delta) : it.pending ? 'pendente' : '0';
      return h('li', { class: cls }, [h('span', { class: 'ic', 'aria-hidden': 'true', text: ic }),
        h('span', { style: 'min-width:0' }, [h('b', { text: it.label }), h('small', { text: 'Bônus com ' + it.need + '.' })]),
        h('span', { class: 'dv', text: dv })]);
    });
    box.replaceChildren(h('h3', null, ['Encaixe do time', h('b', { text: filled ? sign(tf.total) : '–' })]), h('ul', { class: 'fits' }, rows));
  }
  function exampleLineup() {
    return exConf().ex.map(function (e) { var ti = findTeam(e[0], e[1]); var k = ti >= 0 ? findK(ti, e[2]) : -1; return k >= 0 ? E.player(D, ti, k) : null; });
  }

  // ---------- desk: home ----------
  function deskHome() {
    var all = load(), today = todayKey(), alm = !!pref.alm;
    var st = statsDe(all, alm);
    var d = diarioDe(all, alm), done = d && d[today];
    var hero = h('div', { class: 'hero' }, [
      h('div', { class: 'eyebrow', text: oly() ? 'Draft olímpico · 1952 a 2024' : 'Draft de lendas · 1950 a 2026' }),
      h('h1', { class: 'mark', 'aria-label': 'Quinteto' }, ['Qu', h('span', { class: 'a', text: 'i' }), 'nteto']),
      h('p', { class: 'lede', text: oly()
        ? 'Sorteie seleções olímpicas de 1952 a 2024, de 59 países, monte um quinteto com dois reservas e tente vencer quatro séries sem perder um jogo sequer. A nota de cada jogador vem do que aconteceu no torneio: até onde a seleção dele foi e o peso que ele teve nela.'
        : 'Sorteie um time de qualquer temporada da NBA, de 1949-50 a 2025-26, inclusive as franquias que já não existem. Monte um quinteto com dois reservas e tente vencer os playoffs sem perder um jogo sequer. Nenhum time real conseguiu: o melhor foi 16-1, dos Warriors de 2017.' })
    ]);
    var ligas = setasNoGrupo(h('div', { class: 'modes', role: 'radiogroup', 'aria-label': 'Liga' }, [
      ligaBtn('nba', 'NBA', '30 franquias atuais e 9 extintas, 1949-50 a 2025-26. Overall 2K e 17 características.'),
      ligaBtn('oly', 'Olimpíadas', '59 seleções, Helsinque 1952 a Paris 2024. Números reais do torneio.')
    ]));
    var modes = setasNoGrupo(h('div', { class: 'modes', role: 'radiogroup', 'aria-label': 'Modo de jogo' }, [
      modeBtn(false, 'Clássico', oly() ? 'Nota, jogos, pontos e o peso no ataque à vista.' : 'Overall, estatísticas e as 17 características à vista.'),
      modeBtn(true, 'Almanaque', oly() ? 'Sem números: só nome, posição e seleção. Vale o que você lembra.' : 'Sem números: só nome, posição e time. Vale o que você lembra.')
    ]));
    var wk = weekKey(), regraSem = regraDaSemana(wk), semAlm = regraForcaClassico(regraSem) ? false : alm;
    var semFeita = semanal(all)[wk + (semAlm ? 'a' : '')];
    var buttons = h('div', { class: 'row' }, [
      h('button', { class: 'btn primary big', type: 'button', onclick: function () { start('daily'); } }, [done ? 'Jogar o desafio de novo' : 'Desafio do dia']),
      h('button', { class: 'btn big', type: 'button', onclick: function () { start('week'); } }, ['Desafio da semana']),
      h('button', { class: 'btn big', type: 'button', onclick: function () { start('free'); } }, ['Jogo livre'])
    ]);
    var semana = h('p', { class: 'note', text: 'Desafio da semana: ' + regraNome(regraSem) + '. ' + regraDesc(regraSem)
      + (regraForcaClassico(regraSem) && alm ? ' Esta regra é jogada no modo clássico.' : '')
      + (semFeita ? ' Você já jogou: ' + (semFeita.c ? (semFeita.L === 0 ? 'campanha perfeita' : 'campeão') : 'eliminado') + ', ' + semFeita.W + '-' + semFeita.L + '.' : ' Vale até domingo e é igual para todo mundo.') });
    var especiais = h('section', { class: 'especiais', 'aria-label': 'Modos especiais' }, [
      h('h3', { text: 'Modos especiais' }),
      h('div', { class: 'row' }, [['dec', 'Década sorteada'], ['fr', oly() ? 'Seleção única' : 'Franquia única'], ['sem', 'Sem estrelas'], ['teto', 'Teto salarial']].map(function (m) {
        return h('button', { class: 'btn', type: 'button', onclick: function () { start('free', { rule: sorteiaRegra(Math.random, m[0]) }); } }, [m[1]]);
      })),
      h('p', { class: 'note', text: 'Década sorteada: só times de uma década. ' + (oly() ? 'Seleção única: todas as edições de um só país. ' : 'Franquia única: todas as temporadas de uma só franquia. ')
        + 'Sem estrelas: ninguém com ' + SEM_ESTRELA + '+. Teto salarial: a soma das 7 notas não passa de ' + TETO + '.' })
    ]);
    var kids = [hero, ligas, modes, buttons, semana];
    if (deOutraAba) kids.splice(1, 0, h('div', { class: 'fitbox' }, [
      h('p', { class: 'lede', text: 'Há uma partida em andamento em outra aba do Quinteto. Esta aba não assumiu nada, para as duas não gravarem uma por cima da outra.' }),
      h('div', { class: 'row' }, [h('button', { class: 'btn', type: 'button', onclick: assumeDeOutraAba }, ['Assumir a partida aqui'])])
    ]));
    if (done) kids.push(h('p', { class: 'daily-done', text: 'Desafio #' + dayNo(today) + (alm ? ' do almanaque' : '') + ' concluído: ' + (alm && done.h != null ? done.h + '/7 acertos, ' : '') + (done.c ? (done.L === 0 ? 'campanha perfeita, ' : 'campeão, ') : 'eliminado, ') + done.W + '-' + done.L + '. Jogar de novo não muda o registro.' }));
    else kids.push(h('p', { class: 'note', text: 'No desafio do dia, todo mundo recebe a mesma sequência de times, os mesmos adversários e a mesma sorte nos jogos.' + (alm ? ' O almanaque tem um desafio próprio.' : '') }));
    if (st.played) kids.push(h('div', { class: 'stats' }, [
      stat(st.played, 'jogos'), stat(st.titles || 0, 'títulos'), stat(st.perfect || 0, 'campanhas 16-0'),
      alm ? stat(st.bestHits != null ? st.bestHits + '/7' : '–', 'melhor draft') : stat(st.bestL != null ? '16-' + st.bestL : '–', 'melhor título')
    ]));
    kids.push(painelProgresso(all));
    kids.push(especiais);
    kids.push(howTo());
    return h('div', { style: 'display:grid;gap:22px' }, kids);
  }
  function painelProgresso(all) {
    var prog = loadProg(), nv = nivel(prog.xp), seq = sequencia(all);
    var pct = nv.prox ? (prog.xp - nv.base) / (nv.prox - nv.base) * 100 : 100;
    var nConq = Object.keys(prog.ach).filter(function (id) { return conqDe(id); }).length;
    var nAlb = Object.keys(prog.album[liga]).length;
    return h('section', { class: 'prog', 'aria-label': 'Seu progresso' }, [
      h('div', { class: 'lvl' }, [
        h('span', { class: 'n', text: String(nv.n) }),
        h('span', { style: 'min-width:0' }, [h('b', { text: 'Nível ' + nv.n + ' · ' + nv.nome }),
          h('small', { text: nv.prox ? prog.xp + ' de ' + nv.prox + ' XP para ' + nv.proxNome : prog.xp + ' XP · nível máximo' })]),
        h('span', { class: 'xpbar', role: 'img', 'aria-label': Math.round(pct) + '% do nível' }, [h('i', { style: 'width:' + pct.toFixed(1) + '%' })])
      ]),
      h('div', { class: 'chips' }, [
        h('span', { class: 'chip' + (seq.n ? ' fogo' : '') }, ['🔥 ', h('b', { text: String(seq.n) }), seq.n === 1 ? ' dia seguido' : ' dias seguidos',
          seq.n && !seq.hoje ? h('small', { text: ' · jogue o desafio de hoje para manter' }) : null,
          prog.bestStreak > seq.n ? h('small', { text: ' · recorde ' + prog.bestStreak }) : null]),
        h('button', { class: 'chip', type: 'button', onclick: abreConquistas }, ['🏅 ', h('b', { text: nConq + '/' + CONQ.length }), ' conquistas']),
        h('button', { class: 'chip', type: 'button', onclick: abreAlbum }, ['📒 ', h('b', { text: String(nAlb) }), ' no álbum'])
      ])
    ]);
  }
  // Assumir é explícito: a outra aba recebe o evento de storage e é avisada de que perdeu a vez.
  function assumeDeOutraAba() {
    if (!deOutraAba) return;
    state = deOutraAba; deOutraAba = null;
    state.spinning = false; state.flash = -1; state.flashAll = false;
    E.setMode(state.alm ? 'alm' : 'classic');
    marcaViva(); saveGame(); lastKey = ''; render();
    if (state.phase === 'playoffs') runReveal();
  }
  // TUDO que é derivado dos dados da liga é zerado aqui. Enquanto eram quatro atribuições
  // soltas no onclick da troca de liga, acrescentar um cache novo significava lembrar de vir
  // até aqui — e quem esquecesse veria número da NBA dentro do modo olímpico, sem erro nenhum.
  function limpaCaches() { STAR_EVERY = null; CHAMP_RANGE = null; FANTASMA = null; ALBUM_IDX = null; }
  // Um radiogroup de verdade anda com as setas, e só o botão marcado entra na ordem do Tab.
  // Sem isto, o leitor de tela anunciava "grupo de rádio" e as setas não faziam nada.
  function setasNoGrupo(grupo) {
    grupo.addEventListener('keydown', function (e) {
      var passo = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
      if (!passo) return;
      var bs = [].slice.call(grupo.querySelectorAll('.mode'));
      var i = bs.indexOf(document.activeElement);
      if (i < 0) return;
      e.preventDefault();
      var alvo = bs[(i + passo + bs.length) % bs.length];
      alvo.focus(); alvo.click();
    });
    return grupo;
  }
  function ligaBtn(l, title, desc) {
    return h('button', { class: 'mode', type: 'button', role: 'radio', 'aria-checked': liga === l ? 'true' : 'false',
      tabindex: liga === l ? '0' : '-1',
      onclick: function () {
        if (liga === l) return;
        pref.liga = setLiga(l); savePref(pref);
        // Partida salva da outra liga não serve: a digital dos dados inclui a liga.
        gravaPartida(null);
        // E a partida que outra aba está jogando também não: ela passou pela digital da liga
        // anterior, e assumeDeOutraAba() não confere digital nenhuma. Sem isto, trocar de liga
        // na home e depois assumir restauraria uma partida da NBA dentro do modo olímpico.
        deOutraAba = null;
        state = fresh(); roller = null; howStep = 0;
        limpaCaches();
        render();
        var b = document.querySelector('[aria-label="Liga"] .mode[aria-checked="true"]'); if (b) b.focus();
      } }, [title, h('small', { text: desc })]);
  }
  function modeBtn(alm, title, desc) {
    return h('button', { class: 'mode', type: 'button', role: 'radio', 'aria-checked': (!!pref.alm === alm) ? 'true' : 'false',
      tabindex: (!!pref.alm === alm) ? '0' : '-1',
      onclick: function () {
        if (!!pref.alm === alm) return;
        pref.alm = alm; savePref(pref); E.setMode(alm ? 'alm' : 'classic'); render();
        // Escopado no PRÓPRIO grupo: sem o [aria-label], este querySelector pegava o primeiro
        // .mode marcado da página, que é o da Liga — trocar de modo jogava o foco para o
        // grupo vizinho, e dali as setas passavam a trocar de liga.
        var b = document.querySelector('[aria-label="Modo de jogo"] .mode[aria-checked="true"]');
        if (b) b.focus();
      } }, [title, h('small', { text: desc })]);
  }

  // ---------- how it works (home) ----------
  var howStep = 0;
  function mockPlayer(a, y, n) { var ti = findTeam(a, y), k = ti >= 0 ? findK(ti, n) : -1; return k >= 0 ? E.player(D, ti, k) : null; }
  var STAR_EVERY = null; // zerado por limpaCaches(), nunca à mão
  function starEvery() {
    if (STAR_EVERY == null) {
      var sh = E.rollShare(D), p = 0;
      D.t.forEach(function (t, i) { if (t.star.top >= 90) p += sh[i]; });
      STAR_EVERY = Math.max(2, Math.round(1 / p));
    }
    return STAR_EVERY;
  }
  function howSteps() {
    var alm = !!pref.alm;
    return [
      { t: 'Sorteio', h: 'Sorteie um time', v: visSorteio,
        p: (oly()
          ? 'Cada sorteio traz um país e uma edição olímpica, de Helsinque 1952 a Paris 2024, com os dez maiores pontuadores daquela seleção no torneio. Seleções com nota alta são raras: só 1 em cada ' + starEvery() + ' sorteios traz jogador de 90 ou mais.'
          : 'Cada sorteio traz uma franquia e uma temporada, de 1949-50 a 2025-26, com o elenco daquele ano. Grandes estrelas são raras: só 1 em cada ' + starEvery() + ' times sorteados tem jogador de 90 ou mais.')
          + ' Não gostou do time? Você tem ' + E.CFG.REROLLS + (E.CFG.REROLLS === 1 ? ' troca' : ' trocas') + ' por jogo.' },
      { t: 'Escolha', h: 'Escolha um jogador e a vaga', v: visEscolha,
        p: (alm ? 'No almanaque você só vê nome, posição e ' + (oly() ? 'seleção' : 'time') + ': vale o que você lembra. '
            : oly() ? 'Você vê a nota, os jogos, os pontos por jogo e o peso do jogador no ataque da seleção. '
            : 'Você vê o overall, as estatísticas e as características de cada jogador. ')
          + 'Coloque-o como titular (PG, SG, SF, PF ou C) ou no banco; fora da posição, a nota cai.'
          + (oly() ? ' Quem aparece como Versátil tem posição desconhecida: serve em qualquer vaga com um desconto fixo.' : '') },
      alm ? { t: 'Revelação', h: 'Descubra quanto você acertou', v: visRevela,
        p: 'Quando o time fecha, as notas aparecem. Cada escolha conta como acerto se você pegou o jogador de maior overall disponível no time sorteado.' }
        : { t: 'Ficha', h: oly() ? 'Leia os números do torneio' : 'Leia a ficha do jogador', v: visFicha,
        p: oly()
          ? 'Não existe dado de arremesso, passe ou defesa dessas Olimpíadas, então o jogo não inventa características. A ficha mostra o que é real: jogos, pontos por jogo, a fatia dos pontos da seleção, quantas Olimpíadas o jogador disputou e, para quem também jogou na NBA, o overall 2K dele na liga. A posição é documentada em 30% dos casos; no resto é estimada pela altura, e a tela diz qual é qual.'
          : 'Cada jogador tem overall e 17 características em 6 grupos: arremesso, finalização, armação, defesa, rebote e atletismo. Os números comparam o jogador com a liga daquele ano e decidem o encaixe do time.' },
      { t: 'Encaixe', h: 'Monte um time que encaixa', v: visEncaixe,
        p: oly()
          ? 'A química olímpica também é feita de fato real: um cestinha com 20% ou mais dos pontos da seleção dele, um titular bem mais alto que a mediana da edição, quatro que jogaram o torneio inteiro, dois que subiram ao pódio e alguém com três Olimpíadas ou mais. Se faltar, o time perde força.'
          : 'Um armador, três arremessadores, um protetor do aro, um reboteiro e boa defesa de perímetro valem bônus. Se faltar alguém, o time perde força.' },
      { t: 'Playoffs', h: 'Encare 4 séries melhor de 7', v: visPlayoffs,
        p: 'Os adversários são ' + (oly() ? 'grandes seleções olímpicas' : 'grandes times da história') + ', cada vez mais fortes, com o elenco real e +' + f1(E.CFG.CHEM) + ' de entrosamento por terem jogado ' + (oly() ? 'o torneio' : 'o ano') + ' inteiro juntos' +
          (alm ? ', menos que no clássico, porque aqui você escolhe sem ver os números.' : '. No almanaque esse bônus é menor, porque lá você escolhe sem ver os números.') + ' O mando de quadra fica com o time mais forte.' },
      { t: '16-0', h: 'Busque a campanha perfeita', v: visPerfeito,
        p: 'Vença os 16 jogos sem perder nenhum. Copie o resultado para compartilhar e volte amanhã para o desafio do dia, que é igual para todo mundo.' }
    ];
  }
  function howTo() {
    var box = h('section', { class: 'howto', 'aria-label': 'Como funciona' });
    function draw(focusSel) {
      var steps = howSteps(), S = steps[howStep];
      var nav = h('div', { class: 'steps-nav' }, steps.map(function (x, i) {
        return h('button', { type: 'button', class: i < howStep ? 'done' : null, 'aria-current': i === howStep ? 'step' : null, 'aria-label': 'Etapa ' + (i + 1) + ': ' + x.h,
          'data-i': String(i), onclick: function () { howStep = i; draw('[data-i="' + i + '"]'); } }, [h('b', { text: String(i + 1) }), h('span', { text: x.t })]);
      }));
      var last = howStep === steps.length - 1;
      box.replaceChildren(
        h('header', null, [h('h2', { text: 'Como funciona' }), h('span', { class: 'count', text: 'Etapa ' + (howStep + 1) + ' de ' + steps.length })]),
        nav,
        h('div', { class: 'how-vis mock', 'aria-hidden': 'true' }, S.v()),
        h('div', { class: 'how-text', 'aria-live': 'polite' }, [h('h3', { text: S.h }), h('p', { text: S.p })]),
        h('div', { class: 'how-nav' }, [
          h('button', { class: 'btn', type: 'button', 'data-nav': 'prev', disabled: howStep === 0, onclick: function () { howStep--; draw(howStep === 0 ? '[data-nav="next"]' : '[data-nav="prev"]'); } }, ['Anterior']),
          last ? h('button', { class: 'btn primary', type: 'button', 'data-nav': 'next', onclick: function () { start('free'); } }, ['Jogar agora'])
            : h('button', { class: 'btn primary', type: 'button', 'data-nav': 'next', onclick: function () { howStep++; draw('[data-nav="next"]'); } }, ['Próximo'])
        ]));
      if (focusSel) { var f = box.querySelector(focusSel); if (f) f.focus(); }
    }
    draw();
    return box;
  }
  function visSorteio() {
    var cfg = exConf().sign, ti = findTeam(cfg[0], cfg[1]);
    if (ti < 0) return [];
    var t = D.t[ti];
    return [h('div', { class: 'sign' }, [h('div', { class: 'yr', text: E.seasonLabel(t.y) }), h('div', { class: 'nm', text: t.n }),
      h('div', { class: 'mt' }, [h('span', { text: (oly() ? 'Classificação ' : 'Campanha ') + recordLine(t, true) }),
        t.c ? h('span', { class: 'badge champ', text: oly() ? 'Ouro' : 'Campeão' }) : null])])];
  }
  function mockCard(p, hide) {
    return h('div', { class: 'mock-card' }, [h('div', { class: 'pl' }, hide
      ? [h('span', { class: 'pos', text: E.POS[p.pos] }), h('span', { class: 'who' }, [h('b', { text: p.name }), h('small', { text: posName(p) })])]
      : [h('span', { class: 'pos', text: E.POS[p.pos] }), h('span', { class: 'who' }, [h('b', { text: p.name }), h('small', { text: statLine(p) })]),
        h('span', { class: 'ovr ' + tier(p.ovr), text: String(p.ovr) }), attrStrip(p)])]);
  }
  function visEscolha() {
    var c = exConf().card, p = mockPlayer(c[0], c[1], c[2]), hide = !!pref.alm;
    if (!p) return [];
    var slots = [3, 4, 5].map(function (s) {
      var d = E.fit(p.pos, s);
      return h('span', { class: 'slot-btn' + (s === 3 ? ' best' : '') }, [h('span', { text: s >= 5 ? 'Banco' : SLOT_NAME[s] + ' (' + SLOT_AB[s] + ')' }),
        hide ? null : h('span', { class: 'v', text: String(p.ovr + d) }), d ? h('span', { class: 'd', text: String(d) }) : null]);
    });
    return [mockCard(p, hide), h('div', { class: 'row', style: 'gap:6px' }, slots)];
  }
  function visFicha() {
    var fc = exConf().ficha, p = mockPlayer(fc[0], fc[1], fc[2]), names = {};
    if (!p) return [];
    if (p.semAttr) {
      return [h('div', { class: 'vis-row' }, [h('span', { class: 'ovr ' + tier(p.ovr), text: String(p.ovr) }),
        h('b', { text: p.name + ' · ' + teamLabel(p.team) })]), olyStrip(p)];
    }
    CAT6.forEach(function (c) { names[c[0]] = c[2]; });
    var groups = GROUPS.filter(function (g) { return g[0] === 'arr' || g[0] === 'arm' || g[0] === 'def'; });
    return [h('div', { class: 'vis-row' }, [h('span', { class: 'ovr t90', text: String(p.ovr) }), h('b', { text: p.name + ' · ' + teamLabel(p.team) })]),
      h('div', { class: 'detail', style: 'padding:0;border:0' }, groups.slice(0, 2).map(function (g) {
        return h('div', { class: 'grp' }, [h('h4', null, [names[g[0]], h('b', { text: String(Math.round(p.c[g[0]])) })])].concat(g[1].slice(0, 3).map(function (a) {
          var v = p.a[a[0]];
          return h('div', { class: 'att' }, [h('span', { text: a[1] }), h('i', { style: '--v:' + v + '%' }), h('b', { text: String(v) })]);
        })));
      }))];
  }
  function visRevela() {
    var rows = exConf().revela.map(function (x) {
      var ti = findTeam(x[0], x[1]), p = ti >= 0 ? mockPlayer(x[0], x[1], x[2]) : null;
      if (!p) return null;
      var ks = shownKs(ti), best = E.player(D, ti, ks[0]), hit = p.ovr >= best.ovr;
      return h('li', { class: hit ? 'hit' : 'miss' }, [h('span', { class: 'ic', text: hit ? '✓' : '✕' }),
        h('span', { style: 'min-width:0' }, [h('b', { text: p.name }), h('small', { text: teamLabel(ti) + (hit ? ' · o melhor do time' : ' · melhor: ' + best.name + ' (' + best.ovr + ')') })]),
        h('span', { class: 'o', text: String(p.ovr) })]);
    });
    return [h('ol', { class: 'picks' }, rows.filter(Boolean))];
  }
  function visEncaixe() {
    var sample = exConf().fits;
    return [h('ul', { class: 'fits' }, sample.map(function (x) {
      return h('li', { class: x[1] > 0 ? 'ok' : x[1] < 0 ? 'bad' : 'neu' }, [h('span', { class: 'ic', text: x[1] > 0 ? '✓' : x[1] < 0 ? '✕' : '–' }), h('span', null, [h('b', { text: x[0] })]), h('span', { class: 'dv', text: x[2] })]);
    }))];
  }
  function visPlayoffs() {
    var opp = exConf().opp;
    return [h('ol', { class: 'path' }, opp.map(function (x, i) {
      var ti = findTeam(x[0], x[1]);
      if (ti < 0) return null;
      var o = E.opponentView(D, ti, {}), t = D.t[ti], pw = o.power;
      return h('li', null, [h('span', { class: 'rd', text: E.ROUNDS[i] }), h('b', { text: t.n + (oly() ? ' · ' : ' ') + E.seasonLabel(t.y) }), h('span', { class: 'pw', text: f1(pw) }),
        h('span', { class: 'sub' }, [h('span', { class: 'hca ' + (i < 2 ? 'yes' : 'no'), text: i < 2 ? 'mando seu' : 'mando deles' })])]);
    }).filter(Boolean))];
  }
  function visPerfeito() {
    var tags = exConf().tags;
    return [h('div', { class: 'vis-row' }, [h('div', { class: 'big16', text: '16-0' }), h('div', { class: 'sqs' }, tags.map(function (t) {
      return h('div', null, [h('i'), h('i'), h('i'), h('i'), h('span', { text: t })]);
    }))])];
  }
  function stat(v, l) { return h('div', null, [h('b', { text: String(v) }), h('span', { text: l })]); }

  // ---------- desk: draft ----------
  function dieIcon() {
    var s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true');
    s.innerHTML = '<rect x="3" y="3" width="18" height="18" rx="4" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="8" cy="8" r="1.6" fill="currentColor"/><circle cx="16" cy="16" r="1.6" fill="currentColor"/><circle cx="12" cy="12" r="1.6" fill="currentColor"/><circle cx="16" cy="8" r="1.6" fill="currentColor"/><circle cx="8" cy="16" r="1.6" fill="currentColor"/>';
    return s;
  }
  function deskDraft() {
    var n = picksMade() + 1;
    var head = h('div', { style: 'display:grid;gap:6px' }, [
      h('div', { class: 'eyebrow', text: 'Escolha ' + n + ' de 7' }),
      h('h2', { class: 'h-round', text: state.team == null ? 'Sorteie o próximo time' : 'Escolha um jogador' })
    ]);
    if (state.team == null) {
      var open = state.lineup.map(function (e, i) { return e ? null : SLOT_AB[i] === 'RES' ? 'banco' : SLOT_AB[i]; }).filter(Boolean);
      var uniq = open.filter(function (v, i) { return open.indexOf(v) === i; });
      return h('div', { style: 'display:grid;gap:18px' }, [head,
        state.rule ? h('p', { class: 'daily-done', text: regraNome(state.rule) + ': ' + regraDesc(state.rule) + (state.rule.k === 'teto' ? ' Restam ' + (TETO - gastoTeto()) + '.' : '') }) : null,
        h('p', { class: 'lede', text: 'Vagas abertas: ' + uniq.join(', ') + '. ' + (state.alm ? 'No almanaque, os números só aparecem quando o time fechar. ' : '') + (oly() ? 'O sorteio escolhe um país e depois uma edição olímpica dele; seleções com jogadores de nota alta saem menos.' : 'O sorteio escolhe uma franquia e depois uma temporada dela; temporadas com grandes estrelas saem menos.') }),
        h('div', { class: 'row' }, [h('button', { class: 'btn primary big', type: 'button', onclick: function () { roll(false); } }, [dieIcon(), 'Sortear time'])])
      ]);
    }
    var t = D.t[state.team];
    var placa = h('div', { class: 'sign' + (state.spinning ? ' spin' : ''), id: 'sign' }, [
      h('div', { class: 'yr', text: E.seasonLabel(t.y) }),
      h('div', { class: 'nm', text: t.n }),
      h('div', { class: 'mt' }, [h('span', { text: (oly() ? 'Classificação ' : 'Campanha ') + recordLine(t, true) }),
        t.c ? h('span', { class: 'badge champ', text: oly() ? 'Ouro' : 'Campeão' }) : null,
        !state.alm && t.star.level === 'superstar' ? h('span', { class: 'badge rare', text: 'Sorteio raro' }) : null])
    ]);
    var kids = [head, placa];
    // Sem isto a animação do sorteio deixa a tela sem um único botão por ~2,5s: não dá para
    // pular nem para desistir, e o Tab pula direto para o rodapé.
    if (state.spinning) kids.push(h('div', { class: 'row' },
      [h('button', { class: 'btn', id: 'pularSorteio', type: 'button', onclick: pulaSorteio }, ['Pular a animação'])]));
    if (!state.spinning) {
      var taken = takenPids(), hide = hiddenNums();
      var order = E.shownKs(D, state.team);
      if (hide) order.sort(function (a, b) { return t.r[a][1] - t.r[b][1] || D.pl[t.r[a][0]].localeCompare(D.pl[t.r[b][0]]); });
      var list = h('ul', { class: 'roster', 'aria-label': 'Elenco de ' + teamLabel(state.team) }), livres = 0;
      order.forEach(function (k) {
        var p = E.player(D, state.team, k), isTaken = !!taken[p.pid], sel = state.sel === k, barrado = isTaken ? '' : bloqueio(p);
        if (!isTaken && !barrado) livres++;
        var li = h('li', { class: sel ? 'sel' : null }, [
          h('button', { class: 'pl', type: 'button', disabled: isTaken || !!barrado, 'aria-expanded': sel ? 'true' : 'false', onclick: function () { select(k); } }, hide ? [
            h('span', { class: 'pos', text: E.POS[p.pos] }),
            h('span', { class: 'who' }, [h('b', { text: p.name }), h('small', { text: isTaken ? 'Já está no seu time' : barrado || posName(p) })])
          ] : [
            h('span', { class: 'pos', text: E.POS[p.pos] }),
            h('span', { class: 'who' }, [h('b', { text: p.name }), h('small', { text: isTaken ? 'Já está no seu time' : barrado || statLine(p) })]),
            h('span', { class: 'ovr ' + tier(p.ovr), text: String(p.ovr) }),
            attrStrip(p)
          ])
        ]);
        if (sel) { if (!hide) li.appendChild(detail(p)); li.appendChild(slotPicker(p)); }
        list.appendChild(li);
      });
      kids.push(list);
      // Com regra, um time pode não ter ninguém escolhível. Sem esta saída, quem já gastou a
      // troca ficaria preso na partida.
      if (!livres) kids.push(h('div', { class: 'row' }, [h('button', { class: 'btn primary', type: 'button', onclick: function () { roll(false); } },
        [dieIcon(), 'Ninguém aqui cabe na regra: sortear outro (grátis)'])]));
      kids.push(h('div', { class: 'row', style: 'justify-content:space-between' }, [
        h('button', { class: 'btn', type: 'button', disabled: state.rerolls <= 0, onclick: function () { roll(true); } }, [dieIcon(), state.rerolls > 0 ? 'Trocar time (' + state.rerolls + (state.rerolls === 1 ? ' troca)' : ' trocas)') : 'Sem trocas']),
        h('span', { class: 'note', text: hide ? 'Toque num jogador para escolher a vaga.' : 'Toque num jogador para ver características e vagas.' })
      ]));
    }
    return h('div', { style: 'display:grid;gap:14px' }, kids);
  }
  var CAT6 = [['arr', 'ARR', 'Arremesso'], ['fin', 'FIN', 'Finalização'], ['arm', 'ARM', 'Armação'], ['def', 'DEF', 'Defesa'], ['reb', 'REB', 'Rebote'], ['atl', 'ATL', 'Atletismo']];
  var GROUPS = [['arr', [[0, 'Três pontos'], [1, 'Meia distância'], [2, 'Lance livre']]],
    ['fin', [[3, 'Perto da cesta'], [4, 'Enterrada']]],
    ['arm', [[5, 'Passe'], [6, 'Drible']]],
    ['def', [[7, 'Defesa de perímetro'], [8, 'Defesa de garrafão'], [9, 'Roubo de bola'], [10, 'Toco']]],
    ['reb', [[11, 'Rebote ofensivo'], [12, 'Rebote defensivo']]],
    ['atl', [[13, 'Velocidade'], [14, 'Impulsão'], [15, 'Força'], [16, 'Fôlego']]]];
  function vcls(v) { return v >= 90 ? 'top' : v >= 80 ? 'hi' : ''; }
  // Os torneios olímpicos não têm dado de arremesso, passe nem defesa. Em vez de inventar
  // as 17 características, a faixa mostra o que é real: produção no torneio e, para quem
  // também jogou na NBA, o overall 2K dele na liga.
  var OLY6 = [
    ['PJ', 'Pontos por jogo no torneio', function (p) { return f1(p.e[E.OLY.PPG]); }],
    ['J', 'Jogos disputados', function (p) { return String(p.e[E.OLY.G]); }],
    ['%', 'Fatia dos pontos da seleção', function (p) { return p.e[E.OLY.FATIA] + '%'; }],
    ['OL', 'Olimpíadas que ele disputou', function (p) { return String(p.e[E.OLY.EDI]); }],
    ['NBA', 'Overall 2K dele na NBA, quando jogou lá', function (p) { return p.e[E.OLY.NBA] ? String(p.e[E.OLY.NBA]) : '–'; }]
  ];
  function olyStrip(p) {
    return h('div', { class: 'attrs6', 'aria-label': 'Números de ' + p.name + ' no torneio' }, OLY6.map(function (c) {
      return h('span', { title: c[1] }, [c[0], h('b', { text: c[2](p) })]);
    }));
  }
  function attrStrip(p) {
    if (p.semAttr) return olyStrip(p);
    return h('div', { class: 'attrs6', 'aria-label': 'Características de ' + p.name }, CAT6.map(function (c) {
      var v = Math.round(p.c[c[0]]);
      return h('span', { class: vcls(v), title: c[2] }, [c[1], h('b', { text: String(v) })]);
    }));
  }
  var MEDALHA_LONGA = ['', 'medalha de ouro', 'medalha de prata', 'medalha de bronze'];
  function olyDetail(p) {
    var t = D.t[p.team], e = p.e;
    var linhas = [
      ['No torneio', e[E.OLY.G] + (e[E.OLY.G] === 1 ? ' jogo' : ' jogos') + ', ' + f1(e[E.OLY.PPG]) + ' pontos por jogo'],
      ['Peso no ataque', e[E.OLY.FATIA] + '% dos pontos da seleção'],
      ['Seleção', t.n + ', ' + t.rk + 'º de ' + t.nt + (t.md ? ', ' + MEDALHA_LONGA[t.md] : '')],
      ['Altura', e[E.OLY.DZ] === 99 ? 'não registrada'
        : (e[E.OLY.DZ] === 0 ? 'na mediana da edição' : (e[E.OLY.DZ] > 0 ? '+' : '') + e[E.OLY.DZ] + ' cm em relação à mediana da edição')],
      ['Olimpíadas', e[E.OLY.EDI] + (e[E.OLY.EDI] === 1 ? ' edição' : ' edições') + ' nesta base'],
      ['Posição', (POS_NAME[p.pos] || 'Versátil') + (e[E.OLY.FONTE] === 0 ? ' (documentada)'
        : e[E.OLY.FONTE] === 1 ? ' (estimada pela altura)' : ' (não se sabe: serve em qualquer vaga)')]
    ];
    if (e[E.OLY.NBA]) linhas.push(['Na NBA', 'overall 2K ' + e[E.OLY.NBA] + ' na temporada mais próxima']);
    return h('div', { class: 'detail oly' }, [h('div', { class: 'grp' }, linhas.map(function (l) {
      return h('div', { class: 'att' }, [h('span', { text: l[0] }), h('b', { text: l[1] })]);
    })), h('p', { class: 'note', text: 'A nota do modo olímpico mede o torneio, não a carreira: ela junta até onde a seleção foi com o peso do jogador nela. Não existe dado de arremesso, passe ou defesa dessas Olimpíadas, então o jogo não inventa características.' })]);
  }
  function detail(p) {
    if (p.semAttr) return olyDetail(p);
    var names = {}; CAT6.forEach(function (c) { names[c[0]] = c[2]; });
    return h('div', { class: 'detail' }, GROUPS.map(function (g) {
      return h('div', { class: 'grp' }, [h('h4', null, [names[g[0]], h('b', { text: String(Math.round(p.c[g[0]])) })])].concat(g[1].map(function (a) {
        var v = p.a[a[0]];
        return h('div', { class: 'att' }, [h('span', { text: a[1] }), h('i', { style: '--v:' + v + '%' }), h('b', { text: String(v) })]);
      })));
    }));
  }
  function slotPicker(p) {
    var hide = hiddenNums();
    var opts = [];
    for (var s = 0; s < 7; s++) {
      if (state.lineup[s]) continue;
      if (s === 6 && !state.lineup[5]) continue; // one bench button is enough
      opts.push({ s: s, v: p.ovr + E.fit(p.pos, s), d: E.fit(p.pos, s) });
    }
    var bestStarter = opts.filter(function (o) { return o.s < 5; }).sort(function (a, b) { return b.v - a.v; })[0];
    return h('div', { class: 'slots' }, [
      h('span', { class: 'q', text: 'Colocar como:' }),
      h('div', { class: 'row' }, opts.map(function (o) {
        return h('button', { class: 'slot-btn' + (bestStarter && o.s === bestStarter.s ? ' best' : ''), type: 'button', onclick: function () { place(o.s); } }, [
          h('span', { text: o.s >= 5 ? 'Banco' : SLOT_NAME[o.s] + ' (' + SLOT_AB[o.s] + ')' }),
          hide ? null : h('span', { class: 'v', text: String(o.v) }),
          o.d ? h('span', { class: 'd', text: String(o.d) }) : null
        ]);
      })),
      opts.some(function (o) { return o.d; }) ? h('span', { class: 'q', text: 'O número em vermelho é o desconto por jogar fora da posição.' }) : null
    ]);
  }

  // ---------- desk: bracket ----------
  function oppItem(o, i) {
    var t = D.t[o.team], hca = E.homeCourt(E.lineupPower(lineupPlayers()), o);
    return h('li', null, [
      h('span', { class: 'rd', text: E.ROUNDS[i] }),
      h('b', { text: t.n }),
      h('span', { class: 'pw' }, [f1(o.power), h('small', { text: 'notas ' + f1(o.base) + ' · encaixe ' + sign(o.fit) + ' · entrosamento +' + f1(E.CFG.CHEM) })]),
      h('span', { class: 'sub' }, [E.seasonLabel(t.y) + ' · ' + recordLine(t) + ' · ',
        h('span', { class: 'hca ' + (hca ? 'yes' : 'no'), text: hca ? 'mando seu' : 'mando deles' })]),
      o.missing.length ? h('span', { class: 'miss', text: 'Sem ' + o.missing.join(' e ') + ': ' + (o.missing.length > 1 ? 'estão' : 'está') + ' no seu time.' }) : null
    ]);
  }
  function revealCard() {
    var rows = state.lineup.map(function (e, s) {
      var p = E.player(D, e.ti, e.k), hit = p.ovr >= e.bo, best = hit ? null : E.player(D, e.ti, e.bk);
      return h('li', { class: hit ? 'hit' : 'miss' }, [
        h('span', { class: 'ic', 'aria-label': hit ? 'Acerto' : 'Erro', text: hit ? '✓' : '✕' }),
        h('span', { style: 'min-width:0' }, [h('b', { text: SLOT_AB[s] + ' · ' + p.name }),
          h('small', { text: teamLabel(e.ti) + (hit ? ' · o melhor disponível' : ' · melhor disponível: ' + best.name + ' (' + best.ovr + ')') })]),
        h('span', { class: 'o', text: String(p.ovr) })
      ]);
    });
    return h('section', { class: 'reveal' }, [
      h('h3', null, ['Revelação do almanaque', h('b', { text: almHits() + '/7' })]),
      h('p', { class: 'note', text: 'Acerto é escolher o jogador de maior overall disponível no time sorteado.' }),
      h('ol', { class: 'picks' }, rows)]);
  }
  function deskBracket() {
    var pw = E.lineupPower(lineupPlayers());
    return h('div', { style: 'display:grid;gap:16px' }, [
      h('div', { style: 'display:grid;gap:6px' }, [h('div', { class: 'eyebrow', text: 'Time fechado' }), h('h2', { class: 'h-round', text: 'Seu caminho até o título' })]),
      state.alm ? revealCard() : null,
      h('p', { class: 'lede', text: 'Sua força é ' + f1(pw) + '. Os adversários usam o quinteto e o banco reais ' + (oly() ? 'daquela seleção' : 'daquela temporada') + ' e ganham +' + f1(E.CFG.CHEM) + ' de entrosamento por terem jogado ' + (oly() ? 'o torneio' : 'o ano') + ' inteiro juntos. Eles não pagam desconto de posição: o elenco deles entra na ordem de minutos, como jogou de verdade, e não encaixado vaga por vaga. O mando de quadra fica com o time mais forte: quem tem o mando joga em casa os jogos 1, 2, 5 e 7.' }),
      h('ol', { class: 'path' }, state.opps.map(oppItem)),
      h('div', { class: 'row' }, [h('button', { class: 'btn primary big', type: 'button', onclick: playoffs }, ['Começar os playoffs'])])
    ]);
  }

  // ---------- desk: playoffs ----------
  function gameRow(g) {
    var li = h('li', { class: g.win ? 'win' : 'loss' }, [
      h('span', { class: 'gn', text: 'J' + g.n }),
      h('span', { class: 'wl', text: (g.win ? 'V' : 'D') + (g.ot ? ' · PR' : '') }),
      h('span', { class: 'scr', text: g.us + '–' + g.them }),
      h('span', { class: 'ds' }, [g.home ? 'Em casa · ' : 'Fora · ', h('b', { text: shortName(g.top.name) }), ' ' + g.top.pts + ' pts'])
    ]);
    var ev = g.events.map(function (e) { return 'Lesão: ' + e.name + ' fora por ' + e.games + (e.games > 1 ? ' jogos' : ' jogo'); });
    g.subs.forEach(function (s) { ev.push(s.name + ' entra como titular (' + SLOT_AB[s.slot] + ')'); });
    if (ev.length) li.appendChild(h('span', { class: 'ev', text: ev.join(' · ') }));
    return li;
  }
  function deskPlayoffs() {
    var sim = state.sim, kids = [];
    kids.push(h('div', { style: 'display:grid;gap:6px' }, [h('div', { class: 'eyebrow', text: oly() ? 'Torneio olímpico' : 'Playoffs' }), h('h2', { class: 'h-round', text: finished() ? (oly() ? 'Fim do torneio' : 'Fim da temporada') : E.ROUNDS[state.rev.r] })]));
    for (var i = 0; i < 4; i++) {
      var o = state.opps[i], t = D.t[o.team], R = sim.rounds[i];
      var head = h('header', null, [h('span', { class: 'rd', text: E.ROUNDS[i] }), h('span', { class: 'vs', text: 'vs ' + t.n + ' ' + E.seasonLabel(t.y) })]);
      if (!R || i > state.rev.r) { kids.push(h('section', { class: 'series pending' }, [head])); continue; }
      var shown = i < state.rev.r ? R.games : R.games.slice(0, state.rev.g);
      var w = shown.filter(function (g) { return g.win; }).length, l = shown.length - w;
      var complete = shown.length === R.games.length;
      head.appendChild(h('span', { class: 'sc', text: w + '-' + l }));
      var sec = h('section', { class: 'series' + (complete ? (R.won ? ' won' : ' lost') : '') }, [head]);
      if (i === state.rev.r || !complete) sec.appendChild(h('ol', { class: 'games' }, shown.map(gameRow)));
      kids.push(sec);
      if (i === state.rev.r && !complete) {
        kids.push(h('div', { class: 'row' }, [h('button', { class: 'btn', id: 'skipSeries', type: 'button', onclick: skipSeries }, ['Mostrar a série inteira'])]));
      }
      if (i === state.rev.r && complete && !finished()) {
        kids.push(h('div', { class: 'row' }, [h('button', { class: 'btn primary big', type: 'button', onclick: guard(nextSeries, 600) }, ['Próxima série: ' + E.ROUNDS[i + 1]])]));
      }
    }
    if (finished()) kids.splice(1, 0, resultCard());
    return h('div', { style: 'display:grid;gap:12px' }, kids);
  }
  function resultCard() {
    var sim = state.sim, perfect = sim.champion && sim.L === 0;
    var fin = sim.rounds[3];
    var card = h('div', { class: 'result' + (perfect ? ' perfect' : sim.champion ? ' champ' : '') }, [
      h('div', { class: 'big', text: sim.W + '-' + sim.L }),
      h('h2', { text: headline(sim) }),
      h('p', { class: 'lede', text: perfect ? 'Dezesseis vitórias, nenhuma derrota. Nenhum time da história da NBA fez isso.'
        : sim.champion ? 'Título com ' + sim.L + (sim.L === 1 ? ' derrota' : ' derrotas') + '. A campanha perfeita fica para a próxima.'
        : 'Seu time parou diante do ' + teamLabel(state.opps[sim.rounds.length - 1].team) + '.' }),
      fin && fin.mvp ? h('p', { style: 'margin:0' }, ['MVP das Finais: ', h('b', { text: fin.mvp })]) : null,
      duelo(),
      ganhos(),
      h('pre', { class: 'share', id: 'share', text: shareText() }),
      h('div', { class: 'row' }, [
        h('button', { class: 'btn primary', type: 'button', onclick: copyShare }, ['Copiar resultado']),
        h('button', { class: 'btn', type: 'button', onclick: copyDuelo }, ['Desafiar um amigo']),
        h('button', { class: 'btn', type: 'button', onclick: guard(function () { start('free'); }, 700) }, ['Novo jogo livre']),
        h('button', { class: 'link', type: 'button', onclick: guard(function () { home(); }, 700) }, ['Início'])
      ]),
      h('div', { class: 'toast', id: 'toast', role: 'status' }),
      hasSupport() ? h('p', { class: 'note' }, ['Curtiu o Quinteto? ', h('button', { class: 'link', type: 'button', onclick: openSupport }, ['Apoie o desenvolvedor']), '.']) : null
    ]);
    return card;
  }
  function duelo() {
    if (!state.vs) return null;
    var eu = placarDuelo(state.sim), ele = placarDuelo(state.vs);
    return h('p', { class: 'duelo ' + (eu > ele ? 'ok' : eu < ele ? 'bad' : ''), text: 'Duelo: seu amigo fez ' + state.vs.W + '-' + state.vs.L + ' com os mesmos times. '
      + (eu > ele ? 'Você venceu!' : eu < ele ? 'Ele levou essa.' : 'Empate.') });
  }
  function ganhos() {
    var g = state.ganho;
    if (!g) return state.replay ? h('p', { class: 'note', text: 'Rejogada: não vale XP nem conquistas.' }) : null;
    var kids = [h('div', { class: 'xp' }, ['+' + g.xp + ' XP', g.nivel ? h('span', { class: 'badge champ', text: 'Subiu para ' + g.nivel }) : null,
      g.album ? h('span', { class: 'note', text: ' · ' + g.album + (g.album === 1 ? ' figurinha nova' : ' figurinhas novas') + ' no álbum' }) : null])];
    if (g.novas.length) kids.push(h('ul', { class: 'conq' }, g.novas.map(function (id) {
      var c = conqDe(id);
      return c ? h('li', { class: 'on nova' }, [h('span', { class: 'em', 'aria-hidden': 'true', text: c[1] }),
        h('span', { style: 'min-width:0' }, [h('b', { text: 'Conquista: ' + c[2] }), h('small', { text: c[3] })])]) : null;
    })));
    return h('div', { class: 'ganhos' }, kids);
  }
  function home() { trocaDeTela(voltaPraHome, 'Sair da partida?', 'Sair e voltar ao início'); }
  // Sem parâmetro de atalho: o antigo home(true) era exatamente o jeito de pular a pergunta,
  // e era por ele que os caminhos novos escapavam. Quem precisa sair sem perguntar chama
  // voltaPraHome() de dentro de trocaDeTela(), nunca de um onclick.
  function voltaPraHome() {
    clearTimers(); state = fresh(); roller = null;
    gravaPartida(null);
    cuidaDaBatida(); // larga o carimbo: outra aba pode assumir a partida sem pedir nada
    render(); scrollTop();
  }
  function scrollTop() { window.scrollTo({ top: 0, behavior: 'auto' }); }
  function askLeave(acao, titulo, rotulo) {
    openDialog(titulo || 'Sair da partida?', [
      h('p', { class: 'lede', text: state.phase === 'draft'
        ? 'Você montou ' + picksMade() + ' de 7 e vai perder as escolhas desta partida.'
        : state.phase === 'bracket'
          ? 'Seu quinteto está pronto e o chaveamento já foi sorteado. Se você sair, perde as escolhas e os adversários desta partida.'
          : 'A campanha está em andamento. Se você sair agora, ela não entra nos seus números; se continuar jogando, ela conta normalmente.' }),
      h('div', { class: 'row' }, [
        h('button', { class: 'btn primary', type: 'button', onclick: function () { fecharPainel(); acao(); } }, [rotulo || 'Sair e voltar ao início']),
        h('button', { class: 'btn', type: 'button', onclick: function () { fecharPainel(); } }, ['Continuar jogando'])
      ])
    ]);
  }
  // Retoma exatamente o que o clearTimers() de openDialog() interrompeu.
  function resume() {
    if (state.phase === 'playoffs' && !finished()) { runReveal(); return; }
    if (state.spinning) { state.spinning = false; render(); } // o sorteio já guardou o time final em state.team
  }

  // Sem guard: o logo fica na barra fixa, nunca nasce debaixo do dedo, e o armTime do #desk
  // (que existe para o clique duplo) engolia o clique a cada troca de série.
  document.getElementById('logo').addEventListener('click', function () { home(); });
  // O mesmo passo a passo da home, agora alcançável de qualquer tela.
  document.getElementById('howBtn').addEventListener('click', function () {
    howStep = 0; openDialog('Como jogar', [howTo()], { largo: true });
  });

  // ---------- conta opcional (só para contar jogadores) ----------
  // Sem senha e sem banco: o apelido e um id aleatório ficam neste aparelho, e o servidor só
  // guarda um registro por id para o total de jogadores. Jogar nunca depende disso.
  var CONTA = 'quinteto.conta';
  var contaBtn = document.getElementById('contaBtn');
  function lerConta() { try { var c = JSON.parse(localStorage.getItem(CONTA)); return c && c.id && c.nome ? c : null; } catch (e) { return null; } }
  function novoId() {
    var b = new Uint8Array(12); (window.crypto || window.msCrypto).getRandomValues(b);
    return Array.prototype.map.call(b, function (x) { return ('0' + x.toString(16)).slice(-2); }).join('');
  }
  function pintaConta() {
    var c = lerConta();
    contaBtn.classList.toggle('on', !!c);
    contaBtn.setAttribute('aria-label', c ? 'Conta: ' + c.nome : 'Entrar');
    contaBtn.title = c ? c.nome : 'Entrar';
    if (c) contaBtn.textContent = c.nome.trim().charAt(0).toUpperCase();
    else contaBtn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7"/></svg>';
  }
  function registra(c) {
    try {
      fetch('/api/entrar', { method: 'POST', headers: { 'Content-Type': 'application/json' }, keepalive: true,
        body: JSON.stringify({ id: c.id, nome: c.nome, criado: c.criado }) }).catch(function () {});
    } catch (e) { /* offline ou bloqueado: o jogo segue igual */ }
  }
  function abreConta() {
    var c = lerConta();
    if (c) {
      openDialog('Olá, ' + c.nome + '!', [
        h('p', { class: 'lede', text: 'Você entrou neste aparelho desde ' + new Date(c.criado).toLocaleDateString('pt-BR') + '. Seu progresso continua salvo aqui, como sempre.' }),
        h('div', { class: 'row' }, [
          h('button', { class: 'btn', type: 'button', onclick: function () { try { localStorage.removeItem(CONTA); } catch (e) {} pintaConta(); fecharPainel(); } }, ['Sair']),
          h('button', { class: 'btn primary', type: 'button', onclick: function () { fecharPainel(); } }, ['Voltar ao jogo'])
        ])
      ]);
      return;
    }
    var inp = h('input', { id: 'apelido', type: 'text', maxlength: '24', autocomplete: 'nickname', placeholder: 'Ex.: Jordan23', required: true });
    var erro = h('p', { class: 'erro', 'aria-live': 'polite' });
    function entrar(ev) {
      if (ev) ev.preventDefault();
      var nome = inp.value.replace(/\s+/g, ' ').trim();
      if (nome.length < 2) { erro.textContent = 'Use pelo menos 2 letras.'; inp.focus(); return; }
      var conta = { id: novoId(), nome: nome.slice(0, 24), criado: Date.now() };
      try { localStorage.setItem(CONTA, JSON.stringify(conta)); } catch (e) { naoSalvou(); }
      registra(conta); pintaConta(); fecharPainel();
    }
    openDialog('Entrar no Quinteto', [
      h('p', { class: 'lede', text: 'É opcional e sem senha: só um apelido para você fazer parte da contagem de jogadores. Dá para jogar normalmente sem entrar.' }),
      h('form', { onsubmit: entrar }, [
        h('div', { class: 'campo' }, [h('label', { for: 'apelido', text: 'Seu apelido' }), inp, erro]),
        h('div', { class: 'row' }, [
          h('button', { class: 'btn primary', type: 'submit' }, ['Entrar']),
          h('button', { class: 'btn', type: 'button', onclick: function () { fecharPainel(); } }, ['Agora não'])
        ])
      ])
    ]);
    setTimeout(function () { inp.focus(); }, 50);
  }
  contaBtn.addEventListener('click', abreConta);
  pintaConta();

  // ---------- duas abas na mesma chave ----------
  // O evento storage só chega nas OUTRAS abas. Quando a outra aba grava por cima da partida
  // desta, esta para de gravar e avisa, em vez de perder a campanha em silêncio.
  window.addEventListener('storage', function (e) {
    if (perdeuAVez || e.key !== GAME || e.newValue == null) return;
    if (!state || state.phase === 'home') return;
    var outra = null;
    try { outra = JSON.parse(e.newValue); } catch (err) { return; }
    if (!outra || outra.aba === ABA) return;
    perdeuAVez = true;
    if (!semSalvar) mostraAviso(AVISO_VEZ);
    openDialog('Esta partida foi aberta em outra aba', [
      h('p', { class: 'lede', text: 'Outra aba do Quinteto assumiu a partida salva. Para não gravar uma campanha por cima da outra, esta aba parou de salvar: o que você jogar aqui a partir de agora não entra nos seus números.' }),
      h('div', { class: 'row' }, [
        h('button', { class: 'btn primary', type: 'button', onclick: function () { fecharPainel(); location.reload(); } }, ['Recarregar e seguir na partida nova']),
        h('button', { class: 'btn', type: 'button', onclick: function () { fecharPainel(); } }, ['Ficar aqui sem salvar'])
      ])
    ]);
  });

  // ---------- painel (apoio e confirmações) ----------
  var lastFocus = null, modalOpenedAt = 0, aoFechar = null;
  // TODO painel para a partida ao abrir e a retoma ao fechar, por qualquer caminho (botão, ×,
  // Esc, clique no fundo). Esta é a regra, não a escolha de cada chamador: enquanto era escolha,
  // quem esquecia deixava a revelação correr atrás do painel e contar a campanha sozinha.
  // opts: { aoFechar: outra coisa para rodar no lugar de resume, largo: painel mais largo }.
  function openDialog(title, kids, opts) {
    opts = opts || {};
    var m = document.getElementById('supportModal');
    // Nunca empilha: abrir um painel por cima do outro perdia o gancho do primeiro em silêncio
    // (o aviso de outra aba podia nascer por cima do "Sair da partida?").
    var jaAberto = !m.hidden;
    fecharPainel();
    clearTimers();
    if (!jaAberto) lastFocus = document.activeElement;
    m.replaceChildren(h('div', { class: opts.largo ? 'dialog wide' : 'dialog', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'supTitle', tabindex: '-1' },
      [h('header', null, [h('h2', { id: 'supTitle', text: title }),
        h('button', { class: 'x', type: 'button', 'aria-label': 'Fechar', onclick: function () { fecharPainel(); }, text: '×' })])].concat(kids)));
    aoFechar = opts.aoFechar || resume;
    m.hidden = false;
    modalOpenedAt = Date.now();
    m.querySelector('.x').focus();
  }
  // Uma função só, um comportamento só: fechar painel SEMPRE retoma a partida. Antes havia
  // duas funções parecidas e escolher a errada não dava erro nenhum — só deixava o jogo
  // congelado. Tinha ainda um parâmetro para "fechar sem retomar" que não mudava nada em
  // lugar nenhum, porque quem fecha para sair chama voltaPraHome() ou location.reload() logo
  // depois, e os dois desligam tudo. Quem acrescentar um caminho de saída novo precisa
  // garantir o mesmo: desligar os timers depois de fechar.
  function fecharPainel() {
    var m = document.getElementById('supportModal');
    if (m.hidden) return;
    m.hidden = true; m.replaceChildren();
    var volta = aoFechar;
    aoFechar = null; // limpa antes de chamar: o gancho pode abrir outro painel
    if (lastFocus && lastFocus.isConnected && lastFocus.focus) lastFocus.focus();
    if (volta) volta();
  }
  function openSupport() {
    var link = safeLink(SUPPORT.link), kids = [
      h('p', { class: 'lede', text: 'O Quinteto é um projeto independente, feito por um fã de basquete. Se o jogo te divertiu, qualquer valor ajuda a manter o site no ar e a criar novos modos.' })
    ];
    if (SUPPORT.pix) kids.push(h('div', { class: 'pix' }, [
      h('span', { class: 'k', text: 'Chave PIX' }), h('code', { id: 'pixKey', text: SUPPORT.pix }),
      h('div', { class: 'row' }, [h('button', { class: 'btn primary', type: 'button', onclick: copyPix }, ['Copiar chave PIX'])]),
      h('div', { class: 'toast', id: 'pixToast', role: 'status' })]));
    if (link) kids.push(h('div', { class: 'row' }, [h('a', { class: 'btn' + (SUPPORT.pix ? '' : ' primary'), href: link, target: '_blank', rel: 'noopener noreferrer' },
      ['Apoiar pelo ' + (SUPPORT.linkLabel || 'link de doação')])]));
    openDialog('Apoie o Quinteto', kids);
  }
  function copyPix() { copiar(SUPPORT.pix, 'pixKey', 'pixToast', 'Chave PIX copiada. Obrigado!'); }
  if (hasSupport()) {
    document.getElementById('supportBtn').addEventListener('click', openSupport);
    document.getElementById('supportLink').addEventListener('click', openSupport);
  } else { // sem chave nem link, a página não anuncia uma doação que não existe
    document.getElementById('supportBtn').hidden = true;
    document.getElementById('supportLink').closest('span').hidden = true;
  }
  document.getElementById('supportModal').addEventListener('click', function (e) {
    if (e.target === e.currentTarget && Date.now() - modalOpenedAt > 300) fecharPainel();
  });
  document.addEventListener('keydown', function (e) {
    var m = document.getElementById('supportModal');
    if (m.hidden) return;
    if (e.key === 'Escape') { e.preventDefault(); fecharPainel(); return; }
    if (e.key !== 'Tab') return;
    var f = m.querySelectorAll('button, a[href], [tabindex]:not([tabindex="-1"])');
    if (!f.length) return;
    var first = f[0], last = f[f.length - 1], active = document.activeElement;
    // Foco fora do painel (um clique no texto o solta) volta para dentro em vez de vazar para a página.
    if (!m.contains(active)) { e.preventDefault(); (e.shiftKey ? last : first).focus(); return; }
    if (e.shiftKey && active === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && active === last) { e.preventDefault(); first.focus(); }
  });

  // ---------- estado restaurado (republicação da página ou recarregar) ----------
  // Nada entra sem conferência: fase conhecida, índices dentro dos limites e dados compatíveis.
  function validState(st) {
    if (!st || typeof st !== 'object' || st.v !== 3) return null;
    if (['home', 'draft', 'bracket', 'playoffs'].indexOf(st.phase) < 0) return null;
    // Campos consumidos sem conferência travavam a aba (um rolls.length enorme prendia a
    // thread num laço) ou esvaziavam a tela (um day que não é texto quebra key.split).
    if (!Array.isArray(st.rolls) || st.rolls.length > 400) return null;
    if (typeof st.day !== 'string' || st.day.length > 12) return null;
    if (st.mode != null && st.mode !== 'daily' && st.mode !== 'free' && st.mode !== 'week') return null;
    if (!regraValida(st.rule)) return null;
    if (st.wk != null && (typeof st.wk !== 'string' || st.wk.length > 12)) return null;
    if (st.mode === 'week' && (!st.wk || !st.rule)) return null;
    if (st.vs != null && (!plainObject(st.vs) || typeof st.vs.W !== 'number' || typeof st.vs.L !== 'number')) return null;
    if (st.ganho != null && (!plainObject(st.ganho) || !Array.isArray(st.ganho.novas))) st.ganho = null;
    // alm decide o que a tela mostra e quanto vale o entrosamento. Um valor de outro tipo
    // ("" ou 0) atravessava tudo e virava modo clássico em silêncio no meio de uma campanha
    // do almanaque, com as notas aparecendo onde o jogador tinha escolhido sem ver nada.
    if (st.alm != null && typeof st.alm !== 'boolean') return null;
    if (typeof st.rerolls !== 'number' || !isFinite(st.rerolls) || st.rerolls < 0 || st.rerolls > 99) return null;
    if (typeof st.seed !== 'number' || !isFinite(st.seed)) return null;
    var okTeam = function (i) { return typeof i === 'number' && i >= 0 && i < D.t.length; };
    if (!Array.isArray(st.lineup) || st.lineup.length !== 7) return null;
    for (var i = 0; i < 7; i++) {
      var e = st.lineup[i];
      if (e == null) continue;
      if (!e || !okTeam(e.ti) || typeof e.k !== 'number' || e.k < 0 || e.k >= D.t[e.ti].r.length) return null;
    }
    if (st.team != null && !okTeam(st.team)) return null;
    if (st.sel != null && (st.team == null || st.sel < 0 || st.sel >= D.t[st.team].r.length)) return null;
    // Adversário tem de vir completo: faltando um campo, a tela do chaveamento quebra no
    // meio e o jogador fica numa página em branco sem saída.
    var num = function (v) { return typeof v === 'number' && isFinite(v); };
    if (st.opps && (!Array.isArray(st.opps) || st.opps.length !== 4 || !st.opps.every(function (o) {
      return o && okTeam(o.team) && num(o.power) && num(o.base) && num(o.fit) && Array.isArray(o.fitItems) && Array.isArray(o.missing);
    }))) return null;
    if ((st.phase === 'bracket' || st.phase === 'playoffs') && (!st.opps || st.lineup.indexOf(null) >= 0)) return null;
    if (st.phase === 'playoffs') {
      if (!st.sim || !Array.isArray(st.sim.rounds) || !st.sim.rounds.length || st.sim.rounds.length > 4) return null;
      if (!num(st.sim.W) || !num(st.sim.L) || typeof st.sim.champion !== 'boolean') return null;
      for (var j = 0; j < st.sim.rounds.length; j++) {
        var Rj = st.sim.rounds[j];
        if (!Rj || !Array.isArray(Rj.games) || !Rj.games.length || typeof Rj.won !== 'boolean') return null;
        // Melhor de 7: 7 jogos é o teto. Sem teto, uma série adulterada com milhares de jogos
        // prendia a revelação num laço de setTimeout por horas, sem travar nada que dê erro.
        if (Rj.games.length > 7) return null;
        for (var gi = 0; gi < Rj.games.length; gi++) {
          var g = Rj.games[gi];
          if (!g || !num(g.n) || !num(g.us) || !num(g.them) || typeof g.win !== 'boolean') return null;
          // simulate() grava top como objeto {name, pts}. Exigir array aqui jogava a
          // campanha fora em silêncio a cada F5 no meio dos playoffs.
          if (!g.top || typeof g.top !== 'object' || typeof g.top.name !== 'string' || !num(g.top.pts)) return null;
          if (!Array.isArray(g.events) || !Array.isArray(g.subs)) return null;
        }
      }
      // Coerência do placar com os jogos: `won` e W/L não podem contradizer o que está
      // gravado em cada série. Sem isto, uma campanha adulterada mostrava "16-0, campeão"
      // com derrotas listadas logo abaixo — e entrava nos números como campanha perfeita.
      var somaV = 0, somaD = 0;
      for (var k = 0; k < st.sim.rounds.length; k++) {
        var Rk = st.sim.rounds[k], v = 0, d = 0;
        for (var gk = 0; gk < Rk.games.length; gk++) { if (Rk.games[gk].win) v++; else d++; }
        if (Rk.won !== (v > d)) return null;
        somaV += v; somaD += d;
      }
      if (st.sim.W !== somaV || st.sim.L !== somaD) return null;
      var ultima = st.sim.rounds[st.sim.rounds.length - 1];
      if (st.sim.champion !== (st.sim.rounds.length === 4 && ultima.won)) return null;
      if (!st.rev || typeof st.rev.r !== 'number' || st.rev.r < 0 || st.rev.r >= st.sim.rounds.length) return null;
      if (typeof st.rev.g !== 'number' || st.rev.g < 0 || st.rev.g > st.sim.rounds[st.rev.r].games.length) st.rev.g = 0;
    }
    return st;
  }
  // pagehide cobre F5, fechar a aba e navegar para fora; unload não dispara em iOS.
  window.addEventListener('pagehide', function () {
    try {
      var v = JSON.parse(leChave(VIVO) || 'null');
      if (v && v.aba === ABA) localStorage.removeItem(VIVO);
    } catch (e) { naoSalvou(); }
  });

  function boot(data) {
    // O estado guardado pelo republish (hot) passa pela mesma impressão digital do
    // localStorage: sem isso, uma partida da NBA voltaria dentro do modo olímpico.
    var quente = (data && data.fp === fingerprint()) ? validState(data.state) : null;
    var salva = quente || loadGame();
    // Aba nova não assume a partida de uma aba que está com ela aberta agora: guarda de lado
    // e deixa o jogador decidir na home.
    if (salva && !quente && outraAbaViva()) { deOutraAba = salva; salva = null; }
    state = salva || fresh();
    state.spinning = false; state.flash = -1; state.flashAll = false;
    if (!state.phase) state.phase = 'home';
    E.setMode(state.alm ? 'alm' : 'classic');
    lastKey = ''; render();
    if (state.phase === 'playoffs') runReveal();
    abreDuelo();
  }
  // Link de duelo (?duelo=...): mesma semente, mesma liga, mesmo modo e mesma regra.
  function abreDuelo() {
    var d = leDuelo();
    if (!d) return;
    limpaUrl();
    var vai = function () {
      if (liga !== d.liga) { pref.liga = setLiga(d.liga); savePref(pref); deOutraAba = null; limpaCaches(); }
      if (!regraValida(d.rule)) return;
      comecaPartida('free', { seed: d.seed, rule: d.rule, vs: d.vs, alm: d.alm });
    };
    openDialog('Você foi desafiado!', [
      h('p', { class: 'lede', text: 'Um amigo fez ' + d.vs.W + '-' + d.vs.L + ' no ' + (d.liga === 'oly' ? 'modo Olimpíadas' : 'modo NBA') + (d.alm ? ', almanaque' : '')
        + '. Você recebe os mesmos times sorteados, os mesmos adversários e a mesma sorte nos jogos. Consegue fazer melhor?' }),
      h('div', { class: 'row' }, [
        h('button', { class: 'btn primary', type: 'button', onclick: function () { fecharPainel(); trocaDeTela(vai, 'Começar o duelo?', 'Começar o duelo'); } }, ['Aceitar o duelo']),
        h('button', { class: 'btn', type: 'button', onclick: function () { fecharPainel(); } }, ['Agora não'])
      ])
    ]);
  }
  var hot = window.claude && window.claude.hot;
  if (hot && hot.snapshot) { try { hot.snapshot(function () { return { fp: fingerprint(), state: state }; }); } catch (e) { /* ignore */ } }
  if (hot && hot.ready) hot.ready(boot); else boot((hot && hot.data) || {});
})();

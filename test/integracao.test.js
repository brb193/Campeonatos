// Roda contra o banco do .env, mas em um schema temporário, apagado ao final.
process.env.DB_SCHEMA = `teste_${Date.now()}`;
process.env.TZ = 'UTC';

const test = require('node:test');
const assert = require('node:assert/strict');
const app = require('../src/app');
const { sequelize, Usuario, Modalidade, Sessao, InscricaoCampeonato } = require('../src/models');

const SENHA = 'Senha@123';
let servidor;
let base;
const tokens = {};
const ids = {};

const api = async (metodo, rota, corpo, perfil) => {
  const r = await fetch(`${base}/api/v1${rota}`, {
    method: metodo,
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokens[perfil]}` },
    body: corpo ? JSON.stringify(corpo) : undefined,
  });
  return { status: r.status, corpo: r.status === 204 ? null : await r.json() };
};

const criar = async (rota, corpo, perfil = 'ADMIN') => {
  const r = await api('POST', rota, corpo, perfil);
  assert.equal(r.status, 201, JSON.stringify(r.corpo));
  return r.corpo.id;
};

test.before(async () => {
  await sequelize.createSchema(process.env.DB_SCHEMA);
  await sequelize.sync();
  for (const perfil of Usuario.PERFIS) {
    const email = `${perfil.toLowerCase()}@exemplo.com`;
    const u = await Usuario.create({ nome: perfil, email, senha: SENHA, perfil });
    ids[perfil] = u.id;
  }
  for (const regra of ['FUTSAL', 'VOLEI_AREIA']) {
    ids[regra] = (await Modalidade.create({ nome: regra, regra, qtd_jogadores_campo: 5 })).id;
  }
  servidor = app.listen(0);
  base = `http://127.0.0.1:${servidor.address().port}`;
  for (const perfil of Usuario.PERFIS) {
    const r = await fetch(`${base}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: `${perfil.toLowerCase()}@exemplo.com`, senha: SENHA }),
    });
    tokens[perfil] = (await r.json()).token;
    assert.ok(tokens[perfil], `login ${perfil}`);
  }
});

test.after(async () => {
  if (servidor) {
    servidor.closeAllConnections();
    servidor.close();
  }
  await sequelize.query(`DROP SCHEMA IF EXISTS "${process.env.DB_SCHEMA}" CASCADE`);
  await sequelize.close();
});

test('partidas: inscrição, resultado, pontos e trava', async () => {
  const camp = await criar('/campeonatos', {
    nome: 'Copa', modalidade_id: ids.FUTSAL, data_inicio: '2027-01-01', data_fim: '2027-02-01', status: 'ABERTO',
  });
  const a = await criar('/equipes', { nome: 'A', cidade: 'X' }, 'CAPITAO');
  const b = await criar('/equipes', { nome: 'B', cidade: 'X' }, 'CAPITAO');
  const jogador = await criar('/jogadores', { nome: 'J', numero_camisa: 10, posicao: 'Ala', equipe_id: a }, 'CAPITAO');
  const dados = {
    data_hora: '2027-01-09T15:30', local: 'Quadra', campeonato_id: camp,
    equipe_mandante_id: a, equipe_visitante_id: b, arbitro_id: ids.ARBITRO, status: 'AGENDADA',
  };

  const semInscricao = await api('POST', '/partidas', dados, 'ADMIN');
  assert.equal(semInscricao.status, 400);
  assert.match(semInscricao.corpo.erro, /inscrição aprovada/);

  const ia = await criar('/inscricoes', { campeonato_id: camp, equipe_id: a }, 'CAPITAO');
  const ib = await criar('/inscricoes', { campeonato_id: camp, equipe_id: b }, 'CAPITAO');
  assert.equal((await api('POST', '/partidas', dados, 'ADMIN')).status, 400, 'pendente não basta');
  const repetida = await api('POST', '/inscricoes', { campeonato_id: camp, equipe_id: a }, 'CAPITAO');
  assert.equal(repetida.status, 400);
  for (const i of [ia, ib]) {
    assert.equal((await api('PUT', `/inscricoes/${i}`, { status: 'APROVADA' }, 'ADMIN')).status, 200);
  }

  const p = await criar('/partidas', dados);
  const lida = await api('GET', `/partidas/${p}`, null, 'ADMIN');
  assert.equal(lida.corpo.data_hora, '2027-01-09T18:30:00.000Z');

  assert.equal((await api('DELETE', `/inscricoes/${ia}`, null, 'CAPITAO')).status, 400, 'inscrição com partida');

  await criar('/sumulas', { partida_id: p, jogador_id: jogador, gols_pontos: 2 }, 'ARBITRO');
  const fim = { placar_mandante: 2, placar_visitante: 1, status: 'FINALIZADA' };
  assert.equal((await api('PUT', `/partidas/${p}`, fim, 'ARBITRO')).status, 200);
  assert.equal((await InscricaoCampeonato.findByPk(ia)).pontos, 3);
  assert.equal((await InscricaoCampeonato.findByPk(ib)).pontos, 0);

  assert.equal((await api('PUT', `/partidas/${p}`, { placar_mandante: 9 }, 'ARBITRO')).status, 403);
  assert.equal((await api('POST', '/sumulas', { partida_id: p, jogador_id: jogador }, 'ARBITRO')).status, 403);
  assert.equal((await api('PUT', `/partidas/${p}`, { status: 'AGENDADA' }, 'ADMIN')).status, 200);
  assert.equal((await InscricaoCampeonato.findByPk(ia)).pontos, 0, 'reabrir desfaz os pontos');
});

test('vôlei de areia não finaliza com placar inválido', async () => {
  const camp = await criar('/campeonatos', {
    nome: 'Areia', modalidade_id: ids.VOLEI_AREIA, data_inicio: '2027-01-01', data_fim: '2027-02-01', status: 'ABERTO',
  });
  const eq = [];
  for (const nome of ['C', 'D']) {
    const e = await criar('/equipes', { nome, cidade: 'X' }, 'CAPITAO');
    const i = await criar('/inscricoes', { campeonato_id: camp, equipe_id: e });
    await api('PUT', `/inscricoes/${i}`, { status: 'APROVADA' }, 'ADMIN');
    eq.push(e);
  }
  const p = await criar('/partidas', {
    data_hora: '2027-01-09T10:00', local: 'Areia', campeonato_id: camp,
    equipe_mandante_id: eq[0], equipe_visitante_id: eq[1], status: 'AGENDADA',
  });
  const r = await api('PUT', `/partidas/${p}`, { placar_mandante: 1, placar_visitante: 1, status: 'FINALIZADA' }, 'ADMIN');
  assert.equal(r.status, 400);
  assert.match(r.corpo.erro, /sets/);
});

test('web: CSRF, sessão no banco, telas e saída', async () => {
  const cookieDe = (r) => r.headers.getSetCookie()[0]?.split(';')[0];
  const tokenDe = (html) => html.match(/name="_csrf" value="(\w+)"/)[1];
  const enviar = (rota, cookie, campos) =>
    fetch(base + rota, { method: 'POST', redirect: 'manual', headers: { cookie }, body: new URLSearchParams(campos) });

  const pagina = await fetch(`${base}/login`);
  assert.ok(pagina.headers.get('content-security-policy'));
  const antes = cookieDe(pagina);
  const csrf = tokenDe(await pagina.text());
  const login = { email: 'admin@exemplo.com', senha: SENHA };

  assert.equal((await enviar('/login', antes, login)).status, 403, 'sem token');
  const ok = await enviar('/login', antes, { ...login, _csrf: csrf });
  assert.equal(ok.status, 302);
  const cookie = cookieDe(ok);
  assert.notEqual(cookie, antes, 'sessão renovada no login');
  assert.ok((await Sessao.count()) >= 1);

  for (const rota of ['/', '/usuarios', '/modalidades', '/modalidades/novo', '/campeonatos', '/campeonatos/novo', '/equipes',
    '/equipes/novo', '/jogadores', '/inscricoes', '/partidas', '/partidas/novo', '/partidas/1/editar', '/sumulas', '/sumulas/novo?partida_id=1', '/equipes/1/jogadores']) {
    assert.equal((await fetch(base + rota, { headers: { cookie } })).status, 200, rota);
  }
  const partidas = await (await fetch(`${base}/partidas`, { headers: { cookie } })).text();
  assert.match(partidas, /09\/01\/2027,? 15:30/, 'horário de Brasília com servidor em UTC');

  const novo = await (await fetch(`${base}/modalidades/novo`, { headers: { cookie } })).text();
  const campos = { nome: 'Futsal Sub-17', regra: 'FUTSAL', qtd_jogadores_campo: '5' };
  assert.equal((await enviar('/modalidades', cookie, campos)).status, 403);
  assert.equal((await enviar('/modalidades', cookie, { ...campos, _csrf: tokenDe(novo) })).status, 302);
  assert.equal(await Modalidade.count({ where: { nome: 'Futsal Sub-17' } }), 1);

  const modalidade = await Modalidade.findOne({ where: { nome: 'Futsal Sub-17' } });
  await Modalidade.findOrCreate({ where: { nome: 'Repetida' }, defaults: { nome: 'Repetida', regra: 'FUTSAL', qtd_jogadores_campo: 5 } });
  const falhou = await enviar(`/modalidades/${modalidade.id}`, cookie, {
    ...campos, nome: 'Repetida', descricao: 'texto digitado', _csrf: tokenDe(novo),
  });
  assert.equal(falhou.status, 400);
  assert.match(await falhou.text(), /texto digitado/, 'edição com erro mantém o que foi digitado');

  assert.equal((await enviar('/logout', cookie, { _csrf: tokenDe(novo) })).status, 302);
  assert.equal((await fetch(`${base}/`, { headers: { cookie }, redirect: 'manual' })).status, 302);
});

test('web: menu por perfil e acesso restrito com página própria', async () => {
  const pagina = await fetch(`${base}/login`);
  const cookieInicial = pagina.headers.getSetCookie()[0].split(';')[0];
  const _csrf = (await pagina.text()).match(/name="_csrf" value="(\w+)"/)[1];
  const login = await fetch(`${base}/login`, {
    method: 'POST', redirect: 'manual', headers: { cookie: cookieInicial },
    body: new URLSearchParams({ email: 'capitao@exemplo.com', senha: SENHA, _csrf }),
  });
  const headers = { cookie: login.headers.getSetCookie()[0].split(';')[0] };
  const inicio = await (await fetch(`${base}/`, { headers })).text();
  assert.match(inicio, /Meu elenco/);
  assert.doesNotMatch(inicio, /href="\/usuarios"/);
  const restrita = await fetch(`${base}/usuarios`, { headers });
  assert.equal(restrita.status, 403);
  assert.match(await restrita.text(), /Acesso restrito/);
  for (const rota of ['/equipes', '/jogadores', '/inscricoes', '/partidas', '/campeonatos', '/sumulas']) {
    assert.equal((await fetch(base + rota, { headers })).status, 200, rota);
  }
});

test('API: rota inexistente e documentação', async () => {
  assert.equal((await fetch(`${base}/api/v1/nada`, { method: 'POST' })).status, 404);
  assert.equal((await fetch(`${base}/api-docs/`)).status, 200);
});

test('login bloqueia após 10 falhas', async () => {
  const tentar = () =>
    fetch(`${base}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'x@exemplo.com', senha: 'errada' }),
    });
  let ultima;
  for (let i = 0; i < 11; i += 1) ultima = await tentar();
  assert.equal(ultima.status, 429);
});

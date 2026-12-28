const test = require('node:test');
const assert = require('node:assert/strict');
const { iniciais, corDoEscudo, rotuloDe, tomDe, ROTULOS } = require('../src/utils/visual');
const menu = require('../src/config/menu');
const { PERFIS } = require('../src/models').Usuario;
const { Campeonato, Partida, InscricaoCampeonato } = require('../src/models');

test('escudo automático: iniciais e cor estável', () => {
  assert.equal(iniciais('Unidos da Vila'), 'UV');
  assert.equal(iniciais('Ébano'), 'ÉB');
  assert.equal(iniciais('  '), '?');
  assert.equal(iniciais(undefined), '?');
  assert.equal(corDoEscudo('Norte FC'), corDoEscudo('Norte FC'));
});

test('todo status e perfil tem rótulo, e todo perfil tem menu', () => {
  for (const v of [...Campeonato.STATUS, ...Partida.STATUS, ...InscricaoCampeonato.STATUS, ...PERFIS]) {
    assert.ok(ROTULOS[v], v);
  }
  for (const p of PERFIS) assert.equal(menu[p][0].href, '/');
  assert.equal(rotuloDe('EM_ANDAMENTO'), 'Em andamento');
  assert.equal(tomDe('RECUSADA'), 'etiqueta-erro');
});

const test = require('node:test');
const assert = require('node:assert/strict');
const { calcularPontos, erroNoResultado } = require('../src/regras/modalidades');

const partida = (m, v, pm, pv) => ({
  equipe_mandante_id: m,
  equipe_visitante_id: v,
  placar_mandante: pm,
  placar_visitante: pv,
});

test('futsal: 3 por vitória, 1 por empate, 0 por derrota', () => {
  const jogos = [partida(1, 2, 4, 2), partida(3, 1, 1, 1), partida(2, 3, 0, 1)];
  assert.equal(calcularPontos('FUTSAL', 1, jogos), 4);
  assert.equal(calcularPontos('FUTSAL', 2, jogos), 0);
  assert.equal(calcularPontos('FUTSAL', 3, jogos), 4);
  assert.equal(erroNoResultado('FUTSAL', 1, 1), null);
});

test('vôlei de areia: 2 por vitória, 1 por derrota', () => {
  const jogos = [partida(1, 2, 2, 1), partida(2, 1, 2, 0)];
  assert.equal(calcularPontos('VOLEI_AREIA', 1, jogos), 3);
  assert.equal(calcularPontos('VOLEI_AREIA', 2, jogos), 3);
});

test('vôlei de areia: só aceita 2 x 0 ou 2 x 1 em sets', () => {
  assert.equal(erroNoResultado('VOLEI_AREIA', 2, 0), null);
  assert.equal(erroNoResultado('VOLEI_AREIA', 1, 2), null);
  for (const [m, v] of [[0, 0], [1, 0], [1, 1], [2, 2], [3, 1]]) {
    assert.match(erroNoResultado('VOLEI_AREIA', m, v), /sets/);
  }
});

test('basquete 3x3: conta vitórias e não aceita empate', () => {
  const jogos = [partida(1, 2, 21, 15), partida(2, 1, 18, 12), partida(1, 3, 17, 16)];
  assert.equal(calcularPontos('BASQUETE_3X3', 1, jogos), 2);
  assert.equal(erroNoResultado('BASQUETE_3X3', 21, 19), null);
  assert.match(erroNoResultado('BASQUETE_3X3', 15, 15), /empatada/);
});

test('ignora partidas de outras equipes e recusa regra desconhecida', () => {
  assert.equal(calcularPontos('FUTSAL', 9, [partida(1, 2, 1, 0)]), 0);
  assert.throws(() => erroNoResultado('FUTEBOL', 1, 0), /desconhecida/);
});

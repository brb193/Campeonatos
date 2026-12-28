const test = require('node:test');
const assert = require('node:assert/strict');
const { formatarDataHora, lerDataHora, paraInputDataHora } = require('../src/utils/datas');

test('horário sem fuso é lido como Brasília', () => {
  assert.equal(lerDataHora('2027-01-09T15:30').toISOString(), '2027-01-09T18:30:00.000Z');
  assert.equal(lerDataHora('2027-01-09T18:30:00Z').toISOString(), '2027-01-09T18:30:00.000Z');
});

test('ida e volta do formulário mantém o horário', () => {
  assert.equal(paraInputDataHora(lerDataHora('2027-01-09T23:45')), '2027-01-09T23:45');
  assert.equal(paraInputDataHora('2027-01-09T15:30'), '2027-01-09T15:30');
  assert.equal(paraInputDataHora(null), '');
});

test('exibe em português e recusa data inválida', () => {
  assert.match(formatarDataHora(lerDataHora('2027-01-09T15:30')), /09\/01\/2027.*15:30/);
  assert.throws(() => lerDataHora('amanhã'), /inválidas/);
});

// Regras de cada modalidade. São funções puras (sem banco), cobertas por test/regras.test.js.
// No vôlei de areia, o placar da partida é o número de sets vencidos.
const REGRAS = {
  FUTSAL: {
    rotulo: 'Futsal',
    jogadores: 5,
    permiteEmpate: true,
    pontos: { vitoria: 3, empate: 1, derrota: 0 },
  },
  VOLEI_AREIA: {
    rotulo: 'Vôlei de areia',
    jogadores: 2,
    permiteEmpate: false,
    setsParaVencer: 2,
    pontos: { vitoria: 2, empate: 0, derrota: 1 },
  },
  BASQUETE_3X3: {
    rotulo: 'Basquete 3x3',
    jogadores: 3,
    permiteEmpate: false,
    pontos: { vitoria: 1, empate: 0, derrota: 0 },
  },
};

const CODIGOS = Object.keys(REGRAS);
const ROTULOS = Object.fromEntries(CODIGOS.map((c) => [c, REGRAS[c].rotulo]));

const regraDe = (codigo) => {
  const regra = REGRAS[codigo];
  if (!regra) throw new Error(`Regra de modalidade desconhecida: ${codigo}`);
  return regra;
};

// Retorna a mensagem de erro, ou null se o placar pode encerrar uma partida.
const erroNoResultado = (codigo, mandante, visitante) => {
  const regra = regraDe(codigo);
  const m = Number(mandante);
  const v = Number(visitante);
  if (regra.setsParaVencer) {
    const alvo = regra.setsParaVencer;
    if (Math.max(m, v) !== alvo || Math.min(m, v) >= alvo) {
      return `No ${regra.rotulo.toLowerCase()}, o placar final em sets deve ser 2 x 0 ou 2 x 1.`;
    }
  }
  if (!regra.permiteEmpate && m === v) {
    return `Uma partida de ${regra.rotulo.toLowerCase()} não pode terminar empatada.`;
  }
  return null;
};

const pontosDaPartida = (codigo, pro, contra) => {
  const { pontos } = regraDe(codigo);
  if (pro > contra) return pontos.vitoria;
  if (pro === contra) return pontos.empate;
  return pontos.derrota;
};

const calcularPontos = (codigo, equipeId, partidas) => {
  const id = String(equipeId);
  return partidas.reduce((total, p) => {
    if (String(p.equipe_mandante_id) === id) {
      return total + pontosDaPartida(codigo, p.placar_mandante, p.placar_visitante);
    }
    if (String(p.equipe_visitante_id) === id) {
      return total + pontosDaPartida(codigo, p.placar_visitante, p.placar_mandante);
    }
    return total;
  }, 0);
};

module.exports = { REGRAS, CODIGOS, ROTULOS, erroNoResultado, pontosDaPartida, calcularPontos };

// Funções usadas pelas views para etiquetas e escudos.
const ROTULOS = {
  ABERTO: 'Inscrições abertas',
  EM_ANDAMENTO: 'Em andamento',
  FINALIZADO: 'Finalizado',
  AGENDADA: 'Agendada',
  FINALIZADA: 'Finalizada',
  PENDENTE: 'Pendente',
  APROVADA: 'Aprovada',
  RECUSADA: 'Recusada',
  ADMIN: 'Administrador',
  CAPITAO: 'Capitão',
  ARBITRO: 'Árbitro',
};

const TONS = {
  ABERTO: 'atencao',
  EM_ANDAMENTO: 'ok',
  PENDENTE: 'atencao',
  APROVADA: 'ok',
  RECUSADA: 'erro',
};

// Todas têm contraste suficiente com as iniciais em branco.
const CORES = ['#b3202e', '#5a2a91', '#0b6b47', '#14213d', '#a34700', '#0a6c86', '#8a1a5c', '#3d5a12'];
const LIGACOES = ['da', 'de', 'do', 'das', 'dos', 'e'];

const rotuloDe = (valor) => ROTULOS[valor] ?? valor;
const tomDe = (valor) => (TONS[valor] ? `etiqueta-${TONS[valor]}` : '');

const iniciais = (nome) => {
  const palavras = String(nome ?? '').trim().split(/\s+/).filter((p) => p && !LIGACOES.includes(p.toLowerCase()));
  if (!palavras.length) return '?';
  const letras = palavras.length > 1 ? palavras.slice(0, 2).map((p) => [...p][0]) : [...palavras[0]].slice(0, 2);
  return letras.join('').toUpperCase();
};

// A mesma equipe recebe sempre a mesma cor.
const corDoEscudo = (nome) => {
  let soma = 0;
  for (const letra of String(nome ?? '')) soma = (soma * 31 + letra.codePointAt(0)) % 100003;
  return CORES[soma % CORES.length];
};

module.exports = { ROTULOS, rotuloDe, tomDe, iniciais, corDoEscudo };

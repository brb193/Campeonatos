const { HttpError } = require('./erros');

// O sistema trabalha no horário de Brasília, seja qual for o fuso do servidor.
const FUSO = 'America/Sao_Paulo';
const DESLOCAMENTO = '-03:00';
const SEM_FUSO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?$/;

const formatarDataHora = (d) =>
  d ? new Date(d).toLocaleString('pt-BR', { timeZone: FUSO, dateStyle: 'short', timeStyle: 'short' }) : '-';

// Converte o texto recebido em Date. Sem fuso informado, assume Brasília.
const lerDataHora = (texto) => {
  const valor = new Date(SEM_FUSO.test(texto) ? `${texto}${DESLOCAMENTO}` : texto);
  if (Number.isNaN(valor.getTime())) throw new HttpError(400, 'Data e hora inválidas.');
  return valor;
};

// Formato exigido pelo <input type="datetime-local">.
const paraInputDataHora = (valor) => {
  if (!valor) return '';
  if (SEM_FUSO.test(valor)) return String(valor).slice(0, 16);
  const d = new Date(valor);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleString('sv-SE', { timeZone: FUSO }).slice(0, 16).replace(' ', 'T');
};

module.exports = { formatarDataHora, lerDataHora, paraInputDataHora };

// Confirmação própria para formulários com o atributo data-confirmar.
const dialogo = document.getElementById('confirmacao');
let formularioPendente = null;

document.addEventListener('submit', (evento) => {
  const pergunta = evento.target.dataset.confirmar;
  if (!pergunta) return;
  evento.preventDefault();
  formularioPendente = evento.target;
  dialogo.querySelector('p').textContent = pergunta;
  dialogo.returnValue = '';
  dialogo.showModal();
});

dialogo.addEventListener('close', () => {
  if (dialogo.returnValue === 'sim') formularioPendente.submit();
});

// Se a imagem do escudo falhar, volta para o escudo com as iniciais.
document.querySelectorAll('.escudo img').forEach((img) => {
  if (img.complete && !img.naturalWidth) img.remove();
  else img.addEventListener('error', () => img.remove());
});

// No celular, o menu rola para o lado: deixa a página atual visível.
const menu = document.querySelector('.menu');
const atual = menu?.querySelector('[aria-current]');
if (atual) menu.scrollLeft = atual.offsetLeft - menu.offsetLeft - 16;

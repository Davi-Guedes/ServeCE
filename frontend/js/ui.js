// Mensagens de operação; nenhuma informação da conta acompanha a navegação.
const successMessages = {
  login: 'Login realizado.',
  register: 'Conta criada.',
  logout: 'Você saiu da sua conta.',
};

function queueSuccess(action) {
  try { sessionStorage.setItem('servece_aviso', action); } catch { /* Armazenamento opcional. */ }
}

function feedback(text, kind = 'info', region = document.getElementById('pageFeedback')) {
  if (!region) return;
  const labels = { success: 'Sucesso', error: 'Erro', warning: 'Atenção', info: 'Informação' };
  region.replaceChildren();
  region.classList.toggle('hidden', !text);
  if (!text) return;
  region.classList.add('feedback');
  region.dataset.kind = kind;
  region.setAttribute('role', kind === 'error' ? 'alert' : 'status');
  const label = document.createElement('strong');
  label.textContent = labels[kind] + ': ';
  region.append(label, document.createTextNode(text));
  if (region.id === 'pageFeedback') {
    const dismiss = document.createElement('button');
    dismiss.type = 'button';
    dismiss.textContent = 'Fechar aviso';
    dismiss.onclick = () => feedback('');
    region.append(dismiss);
  }
}

function confirmAction({ title, description, accept }) {
  const dialog = document.createElement('dialog');
  dialog.className = 'ui-dialog confirmation';
  dialog.setAttribute('aria-labelledby', 'confirmTitle');
  dialog.setAttribute('aria-describedby', 'confirmDescription');
  dialog.innerHTML = '<form method="dialog"><h2 id="confirmTitle"></h2><p id="confirmDescription"></p><div class="confirm-actions"><button value="cancel" autofocus>Cancelar</button><button value="accept"></button></div></form>';
  dialog.querySelector('h2').textContent = title;
  dialog.querySelector('p').textContent = description;
  dialog.querySelector('[value="accept"]').textContent = accept;
  document.body.append(dialog);
  return new Promise((resolve) => {
    dialog.addEventListener('close', () => {
      const accepted = dialog.returnValue === 'accept';
      dialog.remove();
      resolve(accepted);
    }, { once: true });
    dialog.showModal();
  });
}

document.addEventListener('DOMContentLoaded', () => {
  try {
    const key = sessionStorage.getItem('servece_aviso');
    sessionStorage.removeItem('servece_aviso');
    if (Object.hasOwn(successMessages, key)) feedback(successMessages[key], 'success');
  } catch { /* As mensagens locais funcionam sem armazenamento. */ }
});

// Mantém Tab e Shift+Tab no diálogo, inclusive ao alcançar o último controle.
document.addEventListener('keydown', (event) => {
  if (event.key !== 'Tab') return;
  const dialog = document.querySelector('dialog:modal');
  if (!dialog) return;
  const controls = [...dialog.querySelectorAll('button:not(:disabled), a[href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled)')]
    .filter((el) => !el.closest('[inert]') && el.getClientRects().length > 0);
  const first = controls[0];
  const last = controls.at(-1);
  if (!first || (event.shiftKey ? document.activeElement === first : document.activeElement === last)) {
    event.preventDefault();
    (event.shiftKey ? last : first)?.focus();
  }
});

document.addEventListener('DOMContentLoaded', () => {
  const form = document.querySelector('.auth-form');
  const register = form.id === 'registerForm';
  const provider = document.getElementById('isPrestador');
  if (provider) provider.checked = new URLSearchParams(location.search).get('tipo') === 'prestador';

  document.querySelectorAll('.toggle-password-btn').forEach((button) => {
    button.addEventListener('click', () => {
      const input = document.getElementById(button.dataset.target);
      const reveal = input.type === 'password';
      input.type = reveal ? 'text' : 'password';
      button.textContent = reveal ? 'Ocultar' : 'Mostrar';
      button.setAttribute('aria-label', button.textContent + ' senha');
    });
  });

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const submit = form.querySelector('[type="submit"]');
    if (submit.disabled) return;
    submit.disabled = true;
    const message = document.getElementById('authAlert');
    message.classList.add('hidden');
    const body = { email: form.elements.email.value.trim(), senha: form.elements.senha.value };
    if (register) body.nome = form.elements.nome.value.trim();
    try {
      const { user } = await api(register ? '/auth/register' : '/auth/login', { method: 'POST', body });
      if (!user?.id) throw new Error('O servidor não confirmou a autenticação.');
      const redirect = new URLSearchParams(location.search).get('redirect');
      const safeRedirect = redirect && redirect.startsWith('/') && !redirect.startsWith('//')
        ? redirect
        : 'servicos.html';
      location.assign(provider?.checked ? 'painel.html#tab-meus-servicos' : safeRedirect);
    } catch (error) {
      message.textContent = error.message;
      message.className = 'auth-alert error';
      submit.disabled = false;
    }
  });
});

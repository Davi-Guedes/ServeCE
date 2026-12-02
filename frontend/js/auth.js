// Reconstrói o retorno apenas com os parâmetros que cada página usa.
function authReturnUrl(raw) {
  if (!raw) return null;
  let url;
  try {
    url = new URL(raw, location.href);
  } catch {
    return null;
  }
  if (url.protocol !== location.protocol || url.origin !== location.origin || url.username || url.password) return null;

  const destination = (file) => new URL(file, location.href).pathname;
  const target = new URL(url.href);
  target.search = '';
  target.hash = '';
  if (url.pathname === destination('servicos.html')) {
    for (const key of ['busca', 'categoria', 'page']) {
      if (url.searchParams.has(key)) target.searchParams.set(key, url.searchParams.get(key));
    }
  } else if (url.pathname === destination('perfil.html')) {
    const id = url.searchParams.get('id');
    if (!/^[1-9]\d*$/.test(id || '')) return null;
    target.searchParams.set('id', id);
  } else if (url.pathname === destination('painel.html')) {
    const tabs = ['#tab-contratacoes', '#tab-pedidos', '#tab-meus-servicos', '#tab-conta'];
    if (tabs.includes(url.hash)) target.hash = url.hash;
  } else {
    return null;
  }
  return target.href;
}

document.addEventListener('DOMContentLoaded', () => {
  const form = document.querySelector('.auth-form');
  const register = form.id === 'registerForm';
  const { email, senha, nome, confirmacao } = form.elements;
  const provider = document.getElementById('isPrestador');
  const terms = document.getElementById('acceptTerms');
  const message = document.getElementById('authAlert');
  const submit = form.querySelector('[type="submit"]');
  const switchLink = document.querySelector('.auth-switch-text a');
  const params = new URLSearchParams(location.search);
  const returnUrl = authReturnUrl(params.get('redirect'));
  const providerIntent = () => provider ? provider.checked : params.get('tipo') === 'prestador';
  if (provider) provider.checked = params.get('tipo') === 'prestador';

  function updateSwitchLink() {
    const link = new URL(register ? 'login.html' : 'cadastro.html', location.href);
    if (returnUrl) link.searchParams.set('redirect', returnUrl);
    if (providerIntent()) link.searchParams.set('tipo', 'prestador');
    switchLink.href = link.href;
  }
  updateSwitchLink();
  provider?.addEventListener('change', updateSwitchLink);

  function destination(fallback) {
    return returnUrl || (providerIntent() ? 'painel.html#tab-meus-servicos' : fallback);
  }

  const sessionCheck = new AbortController();
  api('/auth/me', { signal: sessionCheck.signal }).then(({ user }) => {
    if (user?.id && !sessionCheck.signal.aborted) location.replace(destination('painel.html'));
  }).catch(() => { /* O formulário continua disponível para entrar. */ });

  for (const button of form.querySelectorAll('.toggle-password-btn')) {
    const input = document.getElementById(button.getAttribute('aria-controls'));
    button.addEventListener('click', () => {
      const reveal = input.type === 'password';
      input.type = reveal ? 'text' : 'password';
      button.textContent = reveal ? 'Ocultar' : 'Mostrar';
      button.setAttribute('aria-label', button.textContent + ' ' + input.labels[0].textContent.toLowerCase());
    });
  }

  function fieldError(field) {
    if (field === terms) return field.checked ? '' : 'Confirme o aceite para criar a conta.';
    if (field === nome && !field.value.trim()) return 'Informe seu nome.';
    if (field === email && (!field.value.trim() || field.validity.typeMismatch)) return 'Informe um e-mail válido.';
    if (field === senha) {
      if (!field.value) return 'Informe sua senha.';
      if (register && field.value.length < 8) return 'Use pelo menos 8 caracteres na senha.';
      if (new TextEncoder().encode(field.value).length > 72) return 'A senha deve ter no máximo 72 bytes em UTF-8.';
    }
    if (field === confirmacao && (!field.value || field.value !== senha.value)) return 'Repita a mesma senha nos dois campos.';
    return '';
  }

  function showFieldError(field, text) {
    const error = document.getElementById(field.id + 'Error');
    error.textContent = text;
    error.hidden = !text;
    if (text) field.setAttribute('aria-invalid', 'true');
    else field.removeAttribute('aria-invalid');
  }

  const fields = [...form.querySelectorAll('input[required]')];
  form.noValidate = true;
  form.addEventListener('input', () => {
    if (submit.disabled) return;
    feedback('', 'info', message);
    for (const field of fields) {
      if (field.hasAttribute('aria-invalid')) showFieldError(field, fieldError(field));
    }
  });

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (submit.disabled) return;
    sessionCheck.abort();
    for (const field of fields) showFieldError(field, fieldError(field));
    const invalid = form.querySelector('[aria-invalid="true"]');
    if (invalid) {
      feedback('Revise os campos indicados.', 'error', message);
      invalid.focus();
      return;
    }

    const body = { email: email.value.trim(), senha: senha.value };
    if (register) body.nome = nome.value.trim();
    const next = destination('servicos.html');
    const label = submit.textContent.trim();
    submit.disabled = true;
    form.setAttribute('aria-busy', 'true');
    submit.textContent = register ? 'Criando conta…' : 'Entrando…';
    feedback(submit.textContent, 'info', message);
    try {
      const { user } = await api(register ? '/auth/register' : '/auth/login', { method: 'POST', body });
      if (!user?.id) throw new Error('O servidor não confirmou a autenticação.');
      queueSuccess(register ? 'register' : 'login');
      location.replace(next);
    } catch (error) {
      let text = error.message;
      if (register && error.status === 409) {
        text = 'Este e-mail já está cadastrado. Entre na sua conta ou use outro e-mail.';
        showFieldError(email, 'E-mail já cadastrado.');
        email.focus();
      }
      if (error.status === 400) {
        const field = fields.find((input) => input.name === error.field);
        if (field) {
          showFieldError(field, text);
          field.focus();
        }
      }
      if (error.status === 429) text = 'Muitas tentativas. Tente novamente mais tarde.';
      feedback(text, 'error', message);
      submit.disabled = false;
      submit.textContent = label;
      form.removeAttribute('aria-busy');
    }
  });
});

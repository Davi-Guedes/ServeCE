// O Live Server usa a porta 5500. O Express também serve o site junto à API.
const apiBase = location.port === '5500' ? location.protocol + '//' + location.hostname + ':3000/api' : '/api';

async function api(path, { method = 'GET', body, signal } = {}) {
  let response;
  try {
    response = await fetch(apiBase + path, {
      method, credentials: 'include', cache: 'no-store', signal,
      ...(body && { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }),
    });
  } catch (error) {
    if (error.name === 'AbortError') throw error;
    throw new Error('Não foi possível conectar ao ServeCE. Tente novamente.');
  }
  if (response.status === 204) return;
  const data = await response.json().catch(() => null);
  if (!response.ok || !data) {
    const detail = response.status < 500 && (data?.details?.[0]?.message || data?.error);
    const error = new Error(detail || 'O servidor não conseguiu concluir a operação. Tente novamente.');
    error.status = response.status;
    error.field = data?.details?.[0]?.field;
    throw error;
  }
  return data;
}

function servicePrice(value) {
  return value == null ? 'A combinar' : Number(value).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function contactLink(phone) {
  const digits = (phone || '').replace(/\D/g, '');
  return digits ? 'https://wa.me/' + (digits.length <= 11 ? '55' : '') + digits : null;
}

async function logout(button) {
  if (button.disabled) return;
  button.disabled = true;
  try {
    await api('/auth/logout', { method: 'POST' });
    queueSuccess('logout');
    location.assign(document.querySelector('.brand-logo').href);
  } catch (error) {
    feedback(error.message, 'error');
    button.disabled = false;
  }
}

function setupMenu() {
  const toggle = document.getElementById('mobileMenuBtn');
  if (!toggle) return;
  const menu = document.getElementById(toggle.getAttribute('aria-controls'));
  const nav = toggle.closest('nav');
  const mobile = matchMedia('(max-width: 900px)');
  function setOpen(open) {
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu');
    menu.classList.toggle('is-open', open);
  }
  toggle.onclick = () => setOpen(toggle.getAttribute('aria-expanded') !== 'true');
  menu.addEventListener('click', (event) => {
    if (event.target.closest('a,button')) setOpen(false);
  });
  document.addEventListener('pointerdown', (event) => {
    if (!nav.contains(event.target)) setOpen(false);
  });
  nav.addEventListener('focusout', (event) => {
    if (event.relatedTarget && !nav.contains(event.relatedTarget)) setOpen(false);
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
      setOpen(false);
      toggle.focus();
    }
  });
  mobile.addEventListener('change', () => setOpen(false));
}

async function updateNavigation() {
  setupMenu();
  const panelLogout = document.getElementById('logoutBtn');
  if (panelLogout) panelLogout.onclick = () => logout(panelLogout);
  const nav = document.getElementById('navActions');
  if (!nav) return;
  const login = nav.querySelector('a[href$="login.html"]');
  try {
    const { user } = await api('/auth/me');
    if (!user) return;
    const link = document.createElement('a');
    link.className = 'btn-nav-register';
    link.href = login.getAttribute('href').replace('login.html', 'painel.html');
    link.textContent = 'Meu painel';
    const exitButton = document.createElement('button');
    exitButton.type = 'button';
    exitButton.className = 'btn-nav-login mobile-only';
    exitButton.textContent = 'Sair';
    exitButton.onclick = () => logout(exitButton);
    nav.replaceChildren(link, exitButton);
    for (const offer of document.querySelectorAll('a[href$="cadastro.html?tipo=prestador"]')) {
      offer.href = link.href + '#tab-meus-servicos';
    }
  } catch {
    // As páginas públicas também podem ser consultadas sem sessão.
  }
}

document.addEventListener('DOMContentLoaded', updateNavigation);
window.addEventListener('pageshow', (event) => {
  if (event.persisted) location.reload();
});

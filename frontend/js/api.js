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
    const error = new Error(data?.details?.[0]?.message || data?.error || 'Resposta inesperada do servidor. Tente novamente.');
    error.status = response.status;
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

async function updateNavigation() {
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
    nav.replaceChildren(link);
  } catch {
    // As páginas públicas também podem ser consultadas sem sessão.
  }
}

document.addEventListener('DOMContentLoaded', updateNavigation);
window.addEventListener('pageshow', (event) => {
  if (event.persisted) location.reload();
});

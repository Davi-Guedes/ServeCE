document.addEventListener('DOMContentLoaded', async () => {
  const byId = (id) => document.getElementById(id);
  const value = (id) => byId(id).value.trim();
  const message = byId('panelMessage');
  const grid = document.querySelector('.dashboard-grid');
  let user;
  let profile;

  function report(error) {
    if (error.status === 401) {
      grid.classList.add('hidden');
      location.replace('login.html');
    } else {
      message.textContent = error.message;
    }
  }

  function action(element, event, operation) {
    element.addEventListener(event, async (e) => {
      e.preventDefault();
      const button = e.submitter || (element.tagName === 'FORM' ? element.querySelector('[type=submit]') : element);
      if (button.disabled) return;
      button.disabled = true;
      message.textContent = '';
      try {
        await operation();
      } catch (error) {
        report(error);
        if (element.closest('#newServiceModal')) byId('serviceMessage').textContent = error.message;
      } finally {
        button.disabled = false;
      }
    });
  }

  action(byId('logoutBtn'), 'click', async () => {
    await api('/auth/logout', { method: 'POST' });
    location.replace('../index.html');
  });

  function renderAccount() {
    byId('sidebarAvatar').textContent = user.nome.split(/\s+/).slice(0, 2).map((n) => n[0]).join('').toUpperCase();
    byId('sidebarUserName').textContent = byId('accNomeInput').value = user.nome;
    byId('sidebarUserEmail').textContent = byId('accEmailInput').value = user.email;
    byId('accPhoneInput').value = user.telefone || '';
    byId('accPhoneInput').required = !!user.telefone;
  }

  function renderProfile() {
    byId('nomePerfilInput').value = profile?.nome_perfil || user.nome;
    byId('descricaoPerfilInput').value = profile?.descricao || '';
    byId('statusPerfilSelect').value = profile?.status || 'ativo';
    byId('statusPerfilSelect').disabled = !profile;
    const active = profile?.status === 'ativo';
    const badge = byId('profileStatusBadge');
    badge.textContent = profile ? (active ? 'Ativo' : 'Inativo') : 'Ainda não criado';
    badge.className = 'status-pill ' + (active ? 'status-ativo' : 'status-pausado');
    const link = byId('navPublicProfileLink');
    link.classList.toggle('hidden', !active);
    if (active) link.href = 'perfil.html?id=' + profile.id;
    byId('openNewServiceModalBtn').disabled = !active;
  }

  async function loadMyServices() {
    const { services } = await api('/services/me');
    const list = byId('myServicesList');
    list.replaceChildren();
    for (const service of services) {
      const row = document.createElement('article');
      row.className = 'item-card';
      row.innerHTML = '<h3></h3><p class="item-sub"></p><strong></strong><div class="btn-group-inline"><button class="btn-action-sm btn-outline"></button><button class="btn-action-sm btn-danger-soft">Remover</button></div>';
      row.querySelector('h3').textContent = service.nome;
      row.querySelector('p').textContent = [service.categoria.nome, service.cidade, service.status].join(' • ');
      row.querySelector('strong').textContent = servicePrice(service.valor_min);
      const [toggle, remove] = row.querySelectorAll('button');
      const active = service.status === 'ativo';
      toggle.textContent = active ? 'Pausar anúncio' : 'Reativar anúncio';
      action(toggle, 'click', async () => {
        await api('/services/' + service.id, { method: 'PATCH', body: { status: active ? 'pausado' : 'ativo' } });
        await loadMyServices();
      });
      action(remove, 'click', async () => {
        if (!confirm('Remover este anúncio?')) return;
        await api('/services/' + service.id, { method: 'DELETE' });
        await loadMyServices();
      });
      list.append(row);
    }
    if (!services.length) list.textContent = 'Nenhum anúncio cadastrado.';
  }

  try {
    ({ user } = await api('/auth/me'));
    try {
      ({ profile } = await api('/profiles/me'));
    } catch (error) {
      if (error.status !== 404) throw error;
    }
    renderAccount();
    renderProfile();
    await loadMyServices();
    grid.classList.remove('hidden');
    message.textContent = '';
  } catch (error) {
    report(error);
    return;
  }

  function showTab(tab) {
    document.querySelectorAll('.sidebar-tab').forEach((button) => button.classList.toggle('active', button.dataset.tab === tab));
    document.querySelectorAll('.tab-panel').forEach((panel) => panel.classList.toggle('hidden', panel.id !== tab));
  }
  document.querySelectorAll('.sidebar-tab').forEach((button) => {
    button.onclick = () => showTab(button.dataset.tab);
  });
  if (location.hash === '#tab-meus-servicos') showTab('tab-meus-servicos');

  action(byId('proProfileForm'), 'submit', async () => {
    const body = { nome_perfil: value('nomePerfilInput'), descricao: value('descricaoPerfilInput') };
    if (profile) body.status = value('statusPerfilSelect');
    ({ profile } = await api(profile ? '/profiles/me' : '/profiles', { method: profile ? 'PATCH' : 'POST', body }));
    renderProfile();
    message.textContent = 'Perfil profissional salvo.';
  });
  action(byId('accountForm'), 'submit', async () => {
    const body = { nome: value('accNomeInput'), email: value('accEmailInput') };
    const phone = value('accPhoneInput');
    if (phone && phone !== user.telefone) body.telefone = phone;
    ({ user } = await api('/users/me', { method: 'PATCH', body }));
    renderAccount();
    message.textContent = 'Dados pessoais atualizados.';
  });

  const modal = byId('newServiceModal');
  action(byId('openNewServiceModalBtn'), 'click', async () => {
    const { categories } = await api('/categories');
    if (!categories.length) throw new Error('Nenhuma categoria disponível.');
    byId('srvCategoria').replaceChildren(...categories.map((c) => new Option(c.nome, c.id)));
    byId('serviceMessage').textContent = '';
    modal.classList.remove('hidden');
  });
  byId('closeNewServiceModal').onclick = () => modal.classList.add('hidden');
  action(byId('newServiceForm'), 'submit', async () => {
    const price = value('srvValorMin');
    await api('/services', { method: 'POST', body: {
      nome: value('srvNome'), categoria_id: Number(value('srvCategoria')), cidade: value('srvCidade'),
      bairro: value('srvBairro'), descricao: value('srvDescricao'), valor_min: price ? Number(price) : null,
    } });
    byId('newServiceForm').reset();
    modal.classList.add('hidden');
    await loadMyServices();
    message.textContent = 'Anúncio publicado.';
  });
});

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
      row.innerHTML = '<h3></h3><p class="item-sub"></p><strong></strong><div class="btn-group-inline"><button class="btn-action-sm btn-indigo">Editar anúncio</button><button class="btn-action-sm btn-outline"></button><button class="btn-action-sm btn-danger-soft">Remover</button></div>';
      row.querySelector('h3').textContent = service.nome;
      row.querySelector('p').textContent = [service.categoria.nome, service.cidade, service.status].join(' • ');
      row.querySelector('strong').textContent = servicePrice(service.valor_min);
      const [edit, toggle, remove] = row.querySelectorAll('button');
      const active = service.status === 'ativo';
      action(edit, 'click', () => openServiceForm(service));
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
  const form = byId('newServiceForm');
  const select = byId('srvCategoria');
  const saveButton = byId('saveService');
  let editing;
  let categoriesRequest;
  let saving = false;

  async function openServiceForm(service = null) {
    if (modal.open) return;
    editing = service;
    form.reset();
    select.replaceChildren();
    byId('srvNome').value = service?.nome ?? '';
    byId('srvCidade').value = service?.cidade ?? 'Sobral';
    byId('srvBairro').value = service?.bairro ?? '';
    byId('srvValorMin').value = service?.valor_min ?? '';
    byId('srvDescricao').value = service?.descricao ?? '';
    byId('serviceTitle').textContent = service ? 'Editar serviço' : 'Cadastrar serviço';
    saveButton.textContent = service ? 'Salvar alterações' : 'Publicar anúncio';
    byId('categoryHint').textContent = '';
    byId('serviceMessage').textContent = 'Carregando categorias…';
    saveButton.disabled = true;
    modal.showModal();
    byId('srvNome').focus();
    const request = new AbortController();
    categoriesRequest = request;
    try {
      const { categories } = await api('/categories', { signal: request.signal });
      if (request.signal.aborted) return;
      select.replaceChildren(new Option('Selecione a categoria', ''), ...categories.map((c) => new Option(c.nome, c.id)));
      if (service && !categories.some((c) => c.id === service.categoria.id)) {
        select.add(new Option(service.categoria.nome + ' (desativada)', service.categoria.id));
        byId('categoryHint').textContent = 'Esta categoria foi desativada. Você pode mantê-la ou escolher uma categoria ativa.';
      }
      select.value = service ? String(service.categoria.id) : '';
      saveButton.disabled = !service && !categories.length;
      byId('serviceMessage').textContent = saveButton.disabled ? 'Nenhuma categoria ativa para publicar.' : '';
    } catch (error) {
      if (request.signal.aborted) return;
      if (error.status === 401) report(error);
      byId('serviceMessage').textContent = error.message;
    }
  }

  action(byId('openNewServiceModalBtn'), 'click', () => openServiceForm());
  function cancelService() {
    if (!saving) modal.close();
  }
  byId('closeNewServiceModal').onclick = byId('cancelService').onclick = cancelService;
  modal.addEventListener('cancel', (event) => { if (saving) event.preventDefault(); });
  modal.addEventListener('close', () => categoriesRequest?.abort());

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (saveButton.disabled || saving) return;
    const price = value('srvValorMin');
    const fields = {
      nome: value('srvNome'), categoria_id: Number(select.value), cidade: value('srvCidade'),
      bairro: value('srvBairro') || null, descricao: value('srvDescricao') || null,
      valor_min: price === '' ? null : Number(price),
    };
    if (!fields.nome || !fields.cidade) {
      byId('serviceMessage').textContent = 'Informe o nome do serviço e a cidade.';
      byId(fields.nome ? 'srvCidade' : 'srvNome').focus();
      return;
    }
    if (editing) {
      for (const field of Object.keys(fields)) {
        const previous = field === 'categoria_id' ? editing.categoria.id : editing[field];
        if (fields[field] === previous) delete fields[field];
      }
      if (!Object.keys(fields).length) {
        byId('serviceMessage').textContent = 'Nenhuma alteração para salvar.';
        return;
      }
    }
    saving = true;
    saveButton.disabled = true;
    byId('serviceMessage').textContent = 'Salvando anúncio…';
    try {
      await api(editing ? '/services/' + editing.id : '/services', { method: editing ? 'PATCH' : 'POST', body: fields });
      modal.close();
      message.textContent = editing ? 'Anúncio atualizado.' : 'Anúncio publicado.';
      await loadMyServices();
    } catch (error) {
      if (error.status === 401 || !modal.open) report(error);
      else byId('serviceMessage').textContent = error.message;
    } finally {
      saving = false;
      saveButton.disabled = false;
    }
  });
});

document.addEventListener('DOMContentLoaded', async () => {
  const byId = (id) => document.getElementById(id);
  const value = (id) => byId(id).value.trim();
  const message = byId('panelMessage');
  const grid = document.querySelector('.dashboard-grid');
  let serviceListVersion = 0;
  let user;
  let profile;

  function report(error) {
    if (error.status === 401) {
      grid.classList.add('hidden');
      if (!user) return location.replace('login.html');
      if (modal.open) modal.close();
      feedback('Sua sessão expirou. Entre novamente para acessar o painel.', 'warning', message);
      byId('loginAgain').classList.remove('hidden');
      byId('loginAgain').focus();
    } else {
      feedback(error.message, 'error');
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
      } finally {
        button.disabled = false;
      }
    });
  }

  function renderAccount() {
    byId('sidebarAvatar').textContent = user.nome.split(/\s+/).slice(0, 2).map((n) => n[0]).join('').toUpperCase();
    byId('sidebarUserName').textContent = byId('accNomeInput').value = user.nome;
    byId('sidebarUserEmail').textContent = byId('accEmailInput').value = user.email;
    byId('accPhoneInput').value = user.telefone || '';
    byId('accPhoneInput').required = !!user.telefone;
  }

  function renderProfile() {
    byId('profileMessage').textContent = profile ? '' : 'Para publicar seu primeiro anúncio, crie seu perfil profissional.';
    byId('startProfile').classList.toggle('hidden', !!profile);
    byId('proProfileForm').classList.toggle('hidden', !profile);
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
    const list = byId('myServicesList');
    const counts = byId('serviceCounts');
    const request = ++serviceListVersion;
    list.replaceChildren();
    counts.classList.add('hidden');
    byId('listMessage').textContent = 'Carregando anúncios…';
    byId('retryServices').classList.add('hidden');
    let services;
    try {
      ({ services } = await api('/services/me'));
    } catch (error) {
      if (request !== serviceListVersion) return;
      if (error.status === 401) return report(error);
      byId('listMessage').textContent = 'Não foi possível carregar os anúncios. ' + error.message;
      byId('retryServices').classList.remove('hidden');
      return;
    }
    if (request !== serviceListVersion) return;
    byId('totalServices').textContent = services.length;
    byId('activeServices').textContent = services.filter((s) => s.status === 'ativo').length;
    byId('pausedServices').textContent = services.filter((s) => s.status === 'pausado').length;
    counts.classList.remove('hidden');
    byId('listMessage').textContent = services.length ? '' : 'Você ainda não cadastrou anúncios.';
    for (const service of services) {
      const row = byId('ownServiceCard').content.firstElementChild.cloneNode(true);
      row.querySelector('h3').textContent = service.nome;
      row.querySelector('.item-sub').textContent = [service.categoria.nome, service.bairro, service.cidade].filter(Boolean).join(' • ');
      row.querySelector('.item-price-tag').textContent = servicePrice(service.valor_min);
      const active = service.status === 'ativo';
      const badge = row.querySelector('.status-pill');
      badge.textContent = active ? 'Ativo' : 'Pausado';
      badge.classList.add(active ? 'status-ativo' : 'status-pausado');
      const edit = row.querySelector('[data-edit]');
      edit.dataset.edit = service.id;
      const toggle = row.querySelector('[data-toggle]');
      const remove = row.querySelector('[data-remove]');
      action(edit, 'click', () => openServiceForm(service));
      toggle.textContent = active ? 'Pausar anúncio' : 'Reativar anúncio';
      action(toggle, 'click', async () => {
        await api('/services/' + service.id, { method: 'PATCH', body: { status: active ? 'pausado' : 'ativo' } });
        feedback(active ? 'Anúncio pausado.' : 'Anúncio reativado.', 'success');
        await loadMyServices();
      });
      action(remove, 'click', async () => {
        const confirmed = await confirmAction({
          title: 'Remover anúncio?',
          description: '“' + service.nome + '” deixará de aparecer no catálogo. O histórico de contratações será preservado.',
          accept: 'Remover anúncio',
        });
        if (!confirmed) {
          requestAnimationFrame(() => remove.focus());
          return;
        }
        await api('/services/' + service.id, { method: 'DELETE' });
        feedback('Anúncio removido.', 'success');
        await loadMyServices();
      });
      list.append(row);
    }
  }

  async function loadProfile() {
    byId('retryProfile').classList.add('hidden');
    byId('profileMessage').textContent = 'Carregando perfil…';
    try {
      ({ profile } = await api('/profiles/me'));
    } catch (error) {
      if (error.status === 401) return report(error);
      if (error.status !== 404) {
        byId('profileStatusBadge').textContent = 'Indisponível';
        byId('profileMessage').textContent = error.message;
        byId('retryProfile').classList.remove('hidden');
        return;
      }
      profile = null;
    }
    renderProfile();
  }

  function showTab() {
    const tabs = document.querySelectorAll('.sidebar-tab');
    const selected = [...tabs].find((button) => '#' + button.dataset.tab === location.hash) || tabs[0];
    tabs.forEach((button) => {
      button.classList.toggle('active', button === selected);
      if (button === selected) button.setAttribute('aria-current', 'page');
      else button.removeAttribute('aria-current');
    });
    document.querySelectorAll('.tab-panel').forEach((panel) => panel.classList.toggle('hidden', panel.id !== selected.dataset.tab));
  }
  document.querySelectorAll('.sidebar-tab').forEach((button) => {
    button.onclick = () => { location.hash = button.dataset.tab; };
  });
  window.addEventListener('hashchange', showTab);
  byId('startProfile').onclick = () => {
    byId('proProfileForm').classList.remove('hidden');
    byId('startProfile').classList.add('hidden');
    byId('nomePerfilInput').focus();
  };
  byId('retrySession').onclick = () => location.reload();
  action(byId('retryProfile'), 'click', loadProfile);
  action(byId('retryServices'), 'click', loadMyServices);

  action(byId('proProfileForm'), 'submit', async () => {
    const body = { nome_perfil: value('nomePerfilInput'), descricao: value('descricaoPerfilInput') };
    if (profile) body.status = value('statusPerfilSelect');
    ({ profile } = await api(profile ? '/profiles/me' : '/profiles', { method: profile ? 'PATCH' : 'POST', body }));
    renderProfile();
    feedback('Perfil profissional salvo.', 'success');
  });
  action(byId('accountForm'), 'submit', async () => {
    const body = { nome: value('accNomeInput'), email: value('accEmailInput') };
    const phone = value('accPhoneInput');
    if (phone && phone !== user.telefone) body.telefone = phone;
    ({ user } = await api('/users/me', { method: 'PATCH', body }));
    renderAccount();
    feedback('Dados pessoais atualizados.', 'success');
  });

  const modal = byId('newServiceModal');
  const form = byId('newServiceForm');
  const select = byId('srvCategoria');
  const saveButton = byId('saveService');
  let editing;
  let categoriesRequest;
  let saving = false;

  async function openServiceForm(service = null) {
    if (saving || modal.open) return;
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
    feedback('Carregando categorias…', 'info', byId('serviceMessage'));
    saveButton.disabled = true;
    modal.showModal();
    byId('srvNome').focus();
    const request = new AbortController();
    categoriesRequest?.abort();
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
      feedback(saveButton.disabled ? 'Nenhuma categoria ativa para publicar.' : '', 'warning', byId('serviceMessage'));
    } catch (error) {
      if (request.signal.aborted) return;
      if (error.status === 401) report(error);
      feedback(error.message, 'error', byId('serviceMessage'));
    }
  }

  action(byId('openNewServiceModalBtn'), 'click', () => openServiceForm());
  function cancelService() {
    if (!saving) modal.close();
  }
  byId('closeNewServiceModal').onclick = byId('cancelService').onclick = cancelService;
  modal.addEventListener('cancel', (event) => { if (saving) event.preventDefault(); });
  modal.addEventListener('close', () => {
    if (modal.open) return;
    categoriesRequest?.abort();
    if (grid.classList.contains('hidden')) return;
    const trigger = editing && grid.querySelector('[data-edit="' + editing.id + '"]');
    (trigger || byId('openNewServiceModalBtn')).focus();
  });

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
      feedback('Informe o nome do serviço e a cidade.', 'error', byId('serviceMessage'));
      byId(fields.nome ? 'srvCidade' : 'srvNome').focus();
      return;
    }
    if (editing) {
      for (const field of Object.keys(fields)) {
        const previous = field === 'categoria_id' ? editing.categoria.id : editing[field];
        if (fields[field] === previous) delete fields[field];
      }
      if (!Object.keys(fields).length) {
        feedback('Nenhuma alteração para salvar.', 'warning', byId('serviceMessage'));
        return;
      }
    }
    saving = true;
    form.inert = true;
    byId('closeNewServiceModal').disabled = true;
    saveButton.disabled = true;
    feedback('Salvando anúncio…', 'info', byId('serviceMessage'));
    try {
      await api(editing ? '/services/' + editing.id : '/services', { method: editing ? 'PATCH' : 'POST', body: fields });
      feedback(editing ? 'Anúncio atualizado.' : 'Anúncio publicado.', 'success');
      await loadMyServices();
      modal.close();
    } catch (error) {
      if (error.status === 401 || !modal.open) report(error);
      else feedback(error.message, 'error', byId('serviceMessage'));
    } finally {
      saving = false;
      form.inert = false;
      byId('closeNewServiceModal').disabled = false;
      saveButton.disabled = false;
    }
  });
  try {
    ({ user } = await api('/auth/me'));
  } catch (error) {
    report(error);
    if (error.status !== 401) byId('retrySession').classList.remove('hidden');
    return;
  }
  renderAccount();
  showTab();
  message.textContent = '';
  grid.classList.remove('hidden');
  await Promise.all([loadProfile(), loadMyServices()]);
});

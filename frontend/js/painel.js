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
    await loadContractLists();
    grid.classList.remove('hidden');
    message.textContent = '';
  } catch (error) {
    report(error);
    return;
  }


  function contractStatusLabel(status) {
    return status === 'atendido' ? 'Atendido'
      : status === 'nao_atendido' ? 'Não atendido'
        : 'Aguardando confirmação';
  }

  function renderContractCard(contract, role) {
    const card = document.createElement('article');
    card.className = 'item-card';
    const top = document.createElement('div');
    top.className = 'item-card-top';
    const date = document.createElement('span');
    date.className = 'item-date';
    date.textContent = new Date(contract.data).toLocaleDateString('pt-BR');
    const badge = document.createElement('span');
    badge.className = 'status-pill status-' + contract.status;
    badge.textContent = contractStatusLabel(contract.status);
    top.append(date, badge);

    const title = document.createElement('h3');
    title.textContent = contract.service_nome;
    const detail = document.createElement('p');
    detail.className = 'item-sub';
    detail.textContent = role === 'client'
      ? 'Prestador: ' + contract.perfil_nome + ' • ' + contract.cidade
      : 'Cliente: ' + contract.cliente_nome + ' • ' + contract.cidade;

    const tracker = document.createElement('div');
    tracker.className = 'confirmation-tracker';
    const clientStep = document.createElement('span');
    clientStep.className = 'conf-step' + (contract.cliente_confirmou ? ' done' : '');
    clientStep.textContent = (contract.cliente_confirmou ? '✓ ' : '○ ') + 'Cliente confirmou';
    const providerStep = document.createElement('span');
    providerStep.className = 'conf-step' + (contract.prestador_confirmou ? ' done' : '');
    providerStep.textContent = (contract.prestador_confirmou ? '✓ ' : '○ ') + 'Prestador confirmou';
    tracker.append(clientStep, providerStep);
    card.append(top, title, detail, tracker);

    if (contract.status === 'contatado') {
      const status = document.createElement('p');
      status.className = 'item-sub';
      status.setAttribute('role', 'status');
      const actions = document.createElement('div');
      actions.className = 'btn-group-inline';
      const yes = document.createElement('button');
      yes.type = 'button';
      yes.className = 'btn-action-sm btn-mint';
      yes.textContent = 'Sim, fui atendido';
      const no = document.createElement('button');
      no.type = 'button';
      no.className = 'btn-action-sm btn-danger-soft';
      no.textContent = 'Não fui atendido';
      const respond = (wasAttended, button) => action(button, 'click', async () => {
        const question = wasAttended
          ? 'Confirma que o serviço foi realizado? Essa confirmação será registrada e aguardará a outra parte.'
          : 'Confirma que o serviço NÃO foi realizado? A contratação será marcada como não atendida.';
        if (!confirm(question)) return;
        const result = await api('/contracts/' + contract.id + '/confirmation', {
          method: 'PATCH',
          body: { foi_atendido: wasAttended },
        });
        status.textContent = result.contract.status === 'atendido'
          ? 'As duas partes confirmaram. Contratação marcada como atendida.'
          : result.contract.status === 'nao_atendido'
            ? 'Contratação marcada como não atendida.'
            : 'Sua confirmação foi registrada. Aguardando a outra parte.';
        await loadContractLists();
      });
      respond(true, yes);
      respond(false, no);
      actions.append(yes, no);
      card.append(status, actions);
    } else if (contract.status === 'atendido') {
      const note = document.createElement('p');
      note.className = 'item-sub';
      note.textContent = 'Atendimento confirmado pelas duas partes.';
      card.append(note);
    } else {
      const note = document.createElement('p');
      note.className = 'item-sub';
      note.textContent = 'Uma das partes informou que não foi atendida.';
      card.append(note);
    }
    return card;
  }

  async function loadContractLists() {
    const [mine, received] = await Promise.all([
      api('/contracts/me'),
      api('/contracts/received'),
    ]);
    const clientList = byId('clientContractsList');
    const providerList = byId('providerOrdersList');
    clientList.replaceChildren();
    providerList.replaceChildren();
    for (const contract of mine.contracts) clientList.append(renderContractCard(contract, 'client'));
    for (const contract of received.contracts) providerList.append(renderContractCard(contract, 'provider'));
    if (!mine.contracts.length) clientList.textContent = 'Você ainda não possui contratações.';
    if (!received.contracts.length) providerList.textContent = 'Você ainda não recebeu pedidos de contratação.';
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

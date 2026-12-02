document.addEventListener('DOMContentLoaded', async () => {
  const byId = (id) => document.getElementById(id);
  const adminApp = byId('adminApp');
  const globalStatus = byId('adminStatus');
  const sectionState = {
    users: { page: 1, totalPages: 1 },
    services: { page: 1, totalPages: 1 },
  };
  let currentSection = 'overview';
  let categoryBeingEdited = null;
  let userSearchTimer;
  let serviceSearchTimer;

  function showSessionError(error) {
    if (error.status === 401) {
      globalStatus.textContent = 'Sua sessão expirou. Entre novamente para acessar a administração.';
      byId('adminLoginAgain').classList.remove('hidden');
      adminApp.classList.add('hidden');
      return true;
    }

    if (error.status === 403) {
      globalStatus.textContent = 'Esta área é restrita a contas administrativas.';
      adminApp.classList.add('hidden');
      return true;
    }

    return false;
  }

  function makeBadge(text, state) {
    const badge = document.createElement('span');
    badge.className = 'admin-badge ' + state;
    badge.textContent = text;
    return badge;
  }

  function makeButton(text, className, handler) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = className;
    button.textContent = text;
    button.addEventListener('click', async () => {
      if (button.disabled) return;
      button.disabled = true;
      try {
        await handler();
      } catch (error) {
        if (!showSessionError(error)) globalStatus.textContent = error.message;
      } finally {
        button.disabled = false;
      }
    });
    return button;
  }

  function makeRecord(title, details) {
    const article = document.createElement('article');
    article.className = 'admin-record-card';
    const main = document.createElement('div');
    main.className = 'admin-record-main';
    const heading = document.createElement('h3');
    heading.className = 'admin-record-title';
    heading.textContent = title;
    const meta = document.createElement('div');
    meta.className = 'admin-record-meta';
    for (const detail of details) {
      const span = document.createElement('span');
      span.textContent = detail;
      meta.append(span);
    }
    main.append(heading, meta);
    const actions = document.createElement('div');
    actions.className = 'admin-record-actions';
    article.append(main, actions);
    return { article, actions };
  }

  function setPagination(nav, pageData, onPageChange) {
    const hasPages = pageData.total_pages > 1;
    nav.classList.toggle('hidden', !hasPages);
    if (!hasPages) return;

    const page = pageData.page;
    const totalPages = pageData.total_pages;
    nav.querySelector('span').textContent =
      'Página ' + page + ' de ' + totalPages + ' · ' + pageData.total + ' registros';
    const previous = nav.querySelector('[data-page="previous"]');
    const next = nav.querySelector('[data-page="next"]');
    previous.disabled = page <= 1;
    next.disabled = page >= totalPages;
    previous.onclick = () => onPageChange(page - 1);
    next.onclick = () => onPageChange(page + 1);
  }

  function setSection(section) {
    currentSection = section;
    document.querySelectorAll('.admin-tab').forEach((tab) => {
      const selected = tab.dataset.section === section;
      tab.classList.toggle('active', selected);
      if (selected) tab.setAttribute('aria-current', 'page');
      else tab.removeAttribute('aria-current');
    });
    document.querySelectorAll('.admin-section').forEach((panel) => {
      panel.classList.toggle('hidden', panel.id !== 'section-' + section);
    });

    if (section === 'categories') loadCategories();
    if (section === 'users') loadUsers();
    if (section === 'services') loadServices();
  }

  async function loadMetrics() {
    const status = byId('metricsStatus');
    const grid = byId('metricsGrid');
    status.textContent = 'Carregando indicadores…';
    grid.replaceChildren();
    try {
      const { metrics } = await api('/admin/metrics');
      const cards = [
        ['Usuários ativos', metrics.usuarios.ativos, metrics.usuarios.total + ' contas no total'],
        ['Contas bloqueadas', metrics.usuarios.bloqueados, 'Acesso suspenso'],
        ['Categorias ativas', metrics.categorias.ativas, metrics.categorias.total + ' categorias cadastradas'],
        ['Anúncios ativos', metrics.servicos.ativos, metrics.servicos.total + ' anúncios no total'],
        ['Anúncios pausados', metrics.servicos.pausados, metrics.servicos.removidos + ' removidos'],
        [
          'Média das avaliações',
          metrics.avaliacoes.media === null ? '—' : Number(metrics.avaliacoes.media).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 }),
          metrics.avaliacoes.total_publicadas + ' avaliações publicadas',
        ],
      ];

      for (const [label, value, detail] of cards) {
        const card = document.createElement('article');
        card.className = 'admin-metric-card';
        const cardLabel = document.createElement('span');
        cardLabel.className = 'admin-metric-label';
        cardLabel.textContent = label;
        const cardValue = document.createElement('strong');
        cardValue.className = 'admin-metric-value';
        cardValue.textContent = String(value);
        const cardDetail = document.createElement('span');
        cardDetail.className = 'admin-metric-detail';
        cardDetail.textContent = detail;
        card.append(cardLabel, cardValue, cardDetail);
        grid.append(card);
      }
      status.textContent = '';
    } catch (error) {
      if (!showSessionError(error)) status.textContent = 'Não foi possível carregar os indicadores. ' + error.message;
    }
  }

  async function loadCategories() {
    const list = byId('categoriesList');
    const status = byId('categoriesStatus');
    list.replaceChildren();
    status.textContent = 'Carregando categorias…';
    try {
      const { categories } = await api('/admin/categories');
      status.textContent = categories.length ? '' : 'Nenhuma categoria cadastrada.';
      for (const category of categories) {
        const record = makeRecord(category.nome, ['ID ' + category.id]);
        record.actions.append(makeBadge(category.ativa ? 'Ativa' : 'Inativa', category.ativa ? 'active' : 'inactive'));
        record.actions.append(
          makeButton('Editar', 'admin-secondary-button', async () => openCategoryEditor(category)),
        );
        if (category.ativa) {
          record.actions.append(
            makeButton('Desativar', 'admin-danger-button', async () => {
              const accepted = confirm(
                'Desativar "' + category.nome + '"? Os anúncios dessa categoria deixarão de aparecer no catálogo público. Você poderá reativá-la depois.',
              );
              if (!accepted) return;
              await api('/admin/categories/' + category.id, { method: 'DELETE' });
              status.textContent = 'Categoria desativada. Os anúncios vinculados foram preservados.';
              await Promise.all([loadCategories(), loadMetrics()]);
            }),
          );
        }
        list.append(record.article);
      }
    } catch (error) {
      if (!showSessionError(error)) status.textContent = 'Não foi possível carregar as categorias. ' + error.message;
    }
  }

  function openCategoryEditor(category) {
    categoryBeingEdited = category;
    byId('editCategoryName').value = category.nome;
    byId('editCategoryActive').checked = category.ativa;
    byId('categoryDialogStatus').textContent = '';
    byId('categoryDialog').showModal();
    byId('editCategoryName').focus();
  }

  async function loadUsers() {
    const list = byId('usersList');
    const status = byId('usersStatus');
    const state = sectionState.users;
    list.replaceChildren();
    status.textContent = 'Carregando usuários…';
    byId('usersPagination').classList.add('hidden');
    const query = new URLSearchParams({
      page: String(state.page),
      limit: '10',
      status: byId('userStatusFilter').value,
    });
    const search = byId('userSearch').value.trim();
    if (search) query.set('q', search);

    try {
      const { users, pagination } = await api('/admin/users?' + query);
      status.textContent = users.length ? '' : 'Nenhum usuário encontrado.';
      for (const user of users) {
        const record = makeRecord(user.nome, [
          user.email,
          user.possui_perfil_profissional ? 'Profissional' : 'Cliente',
          new Date(user.criado_em).toLocaleDateString('pt-BR'),
        ]);
        if (user.is_admin) {
          record.actions.append(makeBadge('Administrador', 'active'));
        } else {
          record.actions.append(makeBadge(user.ativo ? 'Ativo' : 'Bloqueado', user.ativo ? 'active' : 'inactive'));
          record.actions.append(
            makeButton(user.ativo ? 'Bloquear' : 'Desbloquear', user.ativo ? 'admin-danger-button' : 'admin-primary-button', async () => {
              const nextStatus = !user.ativo;
              const prompt = nextStatus
                ? 'Desbloquear ' + user.nome + '?'
                : 'Bloquear ' + user.nome + '? A conta perderá o acesso autenticado ao ServeCE.';
              if (!confirm(prompt)) return;
              await api('/admin/users/' + user.id + '/status', {
                method: 'PATCH',
                body: { ativo: nextStatus },
              });
              status.textContent = nextStatus ? 'Conta desbloqueada.' : 'Conta bloqueada.';
              await Promise.all([loadUsers(), loadMetrics()]);
            }),
          );
        }
        list.append(record.article);
      }
      setPagination(byId('usersPagination'), pagination, (page) => {
        state.page = page;
        loadUsers();
      });
    } catch (error) {
      if (!showSessionError(error)) status.textContent = 'Não foi possível carregar os usuários. ' + error.message;
    }
  }

  async function loadServices() {
    const list = byId('servicesList');
    const status = byId('servicesStatus');
    const state = sectionState.services;
    list.replaceChildren();
    status.textContent = 'Carregando anúncios…';
    byId('servicesPagination').classList.add('hidden');
    const query = new URLSearchParams({
      page: String(state.page),
      limit: '10',
      status: byId('serviceStatusFilter').value,
    });
    const search = byId('serviceSearch').value.trim();
    if (search) query.set('q', search);

    try {
      const { services, pagination } = await api('/admin/services?' + query);
      status.textContent = services.length ? '' : 'Nenhum anúncio encontrado.';
      for (const service of services) {
        const record = makeRecord(service.nome, [
          service.perfil.nome_perfil + ' · ' + service.prestador.nome,
          service.categoria.nome,
          [service.bairro, service.cidade].filter(Boolean).join(', '),
          new Date(service.criado_em).toLocaleDateString('pt-BR'),
        ]);
        const badgeStyle = service.status === 'ativo' ? 'active' : service.status === 'pausado' ? 'paused' : 'removed';
        record.actions.append(makeBadge(service.status, badgeStyle));

        if (service.status !== 'ativo') {
          record.actions.append(
            makeButton('Ativar', 'admin-primary-button', async () => {
              await updateServiceStatus(service, 'ativo');
            }),
          );
        }
        if (service.status !== 'pausado') {
          record.actions.append(
            makeButton('Pausar', 'admin-secondary-button', async () => {
              await updateServiceStatus(service, 'pausado');
            }),
          );
        }
        if (service.status !== 'removido') {
          record.actions.append(
            makeButton('Remover', 'admin-danger-button', async () => {
              if (!confirm('Remover "' + service.nome + '" do catálogo público? O histórico será preservado.')) return;
              await updateServiceStatus(service, 'removido');
            }),
          );
        }
        list.append(record.article);
      }
      setPagination(byId('servicesPagination'), pagination, (page) => {
        state.page = page;
        loadServices();
      });
    } catch (error) {
      if (!showSessionError(error)) status.textContent = 'Não foi possível carregar os anúncios. ' + error.message;
    }
  }

  async function updateServiceStatus(service, status) {
    await api('/admin/services/' + service.id + '/status', {
      method: 'PATCH',
      body: { status },
    });
    byId('servicesStatus').textContent = 'Anúncio atualizado.';
    await Promise.all([loadServices(), loadMetrics()]);
  }

  document.querySelectorAll('.admin-tab').forEach((tab) => {
    tab.addEventListener('click', () => setSection(tab.dataset.section));
  });

  byId('refreshAdmin').addEventListener('click', async () => {
    await loadMetrics();
    if (currentSection === 'categories') await loadCategories();
    if (currentSection === 'users') await loadUsers();
    if (currentSection === 'services') await loadServices();
  });

  byId('adminLogout').addEventListener('click', async (event) => {
    const button = event.currentTarget;
    button.disabled = true;
    try {
      await api('/auth/logout', { method: 'POST' });
      location.replace('../index.html');
    } catch (error) {
      if (!showSessionError(error)) globalStatus.textContent = error.message;
    } finally {
      button.disabled = false;
    }
  });

  byId('categoryForm').addEventListener('submit', async (event) => {
    event.preventDefault();
    const button = event.submitter;
    button.disabled = true;
    byId('categoriesStatus').textContent = 'Criando categoria…';
    try {
      await api('/admin/categories', {
        method: 'POST',
        body: { nome: byId('newCategoryName').value.trim() },
      });
      byId('categoryForm').reset();
      byId('categoriesStatus').textContent = 'Categoria criada.';
      await Promise.all([loadCategories(), loadMetrics()]);
    } catch (error) {
      if (!showSessionError(error)) byId('categoriesStatus').textContent = error.message;
    } finally {
      button.disabled = false;
    }
  });

  byId('editCategoryForm').addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!categoryBeingEdited) return;
    const button = byId('saveCategoryEdit');
    button.disabled = true;
    byId('categoryDialogStatus').textContent = 'Salvando…';
    try {
      const nome = byId('editCategoryName').value.trim();
      const ativa = byId('editCategoryActive').checked;
      const body = {};
      if (nome !== categoryBeingEdited.nome) body.nome = nome;
      if (ativa !== categoryBeingEdited.ativa) body.ativa = ativa;
      if (!Object.keys(body).length) {
        byId('categoryDialogStatus').textContent = 'Nenhuma alteração para salvar.';
        return;
      }
      await api('/admin/categories/' + categoryBeingEdited.id, { method: 'PATCH', body });
      byId('categoryDialog').close();
      categoryBeingEdited = null;
      byId('categoriesStatus').textContent = 'Categoria atualizada.';
      await Promise.all([loadCategories(), loadMetrics()]);
    } catch (error) {
      if (!showSessionError(error)) byId('categoryDialogStatus').textContent = error.message;
    } finally {
      button.disabled = false;
    }
  });

  function closeCategoryDialog() {
    byId('categoryDialog').close();
    categoryBeingEdited = null;
  }
  byId('closeCategoryDialog').addEventListener('click', closeCategoryDialog);
  byId('cancelCategoryEdit').addEventListener('click', closeCategoryDialog);
  byId('categoryDialog').addEventListener('click', (event) => {
    if (event.target === byId('categoryDialog')) closeCategoryDialog();
  });

  byId('userStatusFilter').addEventListener('change', () => {
    sectionState.users.page = 1;
    loadUsers();
  });
  byId('userSearch').addEventListener('input', () => {
    clearTimeout(userSearchTimer);
    userSearchTimer = setTimeout(() => {
      sectionState.users.page = 1;
      loadUsers();
    }, 250);
  });
  byId('serviceStatusFilter').addEventListener('change', () => {
    sectionState.services.page = 1;
    loadServices();
  });
  byId('serviceSearch').addEventListener('input', () => {
    clearTimeout(serviceSearchTimer);
    serviceSearchTimer = setTimeout(() => {
      sectionState.services.page = 1;
      loadServices();
    }, 250);
  });

  try {
    const { user } = await api('/admin/me');
    byId('adminName').textContent = user.nome;
    globalStatus.textContent = '';
    adminApp.classList.remove('hidden');
    await loadMetrics();
  } catch (error) {
    if (!showSessionError(error)) globalStatus.textContent = error.message;
  }
});

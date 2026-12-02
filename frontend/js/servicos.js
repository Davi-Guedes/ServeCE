document.addEventListener('DOMContentLoaded', async () => {
  const byId = (id) => document.getElementById(id);
  const grid = byId('servicesGrid');
  const count = byId('resultsCount');
  const empty = byId('emptyState');
  const search = byId('searchInput');
  const city = byId('cityFilter');
  const neighborhood = byId('neighborhoodFilter');
  const minimumPrice = byId('minimumPriceFilter');
  const maximumPrice = byId('maximumPriceFilter');
  const sort = byId('sortSelect');
  const pills = byId('categoryPills');
  const modal = byId('serviceModal');
  const pagination = byId('servicesPagination');
  const previousPageButton = byId('previousPageBtn');
  const nextPageButton = byId('nextPageBtn');
  const paginationInfo = byId('paginationInfo');
  const hireButton = byId('hireServiceButton');
  const contact = byId('contactService');
  const hireMessage = byId('hireMessage');
  const params = new URLSearchParams(location.search);
  search.value = params.get('busca') || '';

  const initialPage = Number(params.get('page'));
  let currentPage = Number.isSafeInteger(initialPage) && initialPage > 0 ? initialPage : 1;
  const pageSize = 12;
  let category = '';
  let pending;
  let selectedService = null;
  let detailsVersion = 0;

  function rating(value) {
    return value == null ? 'Sem avaliações' : '★ ' + value.toFixed(1);
  }

  function openDetails(service) {
    selectedService = service;
    detailsVersion++;
    byId('modalCategory').textContent = service.categoria.nome;
    byId('modalTitle').textContent = service.nome;
    byId('modalProvider').textContent = service.perfil.nome_perfil + ' • ' + service.cidade;
    byId('modalDescription').textContent = service.descricao || '';
    byId('modalPrice').textContent = servicePrice(service.valor_min);
    byId('modalRating').textContent = rating(service.media_avaliacao);
    hireButton.disabled = false;
    hireButton.classList.remove('hidden');
    hireButton.textContent = 'Confirmar contratação e liberar telefone';
    contact.classList.add('hidden');
    contact.removeAttribute('href');
    hireMessage.textContent = 'Ao confirmar, a solicitação será registrada e o telefone do prestador ficará disponível para contato.';
    modal.showModal();
  }

  async function hireSelectedService() {
    if (!selectedService || hireButton.disabled) return;
    if (!confirm('Deseja confirmar a contratação deste serviço? O telefone do prestador será liberado após o registro.')) return;

    const version = detailsVersion;
    hireButton.disabled = true;
    hireMessage.textContent = 'Registrando sua solicitação...';
    try {
      const { contract } = await api('/contracts', {
        method: 'POST',
        body: { service_id: selectedService.id },
      });
      if (!modal.open || version !== detailsVersion) return;
      const url = contactLink(contract.telefone);
      if (!url) throw new Error('A contratação foi registrada, mas o prestador não possui telefone disponível.');
      contact.href = url;
      contact.classList.remove('hidden');
      contact.textContent = 'Conversar com o prestador no WhatsApp';
      hireButton.classList.add('hidden');
      hireMessage.textContent = contract.ja_existente
        ? 'Você já tinha uma solicitação para este serviço. O contato foi liberado novamente.'
        : 'Contratação registrada! O telefone do prestador foi liberado.';
    } catch (error) {
      if (!modal.open || version !== detailsVersion) return;
      hireMessage.textContent = error.status === 401
        ? 'Entre na sua conta para contratar este serviço.'
        : error.message;
      if (error.status === 401) {
        const returnTo = location.pathname + location.search;
        location.assign('login.html?redirect=' + encodeURIComponent(returnTo));
        return;
      }
      hireButton.disabled = false;
    }
  }

  function card(service) {
    const node = byId('serviceCard').content.cloneNode(true);
    const field = (selector) => node.querySelector(selector);
    field('.card-category').textContent = service.categoria.nome;
    field('.card-rating').textContent = rating(service.media_avaliacao);
    field('.card-title').textContent = service.nome;
    field('.card-desc').textContent = service.descricao || '';
    field('.provider-profile-link strong').textContent = service.perfil.nome_perfil;
    field('.provider-profile-link span').textContent = service.cidade;
    field('.card-price strong').textContent = servicePrice(service.valor_min);
    node.querySelectorAll('a').forEach((link) => { link.href = 'perfil.html?id=' + service.perfil.id; });
    field('button').addEventListener('click', () => openDetails(service));
    return node;
  }

  function renderPagination(data) {
    currentPage = data.page;
    const hasMultiplePages = data.total_pages > 1;
    pagination.classList.toggle('hidden', !hasMultiplePages);
    if (!hasMultiplePages) return;
    paginationInfo.textContent = 'Página ' + data.page + ' de ' + data.total_pages;
    previousPageButton.disabled = data.page <= 1;
    nextPageButton.disabled = data.page >= data.total_pages;
  }

  async function loadServices() {
    pending?.abort();
    const request = new AbortController();
    pending = request;
    const query = new URLSearchParams({
      ordem: sort.value,
      page: String(currentPage),
      limit: String(pageSize),
    });
    if (search.value.trim()) query.set('q', search.value.trim());
    if (city.value) query.set('cidade', city.value);
    if (neighborhood.value.trim()) query.set('bairro', neighborhood.value.trim());
    if (minimumPrice.value !== '') query.set('preco_min', minimumPrice.value);
    if (maximumPrice.value !== '') query.set('preco_max', maximumPrice.value);
    if (category) query.set('categoria_id', category);

    grid.replaceChildren();
    empty.classList.add('hidden');
    pagination.classList.add('hidden');
    count.textContent = 'Carregando serviços...';

    try {
      const { services, pagination: pageData } = await api('/services?' + query, { signal: request.signal });
      if (request.signal.aborted) return;
      grid.replaceChildren(...services.map(card));
      count.textContent = pageData.total === 1 ? '1 serviço encontrado' : pageData.total + ' serviços encontrados';
      empty.classList.toggle('hidden', pageData.total > 0);
      renderPagination(pageData);
    } catch (error) {
      if (!request.signal.aborted) {
        count.textContent = error.message;
        pagination.classList.add('hidden');
      }
    }
  }

  function selectCategory(pill) {
    pills.querySelector('.active')?.classList.remove('active');
    pill.classList.add('active');
    category = pill.dataset.id || '';
  }

  function applyFilters() {
    currentPage = 1;
    const minPrice = minimumPrice.value === '' ? null : Number(minimumPrice.value);
    const maxPrice = maximumPrice.value === '' ? null : Number(maximumPrice.value);
    if (minPrice !== null && maxPrice !== null && minPrice > maxPrice) {
      pending?.abort();
      pending = null;
      grid.replaceChildren();
      empty.classList.add('hidden');
      pagination.classList.add('hidden');
      count.textContent = 'O preço máximo deve ser maior ou igual ao preço mínimo.';
      return;
    }
    loadServices();
  }

  pills.addEventListener('click', (event) => {
    const pill = event.target.closest('button');
    if (pill) {
      selectCategory(pill);
      applyFilters();
    }
  });

  function clear() {
    search.value = city.value = neighborhood.value = '';
    minimumPrice.value = maximumPrice.value = '';
    sort.value = 'recentes';
    selectCategory(pills.firstElementChild);
    applyFilters();
  }

  previousPageButton.addEventListener('click', () => {
    if (currentPage > 1) {
      currentPage -= 1;
      loadServices();
      grid.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  });
  nextPageButton.addEventListener('click', () => {
    currentPage += 1;
    loadServices();
    grid.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  byId('clearFiltersBtn').onclick = byId('resetEmptyBtn').onclick = clear;
  search.addEventListener('input', applyFilters);
  city.addEventListener('change', applyFilters);
  neighborhood.addEventListener('change', applyFilters);
  minimumPrice.addEventListener('change', applyFilters);
  maximumPrice.addEventListener('change', applyFilters);
  sort.addEventListener('change', applyFilters);
  hireButton.addEventListener('click', hireSelectedService);
  byId('closeModalBtn').onclick = () => modal.close();
  modal.onclick = (event) => { if (event.target === modal) modal.close(); };

  const initial = params.get('categoria');
  try {
    const { categories } = await api('/categories');
    for (const item of categories) {
      const pill = document.createElement('button');
      pill.className = 'cat-pill';
      pill.dataset.id = item.id;
      pill.textContent = item.nome;
      pills.append(pill);
      if (initial && item.nome.localeCompare(initial, 'pt-BR', { sensitivity: 'base' }) === 0) selectCategory(pill);
    }
  } catch (error) {
    const message = document.createElement('span');
    message.textContent = 'Categorias indisponíveis. ' + error.message;
    pills.append(message);
  }
  if (initial && !category && !search.value) search.value = initial;
  loadServices();
});

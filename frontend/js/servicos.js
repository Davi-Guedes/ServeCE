document.addEventListener('DOMContentLoaded', async () => {
  const byId = (id) => document.getElementById(id);
  const grid = byId('servicesGrid');
  const count = byId('resultsCount');
  const empty = byId('emptyState');
  const search = byId('searchInput');
  const city = byId('cityFilter');
  const sort = byId('sortSelect');
  const pills = byId('categoryPills');
  const modal = byId('serviceModal');
  const params = new URLSearchParams(location.search);
  search.value = params.get('busca') || '';
  let category = '';
  let pending;

  function rating(value) {
    return value == null ? 'Sem avaliações' : '★ ' + value.toFixed(1);
  }

  function openDetails(service) {
    byId('modalCategory').textContent = service.categoria.nome;
    byId('modalTitle').textContent = service.nome;
    byId('modalProvider').textContent = service.perfil.nome_perfil + ' • ' + service.cidade;
    byId('modalDescription').textContent = service.descricao || '';
    byId('modalPrice').textContent = servicePrice(service.valor_min);
    byId('modalRating').textContent = rating(service.media_avaliacao);
    const url = contactLink(service.telefone);
    const contact = byId('contactService');
    contact.classList.toggle('hidden', !url);
    byId('noServicePhone').classList.toggle('hidden', !!url);
    if (url) contact.href = url;
    else contact.removeAttribute('href');
    modal.classList.remove('hidden');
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

  async function loadServices() {
    pending?.abort();
    const request = new AbortController();
    pending = request;
    const query = new URLSearchParams({ ordem: sort.value });
    if (search.value.trim()) query.set('q', search.value.trim());
    if (city.value) query.set('cidade', city.value);
    if (category) query.set('categoria_id', category);
    grid.replaceChildren();
    empty.classList.add('hidden');
    count.textContent = 'Carregando serviços...';
    try {
      const { services } = await api('/services?' + query, { signal: request.signal });
      if (request.signal.aborted) return;
      grid.replaceChildren(...services.map(card));
      count.textContent = services.length === 1 ? '1 serviço encontrado' : services.length + ' serviços encontrados';
      empty.classList.toggle('hidden', services.length > 0);
    } catch (error) {
      if (!request.signal.aborted) count.textContent = error.message;
    }
  }

  function selectCategory(pill) {
    pills.querySelector('.active')?.classList.remove('active');
    pill.classList.add('active');
    category = pill.dataset.id || '';
  }

  pills.addEventListener('click', (event) => {
    const pill = event.target.closest('button');
    if (pill) { selectCategory(pill); loadServices(); }
  });
  function clear() {
    search.value = city.value = '';
    sort.value = 'recentes';
    selectCategory(pills.firstElementChild);
    loadServices();
  }
  byId('clearFiltersBtn').onclick = byId('resetEmptyBtn').onclick = clear;
  search.addEventListener('input', loadServices);
  city.addEventListener('change', loadServices);
  sort.addEventListener('change', loadServices);
  byId('closeModalBtn').onclick = () => modal.classList.add('hidden');
  modal.onclick = (event) => { if (event.target === modal) modal.classList.add('hidden'); };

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

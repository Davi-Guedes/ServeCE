document.addEventListener('DOMContentLoaded', () => {
  const MOCK_SERVICES = [
    {
      id: 1,
      prestador_id: 101,
      titulo: 'Instalação Elétrica Residencial e Troca de Disjuntores',
      categoria: 'Manutenção',
      descricao: 'Instalação de tomadas, chuveiros elétricos, luminárias, quadros de distribuição e revisão completa da rede elétrica.',
      preco_base: 85.00,
      prestador: 'Carlos Eduardo',
      cidade: 'Sobral',
      avaliacao: 4.9,
      foto: '../assets/Group 67.png'
    },
    {
      id: 2,
      prestador_id: 102,
      titulo: 'Faxina Residencial Completa e Limpeza Pós-Obra',
      categoria: 'Limpeza',
      descricao: 'Limpeza detalhada de casas e apartamentos, higienização de cozinhas, banheiros, vidros e organização geral.',
      preco_base: 130.00,
      prestador: 'Mariana Silva',
      cidade: 'Sobral',
      avaliacao: 5.0,
      foto: '../assets/Group 71.png'
    },
    {
      id: 3,
      prestador_id: 103,
      titulo: 'Reparo de Vazamentos e Instalação Hidráulica',
      categoria: 'Hidráulica',
      descricao: 'Conserto de vazamentos em tubulações, troca de torneiras, registros, sifões, caixas acopladas e limpeza de caixa d’água.',
      preco_base: 90.00,
      prestador: 'Antônio Marcos',
      cidade: 'Tianguá',
      avaliacao: 4.8,
      foto: '../assets/Group 72.png'
    },
    {
      id: 4,
      prestador_id: 104,
      titulo: 'Corte Masculino, Barba e Visagismo em Domicílio',
      categoria: 'Beleza',
      descricao: 'Atendimento no conforto da sua casa com equipamentos esterilizados, corte degradê, barba alinhada e acabamento navalhado.',
      preco_base: 50.00,
      prestador: 'Lucas Vasconcelos',
      cidade: 'Fortaleza',
      avaliacao: 4.9,
      foto: '../assets/Group 68.png'
    },
    {
      id: 5,
      prestador_id: 105,
      titulo: 'Cobertura Fotográfica de Eventos e Ensaios Externos',
      categoria: 'Fotografia',
      descricao: 'Ensaios individuais, aniversários, formaturas e retratos profissionais com entrega das fotos editadas em alta resolução.',
      preco_base: 220.00,
      prestador: 'Beatriz Gomes',
      cidade: 'Sobral',
      avaliacao: 5.0,
      foto: '../assets/Group 70.png'
    },
    {
      id: 6,
      prestador_id: 106,
      titulo: 'Assentamento de Pisos, Revestimentos e Pequenas Reformas',
      categoria: 'Construção',
      descricao: 'Serviços de alvenaria, reboco, colocação de porcelanato, pintura interna/externa e reparos estruturais.',
      preco_base: 150.00,
      prestador: 'José Raimundo',
      cidade: 'Juazeiro do Norte',
      avaliacao: 4.7,
      foto: '../assets/Group 69.png'
    },
    {
      id: 7,
      prestador_id: 107,
      titulo: 'Poda de Árvores, Corte de Grama e Manutenção de Jardins',
      categoria: 'Jardinagem',
      descricao: 'Limpeza de quintais, poda ornamental, adubação e revitalização de jardins residenciais ou comerciais.',
      preco_base: 95.00,
      prestador: 'Francisco das Chagas',
      cidade: 'Tianguá',
      avaliacao: 4.8,
      foto: '../assets/Group 67.png'
    },
    {
      id: 8,
      prestador_id: 108,
      titulo: 'Manutenção de Notebooks, PCs e Formatação Completa',
      categoria: 'Assistência',
      descricao: 'Limpeza interna, troca de pasta térmica, instalação de SSD, backup de arquivos e otimização de sistema.',
      preco_base: 75.00,
      prestador: 'Rafael Albuquerque',
      cidade: 'Fortaleza',
      avaliacao: 4.9,
      foto: '../assets/Group 73.png'
    }
  ];

  let allServices = [...MOCK_SERVICES];
  let selectedCategory = 'todos';

  const servicesGrid = document.getElementById('servicesGrid');
  const resultsCount = document.getElementById('resultsCount');
  const emptyState = document.getElementById('emptyState');
  const searchInput = document.getElementById('searchInput');
  const cityFilter = document.getElementById('cityFilter');
  const sortSelect = document.getElementById('sortSelect');
  const categoryPills = document.querySelectorAll('.cat-pill');
  const clearFiltersBtn = document.getElementById('clearFiltersBtn');
  const resetEmptyBtn = document.getElementById('resetEmptyBtn');

  const modal = document.getElementById('serviceModal');
  const closeModalBtn = document.getElementById('closeModalBtn');
  const requestForm = document.getElementById('requestServiceForm');
  let activeService = null;

  const urlParams = new URLSearchParams(window.location.search);
  const initialCat = urlParams.get('categoria');
  const initialSearch = urlParams.get('busca');

  if (initialSearch) {
    searchInput.value = initialSearch;
  }

  if (initialCat) {
    selectedCategory = initialCat;
    categoryPills.forEach((pill) => {
      pill.classList.toggle('active', pill.dataset.category.toLowerCase() === initialCat.toLowerCase());
    });
  }

  function formatCurrency(value) {
    return Number(value).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  }

  function renderServices(list) {
    servicesGrid.innerHTML = '';

    if (list.length === 0) {
      emptyState.classList.remove('hidden');
      resultsCount.textContent = '0 serviços encontrados';
      return;
    }

    emptyState.classList.add('hidden');
    resultsCount.textContent = `${list.length} ${list.length === 1 ? 'serviço disponível' : 'serviços disponíveis'}`;

    list.forEach((service) => {
      const card = document.createElement('article');
      card.className = 'service-card';
      card.innerHTML = `
        <div class="card-photo-wrap">
          <a href="perfil.html?id=${service.prestador_id}" class="card-photo-link">
            <img src="${service.foto}" alt="Foto de ${service.prestador}" />
          </a>
          <div class="card-photo-badges">
            <span class="card-category">${service.categoria}</span>
            <span class="card-rating">★ ${service.avaliacao.toFixed(1)}</span>
          </div>
        </div>

        <div class="card-body-content">
          <div>
            <h2 class="card-title">${service.titulo}</h2>
            <p class="card-desc">${service.descricao}</p>
          </div>

          <div>
            <div class="card-provider-row">
              <a href="perfil.html?id=${service.prestador_id}" class="provider-profile-link">
                <strong>${service.prestador}</strong>
                <span>${service.cidade} • CE</span>
              </a>
              <a href="perfil.html?id=${service.prestador_id}" class="btn-view-profile">Ver perfil</a>
            </div>

            <div class="card-footer">
              <div class="card-price">
                <span>A partir de</span>
                <strong>${formatCurrency(service.preco_base)}</strong>
              </div>
              <button type="button" class="btn-hire-service" data-id="${service.id}">
                Solicitar
              </button>
            </div>
          </div>
        </div>
      `;
      servicesGrid.appendChild(card);
    });

    document.querySelectorAll('.btn-hire-service').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = Number(btn.dataset.id);
        const found = allServices.find((item) => item.id === id);
        if (found) openModal(found);
      });
    });
  }

  function applyFilters() {
    const query = searchInput.value.trim().toLowerCase();
    const city = cityFilter.value;
    const sort = sortSelect.value;

    let filtered = allServices.filter((item) => {
      const matchCat =
        selectedCategory === 'todos' ||
        item.categoria.toLowerCase() === selectedCategory.toLowerCase();
      const matchCity = !city || item.cidade.toLowerCase() === city.toLowerCase();
      const matchQuery =
        !query ||
        item.titulo.toLowerCase().includes(query) ||
        item.descricao.toLowerCase().includes(query) ||
        item.prestador.toLowerCase().includes(query) ||
        item.categoria.toLowerCase().includes(query);

      return matchCat && matchCity && matchQuery;
    });

    if (sort === 'menor-preco') {
      filtered.sort((a, b) => a.preco_base - b.preco_base);
    } else if (sort === 'maior-preco') {
      filtered.sort((a, b) => b.preco_base - a.preco_base);
    } else if (sort === 'avaliacao') {
      filtered.sort((a, b) => b.avaliacao - a.avaliacao);
    }

    renderServices(filtered);
  }

  function openModal(service) {
    activeService = service;
    document.getElementById('modalCategory').textContent = service.categoria;
    document.getElementById('modalTitle').textContent = service.titulo;
    document.getElementById('modalProvider').textContent = `${service.prestador} • ${service.cidade}, CE`;
    document.getElementById('modalDescription').textContent = service.descricao;
    document.getElementById('modalPrice').textContent = formatCurrency(service.preco_base);
    document.getElementById('modalRating').textContent = `★ ${service.avaliacao.toFixed(1)}`;
    modal.classList.remove('hidden');
  }

  function closeModal() {
    modal.classList.add('hidden');
    activeService = null;
  }

  categoryPills.forEach((pill) => {
    pill.addEventListener('click', () => {
      categoryPills.forEach((p) => p.classList.remove('active'));
      pill.classList.add('active');
      selectedCategory = pill.dataset.category;
      applyFilters();
    });
  });

  searchInput.addEventListener('input', applyFilters);
  cityFilter.addEventListener('change', applyFilters);
  sortSelect.addEventListener('change', applyFilters);

  function resetAllFilters() {
    searchInput.value = '';
    cityFilter.value = '';
    sortSelect.value = 'recentes';
    selectedCategory = 'todos';
    categoryPills.forEach((p) => p.classList.toggle('active', p.dataset.category === 'todos'));
    applyFilters();
  }

  clearFiltersBtn.addEventListener('click', resetAllFilters);
  resetEmptyBtn.addEventListener('click', resetAllFilters);
  closeModalBtn.addEventListener('click', closeModal);

  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeModal();
  });

  requestForm.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!activeService) return;
    alert(`Solicitação enviada para ${activeService.prestador}! Acompanhe o status na sua conta.`);
    requestForm.reset();
    closeModal();
  });

  applyFilters();
});
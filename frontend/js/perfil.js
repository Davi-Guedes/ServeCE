document.addEventListener('DOMContentLoaded', () => {
  const urlParams = new URLSearchParams(window.location.search);
  const providerId = Number(urlParams.get('id')) || 101;

  // Tenta carregar da rota GET /profiles/:profileId do seu back-end
  fetch(`http://localhost:3000/profiles/${providerId}`)
    .then((res) => (res.ok ? res.json() : null))
    .then((apiProfile) => {
      if (!apiProfile) return;
      document.getElementById('profileIdTag').textContent = `ID #${String(apiProfile.id).padStart(4, '0')}`;
      document.getElementById('profileName').textContent = apiProfile.nome_perfil;
      document.getElementById('profileBio').textContent =
        apiProfile.descricao || 'Profissional cadastrado no ServeCE.';
    })
    .catch(() => {});

  const PROVIDERS_DB = {
    101: {
      id: '0101',
      nome: 'Carlos Eduardo',
      especialidade: 'Eletricista',
      cidade: 'Sobral • Ceará',
      foto: '../assets/Group 67.png',
      avaliacao: '★ 4.9',
      servicosConcluidos: 48,
      membroDesde: '2025',
      whatsapp: '5588999990101',
      bio: 'Eletricista residencial e predial com mais de 6 anos de atuação em Sobral. Especializado em quadros de distribuição, instalação de chuveiros, iluminação LED e manutenção preventiva.',
      tags: ['Instalação Elétrica', 'Atendimento Urgente', 'Garantia de 90 dias'],
      servicos: [
        {
          id: 1,
          categoria: 'Manutenção',
          titulo: 'Instalação Elétrica Residencial e Troca de Disjuntores',
          descricao: 'Instalação de tomadas, chuveiros elétricos, luminárias, quadros de distribuição e revisão completa da rede.',
          preco: 85.0
        },
        {
          id: 11,
          categoria: 'Manutenção',
          titulo: 'Instalação de Ar-Condicionado Split e Ponto 220V',
          descricao: 'Passagem de fiação dedicada com disjuntor exclusivo e aterramento seguindo normas técnicas.',
          preco: 140.0
        }
      ],
      avaliacoes: [
        {
          cliente: 'Fernanda Oliveira',
          nota: '★ 5.0',
          comentario: 'Muito pontual e organizado. Resolveu um curto no quadro elétrico em menos de uma hora.'
        },
        {
          cliente: 'Ricardo Mendes',
          nota: '★ 4.8',
          comentario: 'Preço justo e explicou tudo que precisava ser trocado antes de fazer o serviço.'
        }
      ]
    },
    102: {
      id: '0102',
      nome: 'Mariana Silva',
      especialidade: 'Diarista',
      cidade: 'Sobral • Ceará',
      foto: '../assets/Group 71.png',
      avaliacao: '★ 5.0',
      servicosConcluidos: 72,
      membroDesde: '2024',
      whatsapp: '5588999990102',
      bio: 'Profissional dedicada à limpeza residencial detalhada, pós-obra e organização de ambientes em Sobral. Trabalho com agilidade, cuidado com móveis e produtos adequados para cada superfície.',
      tags: ['Faxina Pesada', 'Pós-Obra', 'Pontualidade'],
      servicos: [
        {
          id: 2,
          categoria: 'Limpeza',
          titulo: 'Faxina Residencial Completa e Limpeza Pós-Obra',
          descricao: 'Limpeza detalhada de casas e apartamentos, higienização de cozinhas, banheiros, vidros e organização geral.',
          preco: 130.0
        }
      ],
      avaliacoes: [
        {
          cliente: 'Patrícia Costa',
          nota: '★ 5.0',
          comentario: 'Impecável! Deixou o apartamento inteiro brilhando.'
        }
      ]
    }
  };

  const provider = PROVIDERS_DB[providerId] || PROVIDERS_DB[101];

  // Preenche o Card-Crachá
  document.getElementById('profilePhoto').src = provider.foto;
  document.getElementById('profilePhoto').alt = `Foto de ${provider.nome}`;
  document.getElementById('profileVerticalRole').textContent = provider.especialidade;
  document.getElementById('profileIdTag').textContent = `ID #${provider.id}`;
  document.getElementById('profileName').textContent = provider.nome;
  document.getElementById('profileCity').textContent = provider.cidade;
  document.getElementById('profileRating').textContent = provider.avaliacao;
  document.getElementById('profileJobsCount').textContent = provider.servicosConcluidos;
  document.getElementById('profileMemberSince').textContent = provider.membroDesde;

  // Preenche Detalhes
  document.getElementById('profileBio').textContent = provider.bio;
  document.getElementById('whatsappContactBtn').href =
    `https://wa.me/${provider.whatsapp}?text=Olá ${encodeURIComponent(provider.nome)}, vi seu perfil no ServeCE!`;

  const tagsContainer = document.getElementById('profileTags');
  tagsContainer.innerHTML = provider.tags.map((tag) => `<span>${tag}</span>`).join('');

  // Renderiza Serviços Oferecidos
  const servicesList = document.getElementById('offeredServicesList');
  servicesList.innerHTML = provider.servicos
    .map(
      (srv) => `
      <div class="offered-item">
        <div class="offered-item-info">
          <span class="offered-cat">${srv.categoria}</span>
          <h3>${srv.titulo}</h3>
          <p>${srv.descricao}</p>
        </div>
        <div class="offered-item-action">
          <div class="offered-price">
            <span>A partir de</span>
            <strong>${srv.preco.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</strong>
          </div>
          <button type="button" class="btn-hire-offered" data-title="${srv.titulo}" data-cat="${srv.categoria}">
            Solicitar
          </button>
        </div>
      </div>
    `
    )
    .join('');

  // Renderiza Avaliações
  const reviewsList = document.getElementById('reviewsList');
  reviewsList.innerHTML = provider.avaliacoes
    .map(
      (rev) => `
      <div class="review-item">
        <div class="review-top">
          <strong>${rev.cliente}</strong>
          <span class="review-stars">${rev.nota}</span>
        </div>
        <p>${rev.comentario}</p>
      </div>
    `
    )
    .join('');

  // Controle do Modal de Contratação
  const hireModal = document.getElementById('hireModal');
  const closeHireModal = document.getElementById('closeHireModal');
  const hireForm = document.getElementById('hireForm');

  document.querySelectorAll('.btn-hire-offered').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.getElementById('hireModalCat').textContent = btn.dataset.cat;
      document.getElementById('hireModalTitle').textContent = btn.dataset.title;
      document.getElementById('hireModalPro').textContent = `Prestador: ${provider.nome} (${provider.cidade})`;
      hireModal.classList.remove('hidden');
    });
  });

  closeHireModal.addEventListener('click', () => hireModal.classList.add('hidden'));
  hireModal.addEventListener('click', (e) => {
    if (e.target === hireModal) hireModal.classList.add('hidden');
  });

  hireForm.addEventListener('submit', (e) => {
    e.preventDefault();
    alert(`Solicitação enviada para ${provider.nome}!`);
    hireForm.reset();
    hireModal.classList.add('hidden');
  });
});
document.addEventListener('DOMContentLoaded', () => {
  const API_URL = 'http://localhost:3000';
  const token = localStorage.getItem('servece_token');
  const storedUser = JSON.parse(localStorage.getItem('servece_user') || 'null');

  // Estado inicial (com dados de demonstração se o servidor estiver offline)
  const state = {
    user: storedUser || {
      id: 1,
      nome: 'Marcelo Henrique',
      email: 'marcelo@servece.com.br'
    },
    profile: {
      id: 1,
      nome_perfil: 'Marcelo Henrique • Soluções Digitais & Elétrica',
      descricao: 'Atendimento rápido e especializado em Sobral e região.',
      status: 'ativo'
    },
    telefones: [
      { id: 1, numero: '88999991111', principal: true },
      { id: 2, numero: '88988882222', principal: false }
    ],
    meusServicos: [
      {
        id: 10,
        categoria: 'Manutenção & Elétrica',
        nome: 'Instalação Elétrica Residencial e Troca de Disjuntores',
        descricao: 'Instalação de tomadas, chuveiros elétricos, luminárias e revisão geral.',
        valor_min: 85.00,
        bairro: 'Centro',
        cidade: 'Sobral',
        status: 'ativo'
      },
      {
        id: 11,
        categoria: 'Assistência Técnica',
        nome: 'Formatação e Manutenção Preventiva de Notebooks',
        descricao: 'Limpeza interna, troca de pasta térmica e instalação de SSD.',
        valor_min: null, // NULL = "A combinar" conforme 01_schema.sql
        bairro: 'Junco',
        cidade: 'Sobral',
        status: 'pausado'
      }
    ],
    contratacoesCliente: [
      {
        id: 501,
        servico_nome: 'Faxina Residencial Completa',
        prestador_nome: 'Mariana Silva',
        cidade: 'Sobral',
        valor_min: 130.00,
        data: '01/12/2026',
        status: 'atendido',
        conclusao_confirmada_cliente_em: '2026-12-01 10:00:00',
        conclusao_confirmada_prestador_em: '2026-12-01 10:15:00',
        avaliado: false
      },
      {
        id: 502,
        servico_nome: 'Reparo de Vazamentos e Instalação Hidráulica',
        prestador_nome: 'Antônio Marcos',
        cidade: 'Tianguá',
        valor_min: 90.00,
        data: '30/11/2026',
        status: 'contatado',
        conclusao_confirmada_cliente_em: null,
        conclusao_confirmada_prestador_em: '2026-11-30 17:40:00',
        avaliado: false
      }
    ],
    pedidosRecebidos: [
      {
        id: 601,
        cliente_nome: 'Fernanda Oliveira',
        cliente_telefone: '(88) 99712-3456',
        servico_nome: 'Instalação Elétrica Residencial e Troca de Disjuntores',
        data: '01/12/2026',
        status: 'contatado',
        conclusao_confirmada_cliente_em: null,
        conclusao_confirmada_prestador_em: null
      },
      {
        id: 602,
        cliente_nome: 'Ricardo Mendes',
        cliente_telefone: '(88) 99644-8899',
        servico_nome: 'Instalação Elétrica Residencial e Troca de Disjuntores',
        data: '29/11/2026',
        status: 'atendido',
        conclusao_confirmada_cliente_em: '2026-11-29 18:00:00',
        conclusao_confirmada_prestador_em: null
      }
    ]
  };

  // =========================================
  // 1. CARREGAR PERFIL REAL DA API (/profiles/me)
  // =========================================
  async function syncWithBackend() {
    if (!token) return;
    try {
      const res = await fetch(`${API_URL}/profiles/me`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        if (data && data.id) {
          state.profile = data;
          document.getElementById('navPublicProfileLink').href = `perfil.html?id=${data.id}`;
        }
      }
    } catch {
      // Mantém dados locais se o back-end estiver offline
    }
  }

  // =========================================
  // 2. PREENCHER DADOS DO USUÁRIO E ABAS
  // =========================================
  function initHeaderAndAccount() {
    const initials = state.user.nome
      .split(' ')
      .slice(0, 2)
      .map((n) => n[0])
      .join('')
      .toUpperCase();

    document.getElementById('sidebarAvatar').textContent = initials || 'SC';
    document.getElementById('sidebarUserName').textContent = state.user.nome;
    document.getElementById('sidebarUserEmail').textContent = state.user.email;

    document.getElementById('accNomeInput').value = state.user.nome;
    document.getElementById('accEmailInput').value = state.user.email;

    document.getElementById('nomePerfilInput').value = state.profile.nome_perfil || '';
    document.getElementById('descricaoPerfilInput').value = state.profile.descricao || '';
    document.getElementById('statusPerfilSelect').value = state.profile.status || 'ativo';
    updateProfileBadge(state.profile.status);
  }

  function updateProfileBadge(status) {
    const badge = document.getElementById('profileStatusBadge');
    badge.textContent = status === 'ativo' ? 'Ativo' : 'Inativo';
    badge.className = `status-pill ${status === 'ativo' ? 'status-ativo' : 'status-pausado'}`;
  }

  // Navegação entre abas da sidebar
  document.querySelectorAll('.sidebar-tab').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.sidebar-tab').forEach((b) => b.classList.remove('active'));
      document.querySelectorAll('.tab-panel').forEach((p) => p.classList.add('hidden'));

      btn.classList.add('active');
      document.getElementById(btn.dataset.tab).classList.remove('hidden');
    });
  });

  // =========================================
  // 3. RENDERIZAR CONTRATAÇÕES DO CLIENTE
  //    (Com regra de dupla confirmação antes da avaliação!)
  // =========================================
  let activeReviewContractId = null;

  function renderClientContracts() {
    const container = document.getElementById('clientContractsList');
    container.innerHTML = state.contratacoesCliente
      .map((item) => {
        const cliOk = Boolean(item.conclusao_confirmada_cliente_em);
        const proOk = Boolean(item.conclusao_confirmada_prestador_em);
        const ambosConfirmaram = cliOk && proOk;

        const statusLabel = {
          contatado: 'Em andamento / Contatado',
          atendido: 'Atendido',
          nao_atendido: 'Não atendido'
        }[item.status];

        return `
        <article class="item-card">
          <div class="item-card-top">
            <span class="status-pill status-${item.status}">${statusLabel}</span>
            <span class="item-date">Solicitado em ${item.data}</span>
          </div>

          <h3>${item.servico_nome}</h3>
          <p class="item-sub">Profissional: <strong>${item.prestador_nome}</strong> • ${item.cidade}</p>

          <div class="confirmation-tracker">
            <span class="conf-step ${cliOk ? 'done' : ''}">
              ${cliOk ? '✔' : '○'} Você confirmou a conclusão
            </span>
            <span>•</span>
            <span class="conf-step ${proOk ? 'done' : ''}">
              ${proOk ? '✔' : '○'} Profissional confirmou a conclusão
            </span>
          </div>

          <div class="item-actions-bar">
            <span class="item-price-tag">
              ${item.valor_min ? `Base: R$ ${Number(item.valor_min).toFixed(2).replace('.', ',')}` : 'Valor a combinar'}
            </span>

            <div class="btn-group-inline">
              ${
                !cliOk
                  ? `<button type="button" class="btn-action-sm btn-indigo" data-confirm-client="${item.id}">
                      Confirmar Conclusão
                    </button>`
                  : ''
              }

              ${
                item.avaliado
                  ? `<span class="verified-chip">★ Avaliação enviada</span>`
                  : `<button type="button" class="btn-action-sm btn-mint" data-open-review="${item.id}" ${
                      !ambosConfirmaram ? 'disabled title="Disponível após confirmação das duas partes"' : ''
                    }>
                      Avaliar Serviço
                    </button>`
              }
            </div>
          </div>
        </article>
      `;
      })
      .join('');

    // Confirmar conclusão pelo cliente
    container.querySelectorAll('[data-confirm-client]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = Number(btn.dataset.confirmClient);
        const found = state.contratacoesCliente.find((c) => c.id === id);
        if (found) {
          found.conclusao_confirmada_cliente_em = new Date().toISOString();
          found.status = 'atendido';
          renderClientContracts();
        }
      });
    });

    // Abrir modal de avaliação
    container.querySelectorAll('[data-open-review]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = Number(btn.dataset.openReview);
        const found = state.contratacoesCliente.find((c) => c.id === id);
        if (!found) return;
        activeReviewContractId = id;
        document.getElementById('reviewModalSubtitle').textContent = `${found.servico_nome} (${found.prestador_nome})`;
        document.getElementById('reviewModal').classList.remove('hidden');
      });
    });
  }

  // =========================================
  // 4. RENDERIZAR PEDIDOS RECEBIDOS (PRESTADOR)
  // =========================================
  function renderProviderOrders() {
    const container = document.getElementById('providerOrdersList');
    const pendentes = state.pedidosRecebidos.filter((p) => !p.conclusao_confirmada_prestador_em).length;
    document.getElementById('pendingOrdersCount').textContent = pendentes;

    container.innerHTML = state.pedidosRecebidos
      .map((order) => {
        const cliOk = Boolean(order.conclusao_confirmada_cliente_em);
        const proOk = Boolean(order.conclusao_confirmada_prestador_em);

        const statusLabel = {
          contatado: 'Aguardando / Contatado',
          atendido: 'Atendido',
          nao_atendido: 'Não atendido'
        }[order.status];

        return `
        <article class="item-card">
          <div class="item-card-top">
            <span class="status-pill status-${order.status}">${statusLabel}</span>
            <span class="item-date">Recebido em ${order.data}</span>
          </div>

          <h3>${order.servico_nome}</h3>
          <p class="item-sub">Cliente: <strong>${order.cliente_nome}</strong> • WhatsApp: ${order.cliente_telefone}</p>

          <div class="confirmation-tracker">
            <span class="conf-step ${proOk ? 'done' : ''}">
              ${proOk ? '✔' : '○'} Sua confirmação de conclusão
            </span>
            <span>•</span>
            <span class="conf-step ${cliOk ? 'done' : ''}">
              ${cliOk ? '✔' : '○'} Confirmação do cliente
            </span>
          </div>

          <div class="item-actions-bar">
            <a href="https://wa.me/55${order.cliente_telefone.replace(/\D/g, '')}" target="_blank" rel="noopener" class="btn-action-sm btn-outline" style="text-decoration:none;">
              Conversar no WhatsApp
            </a>

            <div class="btn-group-inline">
              ${
                !proOk
                  ? `<button type="button" class="btn-action-sm btn-mint" data-confirm-pro="${order.id}">
                      Confirmar Conclusão
                    </button>`
                  : `<span class="verified-chip">✔ Concluído por você</span>`
              }
              ${
                order.status === 'contatado'
                  ? `<button type="button" class="btn-action-sm btn-danger-soft" data-cancel-order="${order.id}">
                      Não atendido
                    </button>`
                  : ''
              }
            </div>
          </div>
        </article>
      `;
      })
      .join('');

    container.querySelectorAll('[data-confirm-pro]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = Number(btn.dataset.confirmPro);
        const found = state.pedidosRecebidos.find((o) => o.id === id);
        if (found) {
          found.conclusao_confirmada_prestador_em = new Date().toISOString();
          found.status = 'atendido';
          renderProviderOrders();
        }
      });
    });

    container.querySelectorAll('[data-cancel-order]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = Number(btn.dataset.cancelOrder);
        const found = state.pedidosRecebidos.find((o) => o.id === id);
        if (found) {
          found.status = 'nao_atendido';
          renderProviderOrders();
        }
      });
    });
  }

  // =========================================
  // 5. RENDERIZAR MEUS SERVIÇOS & PERFIL (/profiles/me)
  // =========================================
  function renderMyServices() {
    const container = document.getElementById('myServicesList');
    container.innerHTML = state.meusServicos
      .map(
        (srv) => `
        <article class="item-card">
          <div class="item-card-top">
            <span class="status-pill status-${srv.status}">${srv.status === 'ativo' ? 'Ativo' : 'Pausado'}</span>
            <span class="item-date">${srv.categoria} • ${srv.bairro ? `${srv.bairro}, ` : ''}${srv.cidade}</span>
          </div>

          <h3>${srv.nome}</h3>
          <p class="item-sub">${srv.descricao}</p>

          <div class="item-actions-bar">
            <span class="item-price-tag">
              ${srv.valor_min !== null ? `A partir de R$ ${Number(srv.valor_min).toFixed(2).replace('.', ',')}` : 'Valor a combinar'}
            </span>

            <div class="btn-group-inline">
              <button type="button" class="btn-action-sm btn-outline" data-toggle-srv="${srv.id}">
                ${srv.status === 'ativo' ? 'Pausar anúncio' : 'Reativar anúncio'}
              </button>
              <button type="button" class="btn-action-sm btn-danger-soft" data-remove-srv="${srv.id}">
                Remover
              </button>
            </div>
          </div>
        </article>
      `
      )
      .join('');

    container.querySelectorAll('[data-toggle-srv]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = Number(btn.dataset.toggleSrv);
        const found = state.meusServicos.find((s) => s.id === id);
        if (found) {
          found.status = found.status === 'ativo' ? 'pausado' : 'ativo';
          renderMyServices();
        }
      });
    });

    container.querySelectorAll('[data-remove-srv]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = Number(btn.dataset.removeSrv);
        state.meusServicos = state.meusServicos.filter((s) => s.id !== id);
        renderMyServices();
      });
    });
  }

  // Salvar Perfil Profissional via PATCH /profiles/me
  document.getElementById('proProfileForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const payload = {
      nome_perfil: document.getElementById('nomePerfilInput').value.trim(),
      descricao: document.getElementById('descricaoPerfilInput').value.trim(),
      status: document.getElementById('statusPerfilSelect').value
    };

    try {
      if (token) {
        await fetch(`${API_URL}/profiles/me`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify(payload)
        });
      }
    } catch {
      // Fallback local
    }

    state.profile = { ...state.profile, ...payload };
    updateProfileBadge(payload.status);
    alert('Perfil profissional atualizado com sucesso!');
  });

  // =========================================
  // 6. TELEFONES MULTIVALORADOS (tabela telefones)
  // =========================================
  function renderPhones() {
    const list = document.getElementById('phonesList');
    const select = document.getElementById('srvTelefone');

    list.innerHTML = state.telefones
      .map(
        (tel) => `
        <div class="phone-row">
          <div>
            <span class="phone-number-text">${tel.numero}</span>
            ${tel.principal ? '<span class="badge-principal">Principal</span>' : ''}
          </div>
          <div class="btn-group-inline">
            ${
              !tel.principal
                ? `<button type="button" class="btn-action-sm btn-outline" data-set-main="${tel.id}">Tornar principal</button>`
                : ''
            }
            <button type="button" class="btn-action-sm btn-danger-soft" data-del-phone="${tel.id}">Excluir</button>
          </div>
        </div>
      `
      )
      .join('');

    select.innerHTML =
      '<option value="">Usar telefone principal da conta</option>' +
      state.telefones.map((t) => `<option value="${t.id}">${t.numero}${t.principal ? ' (Principal)' : ''}</option>`).join('');

    list.querySelectorAll('[data-set-main]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = Number(btn.dataset.setMain);
        state.telefones.forEach((t) => (t.principal = t.id === id));
        renderPhones();
      });
    });

    list.querySelectorAll('[data-del-phone]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = Number(btn.dataset.delPhone);
        state.telefones = state.telefones.filter((t) => t.id !== id);
        renderPhones();
      });
    });
  }

  document.getElementById('addPhoneForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const rawDigits = document.getElementById('newPhoneInput').value.replace(/\D/g, '');
    const isMain = document.getElementById('newPhonePrincipal').checked;

    if (rawDigits.length < 10 || rawDigits.length > 15) {
      alert('Digite um número válido com DDD (apenas dígitos, entre 10 e 15 números).');
      return;
    }

    if (isMain) {
      state.telefones.forEach((t) => (t.principal = false));
    }

    state.telefones.push({
      id: Date.now(),
      numero: rawDigits,
      principal: isMain || state.telefones.length === 0
    });

    e.target.reset();
    renderPhones();
  });

  document.getElementById('accountForm').addEventListener('submit', (e) => {
    e.preventDefault();
    state.user.nome = document.getElementById('accNomeInput').value.trim();
    state.user.email = document.getElementById('accEmailInput').value.trim();
    localStorage.setItem('servece_user', JSON.stringify(state.user));
    initHeaderAndAccount();
    alert('Dados pessoais atualizados!');
  });

  // =========================================
  // 7. MODAIS (NOVO SERVIÇO E AVALIAÇÃO)
  // =========================================
  const newServiceModal = document.getElementById('newServiceModal');
  document.getElementById('openNewServiceModalBtn').addEventListener('click', () => {
    newServiceModal.classList.remove('hidden');
  });
  document.getElementById('closeNewServiceModal').addEventListener('click', () => {
    newServiceModal.classList.add('hidden');
  });

  document.getElementById('newServiceForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const catSelect = document.getElementById('srvCategoria');
    const valorRaw = document.getElementById('srvValorMin').value;

    state.meusServicos.unshift({
      id: Date.now(),
      categoria: catSelect.options[catSelect.selectedIndex].text,
      nome: document.getElementById('srvNome').value.trim(),
      descricao: document.getElementById('srvDescricao').value.trim(),
      valor_min: valorRaw !== '' ? Number(valorRaw) : null,
      cidade: document.getElementById('srvCidade').value.trim() || 'Sobral',
      bairro: document.getElementById('srvBairro').value.trim(),
      status: 'ativo'
    });

    e.target.reset();
    newServiceModal.classList.add('hidden');
    renderMyServices();
  });

  const reviewModal = document.getElementById('reviewModal');
  document.getElementById('closeReviewModal').addEventListener('click', () => {
    reviewModal.classList.add('hidden');
  });

  document.getElementById('reviewForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const found = state.contratacoesCliente.find((c) => c.id === activeReviewContractId);
    if (found) {
      found.avaliado = true;
    }
    e.target.reset();
    reviewModal.classList.add('hidden');
    renderClientContracts();
    alert('Avaliação registrada com sucesso!');
  });

  // Logout
  document.getElementById('logoutBtn').addEventListener('click', () => {
    localStorage.removeItem('servece_token');
    localStorage.removeItem('servece_user');
    window.location.href = '../index.html';
  });

  // Inicialização
  syncWithBackend().then(() => {
    initHeaderAndAccount();
    renderClientContracts();
    renderProviderOrders();
    renderMyServices();
    renderPhones();
  });
});
document.addEventListener('DOMContentLoaded', async () => {
  const byId = (id) => document.getElementById(id);
  const id = new URLSearchParams(location.search).get('id');
  const message = byId('profileMessage');
  if (!/^[1-9]\d*$/.test(id || '')) {
    message.textContent = 'Perfil profissional inválido.';
    return;
  }

  async function hire(service, button, status) {
    if (button.disabled) return;
    if (!confirm('Deseja confirmar a contratação deste serviço? O telefone do prestador será liberado após o registro.')) return;
    button.disabled = true;
    status.textContent = 'Registrando sua solicitação...';
    try {
      const { contract } = await api('/contracts', {
        method: 'POST',
        body: { service_id: service.id },
      });
      const url = contactLink(contract.telefone);
      if (!url) throw new Error('A contratação foi registrada, mas não há telefone disponível.');
      const link = document.createElement('a');
      link.className = 'btn-contact-pro';
      link.href = url;
      link.target = '_blank';
      link.rel = 'noopener';
      link.textContent = 'Conversar no WhatsApp';
      button.replaceWith(link);
      status.textContent = contract.ja_existente
        ? 'Você já tinha uma solicitação para este serviço. O contato foi liberado novamente.'
        : 'Contratação registrada! O telefone do prestador foi liberado.';
    } catch (error) {
      if (error.status === 401) {
        const returnTo = location.pathname + location.search;
        location.assign('login.html?redirect=' + encodeURIComponent(returnTo));
        return;
      }
      status.textContent = error.message;
      button.disabled = false;
    }
  }

  try {
    const { profile, services, reputation, reviews } = await api('/profiles/' + id);
    byId('profileName').textContent = profile.nome_perfil;
    byId('profileIdTag').textContent = 'ID #' + profile.id;
    byId('profileBio').textContent = profile.descricao || 'Sem descrição.';
    byId('profileCity').textContent = [...new Set(services.map((s) => s.cidade))].join(' • ');
    byId('profileJobsCount').textContent = services.length;
    byId('reviewCount').textContent = reputation.total_avaliacoes;
    byId('profileRating').textContent = reputation.media == null ? '—' : '★ ' + reputation.media.toFixed(1);
    byId('reviewsSummary').textContent = reputation.total_avaliacoes + (reputation.total_avaliacoes === 1 ? ' avaliação' : ' avaliações');
    byId('profileVerticalRole').textContent = 'Profissional';

    for (const category of new Set(services.map((s) => s.categoria.nome))) {
      const tag = document.createElement('span');
      tag.textContent = category;
      byId('profileTags').append(tag);
    }

    for (const service of services) {
      const item = document.createElement('article');
      item.className = 'offered-item';
      item.innerHTML = '<div class="offered-item-info"><span class="offered-cat"></span><h3></h3><p></p></div><div class="offered-item-action"><strong></strong><button type="button" class="btn-hire-offered">Contratar</button></div><p class="hire-status" role="status"></p>';
      item.querySelector('.offered-cat').textContent = service.categoria.nome;
      item.querySelector('h3').textContent = service.nome;
      item.querySelector('.offered-item-info p').textContent = service.descricao || '';
      item.querySelector('.offered-item-action strong').textContent = servicePrice(service.valor_min);
      const button = item.querySelector('button');
      const status = item.querySelector('.hire-status');
      button.addEventListener('click', () => hire(service, button, status));
      byId('offeredServicesList').append(item);
    }
    if (!services.length) byId('offeredServicesList').textContent = 'Nenhum serviço ativo.';

    for (const review of reviews) {
      const item = document.createElement('div');
      item.className = 'review-item';
      item.innerHTML = '<strong class="review-stars"></strong><p></p>';
      item.querySelector('strong').textContent = '★ ' + review.nota;
      item.querySelector('p').textContent = review.comentario || 'Avaliação sem comentário.';
      byId('reviewsList').append(item);
    }
    if (!reviews.length) byId('reviewsList').textContent = 'Ainda não há avaliações.';
    message.textContent = '';
    document.querySelector('.profile-layout-grid').classList.remove('hidden');
  } catch (error) {
    message.textContent = error.message;
  }
});

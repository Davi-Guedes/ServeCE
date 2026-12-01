document.addEventListener('DOMContentLoaded', async () => {
  const byId = (id) => document.getElementById(id);
  const id = new URLSearchParams(location.search).get('id');
  const message = byId('profileMessage');
  if (!/^[1-9]\d*$/.test(id || '')) {
    message.textContent = 'Perfil profissional inválido.';
    return;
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
    byId('reviewsSummary').textContent = reputation.total_avaliacoes + ' avaliação(ões)';
    byId('profileVerticalRole').textContent = 'Profissional';
    const contact = byId('whatsappContactBtn');
    const phone = contactLink(services.find((s) => s.telefone)?.telefone);
    if (phone) contact.href = phone;
    else contact.classList.add('hidden');
    for (const category of new Set(services.map((s) => s.categoria.nome))) {
      const tag = document.createElement('span');
      tag.textContent = category;
      byId('profileTags').append(tag);
    }
    for (const service of services) {
      const item = document.createElement('article');
      item.className = 'offered-item';
      item.innerHTML = '<div class="offered-item-info"><span class="offered-cat"></span><h3></h3><p></p></div><div class="offered-item-action"><strong></strong></div>';
      item.querySelector('span').textContent = service.categoria.nome;
      item.querySelector('h3').textContent = service.nome;
      item.querySelector('p').textContent = service.descricao;
      item.querySelector('strong').textContent = servicePrice(service.valor_min);
      const url = contactLink(service.telefone);
      if (url) {
        const link = document.createElement('a');
        link.className = 'btn-contact-pro';
        link.href = url;
        link.textContent = 'Conversar no WhatsApp';
        item.lastElementChild.append(link);
      }
      byId('offeredServicesList').append(item);
    }
    if (!services.length) byId('offeredServicesList').textContent = 'Nenhum serviço ativo.';
    for (const review of reviews) {
      const item = document.createElement('div');
      item.className = 'review-item';
      item.innerHTML = '<strong class="review-stars"></strong><p></p>';
      item.querySelector('strong').textContent = '★ ' + review.nota;
      item.querySelector('p').textContent = review.comentario;
      byId('reviewsList').append(item);
    }
    if (!reviews.length) byId('reviewsList').textContent = 'Ainda não há avaliações.';
    message.textContent = '';
    document.querySelector('.profile-layout-grid').classList.remove('hidden');
  } catch (error) {
    message.textContent = error.message;
  }
});

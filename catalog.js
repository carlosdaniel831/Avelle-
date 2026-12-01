/* Vitrine: destaques, catálogo, favoritos e página do produto */
(function () {
  'use strict';
  const A = window.Avelle;
  const U = A.util;
  const { $, esc, money } = U;
  const S = A.state;
  const FAVORITES = 'avelle-favorites';
  let category = 'colecao';
  let detail = { id: null };

  const TITLES = {
    colecao: ['Coleção completa', 'Roupas e acessórios para combinar do seu jeito.'],
    roupas: ['Roupas', 'Peças versáteis para acompanhar seu estilo todos os dias.'],
    acessorios: ['Acessórios', 'Os detalhes que transformam qualquer combinação.']
  };

  /* simulação aproximada: o filtro tinge a foto inteira */
  const PREVIEW = {
    'Areia': 'sepia(.28) saturate(.82) brightness(1.04)', 'Preto': 'grayscale(.72) brightness(.62) contrast(1.12)',
    'Off-white': 'grayscale(.18) brightness(1.18)', 'Dourado': 'sepia(.62) saturate(1.5) hue-rotate(350deg)',
    'Prateado': 'grayscale(.72) brightness(1.18)', 'Marrom': 'sepia(.62) saturate(1.25) brightness(.78)',
    'Azul': 'hue-rotate(175deg) saturate(.8)', 'Verde': 'hue-rotate(65deg) saturate(.8)', 'Rosa': 'hue-rotate(300deg) saturate(.72)'
  };
  const visible = () => S.products.filter((p) => p.active !== false);
  const isFavorite = (id) => S.favorites.includes(id);

  function card(p) {
    const sold = p.stock <= 0;
    const off = p.old > p.price ? Math.round((1 - p.price / p.old) * 100) : 0;
    const stock = sold ? 'Produto esgotado' : p.stock <= 3 ? `Últimas ${p.stock} unidade(s)` : `${p.stock} unidades disponíveis`;
    const button = sold ? '<button class="add" disabled>Esgotado</button>'
      : p.sizes.length ? `<button class="add" data-action="view" data-id="${p.id}">Escolher tamanho →</button>`
        : `<button class="add" data-action="quick-add" data-id="${p.id}">Adicionar à sacola +</button>`;
    return `<article class="product ${sold ? 'sold' : ''}">
      <div class="photo"><a class="photo-link" href="#produto/${p.id}" aria-label="Ver detalhes de ${esc(p.name)}"><img src="${U.safeImage(p.img)}" alt="Imagem ilustrativa de ${esc(p.name)}" loading="lazy"></a>
      <span class="tag">${esc(p.tag || 'Avelle')}</span>
      <button class="favorite-toggle ${isFavorite(p.id) ? 'is-favorite' : ''}" data-action="favorite" data-id="${p.id}" aria-pressed="${isFavorite(p.id)}" aria-label="Favoritar ${esc(p.name)}">${isFavorite(p.id) ? '♥' : '♡'}</button>
      <a class="quick" href="#produto/${p.id}" tabindex="-1" aria-hidden="true">Ver detalhes</a></div>
      <div class="product-info"><div class="category">${esc(p.category)}</div><h3><a href="#produto/${p.id}">${esc(p.name)}</a></h3>
      <div class="price-line"><span class="price">${money(p.price)}</span>${off ? `<span class="old-price">${money(p.old)}</span><span class="discount">−${off}%</span>` : ''}</div>
      <div class="installment ${!sold && p.stock <= 3 ? 'low' : ''}">${stock}</div>${button}</div></article>`;
  }

  function renderHome() {
    const featured = [17, 18, 19, 21].map((id) => visible().find((p) => p.id === id)).filter(Boolean);
    const others = visible().filter((p) => !featured.includes(p) && p.stock > 0);
    $('homeTrendingGrid').innerHTML = featured.concat(others).slice(0, 4).map(card).join('');
  }

  function renderCatalog(next) {
    if (next) category = next;
    const [title, subtitle] = TITLES[category];
    $('catalogTitle').textContent = title;
    $('catalogSubtitle').textContent = subtitle;
    document.querySelectorAll('[data-filter]').forEach((el) => el.classList.toggle('active', el.dataset.filter === category));
    $('sizeFilter').hidden = category === 'acessorios';
    const wanted = { roupas: 'Roupas', acessorios: 'Acessórios' }[category];
    const query = U.normalize($('search').value);
    const size = $('sizeFilter').hidden ? '' : $('sizeFilter').value;
    const sort = $('sort').value;
    const list = visible().filter((p) =>
      (!wanted || p.category === wanted) &&
      (!query || U.normalize([p.name, p.desc, p.tag, p.category].join(' ')).includes(query)) &&
      (!size || p.sizes.includes(size)) &&
      (!$('onlySale').checked || p.old > p.price) &&
      (!$('onlyStock').checked || p.stock > 0));
    if (sort === 'low') list.sort((a, b) => a.price - b.price);
    if (sort === 'high') list.sort((a, b) => b.price - a.price);
    if (sort === 'name') list.sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
    $('resultCount').textContent = `${list.length} produto(s)`;
    $('productGrid').innerHTML = list.length ? list.map(card).join('')
      : '<div class="empty">Não encontramos produtos nesta seleção.<br><button class="btn" data-action="clear-filters">Limpar filtros</button></div>';
  }

  function renderFavorites() {
    const list = visible().filter((p) => isFavorite(p.id));
    $('favCount').textContent = list.length ? `(${list.length})` : '';
    $('favoritesGrid').innerHTML = list.length ? list.map(card).join('')
      : '<div class="empty">Você ainda não salvou nenhum produto. Toque no coração para guardar seus favoritos.<br><a class="btn" href="#colecao">Explorar coleção</a></div>';
  }

  const miniCard = (p) => `<a class="related-card" href="#produto/${p.id}"><img src="${U.safeImage(p.img)}" alt="" loading="lazy"><strong>${esc(p.name)}</strong><span>${money(p.price)}</span></a>`;

  /* Sugestões da outra categoria; muda conforme o produto aberto */
  function lookFor(p) {
    const others = visible().filter((x) => x.category !== p.category && x.stock > 0);
    return others.length < 2 ? others : [0, 1].map((n) => others[(p.id * 3 + n) % others.length]);
  }

  function renderDetail(id) {
    const root = $('productDetailPage');
    const p = visible().find((x) => x.id === id);
    if (!p) {
      root.innerHTML = '<div class="empty">Este produto não está disponível.<br><a class="btn" href="#colecao">Ver coleção</a></div>';
      return 'Produto indisponível';
    }
    if (detail.id !== id) detail = { id, qty: 1, size: '', color: '' };
    if (!p.sizes.includes(detail.size)) detail.size = '';
    if (!p.colors.includes(detail.color)) detail.color = p.colors[0] || '';
    const left = A.cart.available(id);
    detail.qty = Math.max(1, Math.min(detail.qty, left));
    const catalog = p.category === 'Roupas' ? 'roupas' : 'acessorios';
    const related = visible().filter((x) => x.category === p.category && x.id !== p.id).slice(0, 3);
    const look = lookFor(p);
    const canAddLook = look.length && look.every((x) => !x.sizes.length);
    const off = p.old > p.price;

    root.innerHTML = `<nav class="breadcrumb" aria-label="Você está em"><a href="#inicio">Início</a>/<a href="#${catalog}">${esc(p.category)}</a>/<span>${esc(p.name)}</span></nav>
      <div class="product-detail-layout">
        <div class="detail-gallery"><div class="detail-thumbs"><span class="detail-thumb active"><img src="${U.safeImage(p.img)}" alt=""></span></div>
          <div><div class="detail-main-image"><img src="${U.safeImage(p.img)}" alt="Fotografia ilustrativa de ${esc(p.name)}" style="filter:${detail.preview ? PREVIEW[detail.color] || 'none' : 'none'}"></div><div class="variant-caption">${detail.preview ? 'Simulação aproximada da cor: ' + esc(detail.color) + '. ' : ''}Foto ilustrativa.</div></div></div>
        <div class="detail-info"><div class="eyebrow">Avelle · ${esc(p.category)} · ${esc(p.tag || 'Coleção')}</div><h1>${esc(p.name)}</h1>
          <button class="detail-favorite ${isFavorite(id) ? 'is-favorite' : ''}" data-action="favorite" data-id="${id}" aria-pressed="${isFavorite(id)}">${isFavorite(id) ? '♥ Salvo nos favoritos' : '♡ Salvar nos favoritos'}</button>
          <div class="detail-price-row"><span class="detail-price">${money(p.price)}</span>${off ? `<span class="detail-old">${money(p.old)}</span><span class="discount">Economize ${money(p.old - p.price)}</span>` : ''}</div>
          <div class="installment">Preço demonstrativo · sem cobrança real</div>
          <p class="detail-description">${esc(p.desc || 'Uma escolha versátil para o seu dia a dia.')}</p><hr class="detail-divider">
          ${p.sizes.length ? `<div class="option-heading"><span>Tamanho: <span class="option-current">${esc(detail.size || 'selecione')}</span></span><button class="link-button" data-action="size-guide">Guia de tamanhos</button></div>
            <div class="size-options">${p.sizes.map((v) => `<button class="size-choice ${v === detail.size ? 'active' : ''}" data-action="size" data-value="${esc(v)}" aria-pressed="${v === detail.size}">${esc(v)}</button>`).join('')}</div>` : ''}
          ${p.colors.length ? `<div class="option-heading"><span>${p.category === 'Roupas' ? 'Cor' : 'Acabamento / cor'}</span><span class="option-current">${esc(detail.color)}</span></div>
            <div class="color-options">${p.colors.map((v) => `<button class="color-choice ${v === detail.color ? 'active' : ''}" data-action="color" data-value="${esc(v)}" aria-label="${esc(v)}" aria-pressed="${v === detail.color}" title="${esc(v)}"></button>`).join('')}</div>` : ''}
          <div class="detail-buy-row"><div class="detail-quantity"><button data-action="detail-qty" data-delta="-1" aria-label="Diminuir quantidade">−</button><span>${detail.qty}</span><button data-action="detail-qty" data-delta="1" aria-label="Aumentar quantidade">+</button></div>
            <button class="btn detail-add" data-action="detail-add" ${left < 1 ? 'disabled' : ''}>${p.stock < 1 ? 'Esgotado' : left < 1 ? 'Limite atingido na sacola' : 'Adicionar à sacola'}</button></div>
          <p class="stock-line">${p.stock < 1 ? 'Sem estoque no momento.' : p.stock <= 3 ? `Últimas ${p.stock} unidade(s)!` : 'Disponível em estoque.'}</p>
          <p class="detail-note">Frete grátis a partir de ${money(window.AVELLE_CONFIG.freeShippingFrom)}. Entrega e pagamento são demonstrativos.</p>
        </div>
      </div>
      ${look.length ? `<section class="look"><div class="eyebrow">Combinação sugerida</div><h2>Complete o look</h2><div class="related-grid">${look.map(miniCard).join('')}</div>${canAddLook ? '<button class="btn" data-action="add-look">Adicionar sugestões à sacola</button>' : ''}</section>` : ''}
      ${related.length ? `<section class="related-section"><h2>Você também pode gostar</h2><div class="related-grid">${related.map(miniCard).join('')}</div></section>` : ''}`;
    return p.name;
  }

  /* Redesenha o produto mantendo o foco do teclado no mesmo botão */
  function redraw(el) {
    const { action, value, delta } = el.dataset;
    renderDetail(detail.id);
    const selector = `#productDetailPage [data-action="${action}"]` + (value ? `[data-value="${CSS.escape(value)}"]` : '') + (delta ? `[data-delta="${delta}"]` : '');
    document.querySelector(selector)?.focus({ preventScroll: true });
  }

  A.catalog = {
    loadFavorites() {
      const saved = U.read(FAVORITES, []);
      S.favorites = Array.isArray(saved) ? saved.filter(Number.isInteger) : [];
    },
    renderHome, renderCatalog, renderFavorites, renderDetail,
    leaveDetail() { detail = { id: null }; },
    showLoading() {
      ['homeTrendingGrid', 'productGrid', 'favoritesGrid'].forEach((id) => { $(id).innerHTML = '<div class="skeleton"></div>'.repeat(4); });
    }
  };

  Object.assign(A.actions, {
    view: (el) => { location.hash = 'produto/' + el.dataset.id; },
    'quick-add': (el) => A.cart.add(Number(el.dataset.id)),
    favorite: (el) => {
      const id = Number(el.dataset.id);
      const added = !isFavorite(id);
      S.favorites = added ? [...S.favorites, id] : S.favorites.filter((x) => x !== id);
      U.write(FAVORITES, S.favorites);
      A.app.refresh();
      document.querySelector(`.page.active [data-action="favorite"][data-id="${id}"]`)?.focus({ preventScroll: true });
      A.ui.toast(added ? 'Adicionado aos favoritos.' : 'Removido dos favoritos.');
    },
    'clear-filters': () => {
      $('search').value = ''; $('sizeFilter').value = ''; $('sort').value = 'featured';
      $('onlySale').checked = false; $('onlyStock').checked = false;
      renderCatalog();
    },
    size: (el) => { detail.size = el.dataset.value; redraw(el); },
    color: (el) => { detail.color = el.dataset.value; detail.preview = true; redraw(el); },
    'detail-qty': (el) => { detail.qty += Number(el.dataset.delta); redraw(el); },
    'detail-add': () => {
      if (A.cart.add(detail.id, detail)) { detail.qty = 1; renderDetail(detail.id); A.ui.open('cartOverlay'); }
    },
    'add-look': () => {
      const p = A.cart.product(detail.id);
      const added = lookFor(p).filter((x) => A.cart.add(x.id, {}, true)).length;
      if (added) A.ui.open('cartOverlay');
    }
  });
})();

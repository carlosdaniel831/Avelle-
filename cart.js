/* Sacola de compras */
(function () {
  'use strict';
  const A = window.Avelle;
  const U = A.util;
  const { $, esc, money } = U;
  const S = A.state;
  const KEY = 'avelle-cart';

  const product = (id) => S.products.find((p) => p.id === id && p.active !== false);
  const inCart = (id) => S.cart.filter((i) => i.id === id).reduce((n, i) => n + i.qty, 0);
  const totalUnits = () => S.cart.reduce((n, i) => n + i.qty, 0);
  /* quanto ainda cabe na sacola: estoque, limite por produto e limite por pedido */
  const available = (id) => Math.max(0, Math.min(
    Math.min(product(id)?.stock || 0, A.MAX_PER_PRODUCT) - inCart(id), A.MAX_PER_ORDER - totalUnits()));
  const LIMITS = `Limite: ${A.MAX_PER_PRODUCT} unidades por produto e ${A.MAX_PER_ORDER} por pedido.`;
  const subtotal = () => S.cart.reduce((s, i) => s + Math.round((product(i.id)?.price || 0) * 100) * i.qty, 0) / 100;

  /* Remove itens inválidos e respeita o estoque atual */
  function sanitize() {
    const used = {};
    let total = 0;
    S.cart = S.cart.filter((item) => {
      const p = item && product(item.id);
      if (!p || !Number.isInteger(item.qty) || item.qty < 1) return false;
      if (p.sizes.length ? !p.sizes.includes(item.size) : (item.size = 'Padrão', false)) return false;
      if (p.colors.length ? !p.colors.includes(item.color) : (item.color = 'Padrão', false)) return false;
      item.qty = Math.max(0, Math.min(item.qty, Math.min(p.stock, A.MAX_PER_PRODUCT) - (used[p.id] || 0), A.MAX_PER_ORDER - total));
      used[p.id] = (used[p.id] || 0) + item.qty;
      total += item.qty;
      return item.qty > 0;
    });
  }

  function render() {
    const count = S.cart.reduce((n, i) => n + i.qty, 0);
    $('cartCount').textContent = count;
    $('cartOpen').setAttribute('aria-label', `Abrir sacola, ${count} item(ns)`);
    $('cartItems').innerHTML = S.cart.length ? S.cart.map((item, index) => {
      const p = product(item.id);
      const variant = U.variant(item);
      return `<div class="cart-item"><img src="${U.safeImage(p.img)}" alt=""><div><h4>${esc(p.name)}</h4>
        ${variant ? `<small style="color:var(--muted)">${esc(variant)}</small>` : ''}<p>${money(p.price * item.qty)}</p>
        <div class="qty"><button data-action="cart-qty" data-index="${index}" data-delta="-1" aria-label="Diminuir quantidade">−</button><span>${item.qty}</span>
        <button data-action="cart-qty" data-index="${index}" data-delta="1" aria-label="Aumentar quantidade">+</button></div></div>
        <button class="remove" data-action="cart-remove" data-index="${index}">Remover</button></div>`;
    }).join('') : '<div class="empty">Sua sacola está vazia.<br>Que tal escolher seus favoritos?<br><a class="btn" href="#colecao">Ver coleção</a></div>';

    const t = U.totals(subtotal(), 0);
    const goal = window.AVELLE_CONFIG.freeShippingFrom;
    $('freeShipping').hidden = !S.cart.length;
    $('freeShipping').innerHTML = `${t.subtotal >= goal ? 'Você ganhou <strong>frete grátis</strong>!' : `Faltam <strong>${money(goal - t.subtotal)}</strong> para o frete grátis.`}
      <progress max="${goal}" value="${Math.min(goal, t.subtotal)}" aria-label="Progresso para frete grátis"></progress>`;
    $('cartSubtotal').textContent = money(t.subtotal);
    $('cartShipping').textContent = !S.cart.length ? '—' : t.shipping ? money(t.shipping) : 'Grátis';
    $('cartTotal').textContent = money(t.total);
    $('checkoutBtn').disabled = !S.cart.length;
  }

  function update() { U.write(KEY, S.cart); render(); }

  /* Retorna true quando o item foi realmente adicionado */
  function add(id, options = {}, quiet = false) {
    const p = product(id);
    if (!p) return false;
    const size = p.sizes.length ? options.size : 'Padrão';
    const color = p.colors.length ? (p.colors.includes(options.color) ? options.color : p.colors[0]) : 'Padrão';
    const qty = Math.max(1, Number(options.qty) || 1);
    if (p.sizes.length && !p.sizes.includes(size)) { A.ui.toast('Escolha um tamanho.'); return false; }
    if (qty > available(id)) {
      A.ui.toast(p.stock === 0 ? 'Produto sem estoque.' : `Você pode adicionar mais ${available(id)} unidade(s). ${LIMITS}`);
      return false;
    }
    const item = S.cart.find((i) => i.id === id && i.size === size && i.color === color);
    if (item) item.qty += qty; else S.cart.push({ id, qty, size, color });
    update();
    if (!quiet) A.ui.toast(`Adicionado à sacola: ${p.name}`);
    return true;
  }

  A.cart = {
    load() { const saved = U.read(KEY, []); S.cart = Array.isArray(saved) ? saved : []; },
    sync() {
      const before = JSON.stringify(S.cart);
      sanitize();
      update();
      if (before !== JSON.stringify(S.cart)) A.checkout?.cartChanged();
    },
    clear() { S.cart = []; update(); },
    add, available, subtotal, product
  };

  Object.assign(A.actions, {
    'open-cart': () => A.ui.open('cartOverlay'),
    'cart-qty': (el) => {
      const index = Number(el.dataset.index);
      const delta = Number(el.dataset.delta);
      const item = S.cart[index];
      if (!item) return;
      if (delta > 0 && available(item.id) < 1) { A.ui.toast(`Limite disponível atingido. ${LIMITS}`); return; }
      item.qty += delta;
      if (item.qty < 1) S.cart.splice(index, 1);
      update();
      document.querySelector(`[data-action="cart-qty"][data-index="${index}"][data-delta="${delta}"]`)?.focus();
    },
    'cart-remove': (el) => { S.cart.splice(Number(el.dataset.index), 1); update(); A.ui.toast('Produto removido da sacola.'); }
  });
})();

/*
 * Painel administrativo.
 * Esconder a tela NÃO é a proteção: no modo online, quem bloqueia alterações
 * são as regras do banco (RLS), definidas em supabase/01_schema.sql.
 */
(function () {
  'use strict';
  const A = window.Avelle;
  const U = A.util;
  const { $, esc, money } = U;
  const S = A.state;
  let orders = [];
  let request = 0;

  const allowed = () => A.store.mode === 'demo' || Boolean(S.user?.isAdmin);
  const empty = (text) => `<div class="admin-empty">${text}</div>`;

  function renderProducts() {
    const query = U.normalize($('adminSearch').value);
    const list = S.products.filter((p) => U.normalize(p.name).includes(query));
    $('adminProductRows').innerHTML = list.map((p) => `<tr><td><div class="admin-product"><img src="${U.safeImage(p.img)}" alt=""><span><strong>${esc(p.name)}</strong><br><small>${esc(p.category)}${p.active === false ? ' · oculto' : ''}</small></span></div></td>
      <td>${money(p.price)}</td><td><span class="${p.stock <= 3 ? 'stock-low' : 'stock-ok'}">${p.stock} un.</span></td>
      <td><button class="secondary" data-action="admin-edit" data-id="${p.id}">Editar</button><button data-action="admin-delete" data-id="${p.id}">Excluir</button></td></tr>`).join('')
      || '<tr><td colspan="4">Nenhum produto encontrado.</td></tr>';
    const low = S.products.filter((p) => p.active !== false && p.stock <= 3).sort((a, b) => a.stock - b.stock);
    $('adminLow').innerHTML = low.map((p) => `<div class="admin-sale-row"><span>${esc(p.name)}</span><span class="stock-low">${p.stock} un.</span></div>`).join('') || empty('Nenhum produto com estoque baixo.');
  }

  function renderNumbers() {
    const valid = orders.filter((o) => o.status !== 'cancelado');
    const sales = valid.reduce((s, o) => s + Math.round(o.total * 100), 0) / 100;
    const kpis = [
      ['Produtos ativos', S.products.filter((p) => p.active !== false).length],
      ['Unidades em estoque', S.products.reduce((n, p) => n + p.stock, 0)],
      ['Estoque baixo', S.products.filter((p) => p.active !== false && p.stock <= 3).length],
      ['Pedidos válidos', valid.length],
      ['Vendas simuladas', money(sales)],
      ['Ticket médio', money(valid.length ? sales / valid.length : 0)]
    ];
    $('adminKpis').innerHTML = kpis.map(([label, v]) => `<div class="admin-kpi"><span>${label}</span><strong>${v}</strong></div>`).join('');

    const sold = {};
    valid.forEach((o) => o.items.forEach((i) => { sold[i.name] = (sold[i.name] || 0) + i.qty; }));
    const top = Object.entries(sold).sort((a, b) => b[1] - a[1]).slice(0, 5);
    $('adminTop').innerHTML = top.map(([name, qty]) => `<div class="bar-row"><div><span>${esc(name)}</span><strong>${qty} un.</strong></div><div class="bar" aria-hidden="true"><i style="width:${Math.round((qty / top[0][1]) * 100)}%"></i></div></div>`).join('') || empty('As vendas aparecerão aqui.');

    $('adminOrders').innerHTML = orders.slice(0, 30).map((o) => `<div class="admin-sale-row"><span><strong>${esc(o.number)}</strong> · ${esc(o.name || 'Cliente')}<br><small>${esc(o.date)} · ${o.items.reduce((n, i) => n + i.qty, 0)} item(ns)</small></span>
      <span class="sale-side"><strong>${money(o.total)}</strong><select data-order="${esc(o.id)}" aria-label="Status do pedido ${esc(o.number)}" ${o.status === 'cancelado' ? 'disabled' : ''}>
      ${Object.entries(A.STATUS).map(([k, label]) => `<option value="${k}" ${k === o.status ? 'selected' : ''}>${label}</option>`).join('')}</select></span></div>`).join('') || empty('Ainda não há pedidos registrados.');
  }

  async function render() {
    const ok = allowed();
    $('adminPanel').hidden = !ok;
    $('adminLocked').hidden = ok;
    if (!ok) return;
    const demo = A.store.mode === 'demo';
    $('adminMode').textContent = demo ? 'Modo demonstração' : 'Conectado ao banco';
    $('adminIntro').textContent = demo
      ? 'Gerencie catálogo, preços, estoque e pedidos. Neste modo a área é aberta e os dados ficam apenas neste navegador.'
      : 'Gerencie catálogo, preços, estoque e pedidos. Os indicadores consideram os 200 pedidos mais recentes.';
    $('adminResetWrap').hidden = !demo;
    $('adminCustomersPanel').hidden = demo;
    renderProducts();
    const current = ++request;
    try {
      const [list, customers] = await Promise.all([A.store.listAllOrders(), A.store.listCustomers()]);
      if (current !== request) return;
      orders = list;
      renderNumbers();
      $('adminCustomers').innerHTML = customers.map((c) => `<div class="admin-sale-row"><span>${esc(c.name || 'Sem nome')}<br><small>desde ${new Date(c.created_at).toLocaleDateString('pt-BR')}</small></span><span>${orders.filter((o) => o.userId === c.id).length} pedido(s)</span></div>`).join('') || empty('Nenhum cliente cadastrado.');
    } catch (error) {
      if (current === request) $('adminOrders').innerHTML = empty(esc(error.message));
    }
  }

  function resetForm() {
    $('adminProductForm').reset();
    $('adminProductId').value = '';
    $('adminError').textContent = '';
    $('adminFormTitle').textContent = 'Cadastrar produto';
    $('adminSaveBtn').textContent = 'Salvar produto';
  }

  const list = (text) => [...new Set(text.split(',').map((s) => s.trim()).filter(Boolean))].slice(0, 12);

  async function save(event) {
    event.preventDefault();
    const id = Number($('adminProductId').value) || null;
    const current = S.products.find((p) => p.id === id);
    const product = {
      id, name: $('adminName').value.trim(), category: $('adminCategory').value,
      price: Number($('adminPrice').value), old: Number($('adminOldPrice').value) || 0,
      stock: Math.floor(Number($('adminStock').value)), tag: $('adminTag').value.trim() || 'Avelle',
      img: $('adminImage').value.trim() || current?.img || 'https://images.unsplash.com/photo-1483985988355-763728e1935b?auto=format&fit=crop&w=700&q=85',
      desc: $('adminDescription').value.trim() || 'Produto da coleção Avelle.',
      sizes: list($('adminSizes').value), colors: list($('adminColors').value), active: $('adminActive').checked
    };
    let problem = '';
    if (!product.name || !(product.price > 0)) problem = 'Confira o nome e o preço do produto.';
    else if (!(product.stock >= 0)) problem = 'Informe um estoque válido.';
    else if (!/^https:\/\/.+/i.test(product.img)) problem = 'A imagem precisa usar um endereço HTTPS.';
    else if (product.old && product.old < product.price) problem = 'O preço anterior deve ser maior que o preço de venda, ou ficar vazio.';
    $('adminError').textContent = problem;
    if (problem) return;
    /* se o estoque não foi alterado no formulário, não o regrava (vendas podem ter ocorrido) */
    if (id) {
      const loaded = Number($('adminProductForm').dataset.stock);
      if (product.stock === loaded) delete product.stock; else product.expectedStock = loaded;
    }
    $('adminSaveBtn').disabled = true;
    try {
      await A.store.saveProduct(product);
      resetForm();
      await A.app.reloadData();
      A.ui.toast(id ? 'Produto atualizado!' : 'Produto cadastrado no catálogo!');
    } catch (error) { $('adminError').textContent = error.message; }
    finally { $('adminSaveBtn').disabled = false; }
  }

  /* Impede que planilhas interpretem textos como fórmulas */
  const csvCell = (v) => {
    let text = String(v ?? '');
    if (/^[=+\-@\t\r]/.test(text)) text = "'" + text;
    return `"${text.replace(/"/g, '""')}"`;
  };

  A.admin = {
    render,
    init() {
      $('adminProductForm').addEventListener('submit', save);
      $('adminSearch').addEventListener('input', renderProducts);
      $('adminOrders').addEventListener('change', async (e) => {
        const id = e.target.dataset.order;
        if (!id) return;
        const status = e.target.value;
        if (status === 'cancelado' && !confirm('Cancelar o pedido e devolver os itens ao estoque?')) { render(); return; }
        try {
          await A.store.updateOrderStatus(id, status);
          await A.app.reloadData();
          A.ui.toast('Status atualizado.');
        } catch (error) { A.ui.toast(error.message); render(); }
      });
    }
  };

  Object.assign(A.actions, {
    'admin-reset-form': resetForm,
    'admin-edit': (el) => {
      const p = S.products.find((x) => x.id === Number(el.dataset.id));
      if (!p) return;
      resetForm();
      const values = {
        adminProductId: p.id, adminName: p.name, adminCategory: p.category, adminPrice: p.price, adminOldPrice: p.old || '',
        adminStock: p.stock, adminTag: p.tag || '', adminImage: p.img || '', adminDescription: p.desc || '',
        adminSizes: p.sizes.join(', '), adminColors: p.colors.join(', ')
      };
      Object.entries(values).forEach(([id, v]) => { $(id).value = v; });
      $('adminActive').checked = p.active !== false;
      $('adminProductForm').dataset.stock = p.stock;
      $('adminFormTitle').textContent = 'Editar produto';
      $('adminSaveBtn').textContent = 'Salvar alterações';
      $('adminName').focus({ preventScroll: true });
      $('adminProductForm').scrollIntoView({ behavior: 'smooth', block: 'center' });
    },
    'admin-delete': async (el) => {
      const p = S.products.find((x) => x.id === Number(el.dataset.id));
      if (!p || !confirm(`Excluir "${p.name}" do catálogo?`)) return;
      try {
        await A.store.deleteProduct(p.id);
        if (Number($('adminProductId').value) === p.id) resetForm();
        await A.app.reloadData();
        A.ui.toast('Produto excluído.');
      } catch (error) { A.ui.toast(error.message); }
    },
    'admin-export': () => {
      const data = S.products.map((p) => ({ id: p.id, nome: p.name, categoria: p.category, preco: p.price, estoque: p.stock }));
      U.download('avelle-catalogo.json', JSON.stringify(data, null, 2), 'application/json');
      A.ui.toast('Catálogo exportado!');
    },
    'admin-export-orders': () => {
      const rows = [['Pedido', 'Data', 'Cliente', 'Cidade', 'UF', 'Total', 'Status']].concat(orders.map((o) =>
        [o.number, o.date, o.name, o.city, o.state, o.total.toFixed(2).replace('.', ','), A.STATUS[o.status]]));
      U.download('avelle-pedidos.csv', '﻿' + rows.map((r) => r.map(csvCell).join(';')).join('\r\n'), 'text/csv;charset=utf-8');
    },
    'admin-reset-demo': async () => {
      if (A.store.mode !== 'demo' || !confirm('Apagar pedidos e voltar ao catálogo inicial?')) return;
      A.store.resetDemo();
      A.cart.clear();
      resetForm();
      await A.app.reloadData();
      A.ui.toast('Dados de demonstração restaurados.');
    }
  });
})();

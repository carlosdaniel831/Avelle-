/* Conta do cliente (login/cadastro) e "Minhas compras" */
(function () {
  'use strict';
  const A = window.Avelle;
  const U = A.util;
  const { $, esc, money } = U;
  const S = A.state;
  let orders = [];
  let request = 0;

  function renderAccount() {
    const root = $('accountContent');
    if (A.store.mode !== 'online') {
      root.innerHTML = `<div class="auth-single admin-panel"><h3>${A.store.mode === 'demo' ? 'Modo demonstração' : 'Indisponível'}</h3><p class="admin-note" style="margin:0 auto 18px">${A.store.mode === 'demo' ? 'O login é ativado quando a loja é conectada ao banco de dados. Você pode comprar normalmente.' : 'Não foi possível conectar ao banco de dados.'}</p><a class="btn" href="#colecao">Ver coleção</a></div>`;
      return;
    }
    if (S.user && !S.user.isGuest) {
      root.innerHTML = `<div class="auth-single admin-panel"><h3>Olá, ${esc(U.firstName(S.user.name) || 'cliente')}!</h3><p class="admin-note" style="margin:0 auto 18px">${esc(S.user.email)}</p>
        <div class="success-actions"><button class="primary" data-action="go" data-route="compras">Minhas compras</button>
        ${S.user.isAdmin ? '<button data-action="go" data-route="admin">Painel administrativo</button>' : ''}<button data-action="logout">Sair</button></div></div>`;
      return;
    }
    root.innerHTML = `${S.user?.isGuest ? '<p class="session-note">Você está comprando como visitante. Pedidos de visitante não são transferidos para uma conta. <button class="link-button" data-action="logout">Encerrar sessão de visitante</button></p>' : ''}
      <div class="auth-grid">
        <section class="admin-panel"><h3>Entrar</h3><form class="admin-form" id="loginForm">
          <label>E-mail<input name="email" type="email" autocomplete="email" required></label>
          <label>Senha<input name="password" type="password" autocomplete="current-password" required></label>
          <p class="form-error" role="alert"></p><div class="admin-form-actions"><button type="submit">Entrar</button></div></form></section>
        <section class="admin-panel"><h3>Criar conta</h3><form class="admin-form" id="signupForm">
          <label>Nome<input name="name" autocomplete="name" minlength="2" maxlength="80" required></label>
          <label>E-mail<input name="email" type="email" autocomplete="email" required></label>
          <label>Senha (mínimo 8 caracteres)<input name="password" type="password" autocomplete="new-password" minlength="8" maxlength="72" required></label>
          <label class="check"><input type="checkbox" required> <span>Li o aviso de <a href="#privacidade">privacidade</a>.</span></label>
          <p class="form-error" role="alert"></p><div class="admin-form-actions"><button type="submit">Criar conta</button></div></form></section>
      </div>`;
    bind('loginForm', async (data) => {
      await A.store.signIn(data.email.trim(), data.password);
      A.ui.toast('Bem-vindo(a) de volta!');
    });
    bind('signupForm', async (data) => {
      const result = await A.store.signUp(data.name.trim(), data.email.trim(), data.password);
      A.ui.toast(result.needsConfirmation ? 'Confira seu e-mail para confirmar a conta.' : 'Conta criada!');
    });
  }

  function bind(formId, run) {
    $(formId).addEventListener('submit', async (e) => {
      e.preventDefault();
      const form = e.currentTarget;
      const button = form.querySelector('button[type="submit"]');
      const error = form.querySelector('.form-error');
      button.disabled = true;
      error.textContent = '';
      try {
        await run(Object.fromEntries(new FormData(form)));
        await A.app.reloadUser();
      } catch (err) {
        error.textContent = err.message;
      } finally { button.disabled = false; }
    });
  }

  function timeline(status) {
    if (status === 'cancelado') return '';
    const steps = ['recebido', 'separado', 'enviado', 'entregue'];
    const current = steps.indexOf(status);
    return `<ol class="timeline" aria-label="Andamento do pedido">${steps.map((s, i) => `<li class="${i <= current ? 'done' : ''}" ${i === current ? 'aria-current="step"' : ''}>${A.STATUS[s]}</li>`).join('')}</ol>`;
  }

  function orderCard(o) {
    return `<article class="purchase-card"><div class="purchase-top"><div><div class="eyebrow">Pedido ${esc(o.number)}</div><small style="color:var(--muted)">${esc(o.date)} · ${esc(o.name || 'Cliente')}${o.city ? ` · ${esc(o.city)}/${esc(o.state)}` : ''}</small></div>
      <span class="purchase-status ${o.status === 'cancelado' ? 'cancelled' : ''}">${esc(A.STATUS[o.status] || o.status)}</span></div>
      ${timeline(o.status)}${o.payment ? `<small style="color:var(--muted)">Pagamento: ${esc(o.payment)}</small>` : ''}
      ${o.items.map((i) => `<div class="purchase-row"><img src="${U.safeImage(i.image)}" alt=""><div><strong>${esc(i.name || 'Produto')}</strong><small>${Number(i.qty)} unidade(s)${U.variant(i) ? ' · ' + esc(U.variant(i)) : ''}</small></div><span>${money(i.unitPrice * i.qty)}</span></div>`).join('')}
      <div class="purchase-total"><span>Total do pedido</span><span>${money(o.total)}</span></div>
      <div class="purchase-actions"><button data-action="rebuy" data-number="${esc(o.number)}">Comprar novamente</button></div></article>`;
  }

  async function renderPurchases() {
    const root = $('purchaseList');
    const current = ++request;
    $('sessionNote').innerHTML = A.store.mode === 'demo' ? 'Modo demonstração: os pedidos ficam salvos neste navegador.'
      : S.user?.isGuest ? 'Sessão de visitante. <button class="link-button" data-action="logout">Encerrar sessão</button>'
        : S.user ? '' : '<a href="#conta">Entre na sua conta</a> para ver seus pedidos.';
    if (!root.children.length) root.innerHTML = '<div class="purchase-empty">Carregando…</div>';
    try {
      const list = await A.store.listMyOrders();
      if (current !== request) return;
      orders = list;
      root.innerHTML = orders.length ? orders.map(orderCard).join('')
        : '<div class="purchase-empty"><div class="success-mark" style="margin:0 auto 12px">♡</div><h3>Você ainda não tem compras</h3><p>Quando concluir um pedido, ele aparecerá aqui.</p><a class="btn" href="#colecao">Explorar produtos</a></div>';
    } catch (error) {
      if (current === request) root.innerHTML = `<div class="purchase-empty">${esc(error.message)}</div>`;
    }
  }

  A.account = { renderAccount, renderPurchases };

  Object.assign(A.actions, {
    logout: async () => {
      if (S.user?.isGuest && !confirm('Ao encerrar, os pedidos desta sessão deixam de aparecer neste aparelho. Continuar?')) return;
      try {
        await A.store.signOut();
        await A.app.reloadUser();
        A.ui.toast('Sessão encerrada.');
      } catch (e) { A.ui.toast(e.message); }
    },
    rebuy: (el) => {
      const order = orders.find((o) => o.number === el.dataset.number);
      if (!order) return;
      const added = order.items.filter((i) => A.cart.add(i.id, i, true)).length;
      if (!added) { A.ui.toast('Esses itens não estão disponíveis no momento.'); return; }
      A.ui.open('cartOverlay');
      A.ui.toast(added < order.items.length ? 'Alguns itens não estavam disponíveis.' : 'Itens adicionados à sacola.');
    }
  });
})();

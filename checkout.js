/* Finalização do pedido */
(function () {
  'use strict';
  const A = window.Avelle;
  const U = A.util;
  const { $, esc, money } = U;
  const S = A.state;
  const config = window.AVELLE_CONFIG;
  let coupon = { code: '', percent: 0 };
  let sending = false;

  const value = (id) => $(id).value.trim();

  function paintSummary(message) {
    const t = U.totals(A.cart.subtotal(), coupon.percent);
    $('checkoutSummary').innerHTML = `<h4>Resumo do pedido</h4>${S.cart.map((i) => {
      const p = A.cart.product(i.id);
      return `<div class="checkout-summary-item"><img src="${U.safeImage(p.img)}" alt=""><div><strong>${esc(p.name)}</strong><small>${i.qty} un. ${esc(U.variant(i))}</small></div><b>${money(p.price * i.qty)}</b></div>`;
    }).join('')}
      <div class="checkout-totals"><div class="row"><span>Subtotal</span><strong>${money(t.subtotal)}</strong></div>
      <div class="row"><span>Entrega</span><strong>${t.shipping ? money(t.shipping) : 'Grátis'}</strong></div>
      ${t.discount ? `<div class="row"><span>Desconto (${esc(coupon.code)})</span><strong>− ${money(t.discount)}</strong></div>` : ''}
      <div class="checkout-total"><span>Total</span><span>${money(t.total)}</span></div></div>
      <div class="checkout-coupon"><input id="couponInput" placeholder="Cupom de desconto" aria-label="Cupom de desconto" maxlength="30" value="${esc(coupon.code)}"><button type="button" data-action="apply-coupon">Aplicar</button></div>
      <p class="checkout-hint" role="status">${esc(message || (coupon.percent ? 'Cupom aplicado com sucesso.' : `Use FEIRA10 para 10% de desconto. Frete grátis a partir de ${money(config.freeShippingFrom)}.`))}</p>`;
  }

  /* Marca cada etapa quando seus campos obrigatórios estão válidos */
  function paintProgress() {
    document.querySelectorAll('[data-step]').forEach((step) => {
      const fields = $(step.dataset.step).querySelectorAll('input, select');
      step.classList.toggle('active', [...fields].every((f) => f.checkValidity()));
    });
  }

  function mask(input, kind) {
    const digits = input.value.replace(/\D/g, '');
    if (kind === 'cep') {
      const d = digits.slice(0, 8);
      input.value = d.length > 5 ? `${d.slice(0, 5)}-${d.slice(5)}` : d;
      return;
    }
    const d = digits.slice(0, 11);
    if (d.length > 10) input.value = d.replace(/^(\d{2})(\d{5})(\d{4})$/, '($1) $2-$3');
    else if (d.length > 6) input.value = d.replace(/^(\d{2})(\d{4})(\d{0,4})$/, '($1) $2-$3');
    else if (d.length > 2) input.value = d.replace(/^(\d{2})(\d+)/, '($1) $2');
    else input.value = d;
  }

  async function lookupCep(cep) {
    const hint = $('cepHint');
    hint.textContent = 'Buscando endereço…';
    try {
      const response = await fetch(`https://viacep.com.br/ws/${cep}/json/`, { signal: AbortSignal.timeout(6000) });
      const data = await response.json();
      /* ignora a resposta se o usuário já mudou o CEP */
      if (!$('customerCep') || $('customerCep').value.replace(/\D/g, '') !== cep) return;
      if (data.erro) { hint.textContent = 'CEP não encontrado. Preencha o endereço.'; return; }
      const fill = { customerStreet: data.logradouro, customerDistrict: data.bairro, customerCity: data.localidade, customerState: data.uf };
      Object.entries(fill).forEach(([id, v]) => { if (v) $(id).value = v; });
      hint.textContent = 'Endereço preenchido. Confira e informe o número.';
      paintProgress();
    } catch (e) {
      if (hint.isConnected) hint.textContent = 'Busca indisponível. Preencha o endereço.';
    }
  }

  const field = (label, id, attrs, wide) => `<label class="${wide ? 'wide' : ''}">${label}<input id="${id}" ${attrs}></label>`;

  function show() {
    if (!S.cart.length) { A.ui.toast('Sua sacola está vazia.'); return; }
    if (A.store.mode === 'unavailable') { A.ui.toast('Pedidos indisponíveis: o banco de dados não respondeu.'); return; }
    coupon = { code: '', percent: 0 };
    const online = A.store.mode === 'online';
    $('checkoutContent').innerHTML = `<div class="checkout-head"><div class="eyebrow">AVELLE · CHECKOUT DE DEMONSTRAÇÃO</div><h3>Finalize seu pedido</h3>
      <p>Preencha com <strong>dados fictícios</strong>. Nenhum pagamento é processado e nada é enviado.</p>
      <div class="checkout-progress"><div class="checkout-step" data-step="stepContact"><strong>1</strong>Contato</div><div class="checkout-step" data-step="stepAddress"><strong>2</strong>Entrega</div><div class="checkout-step" data-step="stepPayment"><strong>3</strong>Pagamento</div></div></div>
      <form id="checkoutForm" class="checkout-grid"><div class="checkout-form">
        <section class="checkout-section" id="stepContact"><h4>01 · Seus dados</h4><div class="checkout-fields">
          ${field('Nome completo *', 'customerName', `autocomplete="name" minlength="2" maxlength="80" required placeholder="Ex.: Ana Silva" value="${esc(S.user?.name || '')}"`, true)}
          ${field('E-mail *', 'customerEmail', `type="email" autocomplete="email" maxlength="120" required placeholder="ana@exemplo.com" value="${esc(S.user?.email || '')}"`)}
          ${field('Telefone / WhatsApp *', 'customerPhone', 'type="tel" autocomplete="tel" inputmode="tel" required pattern="\\(\\d{2}\\) \\d{4,5}-\\d{4}" title="Informe DDD e número" placeholder="(00) 00000-0000" maxlength="15"')}
        </div></section>
        <section class="checkout-section" id="stepAddress"><h4>02 · Endereço de entrega</h4><div class="checkout-fields">
          ${field('CEP *', 'customerCep', 'autocomplete="postal-code" inputmode="numeric" maxlength="9" required pattern="\\d{5}-\\d{3}" title="Informe os 8 números do CEP" placeholder="00000-000"')}
          <label>Estado *<select id="customerState" autocomplete="address-level1" required><option value="">Selecione</option>${A.STATES.map((s) => `<option>${s}</option>`).join('')}</select></label>
          <p class="checkout-hint wide" id="cepHint" role="status"></p>
          ${field('Rua / Avenida *', 'customerStreet', 'autocomplete="address-line1" required maxlength="120" placeholder="Nome da rua ou avenida"', true)}
          ${field('Número *', 'customerNumber', 'required maxlength="12" placeholder="123"')}
          ${field('Complemento', 'customerComplement', 'autocomplete="address-line2" maxlength="60" placeholder="Apto, bloco (opcional)"')}
          ${field('Bairro *', 'customerDistrict', 'required maxlength="60" placeholder="Seu bairro"')}
          ${field('Cidade *', 'customerCity', 'autocomplete="address-level2" required minlength="2" maxlength="60" placeholder="Sua cidade"')}
          ${field('Referência para entrega', 'customerReference', 'maxlength="100" placeholder="Próximo a... (opcional)"', true)}
        </div></section>
        <section class="checkout-section" id="stepPayment"><h4>03 · Forma de pagamento</h4>
          ${[['Pix', 'Simulação de pagamento instantâneo. Nenhuma cobrança é gerada.'], ['Cartão de crédito', 'Opção demonstrativa. Não pedimos número, validade ou código do cartão.'], ['Pagamento na entrega', 'Disponível apenas como demonstração.']]
      .map(([title, text], n) => `<label class="checkout-choice"><input type="radio" name="payment" value="${A.PAYMENTS[n]}" ${n ? '' : 'checked'}><span><strong>${title}</strong><small>${text}</small></span></label>`).join('')}
        </section>
        <div class="checkout-error" id="checkoutError" role="alert"></div>
        <div class="checkout-actions"><button type="button" class="secondary" data-action="open-cart">Voltar à sacola</button><button type="submit" id="confirmOrder">Concluir pedido</button></div>
        <p class="checkout-secure">ⓘ ${online ? 'O pedido guarda apenas primeiro nome, cidade e estado.' : 'Demonstração local: o pedido fica salvo somente neste navegador.'} <a href="#privacidade">Privacidade</a></p>
      </div><aside class="checkout-summary" id="checkoutSummary"></aside></form>`;
    paintSummary();
    A.ui.open('checkoutModal');

    const form = $('checkoutForm');
    form.addEventListener('input', (e) => {
      if (e.target.id === 'customerPhone') mask(e.target, 'phone');
      if (e.target.id === 'customerCep') {
        mask(e.target, 'cep');
        const digits = e.target.value.replace(/\D/g, '');
        if (digits.length === 8 && config.cepLookup) lookupCep(digits);
      }
      paintProgress();
    });
    form.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && e.target.id === 'couponInput') { e.preventDefault(); A.actions['apply-coupon'](); }
    });
    form.addEventListener('submit', submit);
    paintProgress();
  }

  async function submit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    if (sending || !form.reportValidity()) return;
    sending = true;
    const button = $('confirmOrder');
    button.disabled = true;
    button.textContent = 'Enviando…';
    $('checkoutError').textContent = '';
    try {
      const order = await A.store.placeOrder({
        items: S.cart.map(({ id, qty, size, color }) => ({ id, qty, size, color })),
        name: value('customerName'), city: value('customerCity'), state: value('customerState'),
        payment: form.querySelector('input[name="payment"]:checked').value, coupon: coupon.code
      });
      A.cart.clear();
      success(order);
      A.app.reloadData();
    } catch (error) {
      $('checkoutError').textContent = error instanceof A.StoreError ? error.message : 'Não foi possível concluir o pedido.';
      if (!(error instanceof A.StoreError)) console.error(error);
      button.disabled = false;
      button.textContent = 'Concluir pedido';
      await A.app.reloadData(); /* o estoque pode ter mudado */
      if (!S.cart.length) A.ui.close(); else if ($('checkoutSummary')) paintSummary();
    } finally { sending = false; }
  }

  function success(order) {
    $('checkoutContent').innerHTML = `<div class="success-mark">✓</div><div class="eyebrow">Pedido registrado</div><h3 class="success-title">Compra finalizada!</h3>
      <p>Obrigado(a), ${esc(order.name)}. Seu pedido <strong>${esc(order.number)}</strong> foi registrado.</p>
      <div class="order-lines"><strong>Resumo da compra</strong><br>${order.items.map((i) => `${i.qty} × ${esc(i.name)} ${U.variant(i) ? `(${esc(U.variant(i))})` : ''} — ${money(i.unitPrice * i.qty)}`).join('<br>')}<hr>
      Subtotal: ${money(order.subtotal)}<br>Entrega: ${order.shipping ? money(order.shipping) : 'Grátis'}${order.discount ? `<br>Desconto: − ${money(order.discount)}` : ''}<hr>
      <strong>Total: ${money(order.total)}</strong><br><small>Pagamento: ${esc(order.payment)}</small></div>
      <div class="success-actions"><button class="primary" data-action="go" data-route="compras">Acompanhar pedido</button><button data-action="go" data-route="inicio">Continuar comprando</button></div>
      <p class="cart-note">Demonstração escolar: nenhum pagamento foi processado e nenhum produto será enviado.</p>`;
    $('checkoutModal').querySelector('.close').focus();
  }

  A.checkout = {
    cartChanged() {
      if (sending || !A.ui.isOpen('checkoutModal') || !$('checkoutForm')) return;
      if (!S.cart.length) { A.ui.close(); A.ui.toast('Os itens da sacola não estão mais disponíveis.'); return; }
      paintSummary('Sua sacola foi atualizada conforme o estoque. Confira antes de concluir.');
    }
  };

  Object.assign(A.actions, {
    checkout: show,
    go: (el) => { A.ui.close(); location.hash = el.dataset.route; },
    'apply-coupon': async () => {
      const code = $('couponInput').value.trim().toUpperCase();
      if (!code) { coupon = { code: '', percent: 0 }; paintSummary(); return; }
      try {
        const percent = await A.store.checkCoupon(code);
        coupon = percent ? { code, percent } : { code: '', percent: 0 };
        paintSummary(percent ? `Cupom de ${percent}% aplicado!` : 'Cupom inválido ou não disponível para este pedido.');
      } catch (error) {
        coupon = { code: '', percent: 0 };
        paintSummary(error.message);
      }
    }
  });
})();

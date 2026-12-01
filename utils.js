/* Funções utilitárias compartilhadas */
(function () {
  'use strict';
  const A = (window.Avelle = { actions: {}, state: { products: [], cart: [], favorites: [], user: null } });
  const config = window.AVELLE_CONFIG;

  const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

  A.util = {
    $: (id) => document.getElementById(id),

    /* Todo texto vindo de usuário ou banco passa por aqui antes de virar HTML (evita XSS) */
    esc: (value) => String(value ?? '').replace(/[&<>"']/g, (c) => ESCAPES[c]),

    money: (n) => (Number(n) || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }),

    /* Aceita somente imagens HTTPS */
    safeImage(url) {
      try {
        const u = new URL(url);
        return u.protocol === 'https:' ? A.util.esc(u.href) : '';
      } catch (e) { return ''; }
    },

    normalize: (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim(),

    firstName: (s) => String(s || '').trim().split(/\s+/)[0].slice(0, 40),

    read(key, fallback) {
      try {
        const value = JSON.parse(localStorage.getItem(key));
        return value ?? fallback;
      } catch (e) { return fallback; }
    },

    write(key, value) {
      try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch (e) { return false; }
    },

    /* Cálculo em centavos para evitar erros de arredondamento */
    totals(subtotal, percent) {
      const sub = Math.round(subtotal * 100);
      const discount = Math.round((sub * (percent || 0)) / 100);
      const shipping = sub === 0 || sub >= Math.round(config.freeShippingFrom * 100) ? 0 : Math.round(config.shippingFee * 100);
      return { subtotal: sub / 100, discount: discount / 100, shipping: shipping / 100, total: (sub - discount + shipping) / 100 };
    },

    variant: (item) => [
      item.size && item.size !== 'Padrão' ? 'Tam. ' + item.size : '',
      item.color && item.color !== 'Padrão' ? item.color : ''
    ].filter(Boolean).join(' · '),

    download(filename, content, type) {
      const url = URL.createObjectURL(new Blob([content], { type }));
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    }
  };

  A.STATUS = { recebido: 'Pedido recebido', separado: 'Separado', enviado: 'Enviado', entregue: 'Entregue', cancelado: 'Cancelado' };
  A.STATES = ['AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA', 'MT', 'MS', 'MG', 'PA', 'PB', 'PR', 'PE', 'PI', 'RJ', 'RN', 'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO'];
  A.PAYMENTS = ['Pix demonstrativo', 'Cartão demonstrativo', 'Pagamento na entrega (simulado)'];
  A.MAX_PER_PRODUCT = 10;
  A.MAX_PER_ORDER = 20;
})();

/* Componentes de interface: avisos, sacola/janelas, menu e guia de tamanhos */
(function () {
  'use strict';
  const A = window.Avelle;
  const { $ } = A.util;
  let toastTimer;
  let openId = null;
  let returnFocus = null;

  const background = () => ['siteHeader', 'appMain', 'siteFooter'].map($);

  A.ui = {
    toast(message) {
      const el = $('toast');
      el.textContent = message;
      el.classList.add('show');
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => el.classList.remove('show'), 3000);
    },

    open(id) {
      if (openId && openId !== id) $(openId).classList.remove('open');
      else if (!openId) returnFocus = document.activeElement;
      openId = id;
      $(id).classList.add('open');
      document.body.classList.add('lock');
      /* "inert" impede o teclado de navegar pelo que está atrás da janela */
      background().forEach((el) => { el.inert = true; });
      setTimeout(() => $(id).querySelector('.close')?.focus(), 60);
    },

    close() {
      if (!openId) return;
      $(openId).classList.remove('open');
      openId = null;
      document.body.classList.remove('lock');
      background().forEach((el) => { el.inert = false; });
      if (returnFocus?.isConnected) returnFocus.focus();
    },

    isOpen: (id) => openId === id,

    menu(show) {
      const open = $('navLinks').classList.toggle('show', show);
      $('menuBtn').setAttribute('aria-expanded', String(open));
    },

    banner(message) {
      $('statusBanner').textContent = message;
      $('statusBanner').hidden = !message;
    }
  };

  Object.assign(A.actions, {
    'close-overlay': () => A.ui.close(),
    menu: () => A.ui.menu(),
    skip: () => $('appMain').focus(),

    'size-guide': () => {
      $('infoContent').innerHTML = `<div class="eyebrow">Avelle</div><h3>Guia de tamanhos</h3>
        <p>Medidas de referência em centímetros. Podem variar conforme a modelagem.</p>
        <table class="size-table"><thead><tr><th>Tamanho</th><th>Busto</th><th>Cintura</th><th>Quadril</th></tr></thead><tbody>
        <tr><th>P</th><td>82–88</td><td>64–70</td><td>90–96</td></tr><tr><th>M</th><td>89–95</td><td>71–77</td><td>97–103</td></tr>
        <tr><th>G</th><td>96–102</td><td>78–84</td><td>104–110</td></tr><tr><th>GG</th><td>103–110</td><td>85–92</td><td>111–118</td></tr></tbody></table>
        <p>Dica: meça sem apertar a fita. Entre dois tamanhos, o maior dá um caimento mais solto.</p>`;
      A.ui.open('infoModal');
    },

    share: async () => {
      const url = location.href.split('#')[0];
      try {
        if (navigator.share) await navigator.share({ title: 'Avelle', text: 'Seu estilo, do seu jeito.', url });
        else { await navigator.clipboard.writeText(url); A.ui.toast('Link da loja copiado!'); }
      } catch (e) {
        if (e.name !== 'AbortError') A.ui.toast('Copie o endereço na barra do navegador.');
      }
    }
  });
})();

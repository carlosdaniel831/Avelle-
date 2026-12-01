/* Inicialização, navegação e eventos globais */
(function () {
  'use strict';
  const A = window.Avelle;
  const { $ } = A.util;
  const S = A.state;
  const ROUTES = {
    inicio: 'Seu estilo, do seu jeito', colecao: 'Coleção', roupas: 'Roupas', acessorios: 'Acessórios', sobre: 'Sobre nós',
    produto: 'Produto', favoritos: 'Favoritos', compras: 'Minhas compras', conta: 'Minha conta', admin: 'Painel', privacidade: 'Privacidade',
    'nao-encontrado': 'Página não encontrada'
  };
  let ready = false;
  let lastLoad = 0;

  function parseRoute() {
    const [name, param] = (location.hash.slice(1) || 'inicio').split('/');
    return { name: Object.hasOwn(ROUTES, name) ? name : 'nao-encontrado', param };
  }

  /* Desenha a tela atual com os dados mais recentes */
  function refresh() {
    if (!ready) return;
    const { name, param } = parseRoute();
    let title = ROUTES[name];
    A.catalog.renderFavorites();
    if (name === 'inicio') A.catalog.renderHome();
    if (['colecao', 'roupas', 'acessorios'].includes(name)) A.catalog.renderCatalog(name);
    if (name === 'produto') title = A.catalog.renderDetail(Number(param));
    if (name === 'compras') A.account.renderPurchases();
    if (name === 'admin') A.admin.render();
    document.title = `${title} — Avelle`;
  }

  function showView() {
    const { name } = parseRoute();
    const view = ['colecao', 'roupas', 'acessorios'].includes(name) ? 'catalogo' : name;
    document.querySelectorAll('.page').forEach((el) => el.classList.toggle('active', el.dataset.view === view));
    document.querySelectorAll('[data-nav]').forEach((el) => {
      const active = el.dataset.nav === name;
      el.classList.toggle('active', active);
      if (active) el.setAttribute('aria-current', 'page'); else el.removeAttribute('aria-current');
    });
    if (name !== 'produto') A.catalog.leaveDetail();
    if (name === 'conta') A.account.renderAccount();
  }

  function onRoute() {
    A.ui.close();
    A.ui.menu(false);
    $('search').value = '';
    showView();
    refresh();
    window.scrollTo({ top: 0, behavior: 'instant' });
    $('appMain').focus({ preventScroll: true });
    /* no modo online, atualiza o estoque de tempos em tempos */
    if (A.store.mode === 'online' && Date.now() - lastLoad > 30000) reloadData();
  }

  async function reloadData() {
    try {
      A.store.reload();
      S.products = await A.store.listProducts();
      lastLoad = Date.now();
      A.cart.sync();
      refresh();
    } catch (error) {
      A.ui.toast(error.message);
    }
  }

  async function reloadUser() {
    const before = JSON.stringify(S.user);
    try { S.user = await A.store.currentUser(); }
    catch (error) { S.user = null; console.error(error); }
    const signed = Boolean(S.user && !S.user.isGuest);
    $('accountLink').classList.toggle('signed-in', signed);
    /* só redesenha o formulário se a pessoa realmente mudou */
    if (parseRoute().name === 'conta' && before !== JSON.stringify(S.user)) A.account.renderAccount();
    if (S.user === null) $('purchaseList').innerHTML = '';
    await reloadData();
  }

  A.app = { refresh, reloadData, reloadUser };

  function bindEvents() {
    /* um único ouvinte trata todos os botões com data-action */
    document.addEventListener('click', (e) => {
      const el = e.target.closest('[data-action]');
      if (el && Object.hasOwn(A.actions, el.dataset.action)) A.actions[el.dataset.action](el, e);
      else if (e.target.classList.contains('overlay') || e.target.classList.contains('modal-wrap')) {
        /* clicar fora fecha, exceto no checkout, para não perder o formulário */
        if (e.target.id !== 'checkoutModal') A.ui.close();
      }
      const link = e.target.closest('a[href^="#"]');
      if (link && link.getAttribute('href') === (location.hash || '#inicio')) { A.ui.close(); A.ui.menu(false); window.scrollTo({ top: 0 }); }
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') { A.ui.close(); A.ui.menu(false); }
    });
    document.addEventListener('error', (e) => {
      if (e.target.tagName === 'IMG') e.target.classList.add('img-broken');
    }, true);
    ['search', 'sort', 'sizeFilter', 'onlySale', 'onlyStock'].forEach((id) =>
      $(id).addEventListener(id === 'search' ? 'input' : 'change', () => A.catalog.renderCatalog()));
    window.addEventListener('hashchange', onRoute);
    /* modo demonstração: sincroniza outras abas abertas */
    window.addEventListener('storage', (e) => {
      if (!ready || !e.key?.startsWith('avelle-')) return;
      A.cart.load();
      A.catalog.loadFavorites();
      reloadData();
    });
  }

  async function start() {
    bindEvents();
    A.admin.init();
    A.cart.load();
    A.catalog.loadFavorites();
    A.catalog.showLoading();
    A.store = A.createStore();
    showView();
    try {
      await A.store.init(reloadUser);
      S.products = await A.store.listProducts();
      if (A.store.mode === 'online' && !S.products.length) A.ui.banner('Banco conectado, mas sem produtos. Execute o arquivo supabase/02_seed.sql.');
      S.user = await A.store.currentUser();
    } catch (error) {
      console.error(error);
      A.store = A.createUnavailableStore();
      S.products = await A.store.listProducts();
      A.ui.banner(error instanceof A.StoreError && error.message.includes('SECRETA') ? error.message
        : 'Não foi possível conectar ao banco de dados. Exibindo o catálogo de exemplo; pedidos desativados.');
    }
    lastLoad = Date.now();
    ready = true;
    $('accountLink').classList.toggle('signed-in', Boolean(S.user && !S.user.isGuest));
    A.cart.sync();
    showView();
    refresh();
  }

  start();
})();

/*
 * Camada de dados.
 * As telas falam apenas com Avelle.store; ele decide se usa o navegador
 * (modo demonstração) ou o Supabase (modo online).
 */
(function () {
  'use strict';
  const A = window.Avelle;
  const U = A.util;
  const config = window.AVELLE_CONFIG;
  const SDK_URL = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.115.0/dist/umd/supabase.js';

  /* Erro com mensagem que pode ser mostrada ao usuário */
  class StoreError extends Error {}
  A.StoreError = StoreError;

  const STOCK_CHANGED = 'O estoque mudou enquanto você editava. Clique em Editar novamente.';
  const clone = (v) => JSON.parse(JSON.stringify(v));

  /* ===================== MODO DEMONSTRAÇÃO ===================== */
  function createLocalStore() {
    const CATALOG = 'avelle-catalog-v2';
    const ORDERS = 'avelle-orders';
    let products = [];
    let orders = [];

    function loadCatalog() {
      const saved = U.read(CATALOG, null);
      if (Array.isArray(saved)) return saved;
      /* aproveita produtos e estoque salvos pela versão anterior da loja */
      const list = clone(A.DEFAULT_PRODUCTS);
      const custom = U.read('avelle-custom-products-v1', []);
      const stock = U.read('avelle-stock-v1', {}) || {};
      if (Array.isArray(custom)) {
        custom.forEach((p) => {
          if (p && Number.isInteger(p.id) && !list.some((x) => x.id === p.id)) {
            const clothes = p.category === 'Roupas';
            list.push({ ...p, stock: 12, sizes: clothes ? ['P', 'M', 'G', 'GG'] : [], colors: [], active: true });
          }
        });
      }
      list.forEach((p) => { if (Number.isFinite(Number(stock[p.id]))) p.stock = Math.max(0, Number(stock[p.id])); });
      return list;
    }

    function loadOrders() {
      const saved = U.read(ORDERS, []);
      if (!Array.isArray(saved)) return [];
      return saved.filter((o) => o && Array.isArray(o.items)).map((o) => ({
        ...o,
        id: String(o.number),
        status: A.STATUS[o.status] ? o.status : 'recebido'
      }));
    }

    const persist = () => { U.write(CATALOG, products); U.write(ORDERS, orders); };

    function couponPercent(code) {
      if (code === 'AVELLE10' || code === 'FEIRA10') return 10;
      if (code === 'PRIMEIRACOMPRA10' && !orders.some((o) => o.status !== 'cancelado')) return 10;
      return null;
    }

    return {
      mode: 'demo',
      async init() { products = loadCatalog(); orders = loadOrders(); persist(); },
      reload() { products = loadCatalog(); orders = loadOrders(); },
      async listProducts() { return clone(products); },
      async currentUser() { return null; },
      async checkCoupon(code) { return couponPercent(code); },

      async placeOrder(data) {
        this.reload();
        if (!data.items.length) throw new StoreError('Sua sacola está vazia.');
        const wanted = {};
        data.items.forEach((i) => { wanted[i.id] = (wanted[i.id] || 0) + i.qty; });
        if (data.items.reduce((n, i) => n + i.qty, 0) > A.MAX_PER_ORDER || Object.values(wanted).some((q) => q > A.MAX_PER_PRODUCT)) {
          throw new StoreError('Limite por pedido excedido.');
        }
        Object.keys(wanted).forEach((id) => {
          const p = products.find((x) => x.id === Number(id) && x.active !== false);
          if (!p) throw new StoreError('Um produto da sacola não está mais disponível.');
          if (wanted[id] > p.stock) throw new StoreError(`Estoque insuficiente para ${p.name}.`);
        });
        const percent = data.coupon ? couponPercent(data.coupon) : 0;
        if (data.coupon && !percent) throw new StoreError('Cupom inválido para este pedido.');

        const items = data.items.map((i) => {
          const p = products.find((x) => x.id === i.id);
          p.stock -= i.qty;
          return { id: p.id, qty: i.qty, size: i.size, color: i.color, name: p.name, image: p.img, unitPrice: p.price };
        });
        const subtotal = items.reduce((s, i) => s + Math.round(i.unitPrice * 100) * i.qty, 0) / 100;
        let number;
        do { number = 'AV-' + String(Math.floor(Math.random() * 1e6)).padStart(6, '0'); }
        while (orders.some((o) => o.number === number));
        const order = {
          id: number, number, date: new Date().toLocaleString('pt-BR'),
          name: U.firstName(data.name), city: data.city, state: data.state,
          items, ...U.totals(subtotal, percent), coupon: data.coupon || '', payment: data.payment, status: 'recebido'
        };
        orders.unshift(order);
        persist();
        return clone(order);
      },

      async listMyOrders() { this.reload(); return clone(orders); },
      async listAllOrders() { this.reload(); return clone(orders); },
      async listCustomers() { return []; },

      async updateOrderStatus(id, status) {
        this.reload();
        const order = orders.find((o) => o.id === id);
        if (!order || !A.STATUS[status]) throw new StoreError('Pedido não encontrado.');
        if (order.status === 'cancelado') throw new StoreError('Pedido cancelado não pode ser reaberto.');
        if (status === 'cancelado') {
          order.items.forEach((i) => { const p = products.find((x) => x.id === i.id); if (p) p.stock += i.qty; });
        }
        order.status = status;
        persist();
      },

      async saveProduct(product) {
        this.reload();
        if (product.id) {
          const i = products.findIndex((p) => p.id === product.id);
          if (i < 0) throw new StoreError('Produto não encontrado.');
          const { expectedStock, ...changes } = product;
          if (expectedStock !== undefined && products[i].stock !== expectedStock) throw new StoreError(STOCK_CHANGED);
          products[i] = { ...products[i], ...changes };
        } else {
          const id = Math.max(0, ...products.map((p) => p.id), ...orders.flatMap((o) => o.items.map((x) => x.id || 0))) + 1;
          products.push({ ...product, id });
        }
        if (!U.write(CATALOG, products)) throw new StoreError('Não foi possível salvar: armazenamento do navegador indisponível.');
      },

      async deleteProduct(id) { this.reload(); products = products.filter((p) => p.id !== id); persist(); },

      resetDemo() { products = clone(A.DEFAULT_PRODUCTS); orders = []; persist(); }
    };
  }

  /* ===================== MODO ONLINE (SUPABASE) ===================== */
  function loadScript(src) {
    return new Promise((resolve, reject) => {
      if (window.supabase) return resolve();
      const s = document.createElement('script');
      const timer = setTimeout(() => reject(new Error('timeout')), 10000);
      s.src = src;
      s.onload = () => { clearTimeout(timer); resolve(); };
      s.onerror = () => { clearTimeout(timer); reject(new Error('falha ao carregar ' + src)); };
      document.head.appendChild(s);
    });
  }

  /* Impede o uso acidental de uma chave secreta no site */
  function isSecretKey(key) {
    if (key.startsWith('sb_secret_')) return true;
    try { return JSON.parse(atob(key.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).role === 'service_role'; }
    catch (e) { return false; }
  }

  function translate(error) {
    const message = String(error?.message || '');
    if (error?.code === 'P0001') return message; /* mensagens escritas no banco, já em português */
    if (error?.status === 429 || /rate limit/i.test(message)) return 'Muitas tentativas. Aguarde alguns minutos.';
    if (/invalid login credentials/i.test(message)) return 'E-mail ou senha incorretos.';
    if (/already registered/i.test(message)) return 'Este e-mail já tem cadastro.';
    if (/email not confirmed/i.test(message)) return 'Confirme seu e-mail antes de entrar.';
    if (/anonymous sign-ins are disabled/i.test(message)) return 'Compra como visitante desativada. Entre ou crie uma conta.';
    if (/password/i.test(message)) return 'Senha não aceita. Use pelo menos 8 caracteres.';
    console.error(error);
    return 'Não foi possível concluir. Verifique a conexão e tente novamente.';
  }

  function check(result) {
    if (result.error) throw new StoreError(translate(result.error));
    return result.data;
  }

  const toProduct = (r) => ({
    id: Number(r.id), name: r.name, category: r.category, price: Number(r.price), old: Number(r.old_price) || 0,
    tag: r.tag, img: r.image_url, desc: r.description, stock: r.stock, sizes: r.sizes || [], colors: r.colors || [], active: r.active
  });

  const toOrder = (r) => ({
    id: Number(r.id), number: r.number, date: new Date(r.created_at).toLocaleString('pt-BR'), userId: r.user_id,
    name: r.customer_name, city: r.city, state: r.state, payment: r.payment, coupon: r.coupon || '', status: r.status,
    subtotal: Number(r.subtotal), shipping: Number(r.shipping), discount: Number(r.discount), total: Number(r.total),
    items: (r.order_items || []).map((i) => ({
      id: i.product_id === null ? null : Number(i.product_id), qty: i.qty, size: i.size, color: i.color,
      name: i.name, image: i.image_url, unitPrice: Number(i.unit_price)
    }))
  });

  function createOnlineStore() {
    let db;

    async function sessionUser() {
      const { data } = await db.auth.getSession();
      return data.session?.user || null;
    }

    async function fetchOrders(userId) {
      let query = db.from('orders').select('*, order_items(*)').order('created_at', { ascending: false }).limit(200);
      if (userId) query = query.eq('user_id', userId);
      return check(await query).map(toOrder);
    }

    return {
      mode: 'online',
      async init(onAuthChange) {
        if (isSecretKey(config.supabaseKey)) {
          throw new StoreError('Chave SECRETA detectada em config.js. Remova-a, revogue-a no Supabase e use a chave publicável.');
        }
        await loadScript(SDK_URL);
        db = window.supabase.createClient(config.supabaseUrl, config.supabaseKey);
        /* setTimeout evita chamar o Supabase de dentro do próprio callback */
        db.auth.onAuthStateChange((event) => {
          if (event === 'SIGNED_IN' || event === 'SIGNED_OUT') setTimeout(onAuthChange, 0);
        });
      },
      reload() {},

      async listProducts() { return check(await db.from('products').select('*').order('id')).map(toProduct); },

      async currentUser() {
        const user = await sessionUser();
        if (!user) return null;
        const isGuest = Boolean(user.is_anonymous);
        const admin = isGuest ? false : check(await db.rpc('is_admin')) === true;
        return { id: user.id, email: user.email || '', name: user.user_metadata?.name || '', isGuest, isAdmin: admin };
      },

      async signIn(email, password) { check(await db.auth.signInWithPassword({ email, password })); },
      async signUp(name, email, password) {
        const data = check(await db.auth.signUp({ email, password, options: { data: { name } } }));
        return { needsConfirmation: !data.session };
      },
      async signOut() { check(await db.auth.signOut({ scope: 'local' })); },

      async checkCoupon(code) { return check(await db.rpc('check_coupon', { p_code: code })); },

      async placeOrder(data) {
        /* visitante sem conta recebe uma sessão anônima, sem informar dados */
        if (!(await sessionUser())) check(await db.auth.signInAnonymously());
        /* o banco recalcula preços, estoque, cupom e total */
        const row = check(await db.rpc('place_order', {
          p_items: data.items, p_customer_name: U.firstName(data.name), p_city: data.city,
          p_state: data.state, p_payment: data.payment, p_coupon: data.coupon || null
        }));
        return toOrder(row);
      },

      async listMyOrders() {
        const user = await sessionUser();
        return user ? fetchOrders(user.id) : [];
      },
      async listAllOrders() { return fetchOrders(); },
      async listCustomers() {
        return check(await db.from('profiles').select('id, name, created_at').order('created_at', { ascending: false }).limit(200));
      },
      async updateOrderStatus(id, status) { check(await db.rpc('update_order_status', { p_order: Number(id), p_status: status })); },

      async saveProduct(p) {
        const row = {
          name: p.name, category: p.category, price: p.price, old_price: p.old, tag: p.tag, image_url: p.img,
          description: p.desc, stock: p.stock, sizes: p.sizes, colors: p.colors, active: p.active
        };
        let query = p.id ? db.from('products').update(row).eq('id', p.id) : db.from('products').insert(row);
        if (p.expectedStock !== undefined) query = query.eq('stock', p.expectedStock);
        const saved = check(await query.select('id'));
        if (!saved.length) throw new StoreError(p.expectedStock !== undefined ? STOCK_CHANGED : 'Sem permissão para salvar. Entre como administrador.');
      },
      async deleteProduct(id) {
        const removed = check(await db.from('products').delete().eq('id', id).select('id'));
        if (!removed.length) throw new StoreError('Sem permissão para excluir. Entre como administrador.');
      }
    };
  }

  /* Usado quando o banco está configurado, mas não responde */
  function createUnavailableStore() {
    const fail = async () => { throw new StoreError('Banco de dados indisponível no momento.'); };
    return {
      mode: 'unavailable', reload() {},
      async init() {}, async listProducts() { return clone(A.DEFAULT_PRODUCTS); }, async currentUser() { return null; },
      checkCoupon: fail, placeOrder: fail, listMyOrders: fail, listAllOrders: fail, listCustomers: fail,
      updateOrderStatus: fail, saveProduct: fail, deleteProduct: fail, signIn: fail, signUp: fail, signOut: fail
    };
  }

  A.createStore = () => (config.supabaseUrl && config.supabaseKey ? createOnlineStore() : createLocalStore());
  A.createUnavailableStore = createUnavailableStore;
})();

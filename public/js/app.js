/* ═══════════════════════════════════════════════
   ACCESORII NUNTĂ – Frontend App
   Backend: /api/products  /api/orders
═══════════════════════════════════════════════ */

const PRODUCTS_PER_PAGE   = 24;
const DELIVERY_CHISINAU   = 100;
const FREE_DELIVERY_LIMIT = 500;

// Poze reprezentative pentru fiecare categorie (înlocuiesc vechile iconițe emoji).
const CATEGORY_IMAGES = {
  'Lumânări':                       '/images/categories/lumanari.jpg',
  'Seturi pentru cununie':          '/images/categories/cununie.jpg',
  'Prosoape țesute manual':         '/images/categories/prosoape.jpg',
  'Legături pentru nași, vornicei': '/images/categories/legaturi.jpg',
  'Buchete de mireasă':             '/images/categories/buchete.jpg',
  'Pahare pentru miri și nași':     '/images/categories/pahare.jpg',
  'Cutii și căsuțe pentru plicuri': '/images/categories/cutii-plicuri.jpg',
  'Invitații':                      '/images/categories/invitatii.jpg',
  'Plicuri pentru bani':            '/images/categories/plicuri-bani.jpg',
  'Decor auto':                     '/images/categories/decor-auto.jpg',
  'Cutii verighete':                '/images/categories/cutii-verighete.jpg',
  'Seturi despodobire':             '/images/categories/despodobire.jpg',
};

// Titlu + descriere unice per categorie, pentru <title>/meta description (SEO) —
// altfel Google ar vedea același text pe toate paginile de catalog filtrat.
const CATEGORY_SEO = {
  'Lumânări':                       'Lumânări de nuntă handmade din ceară naturală, Chișinău',
  'Seturi pentru cununie':          'Seturi pentru cununie religioasă, Chișinău',
  'Prosoape țesute manual':         'Prosoape țesute manual pentru nași, Chișinău',
  'Legături pentru nași, vornicei': 'Legături și fundițe pentru nași și vornicei, Chișinău',
  'Buchete de mireasă':             'Buchete de mireasă handmade, Chișinău',
  'Pahare pentru miri și nași':     'Pahare personalizate pentru miri și nași, Chișinău',
  'Cutii și căsuțe pentru plicuri': 'Cutii și căsuțe pentru plicuri de nuntă, Chișinău',
  'Invitații':                      'Invitații de nuntă personalizate, Chișinău',
  'Plicuri pentru bani':            'Plicuri pentru bani de nuntă, Chișinău',
  'Decor auto':                     'Decor auto pentru mașina mirilor, Chișinău',
  'Cutii verighete':                'Cutii verighete handmade, Chișinău',
  'Seturi despodobire':             'Seturi despodobire pentru nuntă, Chișinău',
};

// ══════════════════════════════════════════════
// SEO: <title>, meta description, canonical și JSON-LD, actualizate la fiecare
// schimbare de view — esențial pentru indexarea corectă a categoriilor/produselor.
// ══════════════════════════════════════════════
function setMetaTag(selector, attr, value) {
  const el = document.querySelector(selector);
  if (el) el.setAttribute(attr, value);
}

function updateSEO(name, data = {}) {
  const base = 'https://lena-accesorii-nunta.md';
  let title = 'Accesorii Nuntă – Chișinău';
  let description = 'Accesorii nuntă de calitate în Chișinău. Lumânări, buchete, pahare, invitații și multe altele. Livrare în toată Moldova.';
  let canonical = base + '/';

  if (name === 'catalog') {
    canonical = base + '/?v=catalog';
    if (data.id === undefined && activeCategory && CATEGORY_SEO[activeCategory]) {
      title = `${CATEGORY_SEO[activeCategory]} | Lena Accesorii Nuntă`;
      description = `${CATEGORY_SEO[activeCategory]}. Comandă online cu livrare în toată Moldova.`;
      canonical += `&cat=${encodeURIComponent(activeCategory)}`;
    } else {
      title = 'Catalog accesorii nuntă | Lena Accesorii Nuntă Chișinău';
      description = 'Catalogul complet de accesorii pentru nuntă: lumânări, buchete, pahare, invitații, decor auto și multe altele. Livrare în toată Moldova.';
    }
  } else if (name === 'product' && data.id) {
    const p = allProducts.find(x => x.id === data.id);
    if (p) {
      const titleField = trField(p, 'title');
      title = `${titleField} | Lena Accesorii Nuntă`;
      description = `${titleField} — ${p.priceNumeric} MDL. ${CATEGORY_SEO[p.category] || 'Accesorii nuntă Chișinău'}. Livrare în toată Moldova.`;
      canonical = base + `/?v=product&id=${encodeURIComponent(p.id)}`;
    }
  }

  document.title = title;
  setMetaTag('meta[name="description"]', 'content', description);
  setMetaTag('meta[property="og:title"]', 'content', title);
  setMetaTag('meta[property="og:description"]', 'content', description);
  setMetaTag('#canonical-link', 'href', canonical);

  updateProductJsonLd(name === 'product' ? data.id : null);
}

function updateProductJsonLd(productId) {
  const existing = document.getElementById('product-jsonld');
  if (existing) existing.remove();
  if (!productId) return;
  const p = allProducts.find(x => x.id === productId);
  if (!p) return;
  const script = document.createElement('script');
  script.type = 'application/ld+json';
  script.id = 'product-jsonld';
  script.textContent = JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: trField(p, 'title'),
    image: p.imgUrl ? `https://lena-accesorii-nunta.md${p.imgUrl}` : undefined,
    category: p.category,
    offers: {
      '@type': 'Offer',
      price: p.priceNumeric,
      priceCurrency: 'MDL',
      availability: p.badge === 'SOLD OUT'
        ? 'https://schema.org/OutOfStock'
        : 'https://schema.org/InStock',
      url: `https://lena-accesorii-nunta.md/?v=product&id=${encodeURIComponent(p.id)}`,
    },
  });
  document.head.appendChild(script);
}

function categoryIconHTML(cat, cls) {
  const src = CATEGORY_IMAGES[cat];
  return src
    ? `<img class="${cls}" src="${src}" alt="" loading="lazy">`
    : `<span class="${cls} ${cls}-fallback">✦</span>`;
}

// ── State ──
let allProducts       = [];
let filteredProducts  = [];
let cart              = [];
let currentPage       = 1;
let currentView       = 'home';
let activeCategory    = null;
let activeSubcategory = null;
let searchQuery       = '';
let sortOrder         = 'default';
let currentProductId  = null;
let currentProductQty = 1;

// ══════════════════════════════════════════════
// INIT
// ══════════════════════════════════════════════
document.addEventListener('DOMContentLoaded', async () => {
  applyStaticI18n();
  renderLangSwitcher('lang-switcher-desktop');
  renderLangSwitcher('lang-switcher-mobile');
  showLoadingOverlay(true);
  await loadProducts();
  showLoadingOverlay(false);
  loadCart();
  renderCart();
  updateCartCount();
  renderHomePage();
  bindEvents();
  bindPopState();
  bindScrollEffects();
  initRevealObserver();
  document.getElementById('footer-year').textContent = new Date().getFullYear();

  // Restaurează view-ul din URL la încărcare directă (link distribuit, pagină indexată
  // de Google etc.) — altfel orice link către catalog/produs ar afișa mereu Acasă.
  const initParams = new URLSearchParams(location.search);
  const initView   = initParams.get('v');
  if (initView === 'catalog' || initView === 'product') {
    activeCategory    = initParams.get('cat') || null;
    activeSubcategory = initParams.get('sub') || null;
    searchQuery        = initParams.get('q') || '';
    const initData = initView === 'product' ? { id: initParams.get('id') } : {};
    showView(initView, initData, true);
    history.replaceState(buildHistoryState(initView, initData), '', location.pathname + location.search);
  } else {
    updateSEO('home', {});
    history.replaceState(buildHistoryState('home', {}), '', '/');
  }
});

// ══════════════════════════════════════════════
// ANIMAȚII: scroll header, back-to-top, scroll-reveal
// ══════════════════════════════════════════════
function bindScrollEffects() {
  const header     = document.getElementById('main-header');
  const backToTop  = document.getElementById('back-to-top');
  window.addEventListener('scroll', () => {
    const y = window.scrollY;
    header?.classList.toggle('scrolled', y > 20);
    backToTop?.classList.toggle('show', y > 500);
  }, { passive: true });
  backToTop?.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
}

const prefersReducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function initRevealObserver() {
  const els = document.querySelectorAll('.reveal, .reveal-scale');
  if (!els.length) return;
  if (prefersReducedMotion || !('IntersectionObserver' in window)) {
    els.forEach(el => el.classList.add('in-view'));
    return;
  }
  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('in-view');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' });
  els.forEach(el => observer.observe(el));
}

// Reveal cu stagger pentru un grup de carduri generate dinamic (ex: categorii)
function revealGrid(container, selector) {
  if (!container) return;
  const items = container.querySelectorAll(selector);
  items.forEach((el, i) => {
    el.classList.add('reveal');
    el.style.transitionDelay = prefersReducedMotion ? '0ms' : `${Math.min(i * 60, 480)}ms`;
  });
  if (prefersReducedMotion || !('IntersectionObserver' in window)) {
    items.forEach(el => el.classList.add('in-view'));
    return;
  }
  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('in-view');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.1, rootMargin: '0px 0px -30px 0px' });
  items.forEach(el => observer.observe(el));
}

function showLoadingOverlay(show) {
  let el = document.getElementById('page-loader');
  if (!el) {
    el = document.createElement('div');
    el.id = 'page-loader';
    el.style.cssText = 'position:fixed;inset:0;background:#fdfaf6;display:flex;align-items:center;justify-content:center;z-index:9999;transition:opacity .4s';
    el.innerHTML = `<div style="text-align:center"><div class="loading-spinner"></div><p style="font-family:'Cormorant Garamond',serif;color:#8b6355;font-size:1.1rem;margin-top:12px">${t('loading')}</p></div>`;
    document.body.appendChild(el);
  }
  if (show) { el.style.opacity = '1'; el.style.pointerEvents = 'all'; }
  else { el.style.opacity = '0'; el.style.pointerEvents = 'none'; }
}

async function loadProducts() {
  try {
    const res  = await fetch('/api/products');
    const data = await res.json();
    allProducts = data.products || [];
  } catch (e) {
    console.error('Eroare products API:', e);
    allProducts = [];
    showToast(t('toast.loaderror'), 'error');
  }
}

// ══════════════════════════════════════════════
// NAVIGATION + HISTORY API
// ══════════════════════════════════════════════

// Construiește obiectul de stare salvat în history
function buildHistoryState(view, data = {}) {
  return {
    view,
    data,
    activeCategory,
    activeSubcategory,
    searchQuery,
    sortOrder,
    currentPage,
  };
}

// Construiește URL-ul reflectat în bara de adrese
function buildHistoryUrl(view, data = {}) {
  if (view === 'home') return '/';
  const p = new URLSearchParams();
  if (view !== 'catalog') p.set('v', view);
  if (data.id)            p.set('id', data.id);
  if (activeCategory)     p.set('cat', activeCategory);
  if (activeSubcategory)  p.set('sub', activeSubcategory);
  if (searchQuery)        p.set('q', searchQuery);
  const qs = p.toString();
  return qs ? '/?' + qs : '/?v=catalog';
}

// Apelat din sidebar/filtre când view-ul rămâne catalog dar starea se schimbă
function pushCatalogState() {
  history.pushState(
    buildHistoryState('catalog', {}),
    '',
    buildHistoryUrl('catalog', {})
  );
}

// Ascultă butonul Back/Forward al browserului
function bindPopState() {
  window.addEventListener('popstate', e => {
    const s = e.state;
    if (!s || s.view === 'home') {
      // Resetează totul și afișează Home
      activeCategory = null; activeSubcategory = null;
      searchQuery = ''; sortOrder = 'default'; currentPage = 1;
      showView('home', {}, true);
      return;
    }
    // Restaurează starea salvată
    activeCategory    = s.activeCategory    ?? null;
    activeSubcategory = s.activeSubcategory ?? null;
    searchQuery       = s.searchQuery       ?? '';
    sortOrder         = s.sortOrder         ?? 'default';
    currentPage       = s.currentPage       ?? 1;
    showView(s.view, s.data || {}, true);
  });
}

function showView(name, data = {}, skipHistory = false) {
  document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
  const el = document.getElementById('view-' + name);
  if (!el) return;
  el.classList.add('active');
  currentView = name;
  window.scrollTo({ top: 0, behavior: 'smooth' });

  document.querySelectorAll('.nav-link[data-view]').forEach(a =>
    a.classList.toggle('active', a.dataset.view === name));

  if (name === 'catalog')  renderCatalog(data);
  if (name === 'product' && data.id) renderProductPage(data.id);
  if (name === 'checkout') renderCheckoutSummary();
  closeMobileNav();
  closeCart();
  updateSEO(name, data);

  // Înregistrează în istoricul browserului (back/forward pe telefon)
  if (!skipHistory) {
    history.pushState(
      buildHistoryState(name, data),
      '',
      buildHistoryUrl(name, data)
    );
  }
}

function bindEvents() {
  document.body.addEventListener('click', e => {
    const viewEl = e.target.closest('[data-view]');
    if (viewEl) {
      e.preventDefault();
      const view   = viewEl.dataset.view;
      const filter = viewEl.dataset.filter;
      const cat    = viewEl.dataset.cat;
      if (cat) {
        activeCategory = cat; activeSubcategory = null; searchQuery = '';
        applyFilters(); showView('catalog'); return; // showView face pushState
      }
      if (view === 'catalog' && filter === 'new') {
        activeCategory = null; activeSubcategory = null; searchQuery = '';
        filteredProducts = allProducts.filter(p => p.isNew);
        currentPage = 1; sortOrder = 'default';
        showView('catalog', { preset: 'new' }); return;
      }
      showView(view);
    }

    const scrollEl = e.target.closest('.nav-scroll');
    if (scrollEl) {
      e.preventDefault();
      const target = document.querySelector(scrollEl.getAttribute('href'));
      if (target) target.scrollIntoView({ behavior: 'smooth' });
      closeMobileNav();
    }

    const atcBtn = e.target.closest('.add-to-cart-btn');
    if (atcBtn && !atcBtn.disabled) { e.stopPropagation(); addToCart(atcBtn.dataset.id, 1); }

    const card = e.target.closest('.product-card[data-id]');
    if (card && !e.target.closest('.add-to-cart-btn'))
      showView('product', { id: card.dataset.id });
  });

  // Search
  const searchToggle = document.getElementById('search-toggle');
  const searchWrap   = document.getElementById('search-bar-wrap');
  const headerSearch = document.getElementById('header-search');
  searchToggle?.addEventListener('click', () => {
    searchWrap.classList.toggle('open');
    if (searchWrap.classList.contains('open')) headerSearch.focus();
  });
  document.getElementById('search-clear')?.addEventListener('click', () => {
    headerSearch.value = ''; searchWrap.classList.remove('open');
  });
  headerSearch?.addEventListener('keydown', e => {
    if (e.key === 'Enter') {
      const q = headerSearch.value.trim();
      if (q) {
        activeCategory = null; activeSubcategory = null;
        searchQuery = q; applyFilters(); showView('catalog');
        searchWrap.classList.remove('open');
      }
    }
  });

  // Mobile nav
  document.getElementById('hamburger')?.addEventListener('click', openMobileNav);
  document.getElementById('mobile-nav-close')?.addEventListener('click', closeMobileNav);
  document.getElementById('mobile-overlay')?.addEventListener('click', () => {
    closeMobileNav();
    document.getElementById('catalog-sidebar')?.classList.remove('open');
    document.getElementById('mobile-overlay')?.classList.remove('open');
  });

  // Cart
  document.getElementById('cart-toggle')?.addEventListener('click', toggleCart);
  document.getElementById('cart-close')?.addEventListener('click', closeCart);
  document.getElementById('cart-overlay')?.addEventListener('click', closeCart);
  document.getElementById('checkout-btn')?.addEventListener('click', () => {
    if (!cart.length) { showToast(t('toast.cartempty'), 'error'); return; }
    closeCart(); showView('checkout');
  });
  document.getElementById('continue-shopping')?.addEventListener('click', () => { closeCart(); showView('catalog'); });
  document.getElementById('cart-browse')?.addEventListener('click', () => { closeCart(); showView('catalog'); });

  // Catalog
  document.getElementById('clear-filters')?.addEventListener('click', () => {
    activeCategory = null; activeSubcategory = null; searchQuery = '';
    const cs = document.getElementById('catalog-search');
    const ss = document.getElementById('sort-select');
    if (cs) cs.value = ''; if (ss) ss.value = 'default';
    sortOrder = 'default'; applyFilters(); renderSidebarCats(); renderCatalogBreadcrumb();
    pushCatalogState();
  });
  document.getElementById('catalog-search')?.addEventListener('input', e => {
    searchQuery = e.target.value.trim(); currentPage = 1; applyFilters();
  });
  document.getElementById('sort-select')?.addEventListener('change', e => {
    sortOrder = e.target.value; currentPage = 1; applyFilters();
    pushCatalogState();
  });
  document.getElementById('mobile-filter-btn')?.addEventListener('click', () => {
    document.getElementById('catalog-sidebar').classList.toggle('open');
    document.getElementById('mobile-overlay').classList.toggle('open');
  });

  // Checkout
  document.getElementById('checkout-form')?.addEventListener('submit', handleCheckoutSubmit);
  document.getElementById('f-city')?.addEventListener('change', renderCheckoutSummary);
}

function toggleDeliveryOtherNote(city) {
  const note   = document.getElementById('delivery-other-note');
  const pickup = document.getElementById('pickup-store-note');
  const addressGroup = document.getElementById('address-group');
  if (note)   note.classList.toggle('hidden', city !== 'Alta');
  if (pickup) pickup.classList.toggle('hidden', city !== 'Ridicare');
  if (addressGroup) addressGroup.classList.toggle('hidden', city === 'Ridicare');
}

// ══════════════════════════════════════════════
// HOME
// ══════════════════════════════════════════════
function renderHomePage() {
  renderCategoryCards();
  renderNewProducts();
  renderMobileNavCats();
  renderFooterCats();
}

function renderCategoryCards() {
  const grid = document.getElementById('categories-grid');
  if (!grid) return;
  const cats = getCategories();
  grid.innerHTML = cats.map(cat => {
    const total = allProducts.filter(p => p.category === cat).length;
    return `<div class="cat-card" data-cat="${esc(cat)}" data-view="catalog">
      ${categoryIconHTML(cat, 'cat-icon-img')}
      <span class="cat-name">${esc(trCategory(cat))}</span>
      <span class="cat-count">${total} ${t('cats.count')}</span>
    </div>`;
  }).join('');
  revealGrid(grid, '.cat-card');
}

function renderNewProducts() {
  const grid = document.getElementById('new-products-grid');
  if (!grid) return;
  // Câte un produs reprezentativ din fiecare categorie (preferă unul marcat NEW),
  // ca secțiunea să arate varietatea catalogului, nu doar cea mai populată categorie.
  const newProds = getCategories().map(cat => {
    const inCat = allProducts.filter(p => p.category === cat);
    return inCat.find(p => p.isNew) || inCat[0];
  }).filter(Boolean);
  if (!newProds.length) { grid.closest('.section-new')?.remove(); return; }
  grid.innerHTML = newProds.map(renderProductCard).join('');
}

function renderMobileNavCats() {
  const el = document.getElementById('mobile-nav-cats');
  if (!el) return;
  el.innerHTML = getCategories().map(cat =>
    `<a href="#" class="mobile-nav-cat-item" data-cat="${esc(cat)}" data-view="catalog">
      ${categoryIconHTML(cat, 'cat-thumb')} ${esc(trCategory(cat))}
    </a>`
  ).join('');
}

function renderFooterCats() {
  const el = document.getElementById('footer-cats');
  if (!el) return;
  el.innerHTML = getCategories().slice(0, 8).map(cat =>
    `<a href="#" data-cat="${esc(cat)}" data-view="catalog">${esc(trCategory(cat))}</a>`
  ).join('');
}

// ══════════════════════════════════════════════
// CATALOG
// ══════════════════════════════════════════════
function renderCatalog(data = {}) {
  if (data.preset !== 'new' && !searchQuery) applyFilters();
  else if (!filteredProducts.length && !data.preset) applyFilters();
  renderSidebarCats();
  renderCatalogGrid();
  renderCatalogBreadcrumb();
}

function applyFilters() {
  let products = [...allProducts];
  if (activeCategory)    products = products.filter(p => p.category === activeCategory);
  if (activeSubcategory) products = products.filter(p => p.subcategory === activeSubcategory);
  if (searchQuery) {
    const q = searchQuery.toLowerCase();
    const lang = getLang();
    const suf = lang === 'ro' ? '' : '_' + lang;
    products = products.filter(p =>
      (p.title||'').toLowerCase().includes(q) ||
      (p[`title${suf}`]||'').toLowerCase().includes(q) ||
      (p.category||'').toLowerCase().includes(q) ||
      (p[`category${suf}`]||'').toLowerCase().includes(q) ||
      (p.subcategory||'').toLowerCase().includes(q) ||
      (p[`subcategory${suf}`]||'').toLowerCase().includes(q) ||
      (p.details||'').toLowerCase().includes(q) ||
      (p[`details${suf}`]||'').toLowerCase().includes(q) ||
      (p.sku||'').toLowerCase().includes(q)
    );
  }
  if (sortOrder === 'price-asc')  products.sort((a,b) => a.priceNumeric - b.priceNumeric);
  if (sortOrder === 'price-desc') products.sort((a,b) => b.priceNumeric - a.priceNumeric);
  if (sortOrder === 'new')        products.sort((a,b) => (b.isNew?1:0) - (a.isNew?1:0));
  if (sortOrder === 'name-asc')   products.sort((a,b) => (a.title||'').localeCompare(b.title||''));
  filteredProducts = products;
  currentPage = 1;
  renderCatalogGrid();
  renderCatalogBreadcrumb();
}

function renderCatalogGrid() {
  const grid    = document.getElementById('catalog-grid');
  const countEl = document.getElementById('results-count');
  if (!grid) return;
  const total      = filteredProducts.length;
  const totalPages = Math.ceil(total / PRODUCTS_PER_PAGE);
  const start      = (currentPage - 1) * PRODUCTS_PER_PAGE;
  const page       = filteredProducts.slice(start, start + PRODUCTS_PER_PAGE);
  if (countEl) countEl.textContent = `${total} ${t('catalog.resultscount')}`;
  if (!page.length) {
    grid.innerHTML = `<div class="products-empty"><p>${t('catalog.empty')}<br><small>${t('catalog.empty.hint')}</small></p></div>`;
    document.getElementById('pagination').innerHTML = '';
    return;
  }
  grid.innerHTML = page.map(renderProductCard).join('');
  renderPagination(totalPages);
}

function renderProductCard(p) {
  const isSoldOut = p.badge === 'SOLD OUT';
  const badge = p.badge
    ? `<span class="product-badge${p.badge==='PROMO'?' badge-promo':''}${isSoldOut?' badge-soldout':''}">${esc(p.badge)}</span>` : '';
  const title = trField(p, 'title');
  const details = trField(p, 'details');
  const catLabel = p.subcategory ? trSubcategory(p.subcategory) : trCategory(p.category);
  const img2 = p.imgUrl2
    ? `<img class="product-img-secondary" src="${esc(p.imgUrl2)}" alt="${esc(title)}" loading="lazy">` : '';
  return `
    <div class="product-card${isSoldOut?' is-soldout':''}" data-id="${esc(p.id)}">
      <div class="product-img-wrap">
        ${badge}
        <img class="product-img-primary" src="${esc(p.imgUrl)}" alt="${esc(title)}" loading="lazy">
        ${img2}
      </div>
      <div class="product-body">
        <span class="product-cat-label">${esc(catLabel)}</span>
        <div class="product-title">${esc(title)}</div>
        ${details ? `<div class="product-details">${esc(details)}</div>` : ''}
      </div>
      <div class="product-footer">
        <span class="product-price">${p.priceNumeric} MDL</span>
        <button class="add-to-cart-btn${isSoldOut?' soldout':''}" data-id="${esc(p.id)}"
                title="${isSoldOut?t('product.soldout.title'):t('product.addtocart.title')}" ${isSoldOut?'disabled':''}>${isSoldOut?'✕':'+'}</button>
      </div>
    </div>`;
}

function renderSidebarCats() {
  const el = document.getElementById('sidebar-cats');
  if (!el) return;
  const catsMap = {};
  allProducts.forEach(p => {
    if (!catsMap[p.category]) catsMap[p.category] = new Set();
    if (p.subcategory) catsMap[p.category].add(p.subcategory);
  });
  el.innerHTML = Object.entries(catsMap).map(([cat, subcats]) => {
    const isActive = cat === activeCategory;
    const subArr = [...subcats];
    const hasSubs = subArr.length > 1; // subcategorii vizibile doar dacă sunt 2+

    if (!hasSubs) {
      // Categorie simplă — un singur buton fără dropdown
      return `<div class="sidebar-cat-group">
        <button class="sidebar-cat-toggle sidebar-cat-simple${isActive?' active':''}" data-cat="${esc(cat)}">
          <span>${categoryIconHTML(cat, 'cat-thumb')} ${esc(trCategory(cat))}</span>
        </button>
      </div>`;
    }

    const subs = subArr.map(sub =>
      `<span class="sidebar-subcat-item${sub===activeSubcategory?' active':''}"
        data-cat="${esc(cat)}" data-sub="${esc(sub)}">${esc(trSubcategory(sub))}</span>`
    ).join('');
    return `<div class="sidebar-cat-group">
      <button class="sidebar-cat-toggle${isActive?' active open':''}" data-cat="${esc(cat)}">
        <span>${categoryIconHTML(cat, 'cat-thumb')} ${esc(trCategory(cat))}</span>
        <span class="toggle-icon">▾</span>
      </button>
      <div class="sidebar-subcat-list${isActive?' open':''}">${subs}</div>
    </div>`;
  }).join('');

  if (el.dataset.bound === '1') return;
  el.dataset.bound = '1';

  el.addEventListener('click', e => {
    const tog = e.target.closest('.sidebar-cat-toggle');
    if (tog) {
      const cat = tog.dataset.cat;
      const isSimple = tog.classList.contains('sidebar-cat-simple');
      const wasActive = tog.classList.contains('active');

      // Resetează toate
      document.querySelectorAll('.sidebar-cat-toggle').forEach(b => {
        b.classList.remove('active','open');
        const list = b.nextElementSibling;
        if (list && list.classList.contains('sidebar-subcat-list')) list.classList.remove('open');
      });

      if (!wasActive) {
        tog.classList.add('active');
        if (!isSimple) {
          tog.classList.add('open');
          const list = tog.nextElementSibling;
          if (list) list.classList.add('open');
        }
        activeCategory = cat;
      } else {
        activeCategory = null;
      }
      activeSubcategory = null; currentPage = 1; applyFilters(); renderCatalogBreadcrumb();
      pushCatalogState(); // înregistrează filtrul în history
    }
    const sub = e.target.closest('.sidebar-subcat-item');
    if (sub) {
      activeCategory = sub.dataset.cat; activeSubcategory = sub.dataset.sub;
      document.querySelectorAll('.sidebar-subcat-item').forEach(s => s.classList.remove('active'));
      sub.classList.add('active');
      currentPage = 1; applyFilters(); renderCatalogBreadcrumb();
      pushCatalogState(); // înregistrează filtrul în history
      document.getElementById('catalog-sidebar').classList.remove('open');
      document.getElementById('mobile-overlay').classList.remove('open');
    }
  });
}

function renderCatalogBreadcrumb() {
  const el = document.getElementById('catalog-breadcrumb');
  if (!el) return;
  let html = `<span>${t('catalog.breadcrumb')}</span>`;
  if (activeCategory)    html += ` <span>/ ${esc(trCategory(activeCategory))}</span>`;
  if (activeSubcategory) html += ` <span>/ ${esc(trSubcategory(activeSubcategory))}</span>`;
  if (searchQuery)       html += ` <span>/ ${t('catalog.search.breadcrumb')}: "${esc(searchQuery)}"</span>`;
  el.innerHTML = html;
}

function renderPagination(totalPages) {
  const el = document.getElementById('pagination');
  if (!el || totalPages <= 1) { el && (el.innerHTML = ''); return; }
  let html = '';
  if (currentPage > 1) html += `<button class="page-btn" data-page="${currentPage-1}">‹</button>`;
  for (let i = 1; i <= totalPages; i++) {
    if (i === 1 || i === totalPages || Math.abs(i-currentPage) <= 2)
      html += `<button class="page-btn${i===currentPage?' active':''}" data-page="${i}">${i}</button>`;
    else if (Math.abs(i-currentPage) === 3)
      html += `<span class="page-btn" style="pointer-events:none">…</span>`;
  }
  if (currentPage < totalPages) html += `<button class="page-btn" data-page="${currentPage+1}">›</button>`;
  el.innerHTML = html;
  el.onclick = e => {
    const btn = e.target.closest('[data-page]');
    if (!btn) return;
    currentPage = +btn.dataset.page;
    renderCatalogGrid();
    document.getElementById('view-catalog').scrollIntoView({ behavior: 'smooth' });
  };
}

// ══════════════════════════════════════════════
// PRODUCT PAGE
// ══════════════════════════════════════════════
function renderProductPage(id) {
  const p = allProducts.find(x => x.id === id);
  if (!p) { showView('catalog'); return; }
  currentProductId = id; currentProductQty = 1;
  const isSoldOut = p.badge === 'SOLD OUT';
  const el = document.getElementById('product-page');
  const related = allProducts.filter(x => x.category === p.category && x.id !== id).slice(0, 4);
  const title = trField(p, 'title');
  const details = trField(p, 'details');
  el.innerHTML = `
    <button class="product-back" onclick="history.back()">${t('product.back')}</button>
    <div class="product-detail-grid">
      <div class="product-gallery">
        <div class="product-gallery-main">
          <img id="gallery-main-img" src="${esc(p.imgUrl)}" alt="${esc(title)}">
        </div>
        ${p.imgUrl2 ? `
        <div class="product-gallery-thumbs">
          <div class="product-thumb active" onclick="switchGalleryImg('${esc(p.imgUrl)}',this)">
            <img src="${esc(p.imgUrl)}" alt=""></div>
          <div class="product-thumb" onclick="switchGalleryImg('${esc(p.imgUrl2)}',this)">
            <img src="${esc(p.imgUrl2)}" alt=""></div>
        </div>` : ''}
      </div>
      <div class="product-info">
        <div class="product-info-cat">${esc(trCategory(p.category))} › ${esc(p.subcategory ? trSubcategory(p.subcategory) : '')}</div>
        <h1 class="product-info-title">${esc(title)}</h1>
        ${p.sku ? `<div class="product-info-sku">${esc(p.sku)}</div>` : ''}
        ${details ? `<div class="product-info-details">${esc(details)}</div>` : ''}
        <div class="product-info-price">${p.priceNumeric} MDL</div>
        ${isSoldOut ? `
        <div class="product-soldout-msg">${t('product.soldout')}</div>
        ` : `
        <div class="product-qty-row">
          <div class="qty-control">
            <button class="qty-btn" onclick="changeQty(-1)">−</button>
            <span class="qty-val" id="detail-qty">1</span>
            <button class="qty-btn" onclick="changeQty(1)">+</button>
          </div>
          <button class="btn btn-primary add-to-cart-full" onclick="addToCart('${esc(id)}', currentProductQty)">
            ${t('product.addtocart')}
          </button>
        </div>
        `}
        <div class="product-delivery-note">
          🚚 ${p.priceNumeric >= FREE_DELIVERY_LIMIT
            ? t('product.freedelivery')
            : t('product.deliverynote')}
        </div>
        ${p.badge ? `<span class="product-badge" style="position:static;display:inline-block;margin-top:8px">${esc(p.badge)}</span>` : ''}
      </div>
    </div>
    ${related.length ? `
    <div class="product-related">
      <h3>${t('product.related')}</h3>
      <div class="products-grid">${related.map(renderProductCard).join('')}</div>
    </div>` : ''}`;
  initGalleryZoom();
}

// Lupă la hover pe poza principală — doar pe dispozitive cu mouse/trackpad real
// (pe touch, gestul nativ de pinch-zoom e suficient și nu vrem conflict cu tap-ul).
function initGalleryZoom() {
  const wrap = document.querySelector('.product-gallery-main');
  const img  = document.getElementById('gallery-main-img');
  if (!wrap || !img || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  const ZOOM = 2.2;
  wrap.addEventListener('mousemove', e => {
    const rect = wrap.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    img.style.transformOrigin = `${x}% ${y}%`;
    img.style.transform = `scale(${ZOOM})`;
  });
  wrap.addEventListener('mouseleave', () => {
    img.style.transform = 'scale(1)';
    img.style.transformOrigin = 'center';
  });
}

function switchGalleryImg(url, thumb) {
  document.getElementById('gallery-main-img').src = url;
  document.querySelectorAll('.product-thumb').forEach(t => t.classList.remove('active'));
  thumb.classList.add('active');
}
function changeQty(delta) {
  currentProductQty = Math.max(1, currentProductQty + delta);
  const el = document.getElementById('detail-qty');
  if (el) el.textContent = currentProductQty;
}

// ══════════════════════════════════════════════
// CART
// ══════════════════════════════════════════════
function loadCart() {
  try { cart = JSON.parse(localStorage.getItem('cart') || '[]'); } catch { cart = []; }
}
function saveCart() { localStorage.setItem('cart', JSON.stringify(cart)); }

function addToCart(id, qty = 1) {
  const p = allProducts.find(x => x.id === id);
  if (!p) return;
  const existing = cart.find(i => i.id === id);
  if (existing) existing.qty += qty;
  else cart.push({ id, qty, title: p.title, price: p.priceNumeric, img: p.imgUrl, details: p.details });
  saveCart(); updateCartCount(); renderCart();
  showToast(`"${trField(p, 'title')}" ${t('toast.addedtocart')}`, 'success');
  document.querySelectorAll(`.add-to-cart-btn[data-id="${id}"]`).forEach(btn => {
    if (btn.disabled) return;
    const original = btn.innerHTML;
    btn.classList.add('added');
    btn.innerHTML = '✓';
    setTimeout(() => { btn.classList.remove('added'); btn.innerHTML = original; }, 1200);
  });
  const fullBtn = document.querySelector('.add-to-cart-full');
  if (fullBtn && currentProductId === id) {
    const original = fullBtn.innerHTML;
    fullBtn.classList.add('added');
    fullBtn.innerHTML = t('product.added');
    setTimeout(() => { fullBtn.classList.remove('added'); fullBtn.innerHTML = original; }, 1200);
  }
}
function removeFromCart(id) {
  cart = cart.filter(i => i.id !== id);
  saveCart(); updateCartCount(); renderCart();
  if (currentView === 'checkout') renderCheckoutSummary();
}

function animateRemoveCartItem(btn, id) {
  const row = btn.closest('.cart-item');
  if (!row || prefersReducedMotion) { removeFromCart(id); return; }
  row.classList.add('leaving');
  setTimeout(() => removeFromCart(id), 300);
}
function updateCartQty(id, delta) {
  const item = cart.find(i => i.id === id);
  if (!item) return;
  item.qty = Math.max(1, item.qty + delta);
  saveCart(); updateCartCount(); renderCart();
  if (currentView === 'checkout') renderCheckoutSummary();
}
function updateCartCount() {
  const total   = cart.reduce((s, i) => s + i.qty, 0);
  const badge   = document.getElementById('cart-count');
  const changed = badge.textContent !== String(total);
  badge.textContent = total;
  if (changed && !prefersReducedMotion) {
    badge.classList.remove('bump');
    void badge.offsetWidth; // restart animația
    badge.classList.add('bump');
  }
}
function getCartSubtotal() { return cart.reduce((s, i) => s + i.price * i.qty, 0); }
function getDeliveryCost(city) {
  if (!city || city === 'Alta') return null;
  if (city === 'Ridicare') return 0;
  return getCartSubtotal() >= FREE_DELIVERY_LIMIT ? 0 : DELIVERY_CHISINAU;
}

function renderCart() {
  const listEl   = document.getElementById('cart-items-list');
  const footerEl = document.getElementById('cart-footer');
  const emptyEl  = document.getElementById('cart-empty');
  if (!listEl) return;
  if (!cart.length) {
    listEl.innerHTML = ''; footerEl.style.display = 'none';
    emptyEl.classList.add('show'); return;
  }
  footerEl.style.display = 'flex'; emptyEl.classList.remove('show');
  listEl.innerHTML = cart.map(item => {
    const prod = allProducts.find(x => x.id === item.id);
    const title = prod ? trField(prod, 'title') : item.title;
    const details = prod ? trField(prod, 'details') : item.details;
    return `
    <div class="cart-item">
      <div class="cart-item-img"><img src="${esc(item.img)}" alt="${esc(title)}" loading="lazy"></div>
      <div class="cart-item-info">
        <div class="cart-item-title">${esc(title)}</div>
        ${details ? `<div class="cart-item-details">${esc(details)}</div>` : ''}
        <div class="cart-item-row">
          <div class="cart-item-qty">
            <button class="cart-qty-btn" onclick="updateCartQty('${esc(item.id)}',-1)">−</button>
            <span class="cart-qty-num">${item.qty}</span>
            <button class="cart-qty-btn" onclick="updateCartQty('${esc(item.id)}',1)">+</button>
          </div>
          <span class="cart-item-price">${item.price * item.qty} MDL</span>
          <button class="cart-item-remove" onclick="animateRemoveCartItem(this,'${esc(item.id)}')">✕</button>
        </div>
      </div>
    </div>`;
  }).join('');
  const sub      = getCartSubtotal();
  const delivery = getDeliveryCost('Chișinău');
  document.getElementById('cart-subtotal').textContent = sub + ' MDL';
  document.getElementById('cart-delivery').textContent = delivery === 0 ? t('checkout.summary.free') : delivery + ' MDL';
  document.getElementById('cart-total').textContent    = (sub + (delivery || 0)) + ' MDL';
}

function toggleCart() {
  document.getElementById('cart-sidebar').classList.toggle('open');
  document.getElementById('cart-overlay').classList.toggle('open');
}
function closeCart() {
  document.getElementById('cart-sidebar')?.classList.remove('open');
  document.getElementById('cart-overlay')?.classList.remove('open');
}

// ══════════════════════════════════════════════
// CHECKOUT
// ══════════════════════════════════════════════
function renderCheckoutSummary() {
  const itemsList  = document.getElementById('checkout-items-list');
  const subtotalEl = document.getElementById('summary-subtotal');
  const deliveryEl = document.getElementById('summary-delivery');
  const totalEl    = document.getElementById('summary-total');
  if (!itemsList) return;
  itemsList.innerHTML = cart.map(item => {
    const prod = allProducts.find(x => x.id === item.id);
    const title = prod ? trField(prod, 'title') : item.title;
    return `
    <div class="checkout-item">
      <div class="checkout-item-img"><img src="${esc(item.img)}" alt="${esc(title)}" loading="lazy"></div>
      <div class="checkout-item-info">
        <div class="checkout-item-title">${esc(title)}</div>
        <div class="checkout-item-sub">x${item.qty}</div>
      </div>
      <span class="checkout-item-price">${item.price * item.qty} MDL</span>
    </div>`;
  }).join('');
  const sub  = getCartSubtotal();
  const city = document.getElementById('f-city')?.value;
  const del  = getDeliveryCost(city);
  toggleDeliveryOtherNote(city);
  if (subtotalEl) subtotalEl.textContent = sub + ' MDL';
  if (!city) {
    if (deliveryEl) deliveryEl.textContent = '—';
    if (totalEl)    totalEl.textContent    = sub + ' MDL';
  } else if (city === 'Alta') {
    if (deliveryEl) deliveryEl.innerHTML = t('checkout.summary.deliveryconfirm');
    if (totalEl)    totalEl.textContent  = sub + t('checkout.summary.plusdelivery');
  } else if (city === 'Ridicare') {
    if (deliveryEl) deliveryEl.innerHTML = `<span class="free-delivery-badge">${t('checkout.summary.free')}</span>`;
    if (totalEl)    totalEl.textContent  = sub + ' MDL';
  } else {
    if (deliveryEl) deliveryEl.innerHTML = del === 0
      ? `<span class="free-delivery-badge">${t('checkout.summary.free')}</span>` : del + ' MDL';
    if (totalEl) totalEl.textContent = (sub + del) + ' MDL';
  }
}

async function handleCheckoutSubmit(e) {
  e.preventDefault();
  if (!validateCheckoutForm()) return;

  const btn     = document.getElementById('submit-order-btn');
  const btnText = document.getElementById('submit-btn-text');
  const btnLoad = document.getElementById('submit-btn-loader');
  btn.disabled  = true;
  btnText.classList.add('hidden');
  btnLoad.classList.remove('hidden');

  const name    = document.getElementById('f-name').value.trim();
  const phone   = document.getElementById('f-phone').value.trim();
  const email   = document.getElementById('f-email').value.trim();
  const city    = document.getElementById('f-city').value;
  const address = document.getElementById('f-address').value.trim();
  const notes   = document.getElementById('f-notes').value.trim();
  const sub     = getCartSubtotal();
  const del     = getDeliveryCost(city);
  const total   = city === 'Alta' ? sub + ' MDL + livrare' : (sub + del) + ' MDL';
  const orderId = 'AN-' + Date.now().toString(36).toUpperCase();
  const LOCALE_MAP = { ro: 'ro-RO', ru: 'ru-RU', en: 'en-US' };
  const orderDate = new Date().toLocaleString(LOCALE_MAP[getLang()] || 'ro-RO');
  const PICKUP_ADDRESS = 'Ridicare personală — Strada Calea Moșilor 4, Chișinău';

  try {
    const res = await fetch('/api/orders', {
      method:  'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        orderId, orderDate,
        customerName: name, customerPhone: phone, customerEmail: email,
        customerCity: city === 'Alta' ? 'Altă localitate' : city,
        customerAddress: city === 'Ridicare' ? PICKUP_ADDRESS : address, customerNotes: notes,
        items: cart, subtotal: sub, deliveryCost: del, total,
      }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Eroare server');
    cart = []; saveCart(); updateCartCount();
    document.getElementById('success-order-id').textContent = orderId;
    showView('success');
  } catch (err) {
    console.error(err);
    showToast(t('toast.ordererror'), 'error');
    btn.disabled = false;
    btnText.classList.remove('hidden');
    btnLoad.classList.add('hidden');
  }
}

function validateCheckoutForm() {
  let valid = true;
  const city = document.getElementById('f-city')?.value;
  const fields = [
    { id: 'f-name',  msg: t('validate.name') },
    { id: 'f-phone', msg: t('validate.phone') },
    { id: 'f-city',  msg: t('validate.city') },
  ];
  if (city !== 'Ridicare') fields.push({ id: 'f-address', msg: t('validate.address') });
  fields.forEach(({ id, msg }) => {
    const el  = document.getElementById(id);
    el.parentElement.querySelector('.field-error')?.remove();
    el.classList.remove('error');
    if (!el.value.trim()) {
      el.classList.add('error');
      const err = Object.assign(document.createElement('span'), { className: 'field-error', textContent: msg });
      el.parentElement.appendChild(err);
      valid = false;
    }
  });
  return valid;
}

// ══════════════════════════════════════════════
// MOBILE NAV
// ══════════════════════════════════════════════
function openMobileNav() {
  document.getElementById('mobile-nav').classList.add('open');
  document.getElementById('mobile-overlay').classList.add('open');
}
function closeMobileNav() {
  document.getElementById('mobile-nav')?.classList.remove('open');
  if (!document.getElementById('catalog-sidebar')?.classList.contains('open'))
    document.getElementById('mobile-overlay')?.classList.remove('open');
}

// ══════════════════════════════════════════════
// HELPERS
// ══════════════════════════════════════════════
function getCategories() { return [...new Set(allProducts.map(p => p.category))]; }

function esc(str) {
  if (str == null) return '';
  return String(str)
    .replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')
    .replace(/"/g,'&quot;').replace(/'/g,'&#39;');
}

function showToast(msg, type = '') {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.className   = 'toast show' + (type ? ' ' + type : '');
  clearTimeout(t._t);
  t._t = setTimeout(() => t.classList.remove('show'), 3200);
}

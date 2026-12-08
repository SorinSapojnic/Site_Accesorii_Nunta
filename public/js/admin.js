/* ═══════════════════════════════════════════════
   ACCESORII NUNTĂ – Admin Panel
   Backend API: /api/auth  /api/products  /api/categories  /api/upload
═══════════════════════════════════════════════ */

const ADMIN_PER_PAGE = 20;

let allProducts     = [];
let allCategories   = [];   // încărcate din /api/categories
let filtered        = [];
let adminPage       = 1;
let editingId       = null;
let confirmCallback = null;
let authToken       = sessionStorage.getItem('admin_token') || null;

let allOrders       = [];
let filteredOrders  = [];

// ══════════════════════════════════════════════
// INIT
// ══════════════════════════════════════════════
document.addEventListener('DOMContentLoaded', () => {
  if (authToken) showApp();
  document.getElementById('login-form').addEventListener('submit', handleLogin);
  bindAdminEvents();
});

// ══════════════════════════════════════════════
// AUTH
// ══════════════════════════════════════════════
async function handleLogin(e) {
  e.preventDefault();
  const password = document.getElementById('login-password').value;
  const errEl    = document.getElementById('login-error');
  errEl.classList.add('hidden');

  try {
    const res  = await fetch('/api/auth/login', {
      method:  'POST',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify({ password }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Parolă incorectă');
    authToken = data.token;
    sessionStorage.setItem('admin_token', authToken);
    errEl.classList.add('hidden');
    showApp();
  } catch (err) {
    errEl.textContent = err.message;
    errEl.classList.remove('hidden');
  }
}

function authHeaders() {
  return { 'Content-Type': 'application/json', 'Authorization': `Bearer ${authToken}` };
}

async function apiRequest(url, options = {}) {
  const res = await fetch(url, { ...options, headers: authHeaders() });
  if (res.status === 401 || res.status === 403) { logout(); return null; }
  return res;
}

function logout() {
  sessionStorage.removeItem('admin_token');
  authToken = null;
  location.reload();
}

function showApp() {
  document.getElementById('login-screen').classList.add('hidden');
  document.getElementById('admin-app').classList.remove('hidden');
  Promise.all([loadProducts(), loadCategories(), loadOrders()]).then(() => {
    populateCatFilter();
    applyAdminFilters();
  });
}

// ══════════════════════════════════════════════
// DATA – API calls
// ══════════════════════════════════════════════
async function loadProducts() {
  try {
    const res  = await fetch('/api/products');
    const data = await res.json();
    allProducts = data.products || [];
  } catch {
    allProducts = [];
    showAdminToast('Nu s-au putut încărca produsele!', 'error');
  }
}

async function loadCategories() {
  try {
    const res  = await fetch('/api/categories');
    const data = await res.json();
    allCategories = data.categories || [];
  } catch {
    allCategories = [];
  }
}

async function apiAddProduct(product) {
  const res = await apiRequest('/api/products', {
    method: 'POST', body: JSON.stringify(product),
  });
  return res ? await res.json() : null;
}

async function apiUpdateProduct(id, product) {
  const res = await apiRequest(`/api/products/${id}`, {
    method: 'PUT', body: JSON.stringify(product),
  });
  return res ? await res.json() : null;
}

async function apiDeleteProduct(id) {
  const res = await apiRequest(`/api/products/${id}`, { method: 'DELETE' });
  return res ? await res.json() : null;
}

async function loadOrders() {
  try {
    const res = await apiRequest('/api/orders');
    if (!res) return;
    const data = await res.json();
    allOrders = data.orders || [];
    updateOrdersBadge();
  } catch {
    allOrders = [];
    showAdminToast('Nu s-au putut încărca comenzile!', 'error');
  }
}

// ══════════════════════════════════════════════
// EVENTS
// ══════════════════════════════════════════════
function bindAdminEvents() {
  document.getElementById('logout-btn')?.addEventListener('click', logout);
  document.getElementById('add-product-btn')?.addEventListener('click', () => openModal(null));

  document.getElementById('reset-btn')?.addEventListener('click', () => {
    showConfirm('Reîncarcă datele originale din fișier?', async () => {
      try {
        const res  = await fetch('/api/products');
        const data = await res.json();
        showAdminToast(`${data.total} produse încărcate.`, 'success');
        allProducts = data.products || [];
        populateCatFilter();
        applyAdminFilters();
      } catch {
        showAdminToast('Eroare la resetare!', 'error');
      }
    });
  });

  document.getElementById('admin-search')?.addEventListener('input',  () => { adminPage = 1; applyAdminFilters(); });
  document.getElementById('admin-cat-filter')?.addEventListener('change', () => { adminPage = 1; applyAdminFilters(); });
  document.getElementById('admin-price-min')?.addEventListener('input', () => { adminPage = 1; updatePriceClearBtn(); applyAdminFilters(); });
  document.getElementById('admin-price-max')?.addEventListener('input', () => { adminPage = 1; updatePriceClearBtn(); applyAdminFilters(); });
  document.getElementById('admin-price-clear')?.addEventListener('click', () => {
    document.getElementById('admin-price-min').value = '';
    document.getElementById('admin-price-max').value = '';
    updatePriceClearBtn();
    adminPage = 1;
    applyAdminFilters();
  });

  // Badge NEW și checkbox-ul "Marchează ca NOU" rămân sincronizate în ambele direcții.
  document.getElementById('pf-isnew')?.addEventListener('change', (e) => {
    const badgeSel = document.getElementById('pf-badge');
    if (e.target.checked) badgeSel.value = 'NEW';
    else if (badgeSel.value === 'NEW') badgeSel.value = '';
  });
  document.getElementById('pf-badge')?.addEventListener('change', (e) => {
    if (e.target.value === 'NEW') document.getElementById('pf-isnew').checked = true;
  });

  // Product modal
  document.getElementById('modal-close')?.addEventListener('click', closeModal);
  document.getElementById('modal-cancel')?.addEventListener('click', closeModal);
  document.getElementById('modal-save')?.addEventListener('click', saveProduct);
  document.getElementById('product-modal-overlay')?.addEventListener('click', e => {
    if (e.target === e.currentTarget) closeModal();
  });

  // Image upload buttons
  setupImageUpload(1);
  setupImageUpload(2);

  // Crop modal
  document.getElementById('crop-modal-close')?.addEventListener('click', closeCropModal);
  document.getElementById('crop-cancel')?.addEventListener('click', closeCropModal);
  document.getElementById('crop-confirm')?.addEventListener('click', confirmCrop);
  document.getElementById('crop-modal-overlay')?.addEventListener('click', e => {
    if (e.target === e.currentTarget) closeCropModal();
  });

  // Categories modal
  document.getElementById('manage-cats-btn')?.addEventListener('click', openCatsModal);
  document.getElementById('cats-modal-close')?.addEventListener('click', closeCatsModal);
  document.getElementById('cats-modal-done')?.addEventListener('click', closeCatsModal);
  document.getElementById('cats-modal-overlay')?.addEventListener('click', e => {
    if (e.target === e.currentTarget) closeCatsModal();
  });

  // Change password modal
  document.getElementById('change-pass-btn')?.addEventListener('click', () => {
    document.getElementById('pass-modal-overlay').classList.remove('hidden');
    document.getElementById('pass-error').classList.add('hidden');
    ['old-pass','new-pass','confirm-pass'].forEach(id => document.getElementById(id).value = '');
  });
  document.getElementById('pass-modal-close')?.addEventListener('click',  () => document.getElementById('pass-modal-overlay').classList.add('hidden'));
  document.getElementById('pass-modal-cancel')?.addEventListener('click', () => document.getElementById('pass-modal-overlay').classList.add('hidden'));
  document.getElementById('pass-modal-save')?.addEventListener('click', handleChangePassword);
  document.getElementById('pass-modal-overlay')?.addEventListener('click', e => {
    if (e.target === e.currentTarget) e.currentTarget.classList.add('hidden');
  });

  // Confirm dialog
  document.getElementById('confirm-cancel')?.addEventListener('click', () => {
    document.getElementById('confirm-overlay').classList.add('hidden'); confirmCallback = null;
  });
  document.getElementById('confirm-ok')?.addEventListener('click', () => {
    document.getElementById('confirm-overlay').classList.add('hidden');
    if (confirmCallback) { confirmCallback(); confirmCallback = null; }
  });

  // Vizualizare produs (read-only, din Comenzi)
  document.getElementById('product-view-close')?.addEventListener('click', () => {
    document.getElementById('product-view-overlay').classList.add('hidden');
  });
  document.getElementById('product-view-overlay')?.addEventListener('click', e => {
    if (e.target === e.currentTarget) e.currentTarget.classList.add('hidden');
  });

  // Lightbox imagine mărită
  document.getElementById('lightbox-close')?.addEventListener('click', () => {
    document.getElementById('image-lightbox-overlay').classList.add('hidden');
  });
  document.getElementById('image-lightbox-overlay')?.addEventListener('click', e => {
    if (e.target === e.currentTarget) e.currentTarget.classList.add('hidden');
  });

  // Tabs: Produse / Comenzi
  document.querySelectorAll('.admin-tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const tab = btn.dataset.tab;
      document.querySelectorAll('.admin-tab-btn').forEach(b => b.classList.toggle('active', b.dataset.tab === tab));
      document.getElementById('tab-products').classList.toggle('hidden', tab !== 'products');
      document.getElementById('tab-orders').classList.toggle('hidden', tab !== 'orders');
      if (tab === 'orders') loadOrders().then(renderOrdersList);
    });
  });

  // Orders tab
  document.getElementById('refresh-orders-btn')?.addEventListener('click', () => {
    loadOrders().then(renderOrdersList);
  });
  document.getElementById('orders-status-filter')?.addEventListener('change', renderOrdersList);
}

// ══════════════════════════════════════════════
// IMAGE UPLOAD + CROP
// ══════════════════════════════════════════════
let cropperInstance  = null;
let cropTargetField  = null; // 'img1' sau 'img2'

function setupImageUpload(fieldNum) {
  const pickBtn   = document.getElementById(`pick-img${fieldNum}`);
  const fileInput = document.getElementById(`file-img${fieldNum}`);
  const removeBtn = document.getElementById(`remove-img${fieldNum}`);

  pickBtn?.addEventListener('click', () => fileInput.click());

  fileInput?.addEventListener('change', e => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = ev => openCropModal(ev.target.result, `img${fieldNum}`);
    reader.readAsDataURL(file);
    e.target.value = ''; // permite re-selectarea aceluiași fișier
  });

  removeBtn?.addEventListener('click', () => {
    document.getElementById(`pf-img${fieldNum}`).value = '';
    document.getElementById(`img${fieldNum}-wrap`).style.display = 'none';
  });
}

function openCropModal(src, field) {
  cropTargetField = field;
  const overlay  = document.getElementById('crop-modal-overlay');
  const cropImg  = document.getElementById('crop-image');

  overlay.classList.remove('hidden');
  cropImg.src = src;

  if (cropperInstance) { cropperInstance.destroy(); cropperInstance = null; }

  cropImg.onload = () => {
    cropperInstance = new Cropper(cropImg, {
      aspectRatio: 8 / 9,
      viewMode: 1,
      dragMode: 'move',
      autoCropArea: 0.9,
      restore: false,
      guides: true,
      center: true,
      highlight: false,
      cropBoxMovable: true,
      cropBoxResizable: true,
      toggleDragModeOnDblclick: false,
    });
  };
}

async function confirmCrop() {
  if (!cropperInstance) return;

  const canvas = cropperInstance.getCroppedCanvas({
    width: 800,
    height: 900,
    imageSmoothingEnabled: true,
    imageSmoothingQuality: 'high',
  });

  const btn = document.getElementById('crop-confirm');
  btn.disabled = true; btn.textContent = 'Se încarcă...';

  canvas.toBlob(async blob => {
    if (!blob) { btn.disabled = false; btn.textContent = '✔ Aplică & Încarcă'; return; }

    const formData = new FormData();
    formData.append('image', blob, 'product.jpg');

    try {
      const res = await fetch('/api/upload', {
        method:  'POST',
        headers: { 'Authorization': `Bearer ${authToken}` },
        body:    formData,
      });
      if (res.status === 401 || res.status === 403) { logout(); return; }
      const data = await res.json();
      if (data.ok) {
        const fieldNum = cropTargetField.replace('img', '');
        document.getElementById(`pf-${cropTargetField}`).value = data.url;
        const imgEl  = document.getElementById(`${cropTargetField}-preview`);
        const wrap   = document.getElementById(`${cropTargetField}-wrap`);
        imgEl.src    = data.url;
        wrap.style.display = 'flex';
        closeCropModal();
        showAdminToast('Imaginea a fost încărcată!', 'success');
      } else {
        showAdminToast(data.error || 'Eroare la încărcare!', 'error');
      }
    } catch {
      showAdminToast('Eroare de rețea la upload!', 'error');
    }

    btn.disabled = false; btn.textContent = '✔ Aplică & Încarcă';
  }, 'image/jpeg', 0.92);
}

function closeCropModal() {
  document.getElementById('crop-modal-overlay').classList.add('hidden');
  if (cropperInstance) { cropperInstance.destroy(); cropperInstance = null; }
  cropTargetField = null;
}

// ══════════════════════════════════════════════
// CATEGORIES MANAGEMENT MODAL
// ══════════════════════════════════════════════
function openCatsModal() {
  document.getElementById('cats-modal-overlay').classList.remove('hidden');
  renderCatsModal();
}

function closeCatsModal() {
  document.getElementById('cats-modal-overlay').classList.add('hidden');
}

function renderCatsModal() {
  const body = document.getElementById('cats-modal-body');

  const catsHtml = allCategories.length
    ? allCategories.map(c => renderCatItem(c)).join('')
    : '<p style="color:var(--text-muted);text-align:center;padding:20px">Nu există categorii.</p>';

  body.innerHTML = `
    <div class="cat-add-row">
      <input type="text" id="new-cat-name" class="cat-text-input" placeholder="Categorie nouă...">
      <button class="btn-admin btn-primary-admin" id="btn-add-cat">+ Adaugă</button>
    </div>
    <div id="cats-list-container">${catsHtml}</div>
  `;

  document.getElementById('btn-add-cat').addEventListener('click', addCategory);
  document.getElementById('new-cat-name').addEventListener('keydown', e => {
    if (e.key === 'Enter') { e.preventDefault(); addCategory(); }
  });

  // Event delegation pentru acțiunile din lista de categorii
  document.getElementById('cats-list-container').addEventListener('click', handleCatsListClick);
  document.getElementById('cats-list-container').addEventListener('keydown', handleCatsListKeydown);
}

function renderCatItem(cat) {
  const safeId = CSS.escape(cat.name);
  return `
    <div class="cat-item" data-cat="${esc(cat.name)}">
      <div class="cat-item-header">
        <input type="text" class="cat-rename-input cat-text-input" value="${esc(cat.name)}" data-orig="${esc(cat.name)}" title="Editează numele categoriei">
        <div class="cat-item-actions">
          <button class="btn-admin btn-sm btn-ghost-admin" data-action="save-cat" title="Salvează">💾 Salvează</button>
          <button class="btn-admin btn-sm btn-danger-sm" data-action="del-cat" title="Șterge categoria">🗑</button>
        </div>
      </div>
      <div class="sub-list">
        ${cat.subcategories.map(s => `
          <span class="sub-tag">
            ${esc(s)}
            <button class="sub-remove-btn" data-action="del-sub" data-sub="${esc(s)}" title="Șterge subcategoria">✕</button>
          </span>
        `).join('')}
      </div>
      <div class="sub-add-row">
        <input type="text" class="sub-new-input cat-text-input" placeholder="Subcategorie nouă..." data-cat="${esc(cat.name)}">
        <button class="btn-admin btn-sm btn-ghost-admin" data-action="add-sub">+ Adaugă</button>
      </div>
    </div>
  `;
}

function handleCatsListClick(e) {
  const btn = e.target.closest('[data-action]');
  if (!btn) return;
  const action  = btn.dataset.action;
  const catItem = btn.closest('.cat-item');
  const catName = catItem?.dataset.cat;

  if (action === 'save-cat') {
    const input = catItem.querySelector('.cat-rename-input');
    renameCategory(input.dataset.orig, input.value.trim());
  } else if (action === 'del-cat') {
    deleteCategory(catName);
  } else if (action === 'del-sub') {
    deleteSubcategory(catName, btn.dataset.sub);
  } else if (action === 'add-sub') {
    const input = catItem.querySelector('.sub-new-input');
    addSubcategory(catName, input.value.trim());
  }
}

function handleCatsListKeydown(e) {
  if (e.key !== 'Enter') return;
  const el = e.target;
  if (el.classList.contains('sub-new-input')) {
    e.preventDefault();
    const catItem = el.closest('.cat-item');
    addSubcategory(catItem.dataset.cat, el.value.trim());
  } else if (el.classList.contains('cat-rename-input')) {
    e.preventDefault();
    const catItem = el.closest('.cat-item');
    renameCategory(el.dataset.orig, el.value.trim());
  }
}

// ── Category API helpers ──

async function addCategory() {
  const input = document.getElementById('new-cat-name');
  const name  = input.value.trim();
  if (!name) { input.focus(); return; }

  const res  = await apiRequest('/api/categories', { method: 'POST', body: JSON.stringify({ name }) });
  const data = await res?.json();
  if (data?.ok) {
    allCategories = data.categories;
    input.value   = '';
    renderCatsModal();
    showAdminToast('Categorie adăugată!', 'success');
  } else {
    showAdminToast(data?.error || 'Eroare!', 'error');
  }
}

async function renameCategory(oldName, newName) {
  if (!newName) { showAdminToast('Introduceți un nume valid!', 'error'); return; }
  if (newName === oldName) return;

  const res  = await apiRequest(`/api/categories/${encodeURIComponent(oldName)}`, {
    method: 'PUT', body: JSON.stringify({ name: newName }),
  });
  const data = await res?.json();
  if (data?.ok) {
    allCategories = data.categories;
    renderCatsModal();
    showAdminToast('Categorie redenumită!', 'success');
  } else {
    showAdminToast(data?.error || 'Eroare!', 'error');
  }
}

async function deleteCategory(name) {
  showConfirm(`Ștergi categoria "${name}"?\nProdusele din ea rămân neschimbate.`, async () => {
    const res  = await apiRequest(`/api/categories/${encodeURIComponent(name)}`, { method: 'DELETE' });
    const data = await res?.json();
    if (data?.ok) {
      allCategories = data.categories;
      renderCatsModal();
      showAdminToast('Categorie ștearsă!', 'success');
    } else {
      showAdminToast(data?.error || 'Eroare!', 'error');
    }
  });
}

async function addSubcategory(catName, subName) {
  if (!subName) return;
  const res  = await apiRequest(
    `/api/categories/${encodeURIComponent(catName)}/subcategories`,
    { method: 'POST', body: JSON.stringify({ name: subName }) }
  );
  const data = await res?.json();
  if (data?.ok) {
    allCategories = data.categories;
    renderCatsModal();
    showAdminToast('Subcategorie adăugată!', 'success');
  } else {
    showAdminToast(data?.error || 'Eroare!', 'error');
  }
}

async function deleteSubcategory(catName, subName) {
  const res  = await apiRequest(
    `/api/categories/${encodeURIComponent(catName)}/subcategories/${encodeURIComponent(subName)}`,
    { method: 'DELETE' }
  );
  const data = await res?.json();
  if (data?.ok) {
    allCategories = data.categories;
    renderCatsModal();
    showAdminToast('Subcategorie ștearsă!', 'success');
  } else {
    showAdminToast(data?.error || 'Eroare!', 'error');
  }
}

// ══════════════════════════════════════════════
// TABLE
// ══════════════════════════════════════════════
function populateCatFilter() {
  const sel     = document.getElementById('admin-cat-filter');
  const current = sel.value; // păstrează filtrul selectat (ex. după salvarea unui produs)
  const cats    = [...new Set(allProducts.map(p => p.category))].sort();
  sel.innerHTML = '<option value="">Toate categoriile</option>' +
    cats.map(c => `<option value="${esc(c)}">${esc(c)}</option>`).join('');
  if (cats.includes(current)) sel.value = current;
}

function updatePriceClearBtn() {
  const minVal = document.getElementById('admin-price-min')?.value;
  const maxVal = document.getElementById('admin-price-max')?.value;
  const btn    = document.getElementById('admin-price-clear');
  if (btn) btn.classList.toggle('hidden', !minVal && !maxVal);
}

function applyAdminFilters() {
  const q      = (document.getElementById('admin-search')?.value || '').toLowerCase().trim();
  const cat    = document.getElementById('admin-cat-filter')?.value || '';
  const minRaw = document.getElementById('admin-price-min')?.value;
  const maxRaw = document.getElementById('admin-price-max')?.value;
  const minP   = minRaw !== '' && minRaw != null ? parseFloat(minRaw) : null;
  const maxP   = maxRaw !== '' && maxRaw != null ? parseFloat(maxRaw) : null;

  filtered = allProducts.filter(p => {
    const matchCat   = !cat || p.category === cat;
    const matchQ     = !q ||
      (p.title||'').toLowerCase().includes(q) ||
      (p.category||'').toLowerCase().includes(q) ||
      (p.details||'').toLowerCase().includes(q);
    const price      = p.priceNumeric || 0;
    const matchPrice = (minP === null || price >= minP) && (maxP === null || price <= maxP);
    return matchCat && matchQ && matchPrice;
  });
  document.getElementById('admin-products-count').textContent = filtered.length;
  renderTable();
}

function renderTable() {
  const tbody      = document.getElementById('admin-tbody');
  const totalPages = Math.ceil(filtered.length / ADMIN_PER_PAGE);
  const start      = (adminPage - 1) * ADMIN_PER_PAGE;
  const page       = filtered.slice(start, start + ADMIN_PER_PAGE);

  if (!page.length) {
    tbody.innerHTML = `<tr><td colspan="6" style="text-align:center;padding:40px;color:#8A7B75">Nu există produse.</td></tr>`;
    document.getElementById('admin-pagination').innerHTML = '';
    return;
  }

  tbody.innerHTML = page.map(p => {
    const badgeClass = { NEW: 'new', SALE: 'sale', PROMO: 'promo', 'SOLD OUT': 'sold' }[p.badge] || 'sold';
    const badgeHtml = p.badge
      ? `<span class="badge-pill badge-${badgeClass}">${esc(p.badge)}</span>`
      : '—';
    return `<tr>
      <td><img class="prod-thumb" src="${esc(p.imgUrl)}" alt="" loading="lazy" onerror="this.style.opacity='.3'"></td>
      <td class="prod-title-cell">
        <div class="prod-title-text">${esc(p.title)}</div>
        ${p.details ? `<div class="prod-detail-text">${esc(p.details.substring(0,60))}${p.details.length>60?'…':''}</div>` : ''}
      </td>
      <td><div>${esc(p.category)}</div><div style="font-size:11px;color:#8A7B75">${esc(p.subcategory||'')}</div></td>
      <td style="font-weight:700">${p.priceNumeric} MDL</td>
      <td>${badgeHtml}</td>
      <td>
        <div class="action-btns">
          <button class="btn-admin btn-ghost-admin btn-icon-admin" onclick="moveProduct('${esc(p.id)}','up')" title="Mută sus">↑</button>
          <button class="btn-admin btn-ghost-admin btn-icon-admin" onclick="moveProduct('${esc(p.id)}','down')" title="Mută jos">↓</button>
          <button class="btn-admin btn-ghost-admin btn-icon-admin" onclick="openModal('${esc(p.id)}')" title="Editează">✏️</button>
          <button class="btn-admin btn-ghost-admin btn-icon-admin" onclick="duplicateProduct('${esc(p.id)}')" title="Duplichează (păstrează denumirea, descrierea și traducerile)">📋</button>
          <button class="btn-admin btn-icon-admin" style="color:#C0392B;border:1px solid #f5c6c6" onclick="deleteProduct('${esc(p.id)}')" title="Șterge">🗑️</button>
        </div>
      </td>
    </tr>`;
  }).join('');

  renderAdminPagination(totalPages);
}

// Duplichează un produs existent: deschide modalul "Produs nou" pre-completat cu toate
// datele (titlu, descriere, traduceri RU/EN, categorie, preț, imagini) — admin-ul schimbă
// de obicei doar prețul și poza, restul (inclusiv traducerile) rămân neschimbate.
function duplicateProduct(id) {
  const p = allProducts.find(x => x.id === id);
  if (!p) return;
  openModal(null, p);
}

async function moveProduct(id, direction) {
  const res  = await apiRequest(`/api/products/${id}/move`, {
    method: 'PUT', body: JSON.stringify({ direction }),
  });
  const data = await res?.json();
  if (data?.ok) {
    await loadProducts();
    applyAdminFilters();
    showAdminToast(direction === 'up' ? '↑ Produs mutat sus!' : '↓ Produs mutat jos!', 'success');
  } else {
    showAdminToast(data?.error || 'Eroare la reordonare!', 'error');
  }
}

function renderAdminPagination(totalPages) {
  const el = document.getElementById('admin-pagination');
  if (!el || totalPages <= 1) { el && (el.innerHTML = ''); return; }
  let html = '';
  if (adminPage > 1) html += `<button class="admin-page-btn" data-p="${adminPage-1}">‹</button>`;
  for (let i = 1; i <= totalPages; i++) {
    if (i === 1 || i === totalPages || Math.abs(i-adminPage) <= 2)
      html += `<button class="admin-page-btn${i===adminPage?' active':''}" data-p="${i}">${i}</button>`;
    else if (Math.abs(i-adminPage) === 3)
      html += `<span class="admin-page-btn" style="pointer-events:none">…</span>`;
  }
  if (adminPage < totalPages) html += `<button class="admin-page-btn" data-p="${adminPage+1}">›</button>`;
  el.innerHTML = html;
  el.onclick = e => {
    const btn = e.target.closest('[data-p]');
    if (btn) { adminPage = +btn.dataset.p; renderTable(); }
  };
}

// ══════════════════════════════════════════════
// MODAL ADD / EDIT PRODUCT
// ══════════════════════════════════════════════
function populateCategorySelect(selectedCat) {
  const catSel = document.getElementById('pf-category');
  catSel.innerHTML = '<option value="">-- Selectează categoria --</option>' +
    allCategories.map(c => `<option value="${esc(c.name)}">${esc(c.name)}</option>`).join('') +
    '<option value="__new__">+ Categorie nouă...</option>';
  if (selectedCat) catSel.value = selectedCat;
  toggleNewCategoryInput();
}

function populateSubcategorySelect(catName, selectedSub) {
  const subSel = document.getElementById('pf-subcategory');
  const cat    = allCategories.find(c => c.name === catName);
  const subs   = cat ? cat.subcategories : [];

  subSel.innerHTML =
    '<option value="">-- Fără subcategorie --</option>' +
    subs.map(s => `<option value="${esc(s)}">${esc(s)}</option>`).join('') +
    '<option value="__new__">+ Subcategorie nouă...</option>';
  if (selectedSub) subSel.value = selectedSub;
  toggleNewSubcategoryInput();
}

function toggleNewCategoryInput() {
  const sel = document.getElementById('pf-category');
  const inp = document.getElementById('pf-category-new');
  const isNew = sel.value === '__new__';
  inp.classList.toggle('hidden', !isNew);
  if (isNew) inp.focus(); else inp.value = '';
}

function toggleNewSubcategoryInput() {
  const sel = document.getElementById('pf-subcategory');
  const inp = document.getElementById('pf-subcategory-new');
  const isNew = sel.value === '__new__';
  inp.classList.toggle('hidden', !isNew);
  if (isNew) inp.focus(); else inp.value = '';
}

function setProductImage(field, url) {
  document.getElementById(`pf-${field}`).value = url || '';
  const imgEl = document.getElementById(`${field}-preview`);
  const wrap  = document.getElementById(`${field}-wrap`);
  if (url) {
    imgEl.src = url;
    wrap.style.display = 'flex';
  } else {
    wrap.style.display = 'none';
  }
}

function openModal(id, duplicateFrom) {
  editingId = id || null;
  document.getElementById('product-modal-overlay').classList.remove('hidden');
  document.getElementById('modal-title').textContent =
    id ? 'Editează produsul' : (duplicateFrom ? 'Duplichează produsul' : 'Produs nou');

  const source = id ? allProducts.find(x => x.id === id) : duplicateFrom;

  if (source) {
    populateCategorySelect(source.category || '');
    populateSubcategorySelect(source.category || '', source.subcategory || '');
    document.getElementById('pf-id').value         = id || '';
    document.getElementById('pf-title').value      = source.title || '';
    document.getElementById('pf-title-ru').value   = source.title_ru || '';
    document.getElementById('pf-title-en').value   = source.title_en || '';
    document.getElementById('pf-price').value      = source.priceNumeric || '';
    document.getElementById('pf-badge').value      = source.badge || '';
    document.getElementById('pf-details').value    = source.details || '';
    document.getElementById('pf-details-ru').value = source.details_ru || '';
    document.getElementById('pf-details-en').value = source.details_en || '';
    document.getElementById('pf-isnew').checked    = !!source.isNew;
    setProductImage('img1', source.imgUrl  || '');
    setProductImage('img2', source.imgUrl2 || '');
    const transSection = document.getElementById('translations-section');
    if (transSection) transSection.open = !!(source.title_ru || source.title_en || source.details_ru || source.details_en);
  } else {
    document.getElementById('product-form').reset();
    populateCategorySelect('');
    populateSubcategorySelect('', '');
    setProductImage('img1', '');
    setProductImage('img2', '');
    const transSection = document.getElementById('translations-section');
    if (transSection) transSection.open = false;
  }

  // Când se schimbă categoria → actualizează subcategoriile + câmpul "categorie nouă"
  document.getElementById('pf-category').onchange = function() {
    toggleNewCategoryInput();
    populateSubcategorySelect(this.value === '__new__' ? '' : this.value, '');
  };
  // Când se schimbă subcategoria → arată/ascunde câmpul "subcategorie nouă"
  document.getElementById('pf-subcategory').onchange = toggleNewSubcategoryInput;
}

function closeModal() {
  document.getElementById('product-modal-overlay').classList.add('hidden');
  editingId = null;
}

async function saveProduct() {
  const titleVal   = document.getElementById('pf-title').value.trim();
  const priceVal   = document.getElementById('pf-price').value;
  const catSelVal  = document.getElementById('pf-category').value;
  const catNewVal  = document.getElementById('pf-category-new').value.trim();
  const subSelVal  = document.getElementById('pf-subcategory').value;
  const subNewVal  = document.getElementById('pf-subcategory-new').value.trim();
  const imgVal     = document.getElementById('pf-img1').value.trim();

  const isNewCat = catSelVal === '__new__';
  const isNewSub = subSelVal === '__new__';
  const catVal   = isNewCat ? catNewVal : catSelVal;
  const subVal   = isNewSub ? subNewVal : subSelVal;

  let valid = true;
  [['pf-title',titleVal],['pf-price',priceVal],['pf-category', isNewCat ? catNewVal : catVal]].forEach(([id,val]) => {
    document.getElementById(id).classList.toggle('error', !val);
    if (!val) valid = false;
  });
  if (!imgVal) {
    showAdminToast('Selectați o imagine principală!', 'error');
    valid = false;
  }
  if (!valid) { showAdminToast('Completați câmpurile obligatorii!', 'error'); return; }

  const badge = document.getElementById('pf-badge').value;
  const price = parseFloat(priceVal);

  const saveBtn = document.getElementById('modal-save');
  saveBtn.disabled = true; saveBtn.textContent = 'Se salvează...';

  // Creează categoria/subcategoria nouă (dacă e cazul) înainte de a salva produsul,
  // astfel încât acestea să existe deja și să apară imediat în catalogul public.
  if (isNewCat) {
    const res  = await apiRequest('/api/categories', { method: 'POST', body: JSON.stringify({ name: catNewVal }) });
    const data = await res?.json();
    if (data?.ok) {
      allCategories = data.categories;
    } else if (res?.status !== 409) {
      showAdminToast(data?.error || 'Eroare la crearea categoriei!', 'error');
      saveBtn.disabled = false; saveBtn.textContent = 'Salvează produsul';
      return;
    }
  }
  if (isNewSub && subNewVal) {
    const res  = await apiRequest(`/api/categories/${encodeURIComponent(catVal)}/subcategories`, {
      method: 'POST', body: JSON.stringify({ name: subNewVal }),
    });
    const data = await res?.json();
    if (data?.ok) {
      allCategories = data.categories;
    } else if (res?.status !== 409) {
      showAdminToast(data?.error || 'Eroare la crearea subcategoriei!', 'error');
      saveBtn.disabled = false; saveBtn.textContent = 'Salvează produsul';
      return;
    }
  }

  const productData = {
    title:        titleVal,
    priceNumeric: price,
    price:        price + 'MDL',
    currency:     'MDL',
    category:     catVal,
    subcategory:  subVal || '',
    badge:        badge || null,
    isNew:        badge === 'NEW' || document.getElementById('pf-isnew').checked,
    details:      document.getElementById('pf-details').value.trim(),
    title_ru:     document.getElementById('pf-title-ru').value.trim(),
    title_en:     document.getElementById('pf-title-en').value.trim(),
    details_ru:   document.getElementById('pf-details-ru').value.trim(),
    details_en:   document.getElementById('pf-details-en').value.trim(),
    imgUrl:       imgVal,
    imgUrl2:      document.getElementById('pf-img2').value.trim() || null,
  };

  try {
    let result;
    if (editingId) {
      result = await apiUpdateProduct(editingId, productData);
      if (result?.ok) {
        const idx = allProducts.findIndex(x => x.id === editingId);
        if (idx !== -1) allProducts[idx] = result.product;
        showAdminToast('Produs actualizat!', 'success');
      }
    } else {
      result = await apiAddProduct(productData);
      if (result?.ok) {
        allProducts.unshift(result.product);
        showAdminToast('Produs adăugat!', 'success');
      }
    }
    if (result?.ok) {
      closeModal();
      populateCatFilter();
      applyAdminFilters();
    } else {
      showAdminToast(result?.error || 'Eroare la salvare!', 'error');
    }
  } catch {
    showAdminToast('Eroare de rețea!', 'error');
  }

  saveBtn.disabled = false; saveBtn.textContent = 'Salvează produsul';
}

async function deleteProduct(id) {
  const p = allProducts.find(x => x.id === id);
  if (!p) return;
  showConfirm(`Ștergi "${p.title}"? Această acțiune nu poate fi anulată.`, async () => {
    const result = await apiDeleteProduct(id);
    if (result?.ok) {
      allProducts = allProducts.filter(x => x.id !== id);
      applyAdminFilters();
      showAdminToast('Produs șters!', 'success');
    } else {
      showAdminToast('Eroare la ștergere!', 'error');
    }
  });
}

// ══════════════════════════════════════════════
// ORDERS (COMENZI)
// ══════════════════════════════════════════════
const ORDER_STATUS_CLASS = {
  'Nouă':       'status-nou',
  'Confirmată': 'status-confirmat',
  'Livrată':    'status-livrat',
  'Anulată':    'status-anulat',
};

function updateOrdersBadge() {
  const newCount = allOrders.filter(o => o.status === 'Nouă').length;
  const badge = document.getElementById('orders-new-badge');
  if (badge) {
    badge.textContent = newCount;
    badge.classList.toggle('hidden', newCount === 0);
  }
}

function renderOrdersList() {
  const listEl = document.getElementById('orders-list');
  const countEl = document.getElementById('orders-total-count');
  const filter = document.getElementById('orders-status-filter')?.value || '';
  if (!listEl) return;

  filteredOrders = filter ? allOrders.filter(o => o.status === filter) : allOrders;
  if (countEl) countEl.textContent = filteredOrders.length;

  if (!filteredOrders.length) {
    listEl.innerHTML = `<div class="orders-empty">📋 Nu există comenzi${filter ? ` cu statusul "${esc(filter)}"` : ''}.</div>`;
    return;
  }

  listEl.innerHTML = filteredOrders.map(renderOrderCard).join('');
}

function renderOrderCard(order) {
  const date = new Date(order.createdAt).toLocaleString('ro-RO', {
    day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit',
  });

  const statusClass = ORDER_STATUS_CLASS[order.status] || '';
  const statusOptions = ['Nouă', 'Confirmată', 'Livrată', 'Anulată']
    .map(s => `<option value="${s}"${s === order.status ? ' selected' : ''}>${s}</option>`)
    .join('');

  // img + id sunt salvate per produs la crearea comenzii (vezi routes/orders.js) — le afișăm
  // ca să nu existe ambiguitate când mai multe produse au aceeași denumire.
  const productsHtml = (order.items || []).map(i => `
    <div class="order-product-row">
      ${i.img ? `<img class="order-product-thumb" src="${esc(i.img)}" alt="" loading="lazy" onerror="this.style.visibility='hidden'" onclick="openImageLightbox('${esc(i.img)}')" title="Mărește poza">` : ''}
      <div class="order-product-main">
        <span class="order-product-title"${i.id ? ` onclick="viewProduct('${esc(i.id)}')" style="cursor:pointer" title="Vezi detaliile produsului"` : ''}>${esc(i.title)}</span>
        ${i.id ? `<span class="order-product-id">${esc(i.id)}</span>` : ''}
      </div>
      <span class="order-product-qty">x${i.qty} &nbsp; ${i.price * i.qty} MDL</span>
    </div>`).join('');

  const emailHtml = order.customerEmail
    ? `<div class="order-client-row"><span>Email: </span><a href="mailto:${esc(order.customerEmail)}">${esc(order.customerEmail)}</a></div>`
    : '';
  const noteHtml = order.customerNotes
    ? `<div class="order-client-row"><span>Note: </span>${esc(order.customerNotes)}</div>`
    : '';

  return `
    <div class="order-card" data-order-id="${esc(order.id)}">
      <div class="order-card-header">
        <div class="order-id">${esc(order.id)}</div>
        <div class="order-date">${date}</div>
        <select class="order-status-select ${statusClass}" onchange="updateOrderStatus('${esc(order.id)}', this)">
          ${statusOptions}
        </select>
        <button class="btn-admin btn-icon-admin" style="color:#C0392B;border:1px solid #f5c6c6"
                onclick="deleteOrder('${esc(order.id)}')" title="Șterge comanda">🗑️</button>
      </div>
      <div class="order-card-body">
        <div class="order-client-info">
          <div class="order-info-label">📋 Date client</div>
          <div class="order-client-row"><strong>${esc(order.customerName)}</strong></div>
          <div class="order-client-row"><span>Telefon: </span><a href="tel:${esc(order.customerPhone)}">${esc(order.customerPhone)}</a></div>
          ${emailHtml}
          <div class="order-client-row"><span>Localitate: </span>${esc(order.customerCity)}</div>
          <div class="order-client-row"><span>Adresă: </span>${esc(order.customerAddress)}</div>
          ${noteHtml}
        </div>
        <div class="order-products-info">
          <div class="order-info-label">🛍️ Produse</div>
          ${productsHtml}
        </div>
      </div>
      <div class="order-card-footer">
        <div class="order-total-text">Total: ${esc(String(order.total))}</div>
      </div>
    </div>`;
}

async function updateOrderStatus(id, selectEl) {
  const status = selectEl.value;
  const prevOrder = allOrders.find(o => o.id === id);
  const prevStatus = prevOrder?.status;

  const res  = await apiRequest(`/api/orders/${id}/status`, {
    method: 'PUT', body: JSON.stringify({ status }),
  });
  const data = await res?.json();
  if (data?.ok) {
    if (prevOrder) prevOrder.status = status;
    selectEl.className = `order-status-select ${ORDER_STATUS_CLASS[status] || ''}`;
    updateOrdersBadge();
    showAdminToast(`Status actualizat: ${status}`, 'success');
  } else {
    showAdminToast(data?.error || 'Eroare la actualizarea statusului!', 'error');
    if (prevStatus) selectEl.value = prevStatus;
  }
}

// Click pe un produs dintr-o comandă → vizualizare rapidă, read-only (nu modalul de editare —
// util când mai multe produse au aceeași denumire și vrei doar să confirmi care anume e).
function viewProduct(id) {
  const p = allProducts.find(x => x.id === id);
  if (!p) { showAdminToast('Produsul nu mai există în catalog!', 'error'); return; }

  document.getElementById('product-view-body').innerHTML = `
    ${p.imgUrl ? `<img class="pview-img" src="${esc(p.imgUrl)}" alt="${esc(p.title)}" onclick="openImageLightbox('${esc(p.imgUrl)}')">` : ''}
    <div class="pview-row"><span>Titlu</span><span>${esc(p.title)}</span></div>
    <div class="pview-row"><span>ID</span><span style="font-family:monospace;font-weight:400">${esc(p.id)}</span></div>
    <div class="pview-row"><span>Categorie</span><span>${esc(p.category)}${p.subcategory ? ' › ' + esc(p.subcategory) : ''}</span></div>
    <div class="pview-row"><span>Preț</span><span>${p.priceNumeric} MDL</span></div>
    ${p.badge ? `<div class="pview-row"><span>Badge</span><span>${esc(p.badge)}</span></div>` : ''}
    ${p.details ? `<div class="pview-details">${esc(p.details)}</div>` : ''}
  `;
  document.getElementById('product-view-overlay').classList.remove('hidden');
}

function openImageLightbox(url) {
  document.getElementById('image-lightbox-img').src = url;
  document.getElementById('image-lightbox-overlay').classList.remove('hidden');
}

async function deleteOrder(id) {
  showConfirm('Ștergi comanda? Această acțiune nu poate fi anulată.', async () => {
    const res  = await apiRequest(`/api/orders/${id}`, { method: 'DELETE' });
    const data = await res?.json();
    if (data?.ok) {
      allOrders = allOrders.filter(o => o.id !== id);
      renderOrdersList();
      updateOrdersBadge();
      showAdminToast('Comanda a fost ștearsă!', 'success');
    } else {
      showAdminToast(data?.error || 'Eroare la ștergere!', 'error');
    }
  });
}

// ══════════════════════════════════════════════
// CHANGE PASSWORD
// ══════════════════════════════════════════════
async function handleChangePassword() {
  const oldPass = document.getElementById('old-pass').value;
  const newPass = document.getElementById('new-pass').value;
  const conf    = document.getElementById('confirm-pass').value;
  const errEl   = document.getElementById('pass-error');
  errEl.classList.add('hidden');

  if (newPass.length < 6) {
    errEl.textContent = 'Parola nouă trebuie să aibă minim 6 caractere.';
    errEl.classList.remove('hidden'); return;
  }
  if (newPass !== conf) {
    errEl.textContent = 'Parolele nu coincid.';
    errEl.classList.remove('hidden'); return;
  }

  try {
    const checkRes = await fetch('/api/auth/login', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password: oldPass }),
    });
    if (!checkRes.ok) { errEl.textContent = 'Parola curentă este incorectă.'; errEl.classList.remove('hidden'); return; }

    const res = await apiRequest('/api/auth/change-password', {
      method: 'POST', body: JSON.stringify({ newPassword: newPass }),
    });
    const data = await res.json();
    if (data.ok) {
      document.getElementById('pass-modal-overlay').classList.add('hidden');
      showAdminToast('Parola a fost schimbată! Reconectează-te.', 'success');
      setTimeout(logout, 2000);
    } else {
      errEl.textContent = data.error || 'Eroare'; errEl.classList.remove('hidden');
    }
  } catch {
    errEl.textContent = 'Eroare de rețea.'; errEl.classList.remove('hidden');
  }
}

// ══════════════════════════════════════════════
// UI HELPERS
// ══════════════════════════════════════════════
function showConfirm(msg, cb) {
  document.getElementById('confirm-message').textContent = msg;
  document.getElementById('confirm-overlay').classList.remove('hidden');
  confirmCallback = cb;
}

function showAdminToast(msg, type = '') {
  const t = document.getElementById('admin-toast');
  t.textContent = msg;
  t.className   = 'admin-toast show' + (type ? ' ' + type : '');
  clearTimeout(t._timer);
  t._timer = setTimeout(() => t.classList.remove('show'), 3000);
}

function esc(str) {
  if (str == null) return '';
  return String(str)
    .replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')
    .replace(/"/g,'&quot;').replace(/'/g,'&#39;');
}

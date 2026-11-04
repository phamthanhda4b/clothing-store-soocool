import { api, notify, fmt, fmtDate, openModal, closeModal } from '../utils.js';

function paymentLabel(method) {
    const map = {
        'MOMO':     { text: '💸 MoMo',     color: '#ae2070', bg: '#fdf0f7' },
        'ZALOPAY':  { text: '💳 ZaloPay',   color: '#0068ff', bg: '#eef4ff' },
        'TIEN_MAT': { text: '💵 Tiền mặt',  color: '#27ae60', bg: '#eafaf1' },
        'COD':      { text: '📦 COD',        color: '#e67e22', bg: '#fef9ee' },
    };
    const info = map[method] || { text: method || 'N/A', color: '#888', bg: '#f5f5f5' };
    return `<span style="background:${info.bg}; color:${info.color}; padding:3px 10px; border-radius:20px; font-size:0.78rem; font-weight:700; border:1px solid ${info.color}30;">${info.text}</span>`;
}

let invItems = [];
let allPosProducts = [];
let allCategories = [];
let currentPosCategory = 'TAT_CA';
let currentCustomerPoints = 0;

export async function init() {
    await Promise.all([
        loadInitialData(),
        loadPosProducts(),
        loadPosCategories()
    ]);
}

let allCustomers = [];

async function loadInitialData() {
    try {
        allCustomers = await api('/customers');
        const sel = document.getElementById('invCustomer');
        if (sel) {
            sel.innerHTML = '<option value="">-- Khách lẻ / Mới --</option>';
            allCustomers.forEach(c => sel.innerHTML += `<option value="${c.id}">${c.fullName}${c.phone ? ' - ' + c.phone : ''}</option>`);
        }
        
        const emps = await api('/employees');
        const selEmp = document.getElementById('invEmployee');
        if (selEmp) {
            selEmp.innerHTML = '<option value="">-- Staff --</option>';
            emps.forEach(e => selEmp.innerHTML += `<option value="${e.id}">${e.fullName}</option>`);
        }
    } catch (e) { }
}

async function loadPosCategories() {
    try {
        allCategories = await api('/categories');
        const nav = document.getElementById('posCategories');
        if (nav) {
            // Count total products for "All"
            const total = allPosProducts.length;
            nav.innerHTML = `
                <li class="pos-category-item active" onclick="filterPosCategory('TAT_CA', this)">
                    <span>All Products</span>
                    <span class="count">(${total})</span>
                </li>
            `;
            allCategories.forEach(c => {
                const count = allPosProducts.filter(p => p.category?.id == c.id).length;
                nav.innerHTML += `
                    <li class="pos-category-item" onclick="filterPosCategory(${c.id}, this)">
                        <span>${c.name}</span>
                        <span class="count">(${count})</span>
                    </li>
                `;
            });
        }
    } catch (e) {}
}

async function loadPosProducts() {
    try {
        allPosProducts = await api('/products');
        // Sắp xếp mặc định: tồn kho ít đưa lên đầu (bán chạy)
        allPosProducts.sort((a, b) => a.stock - b.stock);
        renderPosProductGrid(allPosProducts);
        loadPosCategories(); // Re-render categories to update counts
    } catch (e) {
        notify('Error loading products', 'error');
    }
}

export function renderPosProductGrid(products) {
    const grid = document.getElementById('posProductGrid');
    if (!grid) return;
    
    if (!products.length) {
        grid.innerHTML = '<div class="empty-state"><p>Không có sản phẩm</p></div>';
        return;
    }

    const sortedGlobal = [...allPosProducts].sort((a,b) => a.stock - b.stock);
    const top4Ids = sortedGlobal.slice(0, 4).map(x => x.id);

    grid.innerHTML = products.map(p => {
        const isHot = top4Ids.includes(p.id);
        return `
        <div class="pos-card" onclick="addToCart(${p.id})" style="position:relative;">
            ${isHot ? '<div style="position:absolute; top:5px; left:5px; background:linear-gradient(45deg, #ff6b6b, #c0392b); color:white; padding:3px 8px; border-radius:15px; font-weight:bold; font-size:0.7rem; z-index:10; box-shadow:0 2px 5px rgba(0,0,0,0.2);">🔥 BÁN CHẠY</div>' : ''}
            <div class="pos-card-img">
                ${p.stock < 5 && !isHot ? '<div class="pos-badge-sale">Sắp hết</div>' : ''}
                ${p.imageUrl ? `<img src="${p.imageUrl}" alt="${p.name}" onerror="this.parentElement.innerHTML='<div class=\'placeholder\'>👔</div>'"/>` : '<div class="placeholder">👔</div>'}
            </div>
            <div class="pos-card-body">
                <div class="pos-card-title">${p.name}</div>
                <div class="pos-card-price">${fmt(p.price)}</div>
            </div>
        </div>
    `}).join('');
}

export function filterPosCategory(catId, el) {
    currentPosCategory = catId;
    document.querySelectorAll('.pos-category-item').forEach(li => li.classList.remove('active'));
    el.classList.add('active');
    applyFilters();
}

export function filterPosProducts(val) {
    applyFilters();
}

function applyFilters() {
    const search = document.getElementById('posSearch').value.toLowerCase();
    const minP = document.getElementById('posMinPrice') ? parseFloat(document.getElementById('posMinPrice').value) : NaN;
    const maxP = document.getElementById('posMaxPrice') ? parseFloat(document.getElementById('posMaxPrice').value) : NaN;

    const filtered = allPosProducts.filter(p => {
        const matchSearch = p.name.toLowerCase().includes(search) || (p.productCode && p.productCode.toLowerCase().includes(search));
        const matchCat = currentPosCategory === 'TAT_CA' || p.category?.id == currentPosCategory;
        let matchPrice = true;
        if (!isNaN(minP)) matchPrice = matchPrice && p.price >= minP;
        if (!isNaN(maxP)) matchPrice = matchPrice && p.price <= maxP;
        
        return matchSearch && matchCat && matchPrice;
    });
    renderPosProductGrid(filtered);
}

export function addToCart(pId) {
    const p = allPosProducts.find(x => x.id === pId);
    if (!p) return;

    if (p.variants && p.variants.length > 0) {
        showVariantSelector(p);
    } else {
        addItemToCartList(p, null);
    }
}

function showVariantSelector(p) {
    const content = document.getElementById('variantModalContent');
    if (!content) return;

    content.innerHTML = p.variants.map(v => `
        <div class="variant-item" onclick="selectVariant(${p.id}, ${v.id}, this)">
            <div style="font-weight:600">${v.size} / ${v.color}</div>
            <div style="font-size:0.75rem; color:var(--text-dim)">Stock: ${v.stock}</div>
        </div>
    `).join('');

    const btn = document.getElementById('btnConfirmVariant');
    btn.onclick = () => {
        const active = content.querySelector('.variant-item.active');
        if (!active) { notify('Select a variant', 'error'); return; }
        closeModal('variantSelectModal');
    };
    
    openModal('variantSelectModal');
}

window.selectVariant = (pId, vId, el) => {
    document.querySelectorAll('.variant-item').forEach(i => i.classList.remove('active'));
    el.classList.add('active');
    
    document.getElementById('btnConfirmVariant').onclick = () => {
        const p = allPosProducts.find(x => x.id === pId);
        const v = p.variants.find(x => x.id === vId);
        addItemToCartList(p, v);
        closeModal('variantSelectModal');
    };
};

function addItemToCartList(p, variant) {
    const exist = invItems.find(it => it.id === p.id && ((!variant && !it.variant) || (variant && it.variant && it.variant.id === variant.id)));
    
    if (exist) {
        const max = variant ? variant.stock : p.stock;
        if (exist.qty < max) {
            exist.qty++;
        } else {
            notify('Stock limit reached', 'orange');
        }
    } else {
        invItems.push({ ...p, variant, qty: 1 });
    }
    
    renderInvItems();
}

export function renderInvItems() {
    const el = document.getElementById('invItems');
    if (!el) return;
    
    if (!invItems.length) { 
        el.innerHTML = '<div class="empty-cart"><div class="icon">🛍️</div><p>Cart is empty</p></div>'; 
        calculateInvTotal();
        return; 
    }

    el.innerHTML = invItems.map((item, i) => `
        <div class="pos-cart-item">
            <div class="pos-cart-item-info">
                <div class="pos-item-name">${item.name}</div>
                ${item.variant ? `<div class="pos-item-variant">${item.variant.size} / ${item.variant.color}</div>` : ''}
                <div class="pos-item-price">${fmt(item.price)}</div>
            </div>
            <div class="pos-qty-ctrl">
                <button class="pos-qty-btn" onclick="updateInvQty(${i}, ${item.qty - 1})">−</button>
                <span style="font-weight:600; min-width:20px; text-align:center">${item.qty}</span>
                <button class="pos-qty-btn" onclick="updateInvQty(${i}, ${item.qty + 1})">+</button>
            </div>
            <div style="min-width:70px; text-align:right; font-weight:700">${fmt(item.price * item.qty)}</div>
            <button class="btn btn-sm" style="color:var(--red); padding:4px" onclick="removeInvItem(${i})">✕</button>
        </div>
    `).join('');

    calculateInvTotal();
}

export function updateInvQty(idx, val) {
    const item = invItems[idx];
    const max = item.variant ? item.variant.stock : item.stock;
    const qty = Math.max(1, Math.min(val, max));
    
    if (val > max) notify('Stock limit reached', 'orange');
    
    invItems[idx].qty = qty;
    renderInvItems();
}

export function removeInvItem(idx) {
    invItems.splice(idx, 1);
    renderInvItems();
}

export function clearCart() {
    if (invItems.length && confirm('Clear cart?')) {
        invItems = [];
        renderInvItems();
    }
}

export function calculateInvTotal() {
    const subtotal = invItems.reduce((s, i) => s + i.price * i.qty, 0);
    const grandTotal = subtotal;

    const subEl = document.getElementById('posSubtotal');
    if (subEl) subEl.textContent = fmt(subtotal);
    
    const grandEl = document.getElementById('invGrandTotal');
    if (grandEl) grandEl.textContent = fmt(grandTotal);

    // Safety check for points elements (if any)
    const pointsCheck = document.getElementById('usePointsCheckbox');
    const pointsInput = document.getElementById('pointsToUse');
    if (pointsCheck && pointsInput) {
        // Logic for points calculation if needed
    }
}

export function autoFillCustomer() {
    const cid = document.getElementById('invCustomer').value;
    if (cid && allCustomers.length) {
        const c = allCustomers.find(x => x.id == cid);
        if (c) {
            document.getElementById('invCustomerName').value = c.fullName || '';
            document.getElementById('invCustomerPhone').value = c.phone || '';
        }
    } else {
        document.getElementById('invCustomerName').value = '';
        document.getElementById('invCustomerPhone').value = '';
    }
}

export function openCheckoutModal() {
    if (!invItems.length) { notify('Giỏ hàng trống!', 'error'); return; }
    const grandTotal = invItems.reduce((s, i) => s + i.price * i.qty, 0);
    const checkoutTotalEl = document.getElementById('checkoutModalTotal');
    if (checkoutTotalEl) checkoutTotalEl.textContent = fmt(grandTotal);
    openModal('checkoutModal');
}

export async function createInvoice() {
    if (!invItems.length) { notify('Giỏ hàng trống!', 'error'); return; }
    
    const cName = document.getElementById('invCustomerName').value.trim();
    const cPhone = document.getElementById('invCustomerPhone').value.trim();
    if (!cName || !cPhone) {
        notify('Vui lòng nhập Họ tên và Số điện thoại khách hàng!', 'error');
        return;
    }

    const empId = document.getElementById('invEmployee').value;
    
    const body = {
        customerId: document.getElementById('invCustomer').value || null,
        customerName: cName,
        customerPhone: cPhone,
        shippingAddress: '',
        employeeId: empId,
        paymentMethod: 'TIEN_MAT',
        items: invItems.map(i => ({ 
            productId: i.id, 
            variantId: i.variant ? i.variant.id : null, 
            quantity: i.qty 
        })),
        usedPoints: 0
    };

    try {
        const inv = await api('/invoices', 'POST', body);
        notify('Tạo hóa đơn thành công!', 'success');
        showReceipt(inv);
        invItems = [];
        document.getElementById('invCustomer').value = '';
        autoFillCustomer();
        renderInvItems();
        loadPosProducts();
        closeModal('checkoutModal');
    } catch (e) { notify(e.message, 'error'); }
}

export function showReceipt(inv) {
    const el = document.getElementById('receiptContent');
    if (!el) return;
    const row = (l, v) => `<div style="display:flex;justify-content:space-between;margin-bottom:6px;font-size:.85rem"><span style="color:#666">${l}:</span><span style="font-weight:600">${v}</span></div>`;

    el.innerHTML = `
        <div style="text-align:center;border-bottom:2px dashed #eee;padding-bottom:15px;margin-bottom:15px;color:#000">
            <h2 style="font-family:'Montserrat',serif;margin:0;color:#000000">VintFashion</h2>
            <div style="font-size:.7rem;color:#888">103 Đường bao biển Hạ Long, Quảng Ninh</div>
        </div>
        <div style="text-align:center;margin-bottom:15px;color:#000">
            <h3 style="margin:0;font-size:1.1rem;text-transform:uppercase">Receipt</h3>
            <div style="font-size:.75rem;color:#666">Code: ${inv.invoiceCode}</div>
            <div style="font-size:.75rem;color:#666">Date: ${fmtDate(inv.createdAt)}</div>
        </div>
        <div style="margin-bottom:15px;padding:10px;background:#fcfcfc;border-radius:6px;color:#000">
            ${row('Customer', inv.customer?.fullName || 'Guest')}
            ${row('Employee', inv.employee?.fullName || 'System')}
        </div>
        ${(inv.customerName || inv.shippingAddress) ? `
        <div style="margin-bottom:15px;padding:10px;background:#f9f9f9;border-radius:6px;color:#000;border:1px solid #eee">
            <div style="font-weight:bold;margin-bottom:6px;font-size:0.85rem;color:#333">Delivery Info:</div>
            ${row('Name', inv.customerName || 'N/A')}
            ${row('Phone', inv.customerPhone || 'N/A')}
            ${row('Address', inv.shippingAddress || 'N/A')}
        </div>
        ` : ''}
        <table style="width:100%;font-size:.8rem;border-collapse:collapse;margin-bottom:15px;color:#000">
            <thead>
                <tr style="border-bottom:1px solid #eee;text-align:left">
                    <th style="padding:8px 0">Product</th>
                    <th style="text-align:center;width:60px">Qty</th>
                    <th style="text-align:right;width:90px">Total</th>
                </tr>
            </thead>
            <tbody>
                ${(inv.items || []).map(i => `
                    <tr style="border-bottom:1px solid #f9f9f9">
                        <td style="padding:8px 0;display:flex;align-items:center;gap:10px">
                            <div style="width:50px;height:50px;border-radius:10px;border:1px solid #eee;overflow:hidden;flex-shrink:0;background:#fafafa;box-shadow:0 2px 8px rgba(0,0,0,0.04);">
                                ${i.productImage ? `<img src="${i.productImage}" style="width:100%;height:100%;object-fit:cover;border-radius:10px"/>` : '<div style="width:100%;height:100%;display:flex;align-items:center;justify-content:center;font-size:1.1rem">👔</div>'}
                            </div>
                            <div>
                                <b style="font-size:0.85rem;color:#111">${i.productName}</b>
                                ${i.variantName ? `<br/><span style="font-size:0.75rem;color:#666">${i.variantName}</span>` : ''}
                                <br/><small style="color:#888">${fmt(i.unitPrice)}</small>
                            </div>
                        </td>
                        <td style="text-align:center;vertical-align:middle">${i.quantity}</td>
                        <td style="text-align:right;font-weight:600;vertical-align:middle;color:#000">${fmt(i.subtotal)}</td>
                    </tr>
                `).join('')}
            </tbody>
        </table>
        <div style="border-top:2px solid #eee;padding-top:10px;color:#000">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
                <span style="font-size:0.82rem;color:#666;">Phương thức thanh toán:</span>
                ${paymentLabel(inv.paymentMethod)}
            </div>
            <div style="display:flex;justify-content:space-between;margin-top:10px;font-size:1.2rem;font-weight:700">
                <span>TOTAL:</span>
                <span style="color:#000000">${fmt(inv.finalAmount)}</span>
            </div>
        </div>
        <div style="text-align:center;margin-top:20px;font-size:.75rem;font-style:italic;color:#888">Thank you!</div>
    `;
    openModal('receiptModal');
}

let allInvoices = [];
let filteredInvoices = [];
let currentPage = 1;
const perPage = 10;

export async function loadInvoiceSearchPage() {
    try {
        const invs = await api('/invoices?t=' + Date.now());
        allInvoices = invs.sort((a, b) => b.id - a.id);
        filteredInvoices = [...allInvoices];
        currentPage = 1;
        renderInvoicePage();
    } catch (e) { notify('Error loading invoices', 'error'); }
}

export function renderInvoicePage() {
    const start = (currentPage - 1) * perPage;
    const paginated = filteredInvoices.slice(start, start + perPage);
    renderInvoiceList(paginated);
    renderPagination();
}

export function renderPagination() {
    const el = document.getElementById('invoicePagination');
    if (!el) return;
    const totalPages = Math.max(1, Math.ceil(filteredInvoices.length / perPage));
    el.innerHTML = `
        <button class="page-btn" onclick="changePage(${currentPage - 1})" ${currentPage === 1 ? 'disabled' : ''} title="Trang trước">
            <i class="bi bi-chevron-left"></i>
        </button>
        <span class="page-info">${currentPage} / ${totalPages}</span>
        <button class="page-btn" onclick="changePage(${currentPage + 1})" ${currentPage >= totalPages ? 'disabled' : ''} title="Trang sau">
            <i class="bi bi-chevron-right"></i>
        </button>
        <div class="page-jump" style="display:inline-flex; align-items:center; gap:6px; margin-left:16px;">
            <span style="margin:0; font-size:0.85rem; color:var(--text-muted); font-weight:600;">Nhảy tới:</span>
            <input type="number" min="1" max="${totalPages}" value="${currentPage}" 
                   class="page-input"
                   onkeydown="if(event.key==='Enter'){ const val=parseInt(this.value); if(val>=1 && val<=${totalPages}){ changePage(val); } else { this.value=${currentPage}; } }"
                   onblur="const val=parseInt(this.value); if(val>=1 && val<=${totalPages}){ changePage(val); } else { this.value=${currentPage}; }" />
        </div>
    `;
}

window.changePage = (p) => { 
    const totalPages = Math.max(1, Math.ceil(filteredInvoices.length / perPage));
    if (p >= 1 && p <= totalPages) {
        currentPage = p; 
        renderInvoicePage(); 
    }
};

export function renderInvoiceList(list) {
    const tb = document.getElementById('invoiceListTable');
    if (!tb) return;
    
    const statuses = ['Đang chờ duyệt', 'Chờ lấy hàng', 'Đang giao hàng', 'Đã giao', 'Đã hủy'];
    
    tb.innerHTML = (list || []).map(inv => {
        const currentStatus = inv.orderStatus || 'Đang chờ duyệt';
        const statusOptions = statuses.map(s => 
            `<option value="${s}" ${s === currentStatus ? 'selected' : ''}>${s}</option>`
        ).join('');
        
        const isDisabled = ['Đang giao hàng', 'Đã giao', 'Đã hủy'].includes(currentStatus);
        
        return `
        <tr>
            <td class="num-font" style="color:var(--gold);font-weight:600">#${inv.invoiceCode}</td>
            <td>${fmtDate(inv.createdAt)}</td>
            <td>${inv.customerName || (inv.customer?.fullName || 'Guest')}</td>
            <td class="num-font">${fmt(inv.finalAmount)}</td>
            <td>${paymentLabel(inv.paymentMethod)}</td>
            <td>
                <select style="padding:4px; font-size:0.8rem; width:130px; border:1px solid var(--border); border-radius:4px;" onchange="updateOrderStatus(${inv.id}, this.value)" ${isDisabled ? 'disabled' : ''}>
                    ${statusOptions}
                </select>
            </td>
            <td>
                <button class="btn btn-outline btn-sm" onclick="viewInvoiceDetails(${inv.id})">Chi tiết</button>
            </td>
        </tr>
    `}).join('');
}

export async function viewInvoiceDetails(id) {
    try {
        const inv = await api('/invoices/' + id + '?t=' + Date.now());
        showReceipt(inv);
    } catch (e) { notify('Error loading details', 'error'); }
}

window.searchInvoices = (val) => {
    const search = val.toLowerCase();
    filteredInvoices = allInvoices.filter(inv => 
        (inv.invoiceCode && inv.invoiceCode.toLowerCase().includes(search)) || 
        (inv.customerName && inv.customerName.toLowerCase().includes(search)) ||
        (inv.customer?.fullName && inv.customer.fullName.toLowerCase().includes(search))
    );
    currentPage = 1;
    renderInvoicePage();
};

window.viewInvoiceDetails = viewInvoiceDetails;

window.updateOrderStatus = async (id, status) => {
    try {
        await api('/invoices/' + id + '/status', 'PUT', { orderStatus: status });
        notify('Cập nhật trạng thái thành công!', 'success');
    } catch (e) {
        notify('Lỗi cập nhật: ' + e.message, 'error');
    }
};

// Global exposure
window.filterPosCategory = filterPosCategory;
window.filterPosProducts = filterPosProducts;
window.addToCart = addToCart;
window.updateInvQty = updateInvQty;
window.removeInvItem = removeInvItem;
window.clearCart = clearCart;
window.createInvoice = createInvoice;
window.autoFillCustomer = autoFillCustomer;
window.openCheckoutModal = openCheckoutModal;

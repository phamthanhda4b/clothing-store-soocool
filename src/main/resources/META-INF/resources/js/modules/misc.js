import { api, notify, openModal, closeModal } from '../utils.js';

// SUPPLIERS
export async function loadSuppliers() {
    try {
        const list = await api('/suppliers');
        const tb = document.getElementById('supplierTable');
        if (!tb) return;
        tb.innerHTML = list.map(s => `
            <tr>
                <td><b>${s.name}</b></td>
                <td>${s.phone || '—'}</td>
                <td>${s.email || '—'}</td>
                <td>${s.address || '—'}</td>
                <td><button class="btn btn-outline btn-sm" onclick="editSupplier(${s.id})">✏️</button></td>
            </tr>
        `).join('');
    } catch (e) { }
}

let allPromotions = [];
let currentPromoPage = 1;
const promotionsPerPage = 20;

export async function loadPromotions() {
    try {
        const list = await api('/promotions');
        allPromotions = list;
        currentPromoPage = 1;
        renderPromoPage();
    } catch (e) { }
}

export function renderPromoPage() {
    const start = (currentPromoPage - 1) * promotionsPerPage;
    const paginated = allPromotions.slice(start, start + promotionsPerPage);
    renderPromoTable(paginated);
    renderPromoPagination();
}

export function renderPromoPagination() {
    const el = document.getElementById('promoPagination');
    if (!el) return;
    const totalPages = Math.max(1, Math.ceil(allPromotions.length / promotionsPerPage));
    el.innerHTML = `
        <button class="page-btn" onclick="changePromoPage(${currentPromoPage - 1})" ${currentPromoPage === 1 ? 'disabled' : ''} title="Trang trước">
            <i class="bi bi-chevron-left"></i>
        </button>
        <span class="page-info">${currentPromoPage} / ${totalPages}</span>
        <button class="page-btn" onclick="changePromoPage(${currentPromoPage + 1})" ${currentPromoPage >= totalPages ? 'disabled' : ''} title="Trang sau">
            <i class="bi bi-chevron-right"></i>
        </button>
        <div class="page-jump" style="display:inline-flex; align-items:center; gap:6px; margin-left:16px;">
            <span style="margin:0; font-size:0.85rem; color:var(--text-muted); font-weight:600;">Nhảy tới:</span>
            <input type="number" min="1" max="${totalPages}" value="${currentPromoPage}" 
                   class="page-input"
                   onkeydown="if(event.key==='Enter'){ const val=parseInt(this.value); if(val>=1 && val<=${totalPages}){ changePromoPage(val); } else { this.value=${currentPromoPage}; } }"
                   onblur="const val=parseInt(this.value); if(val>=1 && val<=${totalPages}){ changePromoPage(val); } else { this.value=${currentPromoPage}; }" />
        </div>
    `;
}

window.changePromoPage = (p) => {
    const totalPages = Math.max(1, Math.ceil(allPromotions.length / promotionsPerPage));
    if (p >= 1 && p <= totalPages) {
        currentPromoPage = p;
        renderPromoPage();
    }
};

function renderPromoTable(list) {
    const tb = document.getElementById('promoTable');
    if (!tb) return;
    tb.innerHTML = list.map(p => `
        <tr>
            <td><b>${p.name}</b></td>
            <td><span class="status-badge status-GOLD">-${p.discountPercent}%</span></td>
            <td>${p.productName || 'Tất cả'}</td>
            <td><span class="status-badge ${p.active ? 'status-ACTIVE' : 'status-INACTIVE'}">${p.active ? 'Đang chạy' : 'Kết thúc'}</span></td>
            <td><button class="btn btn-danger btn-sm" onclick="deletePromo(${p.id})">🗑️</button></td>
        </tr>
    `).join('');
}

// LEADERBOARD
export async function loadLeaderboard() {
    try {
        const data = await api('/employees/leaderboard');
        const tb = document.getElementById('leaderboardTable');
        if (!tb) return;
        tb.innerHTML = data.map((row, idx) => `
            <tr>
                <td><span class="badge" style="background:var(--surface2); color:var(--text); font-weight:600">${idx + 1}</span></td>
                <td><b>${row.fullName}</b></td>
                <td style="color:var(--gold);font-weight:600">${(row.totalSales || 0).toLocaleString('vi-VN')}₫</td>
                <td>${idx === 0 ? '<span style="color:var(--gold);font-weight:700">🏆 500.000đ</span>' : idx === 1 ? '<span style="color:#a67855;font-weight:600">🥈 200.000đ</span>' : idx === 2 ? '<span style="color:#6f8aa3;font-weight:600">🥉 100.000đ</span>' : '<span style="color:var(--text-muted)">—</span>'}</td>
            </tr>
        `).join('');
    } catch (e) { }
}

window.editSupplier = async (id) => {
    try {
        const s = await api('/suppliers/' + id);
        document.getElementById('supplierId').value = s.id;
        document.getElementById('sName').value = s.name;
        document.getElementById('sPhone').value = s.phone || '';
        document.getElementById('sEmail').value = s.email || '';
        document.getElementById('sAddress').value = s.address || '';
        openModal('supplierModal');
    } catch (e) { }
};

window.saveSupplier = async () => {
    const id = document.getElementById('supplierId').value;
    const data = {
        name: document.getElementById('sName').value,
        phone: document.getElementById('sPhone').value,
        email: document.getElementById('sEmail').value,
        address: document.getElementById('sAddress').value
    };
    try {
        await api('/suppliers' + (id ? '/' + id : ''), id ? 'PUT' : 'POST', data);
        notify('Đã lưu nhà cung cấp');
        closeModal('supplierModal');
        loadSuppliers();
    } catch (e) { }
};

window.savePromo = async () => {
    const data = {
        name: document.getElementById('promoName').value,
        discountPercent: document.getElementById('promoDiscount').value,
        productId: document.getElementById('promoProduct').value,
        startDate: document.getElementById('promoStart').value,
        endDate: document.getElementById('promoEnd').value,
        active: true
    };
    try {
        await api('/promotions', 'POST', data);
        notify('Đã thêm khuyến mãi');
        closeModal('promoModal');
        loadPromotions();
    } catch (e) { }
};

window.deletePromo = async (id) => {
    if (confirm('Xác nhận xóa?')) {
        await api('/promotions/' + id, 'DELETE');
        loadPromotions();
    }
};

window.openSupplierModal = () => {
    document.getElementById('supplierId').value = '';
    document.getElementById('sName').value = '';
    document.getElementById('sPhone').value = '';
    document.getElementById('sEmail').value = '';
    document.getElementById('sAddress').value = '';
    openModal('supplierModal');
};

window.openPromoModal = async () => {
    document.getElementById('promoId').value = '';
    document.getElementById('promoName').value = '';
    document.getElementById('promoDiscount').value = '';
    document.getElementById('promoStart').value = '';
    document.getElementById('promoEnd').value = '';
    
    // Load products list for dropdown selection
    try {
        const products = await api('/products');
        const sel = document.getElementById('promoProduct');
        if (sel) {
            sel.innerHTML = '<option value="">-- Tất cả sản phẩm --</option>';
            products.forEach(p => {
                sel.innerHTML += `<option value="${p.id}">${p.name} - ${(p.price || 0).toLocaleString()}₫</option>`;
            });
        }
    } catch (e) {
        console.error('Error fetching products for promotion:', e);
    }
    
    openModal('promoModal');
};

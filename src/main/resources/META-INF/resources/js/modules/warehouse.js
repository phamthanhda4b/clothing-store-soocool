import { api, notify, fmt, fmtDate, openModal, closeModal } from '../utils.js';

let currentReturnInv = null;

// WAREHOUSE MODULE
let allWhLogs = [];
let allWhProducts = [];
let allWhCategories = [];
let currentWhLogPage = 1;
const whLogPerPage = 10;

export async function initWarehouse() {
    await loadWarehouse();
}

export async function loadWarehouse() {
    try {
        const [logs, prods, cats] = await Promise.all([
            api('/warehouse/logs'),
            api('/products'),
            api('/categories')
        ]);
        allWhLogs = (logs || []).sort((a, b) => b.id - a.id);
        currentWhLogPage = 1;
        renderWhLogPage();

        allWhProducts = Array.isArray(prods) ? prods : [];
        allWhCategories = Array.isArray(cats) ? cats : [];

        // 1. Render dropdown danh mục
        const catSel = document.getElementById('whCategory');
        if (catSel) {
            catSel.innerHTML = '<option value="">-- Tất cả danh mục --</option>' + 
                               allWhCategories.map(c => `<option value="${c.id}">${c.name}</option>`).join('');
        }

        // 2. Lọc & render danh sách sản phẩm
        filterWhProducts();

        // 3. Render bảng cảnh báo sắp hết hàng
        renderLowStockProducts(allWhProducts);
    } catch (e) {
        console.error('Lỗi tải dữ liệu kho:', e);
    }
}

export function filterWhProducts() {
    const catSel = document.getElementById('whCategory');
    const searchInp = document.getElementById('whSearch');
    const prodSel = document.getElementById('whProduct');
    const countSpan = document.getElementById('whProductCount');
    if (!prodSel) return;

    const selectedCatId = catSel ? catSel.value : '';
    const keyword = searchInp ? searchInp.value.trim().toLowerCase() : '';

    // Chuẩn hóa tiếng Việt không dấu để tìm kiếm thông minh
    const normalizeStr = (str) => {
        if (!str) return '';
        return str.toLowerCase()
            .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
            .replace(/đ/g, 'd').replace(/Đ/g, 'd');
    };
    const cleanKeyword = normalizeStr(keyword);

    const filtered = allWhProducts.filter(p => {
        // Lọc theo danh mục
        if (selectedCatId) {
            const pCatId = p.category ? (p.category.id || p.category) : null;
            if (String(pCatId) !== String(selectedCatId)) {
                return false;
            }
        }
        // Lọc theo từ khóa tìm kiếm (tên hoặc ID)
        if (cleanKeyword) {
            const nameClean = normalizeStr(p.name);
            const idMatch = String(p.id).includes(cleanKeyword);
            const nameMatch = nameClean.includes(cleanKeyword);
            if (!nameMatch && !idMatch) return false;
        }
        return true;
    });

    if (countSpan) {
        countSpan.textContent = `(${filtered.length} sản phẩm)`;
    }

    if (filtered.length === 0) {
        prodSel.innerHTML = '<option value="">-- Không tìm thấy sản phẩm phù hợp --</option>';
        updateWhVariants('');
        return;
    }

    prodSel.innerHTML = '<option value="">-- Chọn sản phẩm (' + filtered.length + ') --</option>' + 
        filtered.map(p => {
            const catName = p.category ? (p.category.name || '') : '';
            const catLabel = catName ? ` [${catName}]` : '';
            return `<option value="${p.id}">${p.name}${catLabel} (tồn: ${p.stock})</option>`;
        }).join('');

    // Nếu chỉ có 1 sản phẩm khớp khi tìm kiếm thì tự chọn luôn
    if (filtered.length === 1 && cleanKeyword) {
        prodSel.value = filtered[0].id;
        updateWhVariants(filtered[0].id);
    } else {
        updateWhVariants('');
    }
}

export function quickSelectProductForImport(pId, catId) {
    const catSel = document.getElementById('whCategory');
    const searchInp = document.getElementById('whSearch');
    if (catId && catSel) {
        catSel.value = catId;
    } else if (catSel) {
        catSel.value = '';
    }
    if (searchInp) searchInp.value = '';
    filterWhProducts();
    const prodSel = document.getElementById('whProduct');
    if (prodSel) {
        prodSel.value = pId;
        updateWhVariants(pId);
    }
}

function renderLowStockProducts(prods) {
    const tb = document.getElementById('lowStockTable');
    if (!tb) return;
    const lowStock = prods.filter(p => p.stock <= 10).sort((a, b) => a.stock - b.stock);
    if (lowStock.length === 0) {
        tb.innerHTML = '<tr><td colspan="3" style="text-align:center;color:var(--text-muted);padding:15px">Tất cả sản phẩm đều đủ hàng tồn</td></tr>';
        return;
    }
    tb.innerHTML = lowStock.slice(0, 8).map(p => {
        const catId = p.category ? (p.category.id || '') : '';
        return `
        <tr style="cursor:pointer;" onclick="quickSelectProductForImport(${p.id}, '${catId}')" title="Nhấn để chọn nhanh sản phẩm này để nhập kho">
            <td>
                <b>${p.name}</b>
                <div style="font-size:0.75rem;color:var(--text-muted)">${p.category ? p.category.name : ''}</div>
            </td>
            <td><span class="num-font" style="color:${p.stock <= 0 ? 'var(--danger)' : '#f59e0b'};font-weight:700">${p.stock}</span></td>
            <td><span class="status-badge ${p.stock <= 0 ? 'status-HET_HANG' : 'status-SAP_HET'}">${p.stock <= 0 ? 'Hết hàng' : 'Sắp hết'}</span></td>
        </tr>
    `}).join('');
}

export function renderWhLogPage() {
    const start = (currentWhLogPage - 1) * whLogPerPage;
    const paginated = allWhLogs.slice(start, start + whLogPerPage);
    renderWhLogTable(paginated);
    renderWhLogPagination();
}

export function renderWhLogPagination() {
    const el = document.getElementById('whLogPagination');
    if (!el) return;
    const totalPages = Math.max(1, Math.ceil(allWhLogs.length / whLogPerPage));
    el.innerHTML = `
        <button class="page-btn" onclick="changeWhLogPage(${currentWhLogPage - 1})" ${currentWhLogPage === 1 ? 'disabled' : ''} title="Trang trước">
            <i class="bi bi-chevron-left"></i>
        </button>
        <span class="page-info">${currentWhLogPage} / ${totalPages}</span>
        <button class="page-btn" onclick="changeWhLogPage(${currentWhLogPage + 1})" ${currentWhLogPage >= totalPages ? 'disabled' : ''} title="Trang sau">
            <i class="bi bi-chevron-right"></i>
        </button>
        <div class="page-jump" style="display:inline-flex; align-items:center; gap:6px; margin-left:16px;">
            <span style="margin:0; font-size:0.85rem; color:var(--text-muted); font-weight:600;">Nhảy tới:</span>
            <input type="number" min="1" max="${totalPages}" value="${currentWhLogPage}" 
                   class="page-input"
                   onkeydown="if(event.key==='Enter'){ const val=parseInt(this.value); if(val>=1 && val<=${totalPages}){ changeWhLogPage(val); } else { this.value=${currentWhLogPage}; } }"
                   onblur="const val=parseInt(this.value); if(val>=1 && val<=${totalPages}){ changeWhLogPage(val); } else { this.value=${currentWhLogPage}; }" />
        </div>
    `;
}

window.changeWhLogPage = (p) => {
    const totalPages = Math.max(1, Math.ceil(allWhLogs.length / whLogPerPage));
    if (p >= 1 && p <= totalPages) {
        currentWhLogPage = p;
        renderWhLogPage();
    }
};

export async function updateWhVariants(pId) {
    if (!pId) return;
    try {
        const p = await api('/products/' + pId);
        const sel = document.getElementById('whVariant');
        if (sel) {
            sel.innerHTML = '<option value="">-- Mẫu mặc định --</option>';
            if (p.variants) {
                p.variants.forEach(v => sel.innerHTML += `<option value="${v.id}">${v.size} / ${v.color} (tồn: ${v.stock})</option>`);
            }
        }
    } catch (e) { }
}

export async function importStock() {
    const pId = document.getElementById('whProduct').value;
    const vId = document.getElementById('whVariant').value;
    const qty = document.getElementById('whQty').value;
    const note = document.getElementById('whNote').value.trim();
    if (!pId || !qty) { notify('Vui lòng chọn sản phẩm và số lượng', 'error'); return; }
    try {
        await api('/warehouse/import', 'POST', { 
            productId: pId, 
            variantId: vId || null, 
            quantity: qty, 
            note 
        });
        notify('Nhập kho thành công');
        loadWarehouse();
    } catch (e) { notify(e.message, 'error'); }
}

function renderWhLogTable(logs) {
    const tb = document.getElementById('whLogTable');
    if (!tb) return;
    tb.innerHTML = logs.map(l => `
        <tr>
            <td>${l.productName}</td>
            <td><span class="status-badge ${l.actionType === 'NHAP' ? 'status-ACTIVE' : 'status-HET_HANG'}">${l.actionType}</span></td>
            <td class="num-font">${l.quantity}</td>
            <td style="font-size:.8rem">${l.note || ''}</td>
            <td style="font-size:.7rem">${fmtDate(l.createdAt)}</td>
        </tr>
    `).join('');
}

// RETURNS MODULE
export async function initReturns() {
    await loadReturns();
}

let allReturns = [];
let currentReturnPage = 1;
const returnsPerPage = 20;

export async function loadReturns() {
    try {
        const list = await api('/returns');
        allReturns = list;
        currentReturnPage = 1;
        renderReturnPage();
    } catch (e) { }
}

export function renderReturnPage() {
    const start = (currentReturnPage - 1) * returnsPerPage;
    const paginated = allReturns.slice(start, start + returnsPerPage);
    renderReturnTable(paginated);
    renderReturnPagination();
}

export function renderReturnPagination() {
    const el = document.getElementById('returnPagination');
    if (!el) return;
    const totalPages = Math.max(1, Math.ceil(allReturns.length / returnsPerPage));
    el.innerHTML = `
        <button class="page-btn" onclick="changeReturnPage(${currentReturnPage - 1})" ${currentReturnPage === 1 ? 'disabled' : ''} title="Trang trước">
            <i class="bi bi-chevron-left"></i>
        </button>
        <span class="page-info">${currentReturnPage} / ${totalPages}</span>
        <button class="page-btn" onclick="changeReturnPage(${currentReturnPage + 1})" ${currentReturnPage >= totalPages ? 'disabled' : ''} title="Trang sau">
            <i class="bi bi-chevron-right"></i>
        </button>
        <div class="page-jump" style="display:inline-flex; align-items:center; gap:6px; margin-left:16px;">
            <span style="margin:0; font-size:0.85rem; color:var(--text-muted); font-weight:600;">Nhảy tới:</span>
            <input type="number" min="1" max="${totalPages}" value="${currentReturnPage}" 
                   class="page-input"
                   onkeydown="if(event.key==='Enter'){ const val=parseInt(this.value); if(val>=1 && val<=${totalPages}){ changeReturnPage(val); } else { this.value=${currentReturnPage}; } }"
                   onblur="const val=parseInt(this.value); if(val>=1 && val<=${totalPages}){ changeReturnPage(val); } else { this.value=${currentReturnPage}; }" />
        </div>
    `;
}

window.changeReturnPage = (p) => {
    const totalPages = Math.max(1, Math.ceil(allReturns.length / returnsPerPage));
    if (p >= 1 && p <= totalPages) {
        currentReturnPage = p;
        renderReturnPage();
    }
};

function renderReturnTable(list) {
    const tb = document.getElementById('returnTable');
    if (!tb) return;
    tb.innerHTML = list.map(r => {
        let statusClass = 'status-SAP_HET';
        let statusText = 'Chờ duyệt';
        if (r.status === 'ACCEPTED') { statusClass = 'status-ACTIVE'; statusText = 'Đã duyệt'; }
        else if (r.status === 'REJECTED') { statusClass = 'status-HET_HANG'; statusText = 'Từ chối'; }

        return `
        <tr>
            <td><b>${r.returnCode}</b></td>
            <td>${r.customer ? r.customer.fullName : 'Khách lẻ'}</td>
            <td>${r.invoice ? r.invoice.invoiceCode : '—'}</td>
            <td>${r.reason}</td>
            <td>${fmtDate(r.createdAt)}</td>
            <td><span class="status-badge ${statusClass}">${statusText}</span></td>
            <td style="white-space: nowrap;">
                <div class="actions">
                    <button class="btn btn-outline btn-sm" onclick="window.viewInvoiceDetails(${r.invoice?.id})">Xem</button>
                    ${statusText === 'Chờ duyệt' ? `
                    <button class="btn btn-primary btn-sm" onclick="window.updateReturnStatus(${r.id}, 'ACCEPTED')">Duyệt</button>
                    <button class="btn btn-danger btn-sm" onclick="window.updateReturnStatus(${r.id}, 'REJECTED')">Từ chối</button>
                    ` : ''}
                </div>
            </td>
        </tr>
        `;
    }).join('');
}

export async function lookupInvoiceForReturn(code) {
    if (!code) return;
    try {
        const inv = await api('/invoices/code/' + code);
        currentReturnInv = inv;
        document.getElementById('retCustomerName').textContent = inv.customer ? inv.customer.fullName : 'Khách lẻ';
        document.getElementById('retInvoiceDate').textContent = fmtDate(inv.createdAt);
        document.getElementById('retInvoiceInfo').style.display = 'block';
        
        const tb = document.getElementById('retItemsTable');
        tb.innerHTML = inv.items.map(item => `
            <tr>
                <td>${item.productName} (${item.variantName || '—'})</td>
                <td>${item.quantity}</td>
                <td><input type="number" class="ret-qty" data-id="${item.id}" data-pid="${item.productId}" data-vid="${item.variantId || ''}" data-price="${item.unitPrice}" value="0" min="0" max="${item.quantity}" style="width:50px" oninput="this.closest('tr').querySelector('.ret-refund').textContent = (parseInt(this.value)||0) * ${item.unitPrice}"/></td>
                <td><span class="ret-refund">0</span>₫</td>
            </tr>
        `).join('');
        document.getElementById('retItemsTableWrap').style.display = 'block';
    } catch (e) {
        notify('Không tìm thấy hóa đơn', 'error');
        document.getElementById('retInvoiceInfo').style.display = 'none';
        document.getElementById('retItemsTableWrap').style.display = 'none';
    }
}

export async function saveReturn() {
    const reason = document.getElementById('retReason').value.trim();
    if (!reason || !currentReturnInv) { notify('Vui lòng nhập đủ thông tin', 'error'); return; }
    
    const items = [];
    document.querySelectorAll('.ret-qty').forEach(inp => {
        const qty = parseInt(inp.value) || 0;
        if (qty > 0) {
            items.push({
                productId: inp.dataset.pid,
                variantId: inp.dataset.vid || null,
                quantity: qty,
                refundAmount: qty * parseFloat(inp.dataset.price)
            });
        }
    });

    if (items.length === 0) { notify('Vui lòng chọn ít nhất 1 sản phẩm', 'error'); return; }

    try {
        await api('/returns', 'POST', {
            invoiceId: currentReturnInv.id,
            reason,
            items
        });
        notify('Đã tạo phiếu trả hàng');
        closeModal('returnModal');
        loadReturns();
    } catch (e) { notify(e.message, 'error'); }
}

export async function updateReturnStatus(id, status) {
    if (!confirm('Bạn có chắc chắn muốn ' + (status === 'ACCEPTED' ? 'duyệt' : 'từ chối') + ' yêu cầu trả hàng này?')) return;
    try {
        await api('/returns/' + id + '/status', 'PUT', { status });
        notify('Cập nhật trạng thái thành công', 'success');
        loadReturns();
    } catch (e) {
        notify(e.message, 'error');
    }
}

// Global exposure
window.updateWhVariants = updateWhVariants;
window.importStock = importStock;
window.filterWhProducts = filterWhProducts;
window.quickSelectProductForImport = quickSelectProductForImport;
window.openReturnModal = () => openModal('returnModal');
window.lookupInvoiceForReturn = lookupInvoiceForReturn;
window.saveReturn = saveReturn;
window.updateReturnStatus = updateReturnStatus;

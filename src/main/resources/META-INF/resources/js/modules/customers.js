import { api, notify, openModal, closeModal, renderAvatar } from '../utils.js';

export async function init() {
    await loadCustomers();
}

let allCustomers = [];
let filteredCustomers = [];
let currentCustomerPage = 1;
const customersPerPage = 20;

export async function loadCustomers() {
    try {
        allCustomers = await api('/customers');
        filteredCustomers = [...allCustomers];
        currentCustomerPage = 1;
        renderCustomerPage();
    } catch (e) { notify('Lỗi tải danh sách khách hàng', 'error'); }
}

export function renderCustomerPage() {
    const start = (currentCustomerPage - 1) * customersPerPage;
    const paginated = filteredCustomers.slice(start, start + customersPerPage);
    renderCustomerTable(paginated);
    renderCustomerPagination();
}

export function renderCustomerPagination() {
    const el = document.getElementById('customerPagination');
    if (!el) return;
    const totalPages = Math.max(1, Math.ceil(filteredCustomers.length / customersPerPage));
    el.innerHTML = `
        <button class="page-btn" onclick="changeCustomerPage(${currentCustomerPage - 1})" ${currentCustomerPage === 1 ? 'disabled' : ''} title="Trang trước">
            <i class="bi bi-chevron-left"></i>
        </button>
        <span class="page-info">${currentCustomerPage} / ${totalPages}</span>
        <button class="page-btn" onclick="changeCustomerPage(${currentCustomerPage + 1})" ${currentCustomerPage >= totalPages ? 'disabled' : ''} title="Trang sau">
            <i class="bi bi-chevron-right"></i>
        </button>
        <div class="page-jump" style="display:inline-flex; align-items:center; gap:6px; margin-left:16px;">
            <span style="margin:0; font-size:0.85rem; color:var(--text-muted); font-weight:600;">Nhảy tới:</span>
            <input type="number" min="1" max="${totalPages}" value="${currentCustomerPage}" 
                   class="page-input"
                   onkeydown="if(event.key==='Enter'){ const val=parseInt(this.value); if(val>=1 && val<=${totalPages}){ changeCustomerPage(val); } else { this.value=${currentCustomerPage}; } }"
                   onblur="const val=parseInt(this.value); if(val>=1 && val<=${totalPages}){ changeCustomerPage(val); } else { this.value=${currentCustomerPage}; }" />
        </div>
    `;
}

window.changeCustomerPage = (p) => {
    const totalPages = Math.max(1, Math.ceil(filteredCustomers.length / customersPerPage));
    if (p >= 1 && p <= totalPages) {
        currentCustomerPage = p;
        renderCustomerPage();
    }
};

window.searchCustomers = (val) => {
    const search = val.toLowerCase().trim();
    if (!search) {
        filteredCustomers = [...allCustomers];
    } else {
        filteredCustomers = allCustomers.filter(c => 
            (c.fullName && c.fullName.toLowerCase().includes(search)) ||
            (c.phone && c.phone.includes(search)) ||
            (c.account && c.account.username && c.account.username.toLowerCase().includes(search))
        );
    }
    currentCustomerPage = 1;
    renderCustomerPage();
};

function renderCustomerTable(custs) {
    const tb = document.getElementById('custTable');
    if (!tb) return;
    tb.innerHTML = custs.map(c => {
        const username = c.account && c.account.username ? c.account.username : '<span style="color:var(--text-dim);font-style:italic">Chưa có</span>';
        // Tính hạng
        let rank = 'ĐỒNG';
        if (c.points >= 1000) rank = 'KIM_CƯƠNG';
        else if (c.points >= 500) rank = 'VÀNG';
        else if (c.points >= 200) rank = 'BẠC';

        return `
        <tr>
            <td>${renderAvatar(c.fullName, 'Mã KH: ' + c.id, null)}</td>
            <td style="font-weight:500;">${username}</td>
            <td>${c.phone || '—'}</td>
            <td><b style="color:var(--gold)">${(c.points || 0).toLocaleString()}</b></td>
            <td><span class="status-badge status-${rank}">${rank}</span></td>
            <td>
                <div class="actions">
                    <button class="btn btn-outline btn-sm" onclick="editCustomer(${c.id})">✏️</button>
                    <button class="btn btn-danger btn-sm" onclick="deleteCustomer(${c.id})">🗑️</button>
                </div>
            </td>
        </tr>
    `}).join('');
}

export function openCustModal(c = null) {
    if (c) {
        document.getElementById('custModalTitle').textContent = 'Sửa khách hàng';
        document.getElementById('custId').value = c.id;
        document.getElementById('cName').value = c.fullName || '';
        document.getElementById('cPhone').value = c.phone || '';
        document.getElementById('cEmail').value = c.email || '';
        document.getElementById('cGender').value = c.gender || 'Nữ';
        document.getElementById('cAddress').value = c.address || '';
        document.getElementById('cUsername').value = (c.account && c.account.username) ? c.account.username : '';
        document.getElementById('cUsername').disabled = (c.account && c.account.username) ? true : false;
        document.getElementById('cPassword').value = '';
    } else {
        document.getElementById('custModalTitle').textContent = 'Thêm khách hàng';
        document.getElementById('custId').value = '';
        document.getElementById('cName').value = '';
        document.getElementById('cPhone').value = '';
        document.getElementById('cEmail').value = '';
        document.getElementById('cGender').value = 'Nữ';
        document.getElementById('cAddress').value = '';
        document.getElementById('cUsername').value = '';
        document.getElementById('cUsername').disabled = false;
        document.getElementById('cPassword').value = '';
    }
    openModal('custModal');
}

export async function saveCustomer() {
    const id = document.getElementById('custId').value;
    const data = {
        fullName: document.getElementById('cName').value.trim(),
        phone: document.getElementById('cPhone').value.trim(),
        email: document.getElementById('cEmail').value.trim(),
        gender: document.getElementById('cGender').value,
        address: document.getElementById('cAddress').value.trim(),
        username: document.getElementById('cUsername').value.trim(),
        password: document.getElementById('cPassword').value
    };
    if (!data.fullName) { notify('Vui lòng nhập họ tên', 'error'); return; }

    try {
        await api('/customers' + (id ? '/' + id : ''), id ? 'PUT' : 'POST', data);
        notify(id ? 'Cập nhật thành công' : 'Thêm khách hàng thành công');
        closeModal('custModal');
        loadCustomers();
    } catch (e) { notify(e.message, 'error'); }
}

export async function editCustomer(id) {
    try {
        const c = await api('/customers/' + id);
        openCustModal(c);
    } catch (e) { notify('Lỗi tải thông tin khách hàng', 'error'); }
}

export async function deleteCustomer(id) {
    if (!confirm('Xác nhận xóa khách hàng này?')) return;
    try {
        await api('/customers/' + id, 'DELETE');
        notify('Đã xóa khách hàng');
        loadCustomers();
    } catch (e) { notify(e.message, 'error'); }
}

// Global exposure
window.saveCustomer = saveCustomer;
window.editCustomer = editCustomer;
window.deleteCustomer = deleteCustomer;
window.openCustModal = openCustModal;

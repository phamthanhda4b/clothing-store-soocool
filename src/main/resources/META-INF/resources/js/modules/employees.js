import { api, notify, openModal, closeModal, renderAvatar } from '../utils.js';

let allEmployees = [];
let filteredEmployees = [];
let currentPage = 1;
const perPage = 10;

export async function init() {
    await loadEmployees();
}

export async function loadEmployees() {
    try {
        const emps = await api('/employees');
        allEmployees = emps.sort((a, b) => b.id - a.id);
        filteredEmployees = [...allEmployees];
        currentPage = 1;
        renderEmployeePage();
    } catch (e) { notify('Lỗi tải danh sách nhân viên', 'error'); }
}

export function renderEmployeePage() {
    const start = (currentPage - 1) * perPage;
    const paginated = filteredEmployees.slice(start, start + perPage);
    renderEmployeeTable(paginated);
    renderPagination();
}

export function renderPagination() {
    const el = document.getElementById('employeePagination');
    if (!el) return;
    const totalPages = Math.max(1, Math.ceil(filteredEmployees.length / perPage));
    el.innerHTML = `
        <button class="page-btn" onclick="changeEmployeePage(${currentPage - 1})" ${currentPage === 1 ? 'disabled' : ''} title="Trang trước">
            <i class="bi bi-chevron-left"></i>
        </button>
        <span class="page-info">${currentPage} / ${totalPages}</span>
        <button class="page-btn" onclick="changeEmployeePage(${currentPage + 1})" ${currentPage >= totalPages ? 'disabled' : ''} title="Trang sau">
            <i class="bi bi-chevron-right"></i>
        </button>
        <div class="page-jump" style="display:inline-flex; align-items:center; gap:6px; margin-left:16px;">
            <span style="margin:0; font-size:0.85rem; color:var(--text-muted); font-weight:600;">Nhảy tới:</span>
            <input type="number" min="1" max="${totalPages}" value="${currentPage}" 
                   class="page-input"
                   onkeydown="if(event.key==='Enter'){ const val=parseInt(this.value); if(val>=1 && val<=${totalPages}){ changeEmployeePage(val); } else { this.value=${currentPage}; } }"
                   onblur="const val=parseInt(this.value); if(val>=1 && val<=${totalPages}){ changeEmployeePage(val); } else { this.value=${currentPage}; }" />
        </div>
    `;
}

window.changeEmployeePage = (p) => {
    const totalPages = Math.max(1, Math.ceil(filteredEmployees.length / perPage));
    if (p >= 1 && p <= totalPages) {
        currentPage = p;
        renderEmployeePage();
    }
};

window.searchEmployees = (val) => {
    const search = val.toLowerCase().trim();
    filteredEmployees = allEmployees.filter(e => 
        (e.fullName && e.fullName.toLowerCase().includes(search)) || 
        (e.position && e.position.toLowerCase().includes(search)) ||
        (e.phone && e.phone.toLowerCase().includes(search)) ||
        (e.email && e.email.toLowerCase().includes(search)) ||
        (e.role && e.role.toLowerCase().includes(search))
    );
    currentPage = 1;
    renderEmployeePage();
};

function renderEmployeeTable(emps) {
    const tb = document.getElementById('empTable');
    if (!tb) return;
    tb.innerHTML = emps.map(e => `
        <tr>
            <td>${renderAvatar(e.fullName, e.position, null)}</td>
            <td>${e.phone || '—'}</td>
            <td>${e.email || '—'}</td>
            <td><span class="status-badge status-ACTIVE">${e.role || 'NHAN_VIEN'}</span></td>
            <td>
                <div class="actions">
                    <button class="btn btn-outline btn-sm" onclick="showEmployeeDetail(${e.id})">Chi tiết</button>
                    <button class="btn btn-outline btn-sm" onclick="editEmployee(${e.id})">✏️</button>
                    <button class="btn btn-danger btn-sm" onclick="deleteEmployee(${e.id})">🗑️</button>
                </div>
            </td>
        </tr>
    `).join('');
}

export function openEmpModal(e = null) {
    if (e) {
        document.getElementById('empModalTitle').textContent = 'Sửa nhân viên';
        document.getElementById('empId').value = e.id;
        document.getElementById('eName').value = e.fullName;
        document.getElementById('ePosition').value = e.position || '';
        document.getElementById('ePhone').value = e.phone || '';
        document.getElementById('eEmail').value = e.email || '';
        document.getElementById('eGender').value = e.gender || 'Nam';
        document.getElementById('eAddress').value = e.address || '';
        document.getElementById('eUsername').value = e.username || '';
        document.getElementById('eUsername').disabled = !!e.username;
        document.getElementById('eRole').value = e.role || 'NHAN_VIEN';
    } else {
        document.getElementById('empModalTitle').textContent = 'Thêm nhân viên';
        document.getElementById('empId').value = '';
        document.getElementById('eName').value = '';
        document.getElementById('ePosition').value = '';
        document.getElementById('ePhone').value = '';
        document.getElementById('eEmail').value = '';
        document.getElementById('eGender').value = 'Nam';
        document.getElementById('eAddress').value = '';
        document.getElementById('eUsername').value = '';
        document.getElementById('eUsername').disabled = false;
        document.getElementById('ePassword').value = '';
        document.getElementById('eRole').value = 'NHAN_VIEN';
    }
    openModal('empModal');
}

export async function saveEmployee() {
    const id = document.getElementById('empId').value;
    const data = {
        fullName: document.getElementById('eName').value.trim(),
        position: document.getElementById('ePosition').value.trim(),
        phone: document.getElementById('ePhone').value.trim(),
        email: document.getElementById('eEmail').value.trim(),
        gender: document.getElementById('eGender').value,
        address: document.getElementById('eAddress').value.trim(),
        username: document.getElementById('eUsername').value.trim(),
        password: document.getElementById('ePassword').value.trim(),
        role: document.getElementById('eRole').value
    };
    if (!data.fullName) { notify('Vui lòng nhập họ tên', 'error'); return; }

    try {
        await api('/employees' + (id ? '/' + id : ''), id ? 'PUT' : 'POST', data);
        notify(id ? 'Cập nhật thành công' : 'Thêm nhân viên thành công');
        closeModal('empModal');
        loadEmployees();
    } catch (e) { notify(e.message, 'error'); }
}

export async function editEmployee(id) {
    try {
        const e = await api('/employees/' + id);
        openEmpModal(e);
    } catch (e) { notify('Lỗi tải thông tin nhân viên', 'error'); }
}

export async function deleteEmployee(id) {
    if (!confirm('Xác nhận xóa nhân viên này?')) return;
    try {
        await api('/employees/' + id, 'DELETE');
        notify('Đã xóa nhân viên');
        loadEmployees();
    } catch (e) { notify(e.message, 'error'); }
}

export async function showEmployeeDetail(id) {
    try {
        const e = await api('/employees/' + id);
        const body = document.getElementById('empDetailBody');
        if (!body) return;
        body.innerHTML = `
            <div style="display:flex;gap:20px;align-items:center;margin-bottom:20px">
                <div class="avatar-circle" style="width:60px;height:60px;font-size:1.5rem;background:var(--gold)">
                    ${e.fullName[0].toUpperCase()}
                </div>
                <div>
                    <h2 style="color:var(--gold)">${e.fullName}</h2>
                    <p style="color:var(--text-dim)">${e.position || 'Nhân viên'}</p>
                </div>
            </div>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:15px;font-size:.9rem">
                <div>📱 Điện thoại: <b>${e.phone || '—'}</b></div>
                <div>✉️ Email: <b>${e.email || '—'}</b></div>
                <div>👤 Giới tính: <b>${e.gender || '—'}</b></div>
                <div>🏠 Địa chỉ: <b>${e.address || '—'}</b></div>
                <div>🔑 Tài khoản: <b>${e.username || 'Chưa tạo'}</b></div>
                <div>🛡️ Quyền: <b>${e.role || 'NHAN_VIEN'}</b></div>
            </div>
        `;
        openModal('empDetailModal');
    } catch (err) { notify('Lỗi tải chi tiết', 'error'); }
}

// Global exposure
window.saveEmployee = saveEmployee;
window.editEmployee = editEmployee;
window.deleteEmployee = deleteEmployee;
window.showEmployeeDetail = showEmployeeDetail;
window.openEmpModal = openEmpModal;

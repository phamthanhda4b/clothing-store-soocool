import { api, notify } from '../utils.js';

export async function init() {
    await loadAccounts('NHAN_VIEN');
}

let allAccounts = [];
let currentAccountPage = 1;
const accountsPerPage = 20;
let currentRole = 'NHAN_VIEN';

export async function loadAccounts(role) {
    try {
        currentRole = role;
        const list = await api('/accounts?role=' + role);
        allAccounts = list;
        currentAccountPage = 1;
        renderAccountPage();
        
        // Update tabs UI
        document.querySelectorAll('#page-accounts .filter-tab').forEach(tab => {
            tab.classList.toggle('active', tab.textContent.includes(role === 'NHAN_VIEN' ? 'Nhân viên' : 'Khách hàng'));
        });
    } catch (e) {
        notify('Lỗi tải danh sách tài khoản', 'error');
    }
}

export function renderAccountPage() {
    const start = (currentAccountPage - 1) * accountsPerPage;
    const paginated = allAccounts.slice(start, start + accountsPerPage);
    renderAccountTable(paginated);
    renderAccountPagination();
}

export function renderAccountPagination() {
    const el = document.getElementById('accountPagination');
    if (!el) return;
    const totalPages = Math.max(1, Math.ceil(allAccounts.length / accountsPerPage));
    el.innerHTML = `
        <button class="page-btn" onclick="changeAccountPage(${currentAccountPage - 1})" ${currentAccountPage === 1 ? 'disabled' : ''} title="Trang trước">
            <i class="bi bi-chevron-left"></i>
        </button>
        <span class="page-info">${currentAccountPage} / ${totalPages}</span>
        <button class="page-btn" onclick="changeAccountPage(${currentAccountPage + 1})" ${currentAccountPage >= totalPages ? 'disabled' : ''} title="Trang sau">
            <i class="bi bi-chevron-right"></i>
        </button>
        <div class="page-jump" style="display:inline-flex; align-items:center; gap:6px; margin-left:16px;">
            <span style="margin:0; font-size:0.85rem; color:var(--text-muted); font-weight:600;">Nhảy tới:</span>
            <input type="number" min="1" max="${totalPages}" value="${currentAccountPage}" 
                   class="page-input"
                   onkeydown="if(event.key==='Enter'){ const val=parseInt(this.value); if(val>=1 && val<=${totalPages}){ changeAccountPage(val); } else { this.value=${currentAccountPage}; } }"
                   onblur="const val=parseInt(this.value); if(val>=1 && val<=${totalPages}){ changeAccountPage(val); } else { this.value=${currentAccountPage}; }" />
        </div>
    `;
}

window.changeAccountPage = (p) => {
    const totalPages = Math.max(1, Math.ceil(allAccounts.length / accountsPerPage));
    if (p >= 1 && p <= totalPages) {
        currentAccountPage = p;
        renderAccountPage();
    }
};

function renderAccountTable(list) {
    const tb = document.getElementById('accountTable');
    if (!tb) return;
    tb.innerHTML = list.map(a => `
        <tr>
            <td><b>${a.username}</b></td>
            <td><span class="status-badge status-${a.role?.name}">${a.role?.name || '—'}</span></td>
            <td>
                <span class="status-badge ${a.active ? 'status-ACTIVE' : 'status-INACTIVE'}">
                    ${a.active ? 'Đang hoạt động' : 'Bị khóa'}
                </span>
            </td>
            <td>
                <div class="actions">
                    <button class="btn btn-outline btn-sm" onclick="toggleAccountStatus(${a.id})">
                        ${a.active ? '🔒 Khóa' : '🔓 Mở'}
                    </button>
                    <button class="btn btn-danger btn-sm" onclick="deleteAccount(${a.id})">🗑️</button>
                </div>
            </td>
        </tr>
    `).join('');
}

window.loadAccounts = loadAccounts;

window.toggleAccountStatus = async (id) => {
    try {
        await api(`/accounts/${id}/toggle-status`, 'PUT');
        notify('Đã cập nhật trạng thái tài khoản');
        const activeRole = document.querySelector('#page-accounts .filter-tab.active').textContent.includes('Nhân viên') ? 'NHAN_VIEN' : 'CUSTOMER';
        loadAccounts(activeRole);
    } catch (e) {
        notify(e.message, 'error');
    }
};

window.deleteAccount = async (id) => {
    if (!confirm('Xác nhận xóa tài khoản này?')) return;
    try {
        await api(`/accounts/${id}`, 'DELETE');
        notify('Đã xóa tài khoản');
        const activeRole = document.querySelector('#page-accounts .filter-tab.active').textContent.includes('Nhân viên') ? 'NHAN_VIEN' : 'CUSTOMER';
        loadAccounts(activeRole);
    } catch (e) {
        notify(e.message, 'error');
    }
};

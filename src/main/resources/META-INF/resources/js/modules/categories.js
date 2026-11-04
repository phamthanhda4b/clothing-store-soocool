import { api, notify, openModal, closeModal } from '../utils.js';

export let allCategories = [];
let currentCategoryPage = 1;
const categoriesPerPage = 10;

export async function init() {
    await loadCategories();
}

export async function loadCategories() {
    try {
        const list = await api('/categories');
        allCategories = list;
        currentCategoryPage = 1;
        renderCategoryPage();
    } catch (e) {
        notify('Lỗi tải danh sách danh mục', 'error');
    }
}

export function renderCategoryPage() {
    const start = (currentCategoryPage - 1) * categoriesPerPage;
    const paginated = allCategories.slice(start, start + categoriesPerPage);
    renderCategoryTable(paginated);
    renderCategoryPagination();
}

export function renderCategoryPagination() {
    const el = document.getElementById('categoryPagination');
    if (!el) return;
    const totalPages = Math.max(1, Math.ceil(allCategories.length / categoriesPerPage));
    el.innerHTML = `
        <button class="page-btn" onclick="changeCategoryPage(${currentCategoryPage - 1})" ${currentCategoryPage === 1 ? 'disabled' : ''} title="Trang trước">
            <i class="bi bi-chevron-left"></i>
        </button>
        <span class="page-info">${currentCategoryPage} / ${totalPages}</span>
        <button class="page-btn" onclick="changeCategoryPage(${currentCategoryPage + 1})" ${currentCategoryPage >= totalPages ? 'disabled' : ''} title="Trang sau">
            <i class="bi bi-chevron-right"></i>
        </button>
        <div class="page-jump" style="display:inline-flex; align-items:center; gap:6px; margin-left:16px;">
            <span style="margin:0; font-size:0.85rem; color:var(--text-muted); font-weight:600;">Nhảy tới:</span>
            <input type="number" min="1" max="${totalPages}" value="${currentCategoryPage}" 
                   class="page-input"
                   onkeydown="if(event.key==='Enter'){ const val=parseInt(this.value); if(val>=1 && val<=${totalPages}){ changeCategoryPage(val); } else { this.value=${currentCategoryPage}; } }"
                   onblur="const val=parseInt(this.value); if(val>=1 && val<=${totalPages}){ changeCategoryPage(val); } else { this.value=${currentCategoryPage}; }" />
        </div>
    `;
}

window.changeCategoryPage = (p) => {
    const totalPages = Math.max(1, Math.ceil(allCategories.length / categoriesPerPage));
    if (p >= 1 && p <= totalPages) {
        currentCategoryPage = p;
        renderCategoryPage();
    }
};

function renderCategoryTable(list) {
    const tb = document.getElementById('categoryTable');
    if (!tb) return;
    tb.innerHTML = list.map(c => `
        <tr>
            <td class="num-font">#${c.id}</td>
            <td>
                <img src="${c.imageUrl || 'https://images.unsplash.com/photo-1490481651871-ab68de25d43d?w=100'}" 
                     alt="${c.name}" 
                     style="width:45px; height:60px; object-fit:cover; border-radius:6px; border:1px solid var(--border);" 
                     onerror="this.src='https://images.unsplash.com/photo-1490481651871-ab68de25d43d?w=100';" />
            </td>
            <td><b>${c.name}</b></td>
            <td class="num-font" style="font-weight:600;color:var(--gold)">${c.productCount !== undefined ? c.productCount : 0}</td>
            <td>${c.description || '<span style="color:var(--text-muted);font-style:italic">Không có mô tả</span>'}</td>
            <td>
                <div class="actions">
                    <button class="btn btn-outline btn-sm" onclick="openCategoryModal(${c.id})">✏️ Sửa</button>
                    <button class="btn btn-danger btn-sm" onclick="deleteCategory(${c.id})">🗑️ Xóa</button>
                </div>
            </td>
        </tr>
    `).join('');
}

window.updateCatPreview = (url) => {
    const container = document.getElementById('catImagePreviewContainer');
    const img = document.getElementById('catImagePreview');
    if (url && url.trim() !== '') {
        img.src = url.trim();
        container.style.display = 'flex';
    } else {
        container.style.display = 'none';
    }
};

window.handleCatImageUpload = async (files) => {
    if (!files || files.length === 0) return;
    const file = files[0];
    const reader = new FileReader();
    reader.onload = async (e) => {
        const base64Data = e.target.result;
        try {
            notify('Đang tải ảnh lên...', 'info');
            const res = await api('/products/upload', 'POST', {
                filename: file.name,
                base64Data: base64Data
            });
            if (res && res.url) {
                document.getElementById('categoryImageUrl').value = res.url;
                window.updateCatPreview(res.url);
                notify('Đã tải ảnh danh mục thành công!');
            }
        } catch (err) {
            notify('Lỗi tải ảnh: ' + (err.message || err), 'error');
        }
    };
    reader.readAsDataURL(file);
};

window.openCategoryModal = (id = null) => {
    const modal = document.getElementById('categoryModal');
    if (!modal) return;
    
    if (id) {
        const category = allCategories.find(c => c.id === id);
        if (category) {
            document.getElementById('categoryModalTitle').textContent = 'Cập nhật danh mục';
            document.getElementById('categoryId').value = category.id;
            document.getElementById('categoryName').value = category.name;
            document.getElementById('categoryDesc').value = category.description || '';
            const imgUrl = category.imageUrl || '';
            document.getElementById('categoryImageUrl').value = imgUrl;
            window.updateCatPreview(imgUrl);
        }
    } else {
        document.getElementById('categoryModalTitle').textContent = 'Thêm danh mục mới';
        document.getElementById('categoryId').value = '';
        document.getElementById('categoryName').value = '';
        document.getElementById('categoryDesc').value = '';
        document.getElementById('categoryImageUrl').value = '';
        window.updateCatPreview('');
    }
    
    openModal('categoryModal');
};

window.saveCategory = async () => {
    const id = document.getElementById('categoryId').value;
    const name = document.getElementById('categoryName').value.trim();
    const description = document.getElementById('categoryDesc').value.trim();
    const imageUrl = document.getElementById('categoryImageUrl').value.trim();
    
    if (!name) {
        notify('Vui lòng nhập tên danh mục!', 'error');
        return;
    }
    
    const body = { name, description, imageUrl };
    
    try {
        if (id) {
            await api(`/categories/${id}`, 'PUT', body);
            notify('Đã cập nhật danh mục thành công!');
        } else {
            await api('/categories', 'POST', body);
            notify('Đã thêm danh mục mới thành công!');
        }
        closeModal('categoryModal');
        loadCategories();
        
        if (typeof window.refreshProductCategories === 'function') {
            window.refreshProductCategories();
        }
    } catch (e) {
        notify(e.message || 'Lỗi lưu thông tin danh mục', 'error');
    }
};

window.deleteCategory = async (id) => {
    if (!confirm('Bạn có chắc chắn muốn xóa danh mục này?')) return;
    try {
        await api(`/categories/${id}`, 'DELETE');
        notify('Đã xóa danh mục thành công!');
        loadCategories();
        
        if (typeof window.refreshProductCategories === 'function') {
            window.refreshProductCategories();
        }
    } catch (e) {
        notify(e.message || 'Lỗi khi xóa danh mục', 'error');
    }
};

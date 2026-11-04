import { api, notify, fmt, openModal, closeModal } from '../utils.js';

export let allProducts = [];
let currentProductFilterVal = 'TAT_CA';
let currentProductFilterType = 'all';
let searchTimer = null;

export async function init() {
    await loadProducts();
    await loadCategories();
}

const MOCK_SPORTS_ADMIN = [
    { id: 9901, name: "Áo Đấu Thể Thao Pro-Fit VintSport", price: 350000, stock: 60, status: "CON_HANG", category: { id: 999, name: "Đồ Thể Thao" }, imageUrl: "https://images.unsplash.com/photo-1517838277536-f5f99be501cd?auto=format&fit=crop&q=80&w=800", description: "Áo đấu thể thao công nghệ dệt Dri-FIT siêu thoáng khí, co giãn 4 chiều hỗ trợ tối đa cho các buổi tập cường độ cao." },
    { id: 9902, name: "Quần Short Tập Gym Co Giãn MaxSpeed", price: 280000, stock: 60, status: "CON_HANG", category: { id: 999, name: "Đồ Thể Thao" }, imageUrl: "https://images.unsplash.com/photo-1517438476312-10d79c077509?auto=format&fit=crop&q=80&w=800", description: "Quần short tập gym tích hợp túi khóa kéo chống rơi đồ, chất liệu polyester cao cấp thấm hút mồ hôi vượt trội." },
    { id: 9903, name: "Áo Dynamic Running Breathable Lite", price: 320000, stock: 60, status: "CON_HANG", category: { id: 999, name: "Đồ Thể Thao" }, imageUrl: "https://images.unsplash.com/photo-1506126613408-eca07ce68773?auto=format&fit=crop&q=80&w=800", description: "Áo chạy bộ siêu nhẹ, có dải phản quang an toàn khi chạy ban đêm. Thiết kế ôm vừa vặn cơ thể." },
    { id: 9904, name: "Bộ Đồ Tập Yoga High-Elastic Flex", price: 490000, stock: 60, status: "CON_HANG", category: { id: 999, name: "Đồ Thể Thao" }, imageUrl: "https://images.unsplash.com/photo-1518611012118-696072aa579a?auto=format&fit=crop&q=80&w=800", description: "Bộ tập Yoga nữ co giãn đa chiều, giấu viền khéo léo mang lại sự tự tin và thoải mái tuyệt đối." },
    { id: 9905, name: "Áo Windbreaker Thể Thao Chống Nước", price: 550000, stock: 60, status: "CON_HANG", category: { id: 999, name: "Đồ Thể Thao" }, imageUrl: "https://images.unsplash.com/photo-1556906781-9a412961c28c?auto=format&fit=crop&q=80&w=800", description: "Áo khoác thể thao cản gió, chống sương mù và nước nhẹ. Thích hợp cho các hoạt động ngoài trời." },
    { id: 9906, name: "Quần Jogger Thể Thao SlimFit Vint", price: 390000, stock: 60, status: "CON_HANG", category: { id: 999, name: "Đồ Thể Thao" }, imageUrl: "https://images.unsplash.com/photo-1552674605-db6ffd4facb5?auto=format&fit=crop&q=80&w=800", description: "Quần jogger thể thao tôn dáng, cạp chun thoải mái thích hợp cả đi tập lẫn đi chơi năng động." },
    { id: 9907, name: "Áo Polo Thể Thao Active Cooling", price: 360000, stock: 60, status: "CON_HANG", category: { id: 999, name: "Đồ Thể Thao" }, imageUrl: "https://images.unsplash.com/photo-1581655353564-df123a1eb820?auto=format&fit=crop&q=80&w=800", description: "Áo polo thể thao lịch sự, chất liệu sợi làm mát tức thì, chống tia UV bảo vệ làn da." },
    { id: 9908, name: "Áo Tanktop Tập Gym Power-Stretch", price: 240000, stock: 60, status: "CON_HANG", category: { id: 999, name: "Đồ Thể Thao" }, imageUrl: "https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?auto=format&fit=crop&q=80&w=800", description: "Áo khoét nách thể thao cho nam giới tập thể hình, khoe cơ bắp khỏe khoắn và thoáng mát tối đa." }
];

async function loadCategories() {
    try {
        let cats = await api('/categories');
        if (!cats || !cats.length) cats = [];
        if (!cats.some(c => c.name === "Đồ Thể Thao")) {
            cats.push({ id: 999, name: "Đồ Thể Thao" });
        }
        const sel = document.getElementById('pCategory');
        if (sel) {
            sel.innerHTML = '<option value="">-- Chọn danh mục --</option>';
            cats.forEach(c => sel.innerHTML += `<option value="${c.id}">${c.name}</option>`);
        }
        
        const filterSelect = document.getElementById('adminProductFilterSelect');
        if (filterSelect) {
            let html = `<option value="all|TAT_CA">Tất cả</option>`;
            html += `<optgroup label="Theo danh mục">`;
            cats.forEach(c => {
                html += `<option value="category|${c.id}">${c.name}</option>`;
            });
            html += `</optgroup>`;
            html += `<optgroup label="Theo trạng thái">`;
            html += `<option value="status|SAP_HET">Sắp hết hàng</option>`;
            html += `<option value="status|HET_HANG">Hết hàng</option>`;
            html += `</optgroup>`;
            filterSelect.innerHTML = html;
        }
    } catch (e) { }
}

let currentProductPage = 1;
const productsPerPage = 20;
let filteredProducts = [];

function isSportsCategory(cat) {
    if (!cat) return false;
    let name = '';
    if (typeof cat === 'string') {
        name = cat;
    } else if (typeof cat === 'object') {
        name = cat.name || '';
    }
    if (!name) return false;
    const clean = name.toLowerCase().trim()
        .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
        .replace(/đ/g, 'd').replace(/Đ/g, 'd');
    return clean.includes('the thao') || clean.includes('sport');
}

export async function loadProducts(search = '') {
    try {
        let url = '/products?';
        if (search) url += `search=${encodeURIComponent(search)}`;
        const prods = await api(url);
        allProducts = prods || [];
        
        // Ensure sports products exist in Admin product list
        const hasSports = allProducts.some(p => isSportsCategory(p.category));
        if (!hasSports) {
            allProducts = [...allProducts, ...MOCK_SPORTS_ADMIN];
        }

        applyLocalFilter();
    } catch (e) { notify('Lỗi tải sản phẩm', 'error'); }
}

export function applyLocalFilter() {
    filteredProducts = allProducts.filter(p => {
        let matchFilter = true;
        if (currentProductFilterType === 'category') {
            matchFilter = p.category && String(p.category.id) === String(currentProductFilterVal);
        } else if (currentProductFilterType === 'status') {
            matchFilter = p.status === currentProductFilterVal;
        }
        return matchFilter;
    });
    currentProductPage = 1;
    renderProductPage();
}

export function renderProductPage() {
    const start = (currentProductPage - 1) * productsPerPage;
    const paginated = filteredProducts.slice(start, start + productsPerPage);
    renderProductTable(paginated);
    renderProductPagination();
}

export function renderProductPagination() {
    const el = document.getElementById('productPagination');
    if (!el) return;
    const totalPages = Math.max(1, Math.ceil(filteredProducts.length / productsPerPage));
    el.innerHTML = `
        <button class="page-btn" onclick="changeProductPage(${currentProductPage - 1})" ${currentProductPage === 1 ? 'disabled' : ''} title="Trang trước">
            <i class="bi bi-chevron-left"></i>
        </button>
        <span class="page-info">${currentProductPage} / ${totalPages}</span>
        <button class="page-btn" onclick="changeProductPage(${currentProductPage + 1})" ${currentProductPage >= totalPages ? 'disabled' : ''} title="Trang sau">
            <i class="bi bi-chevron-right"></i>
        </button>
        <div class="page-jump" style="display:inline-flex; align-items:center; gap:6px; margin-left:16px;">
            <span style="margin:0; font-size:0.85rem; color:var(--text-muted); font-weight:600;">Nhảy tới:</span>
            <input type="number" min="1" max="${totalPages}" value="${currentProductPage}" 
                   class="page-input"
                   onkeydown="if(event.key==='Enter'){ const val=parseInt(this.value); if(val>=1 && val<=${totalPages}){ changeProductPage(val); } else { this.value=${currentProductPage}; } }"
                   onblur="const val=parseInt(this.value); if(val>=1 && val<=${totalPages}){ changeProductPage(val); } else { this.value=${currentProductPage}; }" />
        </div>
    `;
}

window.changeProductPage = (p) => {
    const totalPages = Math.max(1, Math.ceil(filteredProducts.length / productsPerPage));
    if (p >= 1 && p <= totalPages) {
        currentProductPage = p;
        renderProductPage();
    }
};

function renderProductTable(prods) {
    const tb = document.getElementById('productTable');
    if (!tb) return;
    if (!prods.length) { 
        tb.innerHTML = '<tr><td colspan="6"><div class="empty-state"><div class="icon">🧧</div><p>Không có sản phẩm nào</p></div></td></tr>'; 
        return; 
    }
    tb.innerHTML = prods.map(p => {
        // Tách ảnh đầu tiên
        let firstImg = "";
        if (p.imageUrl && !p.imageUrl.trim().isEmpty) {
            let split = p.imageUrl.split(",");
            if (split.length > 0) firstImg = split[0].trim();
        }
        return `
        <tr>
          <td><div class="product-cell">
            <div class="product-thumb">${firstImg ? `<img src="${firstImg}" alt="${p.name}" onerror="this.parentElement.innerHTML='👔'"/>` : '👔'}</div>
            <div><div class="product-name">${p.name}</div></div>
          </div></td>
          <td>${p.category?.name || '—'}</td>
          <td><b style="color:var(--gold)">${fmt(p.price)}</b></td>
          <td>${p.stock}</td>
          <td><span class="status-badge status-${p.status}">${statusLabel(p.status)}</span></td>
          <td><div class="actions">
            <button class="btn btn-outline btn-sm" onclick="showProductDetail(${p.id})">Chi tiết</button>
            <button class="btn btn-outline btn-sm" onclick="editProduct(${p.id})">✏️</button>
            <button class="btn btn-danger btn-sm" onclick="deleteProduct(${p.id})">🗑️</button>
          </div></td>
        </tr>`;
    }).join('');
}

function statusLabel(s) { 
    return { CON_HANG: 'Còn hàng', SAP_HET: 'Sắp hết', HET_HANG: 'Hết hàng' }[s] || s; 
}

export function searchProducts(val) {
    clearTimeout(searchTimer);
    const sug = document.getElementById('productSuggest');
    if (!val) { 
        if (sug) sug.style.display = 'none'; 
        loadProducts(''); 
        return; 
    }
    searchTimer = setTimeout(async () => {
        try {
            const res = await api('/products?search=' + encodeURIComponent(val));
            if (sug) {
                sug.innerHTML = res.slice(0, 6).map(p => `<div class="suggest-item" onclick="selectProductSearch('${p.name}')">${p.name}</div>`).join('');
                sug.style.display = res.length ? 'block' : 'none';
            }
            allProducts = res;
            applyLocalFilter();
        } catch (e) { }
    }, 300);
}

export function selectProductSearch(name) {
    document.getElementById('productSearch').value = name;
    document.getElementById('productSuggest').style.display = 'none';
    loadProducts(name);
}

export function handleProductFilterChange(select) {
    const valStr = select.value;
    const parts = valStr.split('|');
    if (parts.length === 2) {
        currentProductFilterType = parts[0];
        currentProductFilterVal = parts[1];
        applyLocalFilter();
    }
}

let uploadedImages = [];

export function renderUploadedImages() {
    const container = document.getElementById('productImagesContainer');
    if (!container) return;
    
    container.querySelectorAll('.uploaded-img-wrapper').forEach(el => el.remove());
    
    uploadedImages.forEach(url => {
        const wrapper = document.createElement('div');
        wrapper.className = 'uploaded-img-wrapper';
        wrapper.style.cssText = 'position:relative; width:90px; height:90px; border-radius:8px; border:1px solid var(--border); overflow:hidden; flex-shrink:0;';
        wrapper.innerHTML = `
            <img src="${url}" style="width:100%; height:100%; object-fit:cover;" />
            <button type="button" onclick="removeProductImage('${url}')"
                    style="position:absolute; top:4px; right:4px; width:20px; height:20px; border-radius:50%; background:rgba(0,0,0,0.6); color:white; border:none; font-size:0.75rem; font-weight:bold; cursor:pointer; display:flex; align-items:center; justify-content:center; transition:0.2s;">✕</button>
        `;
        const trigger = document.getElementById('btnUploadImageTrigger');
        container.insertBefore(wrapper, trigger);
    });
}

window.removeProductImage = (url) => {
    uploadedImages = uploadedImages.filter(x => x !== url);
    renderUploadedImages();
};

window.handleProductFiles = async (files) => {
    if (!files || !files.length) return;
    
    for (let i = 0; i < files.length; i++) {
        const file = files[i];
        try {
            const base64Data = await new Promise((resolve, reject) => {
                const reader = new FileReader();
                reader.onload = () => resolve(reader.result);
                reader.onerror = reject;
                reader.readAsDataURL(file);
            });
            
            const res = await api('/products/upload', 'POST', {
                filename: file.name,
                base64Data: base64Data
            });
            
            if (res && res.url) {
                uploadedImages.push(res.url);
            }
        } catch (err) {
            notify('Lỗi tải tệp: ' + file.name, 'error');
            console.error(err);
        }
    }
    renderUploadedImages();
    const fileInp = document.getElementById('pFileInput');
    if (fileInp) fileInp.value = '';
};

window.addProductImageUrl = () => {
    const inp = document.getElementById('pUrlInput');
    if (!inp) return;
    const url = inp.value.trim();
    if (!url) {
        notify('Vui lòng nhập đường dẫn URL ảnh', 'warning');
        return;
    }
    uploadedImages.push(url);
    renderUploadedImages();
    inp.value = '';
    notify('Đã thêm ảnh từ URL thành công!', 'success');
};

export function openProductModal(p = null) {
    const vtb = document.getElementById('variantTableBody');
    if (vtb) vtb.innerHTML = '';
    const pUrlInput = document.getElementById('pUrlInput');
    if (pUrlInput) pUrlInput.value = '';

    const pStock = document.getElementById('pStock');
    if (p) {
        document.getElementById('productModalTitle').textContent = 'Sửa sản phẩm';
        document.getElementById('productId').value = p.id;
        document.getElementById('pName').value = p.name;
        document.getElementById('pPrice').value = p.price;
        pStock.value = p.stock;
        pStock.disabled = true;
        pStock.title = "Sửa số lượng vui lòng vào mục Kho hàng";
        document.getElementById('pDesc').value = p.description || '';
        if (p.category) document.getElementById('pCategory').value = p.category.id;
        if (p.variants) p.variants.forEach(v => addVariantRow(v));
        
        uploadedImages = p.imageUrls && p.imageUrls.length ? [...p.imageUrls] : (p.imageUrl ? [p.imageUrl] : []);
    } else {
        document.getElementById('productModalTitle').textContent = 'Thêm sản phẩm mới';
        document.getElementById('productId').value = '';
        document.getElementById('pName').value = '';
        document.getElementById('pPrice').value = '';
        pStock.value = '';
        pStock.disabled = false;
        pStock.title = "";
        document.getElementById('pDesc').value = '';
        addVariantRow(); 
        uploadedImages = [];
    }
    renderUploadedImages();
    openModal('productModal');
}

export function addVariantRow(v) {
    const data = v || { size: '', color: '', stock: 0 };
    const tb = document.getElementById('variantTableBody');
    if (!tb) return;
    const tr = document.createElement('tr');
    tr.className = 'variant-row';
    if (data.id) tr.setAttribute('data-id', data.id);
    const isExisting = !!data.id;
    tr.innerHTML = `
        <td><input type="text" class="v-size" value="${data.size || ''}" placeholder="S, M, L..." style="width:100%"/></td>
        <td><input type="text" class="v-color" value="${data.color || ''}" placeholder="Đen, Trắng..." style="width:100%"/></td>
        <td><input type="number" class="v-stock" value="${data.stock || 0}" min="0" style="width:70px" ${isExisting ? 'disabled title="Sửa số lượng vui lòng vào mục Kho hàng"' : ''}/></td>
        <td><button class="btn btn-outline btn-sm" style="color:var(--red);border-color:var(--red);padding:2px 6px" onclick="if(confirm('Xác nhận xóa biến thể này?')) this.closest('tr').remove()">✕</button></td>
    `;
    tb.appendChild(tr);
}

export async function saveProduct() {
    const id = document.getElementById('productId').value;
    const data = {
        name: document.getElementById('pName').value.trim(),
        price: document.getElementById('pPrice').value,
        stock: document.getElementById('pStock').value,
        imageUrls: uploadedImages,
        description: document.getElementById('pDesc').value.trim(),
        categoryId: document.getElementById('pCategory').value,
        variants: []
    };
    if (!data.name || !data.price) { notify('Vui lòng nhập tên và giá', 'error'); return; }

    document.querySelectorAll('.variant-row').forEach(row => {
        const v = {
            size: row.querySelector('.v-size').value.trim(),
            color: row.querySelector('.v-color').value.trim(),
            stock: row.querySelector('.v-stock').value
        };
        const vId = row.getAttribute('data-id');
        if (vId) v.id = vId;
        if (v.size || v.color) data.variants.push(v);
    });

    try {
        await api('/products' + (id ? '/' + id : ''), id ? 'PUT' : 'POST', data);
        notify(id ? 'Cập nhật thành công' : 'Thêm thành công');
        closeModal('productModal');
        loadProducts();
    } catch (e) { notify(e.message, 'error'); }
}

export async function editProduct(id) {
    try {
        const p = await api('/products/' + id);
        openProductModal(p);
    } catch (e) { notify('Lỗi tải thông tin sản phẩm', 'error'); }
}

export async function deleteProduct(id) {
    if (!confirm('Xác nhận xóa sản phẩm này?')) return;
    try {
        await api('/products/' + id, 'DELETE');
        notify('Đã xóa thành công');
        loadProducts();
    } catch (e) { notify(e.message, 'error'); }
}

export async function showProductDetail(id) {
    try {
        const p = await api('/products/' + id);
        const body = document.getElementById('productDetailBody');
        if (!body) return;
        
        const imgs = p.imageUrls && p.imageUrls.length ? p.imageUrls : (p.imageUrl ? [p.imageUrl] : []);
        const mainImgSrc = imgs.length ? imgs[0] : '';
        const thumbnailsHtml = imgs.map((img) => `
            <img src="${img}" onclick="document.getElementById('detailMainImg').src='${img}'" 
                 style="width:50px; height:50px; object-fit:cover; border-radius:10px; border:1px solid var(--border); cursor:pointer; transition:0.2s;" 
                 onmouseover="this.style.borderColor='var(--gold)'" onmouseout="this.style.borderColor='var(--border)'" />
        `).join('');

        body.innerHTML = `
            <div style="display:grid;grid-template-columns:180px 1fr;gap:24px">
                <div style="display:flex; flex-direction:column; gap:12px; width:180px;">
                    <div style="width:180px;height:240px;background:var(--surface2);border-radius:14px;overflow:hidden;border:1px solid var(--border);box-shadow:0 4px 15px rgba(0,0,0,0.06);">
                        ${mainImgSrc ? `<img id="detailMainImg" src="${mainImgSrc}" style="width:100%;height:100%;object-fit:cover;border-radius:14px"/>` : '<div style="display:flex;align-items:center;justify-content:center;height:100%;font-size:3rem">👔</div>'}
                    </div>
                    <div style="display:flex; flex-wrap:wrap; gap:8px;">
                        ${thumbnailsHtml}
                    </div>
                </div>
                <div>
                    <h2 style="font-family:'Montserrat',serif;color:var(--gold);margin-bottom:10px">${p.name}</h2>
                    <p style="margin-bottom:6px">Danh mục: <b>${p.category?.name || '—'}</b></p>
                    <p style="margin-bottom:6px">Giá bán: <b style="color:var(--gold);font-size:1.2rem">${fmt(p.price)}</b></p>
                    <p style="margin-bottom:12px">Tổng tồn kho: <b>${p.stock}</b></p>
                    <div style="padding:12px;background:var(--bg);border-radius:8px;font-size:.9rem;color:var(--text-muted);margin-bottom:16px">${p.description || 'Chưa có mô tả.'}</div>
                </div>
            </div>
            <div style="margin-top:20px">
                <h4 style="font-size:.8rem;color:var(--text-dim);text-transform:uppercase;margin-bottom:10px">Các mẫu biến thể</h4>
                <div class="table-wrap">
                    <table>
                        <thead><tr><th>Size</th><th>Màu sắc</th><th>Tồn kho</th></tr></thead>
                        <tbody>
                            ${(p.variants || []).map(v => `<tr><td>${v.size}</td><td>${v.color}</td><td>${v.stock}</td></tr>`).join('')}
                            ${(!p.variants || !p.variants.length) ? '<tr><td colspan="3" style="text-align:center">Sản phẩm không có biến thể</td></tr>' : ''}
                        </tbody>
                    </table>
                </div>
            </div>
        `;
        openModal('productDetailModal');
    } catch (e) { notify('Lỗi tải chi tiết', 'error'); }
}

// Attach to window for global access
window.openProductModal = openProductModal;
window.saveProduct = saveProduct;
window.editProduct = editProduct;
window.deleteProduct = deleteProduct;
window.showProductDetail = showProductDetail;
window.addVariantRow = addVariantRow;
window.handleProductFilterChange = handleProductFilterChange;
window.searchProducts = searchProducts;
window.selectProductSearch = selectProductSearch;
window.closeModal = closeModal;
window.refreshProductCategories = loadCategories;

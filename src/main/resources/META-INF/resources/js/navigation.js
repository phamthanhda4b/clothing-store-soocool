const pages = {
    dashboard: 'Trang chủ', 
    products: 'Sản phẩm', 
    categories: 'Danh mục',
    employees: 'Nhân viên',
    customers: 'Khách hàng', 
    suppliers: 'Nhà cung cấp', 
    promotions: 'Khuyến mãi',
    invoice: 'Tạo hóa đơn', 
    search: 'Hóa đơn', 
    warehouse: 'Quản lý kho',
    returns: 'Quản lý trả hàng', 
    leaderboard: 'Bảng xếp hạng',
    banner: 'Quản lý Banner & Slide'
};

export function showPage(name, modules) {
    document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
    document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
    
    const pageEl = document.getElementById('page-' + name);
    if (pageEl) pageEl.classList.add('active');
    
    const titleEl = document.getElementById('pageTitle');
    if (titleEl) titleEl.textContent = pages[name] || name;
    
    // Highlight active nav item
    let navItem = document.getElementById('nav-' + name);
    if (!navItem) {
        navItem = Array.from(document.querySelectorAll('.nav-item')).find(el => {
            const oc = el.getAttribute('onclick') || '';
            return oc.includes(`'${name}'`);
        });
    }
    if (navItem) navItem.classList.add('active');

    // Call module load function
    if (modules && modules[name] && typeof modules[name].init === 'function') {
        modules[name].init();
    }
}

export function updateClock() {
    const el = document.getElementById('currentTime');
    if (el) {
        const now = new Date();
        el.textContent = now.toLocaleString('vi-VN');
    }
}

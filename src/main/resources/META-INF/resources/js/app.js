import { initModalHandlers, updateClock, notify } from './utils.js';
import { doLogin, doLogout, togglePw, currentUser } from './auth.js';
import { showPage } from './navigation.js';

// Module imports
import * as dashboard from './modules/dashboard.js';
import * as products from './modules/products.js';
import * as categories from './modules/categories.js';
import * as employees from './modules/employees.js';
import * as customers from './modules/customers.js';
import * as invoice from './modules/invoice.js';
import * as warehouse from './modules/warehouse.js';
import * as misc from './modules/misc.js';
import * as accounts from './modules/accounts.js';
import * as banner from './modules/banner.js';

const modules = {
    dashboard,
    products,
    categories,
    employees,
    customers,
    invoice,
    search: { init: invoice.loadInvoiceSearchPage },
    warehouse: { init: warehouse.loadWarehouse },
    returns: { init: warehouse.loadReturns },
    suppliers: { init: misc.loadSuppliers },
    promotions: { init: misc.loadPromotions },
    leaderboard: { init: misc.loadLeaderboard },
    accounts,
    banner
};

// Global actions exposed immediately
window.doLogin = async () => {
    console.log('Login attempt started...');
    const btn = document.querySelector('.btn-login');
    const u = document.getElementById('loginUser').value;
    const p = document.getElementById('loginPass').value;
    const errorEl = document.getElementById('loginError');
    
    if (errorEl) {
        errorEl.style.display = 'none';
        errorEl.textContent = '';
    }
    
    if (!u || !p) {
        notify('Vui lòng nhập tài khoản và mật khẩu', 'error');
        return;
    }

    if (btn) {
        btn.disabled = true;
        btn.textContent = 'ĐANG XỬ LÝ...';
    }
    
    try {
        console.log('Calling doLogin API...');
        const user = await doLogin(u, p);
        console.log('Login successful:', user);
        
        if (user.role === 'CUSTOMER') {
            notify('Bạn không có quyền truy cập trang quản lý', 'error');
            setTimeout(() => location.href = '/', 2000);
            return;
        }
        initDashboard(user);
    } catch (e) {
        console.error('Login error:', e);
        if (errorEl) {
            errorEl.textContent = e.message || 'Lỗi kết nối server';
            errorEl.style.display = 'block';
        } else {
            notify(e.message || 'Lỗi kết nối server', 'error');
        }
    } finally {
        if (btn) {
            btn.disabled = false;
            btn.textContent = 'ĐĂNG NHẬP';
        }
    }
};

function initDashboard(user) {
    console.log('initDashboard start', user);
    try {
        const loginScr = document.getElementById('loginScreen');
        const appScr = document.getElementById('appScreen');
        
        console.log('Toggling screens...');
        if (loginScr) loginScr.style.display = 'none';
        if (appScr) appScr.style.display = 'block';
        
        const name = user.fullName || user.username || 'User';
        const role = user.role === 'ADMIN' ? 'Quản trị viên' : 'Nhân viên';
        
        console.log('Setting user info for:', name);
        const elName = document.getElementById('userName');
        const elRole = document.getElementById('userRole');
        const elAvatar = document.getElementById('userAvatar');

        if (elName) elName.textContent = name;
        if (elRole) elRole.textContent = role;
        if (elAvatar && name.length > 0) elAvatar.textContent = name[0].toUpperCase();

        // Role-based UI filtering
        console.log('Applying role filtering...');
        const isAdmin = user.role === 'ADMIN';
        if (!isAdmin) {
            ['nav-employees', 'nav-suppliers', 'nav-promotions', 'nav-admin-group', 'btn-add-emp'].forEach(id => {
                const el = document.getElementById(id);
                if (el) el.style.setProperty('display', 'none', 'important');
            });
        }

        console.log('Calling showPage...');
        showPage('dashboard', modules);
        console.log('initDashboard complete');
    } catch (err) {
        console.error('initDashboard CRITICAL ERROR:', err);
        notify('Lỗi hiển thị giao diện: ' + err.message, 'error');
    }
}
window.doLogout = doLogout;
window.togglePw = togglePw;
window.showPage = (name) => showPage(name, modules);

// Initialize UI-dependent handlers
document.addEventListener('DOMContentLoaded', async () => {
    if (window.loadComponents) {
        await window.loadComponents();
    }

    initModalHandlers();
    
    // Setup clock
    updateClock();
    setInterval(updateClock, 1000);

    // Enter key for login
    const loginPass = document.getElementById('loginPass');
    if (loginPass) {
        loginPass.addEventListener('keydown', e => { 
            if (e.key === 'Enter') window.doLogin(); 
        });
    }

    const loginBtn = document.querySelector('.btn-login');
    if (loginBtn) {
        loginBtn.addEventListener('click', () => window.doLogin());
    }
    
    // Auto-login check
    if (currentUser) {
        if (currentUser.role === 'CUSTOMER') {
            location.href = '/';
        } else {
            initDashboard(currentUser);
        }
    }

    console.log('VintFashion App Initialized');
});

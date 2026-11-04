import { api, notify } from './utils.js';

let initialUser = null;
try {
    const stored = localStorage.getItem('currentUser');
    if (stored) initialUser = JSON.parse(stored);
} catch (e) {
    localStorage.removeItem('currentUser');
}
export let currentUser = initialUser;

export function setCurrentUser(user) {
    currentUser = user;
    if (user) localStorage.setItem('currentUser', JSON.stringify(user));
    else localStorage.removeItem('currentUser');
}

export function togglePw() {
    const inp = document.getElementById('loginPass');
    if (inp) inp.type = inp.type === 'password' ? 'text' : 'password';
}

export async function doLogin(username, password, callback) {
    if (!username || !password) { 
        notify('Vui lòng nhập đầy đủ thông tin', 'error');
        return; 
    }

    try {
        const data = await api('/auth/login', 'POST', { username, password });
        setCurrentUser(data);
        if (callback) callback(data);
        return data;
    } catch (e) { 
        notify(e.message, 'error');
        throw e;
    }
}

export async function doRegister(username, password, fullName, phone) {
    if (!username || !password || !fullName || !phone) {
        notify('Vui lòng nhập đầy đủ thông tin (*)', 'error');
        return;
    }
    try {
        await api('/auth/register', 'POST', { username, password, fullName, phone });
        notify('Đăng ký thành công! Vui lòng đăng nhập.');
    } catch (e) {
        notify(e.message, 'error');
        throw e;
    }
}

export function doLogout() {
    setCurrentUser(null);
    location.reload();
}

export function checkAuth(onAuth) {
    if (currentUser) {
        if (onAuth) onAuth(currentUser);
    }
}

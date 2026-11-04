export const API = '/api';

export function fmt(n) { 
    return Number(n || 0).toLocaleString('vi-VN') + '₫'; 
}

export function fmtDate(d) { 
    if (!d) return ''; 
    return new Date(d).toLocaleDateString('vi-VN'); 
}

export function getInitials(name) {
    if (!name) return '?';
    const words = name.trim().split(' ');
    if (words.length === 1) return words[0].charAt(0).toUpperCase();
    return (words[0].charAt(0) + words[words.length - 1].charAt(0)).toUpperCase();
}

export function getAvatarColor(name) {
    const colors = ['#8b5e3c', '#a67855', '#5c8a63', '#b85c4d', '#6f8aa3', '#c98a4a', '#4a6fa3'];
    let hash = 0;
    for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
    return colors[Math.abs(hash) % colors.length];
}

export function renderAvatar(name, subId, imgUrl) {
    const initials = getInitials(name);
    const color = getAvatarColor(name);
    const avatarHtml = imgUrl ? 
        `<img src="${imgUrl}" style="width:100%;height:100%;object-fit:cover;border-radius:50%"/>` : 
        initials;
    return `
        <div class="user-cell">
            <div class="avatar-circle" style="background: ${imgUrl ? 'transparent' : color}">${avatarHtml}</div>
            <div class="user-info-text">
                <b style="font-size: 0.9rem">${name}</b>
                ${subId ? `<span class="user-id-sub">${subId}</span>` : ''}
            </div>
        </div>
    `;
}

export function notify(msg, type = 'success') {
    const el = document.getElementById('notif');
    if (!el) return;
    el.textContent = msg; 
    el.className = `notif ${type} show`;
    setTimeout(() => el.className = 'notif', 3000);
}

export async function api(path, method = 'GET', body = null) {
    const opts = { 
        method, 
        headers: { 'Content-Type': 'application/json' } 
    };
    if (body) opts.body = JSON.stringify(body);
    try {
        const r = await fetch(API + path, opts);
        if (!r.ok) {
            const e = await r.json().catch(() => ({}));
            throw new Error(e.message || 'Lỗi server (' + r.status + ')');
        }
        return r.json();
    } catch (err) {
        console.error('API Error:', path, err);
        throw err;
    }
}

export function closeModal(id) { 
    const el = document.getElementById(id);
    if (el) el.classList.remove('show'); 
}

export function openModal(id) { 
    const el = document.getElementById(id);
    if (el) el.classList.add('show'); 
}

// Global modal overlay click handler (will be initialized in app.js)
export function initModalHandlers() {
    document.querySelectorAll('.modal-overlay').forEach(m => {
        m.addEventListener('click', e => { 
            if (e.target === m) m.classList.remove('show'); 
        });
    });
}

export function updateClock() {
    const el = document.getElementById('currentTime');
    if (!el) return;
    const now = new Date();
    const days = ['Chủ Nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
    const d = now.getDate().toString().padStart(2, '0');
    const m = (now.getMonth() + 1).toString().padStart(2, '0');
    const y = now.getFullYear();
    const h = now.getHours().toString().padStart(2, '0');
    const mi = now.getMinutes().toString().padStart(2, '0');
    const s = now.getSeconds().toString().padStart(2, '0');
    el.textContent = `${days[now.getDay()]}, ${d}/${m}/${y} — ${h}:${mi}:${s}`;
}

// Global exposure
window.openModal = openModal;
window.closeModal = closeModal;
window.fmt = fmt;
window.fmtDate = fmtDate;
window.notify = notify;
window.renderAvatar = renderAvatar;
window.api = api;
window.updateClock = updateClock;

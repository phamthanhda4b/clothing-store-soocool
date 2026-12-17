// ===== Banner / Slide Manager Module (Backed by MySQL /api/banners) =====

const LS_KEY = 'vf_banners';

const DEFAULT_HERO_BANNERS = [
    {
        id: 'hero_1',
        imageUrl: "https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&q=80&w=2070",
        title: "Thời trang\nNâng tầm phong cách",
        subtitle: "Khám phá bộ sưu tập mới nhất với chất liệu cao cấp và thiết kế vượt thời gian.",
        btnText: "Mua ngay",
        overlay: "rgba(0,0,0,0.2)"
    },
    {
        id: 'hero_2',
        imageUrl: "https://images.unsplash.com/photo-1445205170230-053b83016050?auto=format&fit=crop&q=80&w=2071",
        title: "Bộ Sưu Tập\nMùa Hè 2026",
        subtitle: "Rạng rỡ dưới nắng với những gam màu tươi trẻ và chất liệu thoáng mát.",
        btnText: "Khám phá",
        overlay: "rgba(0,0,0,0.3)"
    },
    {
        id: 'hero_3',
        imageUrl: "https://images.unsplash.com/photo-1441984904996-e0b6ba687e04?auto=format&fit=crop&q=80&w=2070",
        title: "Sang Trọng\nHiện Đại",
        subtitle: "Sự lựa chọn hoàn hảo cho những bữa tiệc và sự kiện quan trọng.",
        btnText: "Xem chi tiết",
        overlay: "rgba(0,0,0,0.4)"
    }
];

const DEFAULT_SPORTS_BANNER = {
    id: 'sports_1',
    imageUrl: "https://images.unsplash.com/photo-1517838277536-f5f99be501cd?auto=format&fit=crop&q=80&w=1000",
    title: "Bứt Phá Giới Hạn — Phong Cách Thể Thao Đẳng Cấp",
    subtitle: "Khám phá bộ sưu tập trang phục thể thao thoáng khí, co giãn 4 chiều tối ưu cho mọi hoạt động thể thao & vận động mạnh."
};

function loadBannersFromLocal() {
    try {
        const raw = localStorage.getItem(LS_KEY);
        if (raw) return JSON.parse(raw);
    } catch (e) {}
    return { hero: [...DEFAULT_HERO_BANNERS.map(b => ({ ...b }))], sports: { ...DEFAULT_SPORTS_BANNER } };
}

function cacheBannersLocal(data) {
    try {
        localStorage.setItem(LS_KEY, JSON.stringify(data));
    } catch (e) {}
}

let currentBanners = loadBannersFromLocal();
let currentEditTarget = null; // { type: 'hero'|'sports', index: number|null }
let pendingImageUrl = null;

export async function init() {
    renderHeroBanners();
    renderSportsBanner();
    try {
        const res = await fetch('/api/banners');
        if (res.ok) {
            const data = await res.json();
            if (data && Array.isArray(data.hero) && data.hero.length > 0) {
                currentBanners = data;
                cacheBannersLocal(data);
                renderHeroBanners();
                renderSportsBanner();
            }
        }
    } catch (e) {
        console.error('Lỗi tải banner từ server:', e);
    }
}

function renderHeroBanners() {
    const el = document.getElementById('heroBannerList');
    if (!el) return;
    el.innerHTML = currentBanners.hero.map((b, i) => `
        <div class="banner-card">
            <div style="display:flex; flex-direction:column; align-items:center; width:220px; flex-shrink:0;">
                <div class="banner-img-box" onclick="openBannerImgModal('hero', ${i})" title="Nhấn để đổi ảnh slide ${i+1}">
                    <img src="${b.imageUrl}" alt="Slide ${i+1}" onerror="this.src='https://via.placeholder.com/400x200?text=No+Image'">
                    <div class="banner-img-overlay">
                        <i class="bi bi-camera-fill"></i>
                        <span>Đổi ảnh</span>
                    </div>
                </div>
                <button type="button" class="btn btn-outline btn-sm" onclick="openBannerImgModal('hero', ${i})" style="margin-top:8px; width:100%; font-size:0.78rem; padding:6px 10px;">
                    <i class="bi bi-camera-fill"></i> Đổi ảnh slide ${i+1}
                </button>
            </div>
            <div class="banner-fields">
                <div class="banner-slide-badge"><i class="bi bi-play-circle-fill"></i> SLIDE ${i+1}</div>
                <div class="banner-field-group">
                    <label>Tiêu đề chính</label>
                    <textarea rows="2" placeholder="Tiêu đề slide ${i+1}" 
                        onchange="updateHeroBannerField(${i}, 'title', this.value)">${b.title || ''}</textarea>
                </div>
                <div class="banner-field-group">
                    <label>Mô tả phụ</label>
                    <textarea rows="2" placeholder="Mô tả ngắn..."
                        onchange="updateHeroBannerField(${i}, 'subtitle', this.value)">${b.subtitle || ''}</textarea>
                </div>
                <div style="display:flex; gap:10px;">
                    <div class="banner-field-group" style="flex:1;">
                        <label>Nút bấm (văn bản)</label>
                        <input type="text" value="${b.btnText || 'Khám phá'}"
                            onchange="updateHeroBannerField(${i}, 'btnText', this.value)" placeholder="Mua ngay">
                    </div>
                    <div class="banner-field-group" style="flex:1;">
                        <label>Độ tối overlay</label>
                        <input type="text" value="${b.overlay || 'rgba(0,0,0,0.3)'}"
                            onchange="updateHeroBannerField(${i}, 'overlay', this.value)" placeholder="rgba(0,0,0,0.3)">
                    </div>
                </div>
            </div>
        </div>
    `).join('');
}

function renderSportsBanner() {
    const el = document.getElementById('sportsBannerCard');
    if (!el || !currentBanners.sports) return;
    const b = currentBanners.sports;
    el.innerHTML = `
        <div class="banner-card">
            <div style="display:flex; flex-direction:column; align-items:center; width:220px; flex-shrink:0;">
                <div class="banner-img-box" onclick="openBannerImgModal('sports', null)" title="Nhấn để đổi ảnh banner thể thao">
                    <img src="${b.imageUrl}" alt="Sports Banner" onerror="this.src='https://via.placeholder.com/400x200?text=No+Image'">
                    <div class="banner-img-overlay">
                        <i class="bi bi-camera-fill"></i>
                        <span>Đổi ảnh</span>
                    </div>
                </div>
                <button type="button" class="btn btn-outline btn-sm" onclick="openBannerImgModal('sports', null)" style="margin-top:8px; width:100%; font-size:0.78rem; padding:6px 10px;">
                    <i class="bi bi-camera-fill"></i> Đổi ảnh banner
                </button>
            </div>
            <div class="banner-fields">
                <div class="banner-slide-badge sports"><i class="bi bi-lightning-charge-fill"></i> BANNER THỂ THAO</div>
                <div class="banner-field-group">
                    <label>Tiêu đề chính</label>
                    <textarea rows="2" placeholder="Tiêu đề banner thể thao"
                        onchange="updateSportsBannerField('title', this.value)">${b.title || ''}</textarea>
                </div>
                <div class="banner-field-group">
                    <label>Mô tả phụ</label>
                    <textarea rows="2" placeholder="Mô tả ngắn..."
                        onchange="updateSportsBannerField('subtitle', this.value)">${b.subtitle || ''}</textarea>
                </div>
            </div>
        </div>
    `;
}

window.updateHeroBannerField = (index, field, value) => {
    if (!currentBanners.hero[index]) return;
    currentBanners.hero[index][field] = value;
};

window.updateSportsBannerField = (field, value) => {
    if (!currentBanners.sports) return;
    currentBanners.sports[field] = value;
};

window.openBannerImgModal = (type, index) => {
    currentEditTarget = { type, index };
    pendingImageUrl = null;
    const urlInp = document.getElementById('bannerUrlInput');
    if (urlInp) urlInp.value = '';
    const fileInp = document.getElementById('bannerFileInput');
    if (fileInp) fileInp.value = '';
    const prevBox = document.getElementById('bannerUrlPreview');
    if (prevBox) prevBox.style.display = 'none';
    const titleEl = document.getElementById('bannerImgModalTitle');
    if (titleEl) titleEl.textContent = type === 'sports' ? 'Đổi ảnh Banner Thể Thao' : `Đổi ảnh Slide ${(index || 0) + 1}`;

    if (typeof window.openModal === 'function') {
        window.openModal('bannerImgModal');
    } else {
        const m = document.getElementById('bannerImgModal');
        if (m) m.classList.add('show');
    }
};

window.closeBannerImgModal = () => {
    if (typeof window.closeModal === 'function') {
        window.closeModal('bannerImgModal');
    } else {
        const m = document.getElementById('bannerImgModal');
        if (m) m.classList.remove('show');
    }
    currentEditTarget = null;
    pendingImageUrl = null;
};

window.previewBannerUrl = () => {
    const url = document.getElementById('bannerUrlInput').value.trim();
    const previewBox = document.getElementById('bannerUrlPreview');
    const previewImg = document.getElementById('bannerUrlPreviewImg');
    if (url) {
        previewImg.src = url;
        previewBox.style.display = 'block';
        pendingImageUrl = url;
    } else {
        previewBox.style.display = 'none';
        pendingImageUrl = null;
    }
};

function compressImageToDataUrl(file, maxWidth = 1920, quality = 0.85) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onerror = reject;
        reader.onload = () => {
            const img = new Image();
            img.onerror = () => resolve(reader.result);
            img.onload = () => {
                let { width, height } = img;
                if (width > maxWidth) {
                    height = Math.round((height * maxWidth) / width);
                    width = maxWidth;
                }
                const canvas = document.createElement('canvas');
                canvas.width = width;
                canvas.height = height;
                const ctx = canvas.getContext('2d');
                ctx.drawImage(img, 0, 0, width, height);
                try {
                    const out = canvas.toDataURL('image/jpeg', quality);
                    resolve(out.length < reader.result.length ? out : reader.result);
                } catch (err) {
                    resolve(reader.result);
                }
            };
            img.src = reader.result;
        };
        reader.readAsDataURL(file);
    });
}

window.handleBannerFile = async (input) => {
    if (!input.files || !input.files[0]) return;
    const file = input.files[0];
    if (file.size > 10 * 1024 * 1024) {
        alert('Ảnh không được vượt quá 10MB');
        return;
    }

    try {
        const dataUrl = await compressImageToDataUrl(file, 1920, 0.85);
        pendingImageUrl = dataUrl;
        document.getElementById('bannerUrlPreviewImg').src = dataUrl;
        document.getElementById('bannerUrlPreview').style.display = 'block';
        document.getElementById('bannerUrlInput').value = '';
    } catch (e) {
        alert('Không thể đọc file ảnh: ' + e.message);
    }
};

window.applyBannerImage = () => {
    const urlInp = document.getElementById('bannerUrlInput');
    if (!pendingImageUrl && urlInp && urlInp.value.trim()) {
        pendingImageUrl = urlInp.value.trim();
    }
    if (!pendingImageUrl || !currentEditTarget) {
        alert('Vui lòng chọn ảnh từ máy hoặc nhập URL ảnh trước!');
        return;
    }
    const { type, index } = currentEditTarget;
    if (type === 'hero' && index !== null && currentBanners.hero[index]) {
        currentBanners.hero[index].imageUrl = pendingImageUrl;
        renderHeroBanners();
    } else if (type === 'sports' && currentBanners.sports) {
        currentBanners.sports.imageUrl = pendingImageUrl;
        renderSportsBanner();
    }
    window.closeBannerImgModal();
    const notifyFn = window.notify || ((msg) => alert(msg));
    notifyFn('Đã áp dụng ảnh mới! Nhớ nhấn "Lưu tất cả thay đổi" để lưu lên server.', 'success');
};

window.saveBanners = async () => {
    const notifyFn = window.notify || ((msg) => alert(msg));
    try {
        const res = await fetch('/api/banners', {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(currentBanners)
        });
        if (!res.ok) {
            const err = await res.json().catch(() => ({}));
            throw new Error(err.message || ('HTTP ' + res.status));
        }
        const saved = await res.json();
        currentBanners = saved;
        cacheBannersLocal(saved);
        notifyFn('✅ Đã lưu banner lên database thành công! Mọi người dùng sẽ thấy banner mới.', 'success');
    } catch (e) {
        console.error('Lỗi lưu banner:', e);
        notifyFn('❌ Lỗi lưu banner: ' + e.message, 'error');
    }
};

window.resetBannersToDefault = async () => {
    if (!confirm('Khôi phục tất cả banner về mặc định ban đầu?')) return;
    const notifyFn = window.notify || ((msg) => alert(msg));
    try {
        const res = await fetch('/api/banners/reset', { method: 'POST' });
        if (!res.ok) throw new Error('HTTP ' + res.status);
        const data = await res.json();
        currentBanners = data;
        cacheBannersLocal(data);
        renderHeroBanners();
        renderSportsBanner();
        notifyFn('Đã khôi phục tất cả banner về mặc định!', 'info');
    } catch (e) {
        notifyFn('❌ Lỗi khôi phục banner: ' + e.message, 'error');
    }
};

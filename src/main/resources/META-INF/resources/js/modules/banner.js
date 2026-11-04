// ===== Banner / Slide Manager Module =====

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

function loadBannersData() {
    try {
        const raw = localStorage.getItem(LS_KEY);
        if (raw) return JSON.parse(raw);
    } catch(e) {}
    return { hero: [...DEFAULT_HERO_BANNERS], sports: { ...DEFAULT_SPORTS_BANNER } };
}

function saveBannersData(data) {
    localStorage.setItem(LS_KEY, JSON.stringify(data));
}

let currentBanners = loadBannersData();
let currentEditTarget = null; // { type: 'hero'|'sports', index: number|null }
let pendingImageUrl = null;

export function init() {
    currentBanners = loadBannersData();
    renderHeroBanners();
    renderSportsBanner();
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
    if (!el) return;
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
    currentBanners.sports[field] = value;
};

window.openBannerImgModal = (type, index) => {
    currentEditTarget = { type, index };
    pendingImageUrl = null;
    const urlInp = document.getElementById('bannerUrlInput');
    if (urlInp) urlInp.value = '';
    const prevBox = document.getElementById('bannerUrlPreview');
    if (prevBox) prevBox.style.display = 'none';
    const titleEl = document.getElementById('bannerImgModalTitle');
    if (titleEl) titleEl.textContent = type === 'sports' ? 'Đổi ảnh Banner Thể Thao' : `Đổi ảnh Slide ${(index||0) + 1}`;
    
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

window.handleBannerFile = async (input) => {
    if (!input.files || !input.files[0]) return;
    const file = input.files[0];
    if (file.size > 5 * 1024 * 1024) {
        alert('Ảnh không được vượt quá 5MB');
        return;
    }

    // Try uploading via API
    try {
        const base64Data = await new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(reader.result);
            reader.onerror = reject;
            reader.readAsDataURL(file);
        });

        const res = await fetch('/api/products/upload', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ filename: file.name, base64Data })
        });
        const data = await res.json();
        if (data && data.url) {
            pendingImageUrl = data.url;
        } else {
            throw new Error('No URL returned');
        }
    } catch(e) {
        // Fallback: use base64 directly (stored in localStorage)
        const reader = new FileReader();
        reader.onload = () => { pendingImageUrl = reader.result; };
        reader.readAsDataURL(file);
    }

    // Show preview from file
    const objectUrl = URL.createObjectURL(file);
    document.getElementById('bannerUrlPreviewImg').src = objectUrl;
    document.getElementById('bannerUrlPreview').style.display = 'block';
    document.getElementById('bannerUrlInput').value = '';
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
    } else if (type === 'sports') {
        currentBanners.sports.imageUrl = pendingImageUrl;
        renderSportsBanner();
    }
    window.closeBannerImgModal();
    const notifyFn = window.notify || ((msg) => alert(msg));
    notifyFn('Đã áp dụng ảnh mới! Nhớ nhấn "Lưu tất cả thay đổi" để hoàn tất.', 'success');
};

window.saveBanners = () => {
    saveBannersData(currentBanners);
    // Show success notification
    const notifyFn = window.notify || ((msg) => alert(msg));
    notifyFn('✅ Đã lưu banner thành công! Vào lại trang chủ để xem thay đổi.', 'success');
};

window.resetBannersToDefault = () => {
    if (!confirm('Khôi phục tất cả banner về mặc định ban đầu?')) return;
    currentBanners = {
        hero: [...DEFAULT_HERO_BANNERS.map(b => ({...b}))],
        sports: { ...DEFAULT_SPORTS_BANNER }
    };
    saveBannersData(currentBanners);
    renderHeroBanners();
    renderSportsBanner();
    const notifyFn = window.notify || ((msg) => alert(msg));
    notifyFn('Đã khôi phục về mặc định!', 'info');
};
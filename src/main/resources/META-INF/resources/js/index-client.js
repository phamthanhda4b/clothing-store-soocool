import { doLogin, doRegister, doLogout, currentUser, checkAuth } from './auth.js';
        
        if (window.loadComponents) await window.loadComponents();

        let cart = [];
        let wishlist = [];
        let products = [];
        let suppliers = [];
        let invoicesCache = [];

        const AVAILABLE_COUPONS = [
            { code: 'VINT10', value: 10000, minOrder: 0, desc: 'Giảm 10.000đ cho mọi đơn hàng' },
            { code: 'VINT50', value: 50000, minOrder: 400000, desc: 'Giảm 50.000đ cho đơn hàng từ 400.000đ' },
            { code: 'FREESHIP', value: 20000, minOrder: 150000, desc: 'Miễn phí vận chuyển (giảm 20.000đ cho đơn từ 150.000đ)' }
        ];
        let activeCoupon = null;

        const MOCK_SPORTS_PRODUCTS = [
            {
                id: 9901,
                name: "Áo Đấu Thể Thao Pro-Fit VintSport",
                price: 350000,
                category: { name: "Đồ Thể Thao" },
                imageUrl: "https://images.unsplash.com/photo-1517838277536-f5f99be501cd?auto=format&fit=crop&q=80&w=800",
                description: "Áo đấu thể thao công nghệ dệt Dri-FIT siêu thoáng khí, co giãn 4 chiều hỗ trợ tối đa cho các buổi tập cường độ cao."
            },
            {
                id: 9902,
                name: "Quần Short Tập Gym Co Giãn MaxSpeed",
                price: 280000,
                category: { name: "Đồ Thể Thao" },
                imageUrl: "https://images.unsplash.com/photo-1517438476312-10d79c077509?auto=format&fit=crop&q=80&w=800",
                description: "Quần short tập gym tích hợp túi khóa kéo chống rơi đồ, chất liệu polyester cao cấp thấm hút mồ hôi vượt trội."
            },
            {
                id: 9903,
                name: "Áo Dynamic Running Breathable Lite",
                price: 320000,
                category: { name: "Đồ Thể Thao" },
                imageUrl: "https://images.unsplash.com/photo-1506126613408-eca07ce68773?auto=format&fit=crop&q=80&w=800",
                description: "Áo chạy bộ siêu nhẹ, có dải phản quang an toàn khi chạy ban đêm. Thiết kế ôm vừa vặn cơ thể."
            },
            {
                id: 9904,
                name: "Bộ Đồ Tập Yoga High-Elastic Flex",
                price: 490000,
                category: { name: "Đồ Thể Thao" },
                imageUrl: "https://images.unsplash.com/photo-1518611012118-696072aa579a?auto=format&fit=crop&q=80&w=800",
                description: "Bộ tập Yoga nữ co giãn đa chiều, giấu viền khéo léo mang lại sự tự tin và thoải mái tuyệt đối."
            },
            {
                id: 9905,
                name: "Áo Windbreaker Thể Thao Chống Nước",
                price: 550000,
                category: { name: "Đồ Thể Thao" },
                imageUrl: "https://images.unsplash.com/photo-1556906781-9a412961c28c?auto=format&fit=crop&q=80&w=800",
                description: "Áo khoác thể thao cản gió, chống sương mù và nước nhẹ. Thích hợp cho các hoạt động ngoài trời."
            },
            {
                id: 9906,
                name: "Quần Jogger Thể Thao SlimFit Vint",
                price: 390000,
                category: { name: "Đồ Thể Thao" },
                imageUrl: "https://images.unsplash.com/photo-1552674605-db6ffd4facb5?auto=format&fit=crop&q=80&w=800",
                description: "Quần jogger thể thao tôn dáng, cạp chun thoải mái thích hợp cả đi tập lẫn đi chơi năng động."
            },
            {
                id: 9907,
                name: "Áo Polo Thể Thao Active Cooling",
                price: 360000,
                category: { name: "Đồ Thể Thao" },
                imageUrl: "https://images.unsplash.com/photo-1581655353564-df123a1eb820?auto=format&fit=crop&q=80&w=800",
                description: "Áo polo thể thao lịch sự, chất liệu sợi làm mát tức thì, chống tia UV bảo vệ làn da."
            },
            {
                id: 9908,
                name: "Áo Tanktop Tập Gym Power-Stretch",
                price: 240000,
                category: { name: "Đồ Thể Thao" },
                imageUrl: "https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?auto=format&fit=crop&q=80&w=800",
                description: "Áo khoét nách thể thao cho nam giới tập thể hình, khoe cơ bắp khỏe khoắn và thoáng mát tối đa."
            }
        ];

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

        function getProductSlideImages(p) {
            let list = [];
            if (p.imageUrls && Array.isArray(p.imageUrls) && p.imageUrls.length > 0) {
                list = p.imageUrls.filter(u => u && typeof u === 'string' && u.trim() !== '');
            } else if (p.imageUrl && typeof p.imageUrl === 'string') {
                list = p.imageUrl.split(',').map(s => s.trim()).filter(Boolean);
            }
            if (list.length === 0) {
                list = ['https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&q=80&w=800'];
            }
            if (list.length === 1) {
                const catName = (p.category ? (p.category.name || p.category) : '').toLowerCase();
                const base = list[0];
                if (catName.includes('thao') || catName.includes('sport')) {
                    list = [
                        base,
                        "https://images.unsplash.com/photo-1517438476312-10d79c077509?auto=format&fit=crop&q=80&w=800",
                        "https://images.unsplash.com/photo-1506126613408-eca07ce68773?auto=format&fit=crop&q=80&w=800",
                        "https://images.unsplash.com/photo-1552674605-db6ffd4facb5?auto=format&fit=crop&q=80&w=800"
                    ];
                } else if (catName.includes('quan') || catName.includes('jean') || catName.includes('pant')) {
                    list = [
                        base,
                        "https://images.unsplash.com/photo-1541099649105-f69ad21f3246?auto=format&fit=crop&q=80&w=800",
                        "https://images.unsplash.com/photo-1473966968600-fa801b869a1a?auto=format&fit=crop&q=80&w=800",
                        "https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?auto=format&fit=crop&q=80&w=800"
                    ];
                } else if (catName.includes('ao') || catName.includes('shirt')) {
                    list = [
                        base,
                        "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&q=80&w=800",
                        "https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?auto=format&fit=crop&q=80&w=800",
                        "https://images.unsplash.com/photo-1596755094514-f87e32f85e2c?auto=format&fit=crop&q=80&w=800"
                    ];
                } else {
                    list = [
                        base,
                        "https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&q=80&w=800",
                        "https://images.unsplash.com/photo-1539109136881-3be0616acf4b?auto=format&fit=crop&q=80&w=800",
                        "https://images.unsplash.com/photo-1558769132-cb1aea458c5e?auto=format&fit=crop&q=80&w=800"
                    ];
                }
            }
            return list;
        }

        const cardSlideTimers = new WeakMap();

        window.startCardSlide = (card) => {
            if (!card) return;
            const imgEl = card.querySelector('.product-img img');
            if (!imgEl) return;

            let images = [];
            try {
                const raw = card.dataset.images;
                if (raw) images = JSON.parse(decodeURIComponent(raw));
            } catch (e) {}

            if (!Array.isArray(images) || images.length <= 1) return;

            if (cardSlideTimers.has(card)) {
                clearInterval(cardSlideTimers.get(card));
            }

            let currentIndex = parseInt(card.dataset.slideIndex || '0', 10);
            if (isNaN(currentIndex)) currentIndex = 0;

            const timer = setInterval(() => {
                currentIndex = (currentIndex + 1) % images.length;
                card.dataset.slideIndex = currentIndex;
                const nextSrc = images[currentIndex];

                imgEl.style.opacity = '0.7';
                setTimeout(() => {
                    imgEl.src = nextSrc;
                    imgEl.style.opacity = '1';
                }, 120);

                const dots = card.querySelectorAll('.card-img-dot');
                dots.forEach((dot, idx) => {
                    if (idx === currentIndex) dot.classList.add('active');
                    else dot.classList.remove('active');
                });
            }, 2000);

            cardSlideTimers.set(card, timer);
        };

        window.stopCardSlide = (card) => {
            if (!card) return;
            if (cardSlideTimers.has(card)) {
                clearInterval(cardSlideTimers.get(card));
                cardSlideTimers.delete(card);
            }
            card.dataset.slideIndex = '0';

            const imgEl = card.querySelector('.product-img img');
            if (!imgEl) return;

            let images = [];
            try {
                const raw = card.dataset.images;
                if (raw) images = JSON.parse(decodeURIComponent(raw));
            } catch (e) {}

            if (Array.isArray(images) && images.length > 0) {
                imgEl.src = images[0];
                imgEl.style.opacity = '1';
            }

            const dots = card.querySelectorAll('.card-img-dot');
            dots.forEach((dot, idx) => {
                if (idx === 0) dot.classList.add('active');
                else dot.classList.remove('active');
            });
        };

        window.renderSportsProducts = () => {
            const track = document.getElementById('sportsCarouselTrack');
            if (!track) return;
            
            // CHỈ hiển thị các sản phẩm thuộc danh mục Thể Thao
            let sportsList = [];
            if (products && products.length > 0) {
                sportsList = products.filter(p => isSportsCategory(p.category));
            }

            const listToRender = (sportsList.length > 0) 
                ? sportsList 
                : MOCK_SPORTS_PRODUCTS.filter(p => isSportsCategory(p.category));

            if (listToRender.length === 0) {
                track.innerHTML = `
                    <div style="padding: 40px 20px; text-align: center; color: #64748b; font-size: 0.95rem; width: 100%;">
                        Chưa có sản phẩm nào thuộc danh mục <strong>Đồ Thể Thao</strong>.
                    </div>
                `;
                return;
            }

            // Đảm bảo đủ số lượng để tạo vòng tuần hoàn vô tận mượt mà
            let baseList = [...listToRender];
            while (baseList.length < 4) {
                baseList = baseList.concat(listToRender);
            }

            // Tạo 3 sets liên tiếp: [Set 0: bản sao trước] [Set 1: bộ chính] [Set 2: bản sao sau]
            const loopedProducts = [
                ...baseList.map(p => ({ ...p, _setIndex: 0 })),
                ...baseList.map(p => ({ ...p, _setIndex: 1 })),
                ...baseList.map(p => ({ ...p, _setIndex: 2 }))
            ];

            track.innerHTML = loopedProducts.map(p => {
                const pPrice = typeof p.price === 'number' ? p.price : parseFloat(p.price) || 0;
                const pImages = getProductSlideImages(p);
                const pImg = pImages[0];
                const imagesAttr = encodeURIComponent(JSON.stringify(pImages));
                const catName = p.category ? (p.category.name || p.category) : 'ĐỒ THỂ THAO';
                return `
                <div class="product-card" data-set="${p._setIndex}" 
                     data-images="${imagesAttr}" 
                     onmouseenter="startCardSlide(this)" 
                     onmouseleave="stopCardSlide(this)" 
                     onclick="showProductDetail(${p.id})">
                    <div class="hot-badge" style="background: linear-gradient(135deg, #10b981, #059669); box-shadow: 0 4px 12px rgba(16, 185, 129, 0.35);">⚡ VINT SPORTS</div>
                    <div class="product-img">
                        <img src="${pImg}" alt="${p.name}" onerror="this.src='https://images.unsplash.com/photo-1517838277536-f5f99be501cd?auto=format&fit=crop&q=80&w=800'">
                        <div class="card-img-dots">
                            ${pImages.map((_, i) => `<span class="card-img-dot ${i === 0 ? 'active' : ''}"></span>`).join('')}
                        </div>
                    </div>
                    <div class="product-info">
                        <div class="category">${catName.toUpperCase()}</div>
                        <h4 class="name">${p.name}</h4>
                        <p class="price">${pPrice.toLocaleString()}đ</p>
                    </div>
                </div>
            `}).join('');

            // Cập nhật khoảng cách đo đạc và định vị ban đầu vào Set 1
            setTimeout(() => {
                window.updateSportsCarouselMetrics();
            }, 50);
        };

        window.updateSportsCarouselMetrics = () => {
            const track = document.getElementById('sportsCarouselTrack');
            if (!track) return;
            const first0 = track.querySelector('.product-card[data-set="0"]');
            const first1 = track.querySelector('.product-card[data-set="1"]');
            if (first0 && first1) {
                const oneSetWidth = first1.offsetLeft - first0.offsetLeft;
                if (oneSetWidth > 0) {
                    track.dataset.oneSetWidth = oneSetWidth;
                    if (!track.dataset.hasInitializedPosition || track.scrollLeft < 10) {
                        track.scrollLeft = oneSetWidth;
                        track.dataset.hasInitializedPosition = 'true';
                    }
                }
            }
        };
        window.addEventListener('resize', () => {
            if (window.updateSportsCarouselMetrics) window.updateSportsCarouselMetrics();
        });

        window.scrollSportsCarousel = (direction) => {
            const track = document.getElementById('sportsCarouselTrack');
            if (!track) return;
            
            const oneSetWidth = parseFloat(track.dataset.oneSetWidth) || 0;
            const scrollAmount = track.clientWidth * 0.85;

            // Xử lý tuần hoàn vô hạn: nếu chuẩn bị vượt ngưỡng thì âm thầm điều chỉnh set
            if (oneSetWidth > 0) {
                if (direction > 0 && track.scrollLeft >= oneSetWidth * 1.8) {
                    track.scrollLeft -= oneSetWidth;
                } else if (direction < 0 && track.scrollLeft <= oneSetWidth * 0.2) {
                    track.scrollLeft += oneSetWidth;
                }
            }

            track.scrollBy({ left: direction * scrollAmount, behavior: 'smooth' });
        };

        let currentProduct = null;
        let selectedSize = null;
        let selectedColor = null;
        let currentInvForReturn = null;
        
        let currentSlide = 1;
        let slideInterval;
        let isSlideTransitioning = false;
        let isHeroHovered = false;
        const HERO_AUTOPLAY_MS = 5500;

        function setActiveSlideClass(index, instant = false) {
            const track = document.getElementById('heroTrack');
            if (!track) return;
            const slides = track.querySelectorAll('.hero-slide');
            slides.forEach((s, i) => {
                if (instant) s.classList.add('no-anim');
                else s.classList.remove('no-anim');
                s.classList.toggle('is-active', i === index);
            });
            if (instant) {
                void track.offsetWidth;
                slides.forEach(s => s.classList.remove('no-anim'));
            }
        }

        function setupHeroTrack() {
            const track = document.getElementById('heroTrack');
            if (!track || track.dataset.cloned) return;

            const originalSlides = Array.from(track.querySelectorAll('.hero-slide'));
            if (originalSlides.length < 2) return;

            track.dataset.cloned = 'true';

            // Clone last slide and prepend to beginning
            const lastSlideClone = originalSlides[originalSlides.length - 1].cloneNode(true);
            lastSlideClone.classList.add('hero-slide-clone');
            lastSlideClone.classList.remove('is-active');
            track.insertBefore(lastSlideClone, originalSlides[0]);

            // Clone first slide and append to end
            const firstSlideClone = originalSlides[0].cloneNode(true);
            firstSlideClone.classList.add('hero-slide-clone');
            firstSlideClone.classList.remove('is-active');
            track.appendChild(firstSlideClone);

            // Initial position is Slide 1 (index 1)
            currentSlide = 1;
            track.style.transition = 'none';
            track.style.transform = `translate3d(-${currentSlide * 100}%, 0, 0)`;
            setActiveSlideClass(currentSlide, false);

            track.addEventListener('transitionend', handleLoopReset);

            const heroSection = document.querySelector('.hero');
            if (heroSection && !heroSection.dataset.hoverBound) {
                heroSection.dataset.hoverBound = 'true';
                heroSection.addEventListener('mouseenter', () => {
                    isHeroHovered = true;
                    heroSection.classList.add('is-paused');
                });
                heroSection.addEventListener('mouseleave', () => {
                    isHeroHovered = false;
                    heroSection.classList.remove('is-paused');
                });
            }

            updateDots(true);
        }

        function handleLoopReset(e) {
            const track = document.getElementById('heroTrack');
            if (!track) return;
            if (e && (e.target !== track || e.propertyName !== 'transform')) return;

            const totalSlides = track.querySelectorAll('.hero-slide').length;
            const realCount = totalSlides - 2;

            if (currentSlide >= totalSlides - 1) { // Reached first slide clone at end
                currentSlide = 1;
                track.style.transition = 'none';
                track.style.transform = `translate3d(-${currentSlide * 100}%, 0, 0)`;
                setActiveSlideClass(currentSlide, true);
            } else if (currentSlide <= 0) { // Reached last slide clone at start
                currentSlide = realCount;
                track.style.transition = 'none';
                track.style.transform = `translate3d(-${currentSlide * 100}%, 0, 0)`;
                setActiveSlideClass(currentSlide, true);
            }
            isSlideTransitioning = false;
            updateDots(false);
        }

        function updateDots(restartProgress = true) {
            const dots = document.querySelectorAll('.hero-dot');
            if (dots.length === 0) return;
            let realIdx = 0;
            if (currentSlide >= 1 && currentSlide <= 3) {
                realIdx = currentSlide - 1;
            } else if (currentSlide >= 4) {
                realIdx = 0;
            } else if (currentSlide <= 0) {
                realIdx = 2;
            }
            dots.forEach((d, i) => {
                const isActive = i === realIdx;
                if (restartProgress && isActive) {
                    d.classList.remove('active');
                    void d.offsetWidth;
                }
                d.classList.toggle('active', isActive);
            });
        }

        function moveToSlide(index, smooth = true) {
            const track = document.getElementById('heroTrack');
            if (!track) return;

            const totalSlides = track.querySelectorAll('.hero-slide').length;
            const clampedIndex = Math.max(0, Math.min(totalSlides - 1, index));

            currentSlide = clampedIndex;
            updateDots(true);

            if (smooth) {
                isSlideTransitioning = true;
                track.style.transition = 'transform 0.9s cubic-bezier(0.22, 1, 0.36, 1)';
            } else {
                isSlideTransitioning = false;
                track.style.transition = 'none';
            }
            track.style.transform = `translate3d(-${currentSlide * 100}%, 0, 0)`;
            setActiveSlideClass(currentSlide, !smooth);

            // Safety fallback in case transitionend is skipped
            if (smooth) {
                clearTimeout(track._transitionFallback);
                track._transitionFallback = setTimeout(() => {
                    if (isSlideTransitioning) handleLoopReset();
                }, 980);
            }
        }

        window.changeSlide = (direction) => {
            if (isSlideTransitioning) return;
            moveToSlide(currentSlide + direction, true);
            resetSlideInterval();
        };

        window.goToSlide = (dotIndex) => {
            if (isSlideTransitioning) return;
            if (currentSlide === dotIndex + 1) return;
            moveToSlide(dotIndex + 1, true);
            resetSlideInterval();
        };

        function resetSlideInterval() {
            clearInterval(slideInterval);
            slideInterval = setInterval(() => {
                const heroSection = document.querySelector('.hero');
                if (document.hidden || isHeroHovered || isSlideTransitioning) return;
                if (heroSection && heroSection.classList.contains('is-dragging')) return;
                moveToSlide(currentSlide + 1, true);
            }, HERO_AUTOPLAY_MS);
        }

        setupHeroTrack();
        resetSlideInterval();

        // Mouse drag and touch swipe support for Hero Banner
        function initHeroDragSwipe() {
            const heroSection = document.querySelector('.hero');
            const track = document.getElementById('heroTrack');
            if (!heroSection || !track) return;
            if (heroSection.dataset.dragInitialized) return;
            heroSection.dataset.dragInitialized = 'true';

            let startX = 0;
            let currentX = 0;
            let isDragging = false;
            let hasDragged = false;
            const threshold = 50;

            heroSection.style.cursor = 'grab';

            // Prevent native browser dragging of background images/text
            heroSection.addEventListener('dragstart', (e) => e.preventDefault());

            const onStart = (clientX, target) => {
                if (target.closest('.hero-nav, .hero-dot')) return;
                isDragging = true;
                hasDragged = false;
                startX = clientX;
                currentX = clientX;
                heroSection.style.cursor = 'grabbing';
                heroSection.classList.add('is-dragging');
                track.style.transition = 'none'; // Instant follow without lag
                clearInterval(slideInterval);
            };

            const onMove = (clientX) => {
                if (!isDragging) return;
                currentX = clientX;
                let diff = currentX - startX;
                const heroWidth = heroSection.clientWidth || window.innerWidth;

                if (Math.abs(diff) > 5) {
                    hasDragged = true;
                }

                const currentPercent = -currentSlide * 100;
                const diffPercent = (diff / heroWidth) * 100;
                track.style.transform = `translate3d(${currentPercent + diffPercent}%, 0, 0)`;
            };

            const onEnd = () => {
                if (!isDragging) return;
                isDragging = false;
                heroSection.style.cursor = 'grab';
                heroSection.classList.remove('is-dragging');

                const diff = currentX - startX;

                if (Math.abs(diff) > threshold) {
                    if (diff < 0) {
                        moveToSlide(currentSlide + 1, true);
                    } else {
                        moveToSlide(currentSlide - 1, true);
                    }
                } else {
                    moveToSlide(currentSlide, true);
                }
                resetSlideInterval();
            };

            // Mouse events
            heroSection.addEventListener('mousedown', (e) => {
                onStart(e.clientX, e.target);
            });

            window.addEventListener('mousemove', (e) => {
                onMove(e.clientX);
            });

            window.addEventListener('mouseup', () => {
                onEnd();
            });

            // Prevent link click when dragging
            heroSection.addEventListener('click', (e) => {
                if (hasDragged) {
                    e.preventDefault();
                    e.stopPropagation();
                    hasDragged = false;
                }
            }, true);

            // Touch events for mobile/tablet
            heroSection.addEventListener('touchstart', (e) => {
                if (e.touches.length > 0) {
                    onStart(e.touches[0].clientX, e.target);
                }
            }, { passive: true });

            heroSection.addEventListener('touchmove', (e) => {
                if (e.touches.length > 0) {
                    onMove(e.touches[0].clientX);
                }
            }, { passive: true });

            heroSection.addEventListener('touchend', () => {
                onEnd();
            });

            heroSection.addEventListener('touchcancel', () => {
                onEnd();
            });

            // Pause auto-slide when mouse is hovering
            heroSection.addEventListener('mouseenter', () => {
                clearInterval(slideInterval);
            });

            heroSection.addEventListener('mouseleave', () => {
                if (!isDragging) resetSlideInterval();
            });
        }
        initHeroDragSwipe();

        function initSportsCarouselDrag() {
            const track = document.getElementById('sportsCarouselTrack');
            if (!track || track.dataset.dragInitialized) return;
            track.dataset.dragInitialized = 'true';

            let isDown = false;
            let startX = 0;
            let initialScrollLeft = 0;
            let hasMoved = false;
            let sportsScrollTimer = null;

            track.style.cursor = 'grab';

            const onDragStart = (pageX, target) => {
                if (target && target.closest('button, a, input, select')) return;
                isDown = true;
                hasMoved = false;
                track.dataset.isDragging = 'true';
                startX = pageX - track.offsetLeft;
                initialScrollLeft = track.scrollLeft;
                track.style.cursor = 'grabbing';
                track.style.scrollBehavior = 'auto';
            };

            const onDragMove = (pageX) => {
                if (!isDown) return;
                const x = pageX - track.offsetLeft;
                const walk = (x - startX) * 1.4;
                if (Math.abs(walk) > 5) hasMoved = true;
                
                let targetScroll = initialScrollLeft - walk;
                const oneSetWidth = parseFloat(track.dataset.oneSetWidth) || 0;
                
                // Vòng lặp tuần hoàn vô tận ngay trong lúc kéo chuột/vuốt tay:
                if (oneSetWidth > 0) {
                    if (targetScroll >= oneSetWidth * 2) {
                        targetScroll -= oneSetWidth;
                        initialScrollLeft -= oneSetWidth;
                    } else if (targetScroll <= 0) {
                        targetScroll += oneSetWidth;
                        initialScrollLeft += oneSetWidth;
                    }
                }
                track.scrollLeft = targetScroll;
            };

            const onDragEnd = () => {
                if (!isDown) return;
                isDown = false;
                delete track.dataset.isDragging;
                track.style.cursor = 'grab';
                track.style.scrollBehavior = 'smooth';
            };

            // Mouse events
            track.addEventListener('mousedown', (e) => onDragStart(e.pageX, e.target));
            window.addEventListener('mousemove', (e) => onDragMove(e.pageX));
            window.addEventListener('mouseup', onDragEnd);

            // Touch events for mobile
            track.addEventListener('touchstart', (e) => {
                if (e.touches.length > 0) onDragStart(e.touches[0].pageX, e.target);
            }, { passive: true });
            track.addEventListener('touchmove', (e) => {
                if (e.touches.length > 0) onDragMove(e.touches[0].pageX);
            }, { passive: true });
            track.addEventListener('touchend', onDragEnd);
            track.addEventListener('touchcancel', onDragEnd);

            // Debounced scroll listener đưa về vùng an toàn Set 1 khi dừng cuộn
            track.addEventListener('scroll', () => {
                if (track.dataset.isDragging === 'true') return;
                clearTimeout(sportsScrollTimer);
                sportsScrollTimer = setTimeout(() => {
                    const oneSetWidth = parseFloat(track.dataset.oneSetWidth) || 0;
                    if (oneSetWidth <= 0) return;
                    if (track.scrollLeft >= oneSetWidth * 1.8) {
                        track.scrollLeft -= oneSetWidth;
                    } else if (track.scrollLeft <= oneSetWidth * 0.2) {
                        track.scrollLeft += oneSetWidth;
                    }
                }, 150);
            }, { passive: true });

            track.addEventListener('click', (e) => {
                if (hasMoved) {
                    e.preventDefault();
                    e.stopPropagation();
                    hasMoved = false;
                }
            }, true);
        }
        initSportsCarouselDrag();

        function applyBannerToSlideElement(el, b) {
            if (!el || !b) return;
            const overlay = b.overlay || '';
            if (b.imageUrl) {
                let bgEl = el.querySelector('.hero-bg');
                if (!bgEl) {
                    bgEl = document.createElement('div');
                    bgEl.className = 'hero-bg';
                    el.prepend(bgEl);
                }
                bgEl.style.backgroundImage = overlay ? `linear-gradient(${overlay}, ${overlay}), url('${b.imageUrl}')` : `url('${b.imageUrl}')`;
            }
            const h2 = el.querySelector('.hero-content h2');
            if (h2) {
                // Giữ min-height = 2 dòng (font 4rem, line-height 1.1) để nút không bị nhảy
                h2.style.minHeight = 'calc(2 * 4rem * 1.1)';
                if (b.title && b.title.trim() !== '') {
                    h2.innerHTML = b.title.replace(/\n/g, '<br>');
                    h2.style.visibility = '';
                    h2.style.color = 'white';
                } else if (b.title !== undefined) {
                    h2.innerHTML = '\u00a0';
                    h2.style.visibility = 'hidden';
                    h2.style.color = 'transparent';
                }
            }
            const p = el.querySelector('.hero-content p');
            if (p) {
                if (b.subtitle && b.subtitle.trim() !== '') {
                    p.textContent = b.subtitle;
                    p.style.visibility = '';
                    p.style.color = 'white';
                } else if (b.subtitle !== undefined) {
                    p.textContent = '\u00a0';
                    p.style.visibility = 'hidden';
                    p.style.color = 'transparent';
                }
            }
            const btn = el.querySelector('.hero-content .btn-shop');
            if (btn) {
                if (b.btnText && b.btnText.trim() !== '') {
                    btn.textContent = b.btnText;
                    btn.style.visibility = '';
                    btn.style.opacity = '';
                    btn.style.pointerEvents = '';
                } else if (b.btnText !== undefined) {
                    btn.textContent = '\u00a0';
                    btn.style.visibility = 'hidden';
                    btn.style.opacity = '0';
                    btn.style.pointerEvents = 'none';
                }
            }
        }

        function applyBannerConfig(config) {
            if (!config) return;
            try {
                // Hero slides
                if (Array.isArray(config.hero) && config.hero.length > 0) {
                    const slideEls = document.querySelectorAll('.hero-slide');
                    if (slideEls.length >= 5 && config.hero.length >= 3) {
                        applyBannerToSlideElement(slideEls[0], config.hero[2]);
                        applyBannerToSlideElement(slideEls[1], config.hero[0]);
                        applyBannerToSlideElement(slideEls[2], config.hero[1]);
                        applyBannerToSlideElement(slideEls[3], config.hero[2]);
                        applyBannerToSlideElement(slideEls[4], config.hero[0]);
                    } else {
                        config.hero.forEach((b, i) => {
                            applyBannerToSlideElement(slideEls[i], b);
                        });
                    }
                }

                // Sports banner
                if (config.sports) {
                    const b = config.sports;
                    const container = document.getElementById('sportsBannerContainer');
                    if (container) {
                        const img = container.querySelector('.sports-banner-image img');
                        if (img && b.imageUrl) {
                            img.src = b.imageUrl;
                        }
                        const h2 = container.querySelector('.sports-banner-content h2');
                        if (h2) {
                            if (b.title && b.title.trim() !== '') {
                                h2.textContent = b.title;
                                h2.style.visibility = '';
                                h2.style.color = '';
                            } else if (b.title !== undefined) {
                                h2.textContent = '\u00a0';
                                h2.style.visibility = 'hidden';
                                h2.style.color = 'transparent';
                            }
                        }
                        const p = container.querySelector('.sports-banner-content p');
                        if (p) {
                            if (b.subtitle && b.subtitle.trim() !== '') {
                                p.textContent = b.subtitle;
                                p.style.visibility = '';
                                p.style.color = '';
                            } else if (b.subtitle !== undefined) {
                                p.textContent = '\u00a0';
                                p.style.visibility = 'hidden';
                                p.style.color = 'transparent';
                            }
                        }
                    }
                }
            } catch (e) {
                console.error('Lỗi hiển thị banner:', e);
            }
        }

        function applyBannersFromStorage() {
            try {
                const raw = localStorage.getItem('vf_banners');
                if (raw) applyBannerConfig(JSON.parse(raw));
            } catch (e) {
                console.error('Lỗi load banner cache:', e);
            }
        }

        async function loadBannersFromServer() {
            try {
                const res = await fetch('/api/banners');
                if (res.ok) {
                    const data = await res.json();
                    if (data) {
                        applyBannerConfig(data);
                        try { localStorage.setItem('vf_banners', JSON.stringify(data)); } catch (e) {}
                    }
                }
            } catch (e) {
                console.error('Lỗi load banner từ server:', e);
            }
        }

        applyBannersFromStorage();
        loadBannersFromServer();
        window.addEventListener('storage', (e) => {
            if (e.key === 'vf_banners') applyBannersFromStorage();
        });

        window.loadInitialData = async () => {
            try {
                const [pRes, sRes, cRes] = await Promise.all([
                    fetch('/api/products'),
                    fetch('/api/suppliers'),
                    fetch('/api/categories')
                ]);
                products = (await pRes.json()) || [];
                
                // MOCK DATA IF EMPTY
                if (products.length === 0) {
                    products = [
                        { id: 101, name: "Áo Sơ Mi Oxford Nam", price: 350000, stock: 2, category: {name: "Áo"}, imageUrl: "https://images.unsplash.com/photo-1596755094514-f87e32f85e2c?auto=format&fit=crop&q=80&w=600" },
                        { id: 102, name: "Quần Jeans Nữ Dáng Suông", price: 420000, stock: 15, category: {name: "Quần"}, imageUrl: "https://images.unsplash.com/photo-1541099649105-f69ad21f3246?auto=format&fit=crop&q=80&w=600" },
                        { id: 103, name: "Đồ Bộ Lụa Mặc Nhà", price: 280000, stock: 1, category: {name: "Đồ bộ"}, imageUrl: "https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?auto=format&fit=crop&q=80&w=600" },
                        { id: 104, name: "Áo Thun Unisex Cotton", price: 150000, stock: 25, category: {name: "Áo"}, imageUrl: "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&q=80&w=600" },
                        { id: 105, name: "Quần Tây Nam Thanh Lịch", price: 450000, stock: 8, category: {name: "Quần"}, imageUrl: "https://images.unsplash.com/photo-1473966968600-fa801b869a1a?auto=format&fit=crop&q=80&w=600" },
                        { id: 106, name: "Áo Khoác Blazer Basic", price: 550000, stock: 3, category: {name: "Áo"}, imageUrl: "https://images.unsplash.com/photo-1548624149-f9b1859aa7d0?auto=format&fit=crop&q=80&w=600" }
                    ];
                }

                // Ensure sports products are integrated into products catalog
                const hasSportsInProds = products.some(p => isSportsCategory(p.category));
                if (!hasSportsInProds) {
                    MOCK_SPORTS_PRODUCTS.forEach(sp => {
                        if (!products.some(x => x.id === sp.id || x.name === sp.name)) {
                            products.push({
                                ...sp,
                                category: { id: 999, name: "Đồ Thể Thao" },
                                stock: 60,
                                variants: [
                                    { id: sp.id + 1, size: 'M', color: 'Đen', stock: 20 },
                                    { id: sp.id + 2, size: 'L', color: 'Xanh Navy', stock: 20 },
                                    { id: sp.id + 3, size: 'XL', color: 'Xám', stock: 20 }
                                ]
                            });
                        }
                    });
                }

                suppliers = (await sRes.json()) || [];
                let categories = (await cRes.json()) || [];
                if (!Array.isArray(categories)) categories = [];
                if (!categories.some(c => c.name === "Đồ Thể Thao")) {
                    categories.push({
                        id: 999,
                        name: "Đồ Thể Thao",
                        description: "Bộ sưu tập trang phục thể thao chuyên dụng",
                        imageUrl: "https://images.unsplash.com/photo-1517838277536-f5f99be501cd?auto=format&fit=crop&q=80&w=800",
                        productCount: MOCK_SPORTS_PRODUCTS.length
                    });
                }
                
                const supSel = document.getElementById('supplierFilter');
                if (supSel) {
                    supSel.innerHTML = '<option value="all">Tất cả hãng</option>' + 
                        suppliers.map(s => `<option value="${s.id}">${s.name}</option>`).join('');
                }

                const catSel = document.getElementById('categoryFilter');
                if (catSel) {
                    catSel.innerHTML = '<option value="all">Tất cả</option>' + 
                        categories.map(c => `<option value="${c.name}">${c.name}</option>`).join('');
                }

                // Populate Header Dropdown Categories List
                const headerCatList = document.getElementById('headerCategoriesList');
                if (headerCatList && categories) {
                    const activeHeaderCats = categories.filter(c => c.productCount === undefined || c.productCount > 0);
                    headerCatList.innerHTML = activeHeaderCats.map(c => `
                        <a href="#products" onclick="selectCoolmateCategory('${c.name}')">
                            <i class="bi bi-tag-fill" style="font-size: 0.75rem; color: #888;"></i> ${c.name}
                        </a>
                    `).join('');
                }

                // Render Coolmate-Style Category Showcase Grid
                renderCoolmateCategories(categories);
                
                // Render Sidebar New Products
                const sidebarNewEl = document.getElementById('sidebarNewProducts');
                if (sidebarNewEl && products.length > 0) {
                    const newProds = products.filter(p => p.stock > 0).slice(-3).reverse();
                    sidebarNewEl.innerHTML = newProds.map(p => `
                        <div class="sidebar-product" onclick="showProductDetail(${p.id})">
                            <img src="${p.imageUrl || 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=100'}" 
                                 alt="${p.name}"
                                 onerror="if (this.src !== 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=100') { this.src = '${p.imageUrls && p.imageUrls.length > 1 ? p.imageUrls[1] : 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=100'}'; }">
                            <div class="sidebar-product-info">
                                <div class="sidebar-product-name">${p.name}</div>
                                <div class="sidebar-product-price">${p.price.toLocaleString()}đ</div>
                            </div>
                        </div>
                    `).join('');
                }
                
                loadWishlist();
                applyBannersFromStorage();
                loadBannersFromServer();
                initHeroDragSwipe();
                applyFilters();
            } catch (err) {
                console.error("Lỗi tải dữ liệu:", err);
            }
        };

        let currentPage = 1;
        const ITEMS_PER_PAGE = 12;

        window.setPricePreset = (min, max, btn) => {
            document.querySelectorAll('.price-chip').forEach(c => c.classList.remove('active'));
            if (btn) btn.classList.add('active');
            const minEl = document.getElementById('minPrice');
            const maxEl = document.getElementById('maxPrice');
            if (minEl) minEl.value = (min !== null && min !== undefined && min !== 0) ? min : (min === 0 ? '' : '');
            if (maxEl) maxEl.value = (max !== null && max !== undefined) ? max : '';
            if (min === 0) minEl.value = '';
            applyFilters();
        };

        window.clearPriceChips = () => {
            document.querySelectorAll('.price-chip').forEach(c => c.classList.remove('active'));
        };

        window.resetAllFilters = () => {
            if (document.getElementById('categoryFilter')) document.getElementById('categoryFilter').value = 'all';
            if (document.getElementById('supplierFilter')) document.getElementById('supplierFilter').value = 'all';
            if (document.getElementById('minPrice')) document.getElementById('minPrice').value = '';
            if (document.getElementById('maxPrice')) document.getElementById('maxPrice').value = '';
            if (document.getElementById('bestSellerFilter')) document.getElementById('bestSellerFilter').checked = false;
            if (document.getElementById('sortFilter')) document.getElementById('sortFilter').value = 'default';
            if (document.getElementById('searchInput')) document.getElementById('searchInput').value = '';
            window.clearPriceChips();
            applyFilters();
        };

        window.applyFilters = (resetPage = true) => {
            const grid = document.getElementById('productGrid');
            const paginationEl = document.getElementById('pagination');
            if (!grid) return;

            if (resetPage) {
                currentPage = 1;
            }

            const searchRaw = document.getElementById('searchInput') ? document.getElementById('searchInput').value : '';
            const search = searchRaw.toLowerCase().trim();

            if (search.length > 0 && search.length < 2) {
                grid.innerHTML = '<p style="text-align:center;padding:60px;color:var(--text-muted)">Vui lòng nhập từ 2 ký tự trở lên để tìm kiếm chính xác.</p>';
                if (paginationEl) paginationEl.innerHTML = '';
                return;
            }

            const catEl = document.getElementById('categoryFilter');
            const supEl = document.getElementById('supplierFilter');
            const minPEl = document.getElementById('minPrice');
            const maxPEl = document.getElementById('maxPrice');
            const bestSelEl = document.getElementById('bestSellerFilter');
            const sortEl = document.getElementById('sortFilter');

            const category = catEl ? catEl.value : 'all';
            const supplier = supEl ? supEl.value : 'all';
            const minP = minPEl ? minPEl.value : '';
            const maxP = maxPEl ? maxPEl.value : '';
            const isBestSeller = bestSelEl ? bestSelEl.checked : false;
            const sortVal = sortEl ? sortEl.value : 'default';

            // Render Active Filter Tags
            const tagsContainer = document.getElementById('activeFilterTags');
            if (tagsContainer) {
                let tagsHtml = '';
                if (category !== 'all') {
                    tagsHtml += `<span class="active-tag" onclick="document.getElementById('categoryFilter').value='all'; applyFilters();">Danh mục: ${category} <span class="close-x">×</span></span>`;
                }
                if (supplier !== 'all') {
                    const supText = supEl ? (supEl.options[supEl.selectedIndex] ? supEl.options[supEl.selectedIndex].text : supplier) : supplier;
                    tagsHtml += `<span class="active-tag" onclick="document.getElementById('supplierFilter').value='all'; applyFilters();">Hãng: ${supText} <span class="close-x">×</span></span>`;
                }
                if (minP || maxP) {
                    const pText = (minP ? parseFloat(minP).toLocaleString() + 'đ' : '0đ') + ' - ' + (maxP ? parseFloat(maxP).toLocaleString() + 'đ' : '∞');
                    tagsHtml += `<span class="active-tag" onclick="document.getElementById('minPrice').value=''; document.getElementById('maxPrice').value=''; clearPriceChips(); applyFilters();">Giá: ${pText} <span class="close-x">×</span></span>`;
                }
                if (isBestSeller) {
                    tagsHtml += `<span class="active-tag" onclick="document.getElementById('bestSellerFilter').checked=false; applyFilters();">🔥 Bán chạy <span class="close-x">×</span></span>`;
                }
                if (search) {
                    tagsHtml += `<span class="active-tag" onclick="document.getElementById('searchInput').value=''; applyFilters();">Từ khóa: "${search}" <span class="close-x">×</span></span>`;
                }

                if (tagsHtml) {
                    tagsContainer.innerHTML = tagsHtml;
                    tagsContainer.style.display = 'flex';
                } else {
                    tagsContainer.style.display = 'none';
                }
            }

            // Xác định top 4 sản phẩm bán chạy nhất (tồn kho thấp nhất), không bao gồm Thời Trang Nam
            const top4Ids = [...products]
                .filter(p => p.category && p.category.name !== "Thời Trang Nam")
                .sort((a, b) => a.stock - b.stock).slice(0, 4).map(x => x.id);

            let filtered = products.filter(p => {
                let match = true;
                if (search && !p.name.toLowerCase().includes(search)) match = false;
                if (category !== 'all' && (!p.category || p.category.name !== category)) match = false;
                if (supplier !== 'all' && (!p.supplier || p.supplier.id != supplier)) match = false;
                if (minP && p.price < parseFloat(minP)) match = false;
                if (maxP && p.price > parseFloat(maxP)) match = false;
                if (isBestSeller && !top4Ids.includes(p.id) && !p.name.includes("Áo dài cách tân nữ")) match = false;
                return match;
            });

            // Sắp xếp tùy chọn
            if (sortVal === 'price-asc') {
                filtered.sort((a, b) => a.price - b.price);
            } else if (sortVal === 'price-desc') {
                filtered.sort((a, b) => b.price - a.price);
            } else if (sortVal === 'name-asc') {
                filtered.sort((a, b) => a.name.localeCompare(b.name, 'vi'));
            } else if (sortVal === 'name-desc') {
                filtered.sort((a, b) => b.name.localeCompare(a.name, 'vi'));
            } else {
                // Default priority sorting
                filtered.sort((a, b) => {
                    const aTarget = a.name.includes("Áo dài cách tân nữ");
                    const bTarget = b.name.includes("Áo dài cách tân nữ");
                    if (aTarget && !bTarget) return -1;
                    if (!aTarget && bTarget) return 1;

                    const aHot = top4Ids.includes(a.id);
                    const bHot = top4Ids.includes(b.id);
                    if (aHot && !bHot) return -1;
                    if (!aHot && bHot) return 1;
                    return 0;
                });
            }

            // Update product count info header bar
            const countInfoEl = document.getElementById('productCountInfo');
            if (countInfoEl) {
                countInfoEl.innerHTML = `Hiển thị <strong style="color:#2563eb;">${filtered.length}</strong> sản phẩm phù hợp`;
            }


            if (filtered.length === 0) {
                // Lấy top 4 sản phẩm bán chạy để gợi ý
                const hotProducts = [...products]
                    .filter(p => p.category && p.category.name !== "Thời Trang Nam")
                    .sort((a, b) => {
                        const aTarget = a.name.includes("Áo dài cách tân nữ");
                        const bTarget = b.name.includes("Áo dài cách tân nữ");
                        if (aTarget && !bTarget) return -1;
                        if (!aTarget && bTarget) return 1;
                        return a.stock - b.stock;
                    })
                    .slice(0, 4);

                const suggestionCards = hotProducts.map(p => `
                    <div class="product-card" style="position:relative; cursor:pointer;" onclick="showProductDetail(${p.id})">
                        <div style="position:absolute; top:20px; left:20px; background:linear-gradient(45deg,#ff6b6b,#c0392b); color:white; padding:4px 10px; border-radius:20px; font-weight:bold; font-size:0.75rem; z-index:10; box-shadow:0 4px 12px rgba(238,77,45,0.35);">🔥 BÁN CHẠY</div>
                        <div class="product-img">
                            <img src="${p.imageUrl || 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&q=80&w=1000'}" 
                                 alt="${p.name}"
                                 onerror="this.src='https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&q=80&w=1000'">
                        </div>
                        <div class="product-info">
                            <div class="category">${p.category ? p.category.name : 'Fashion'}</div>
                            <h4 class="name">${p.name}</h4>
                            <p class="price">${p.price.toLocaleString()}đ</p>
                            <button class="filter-btn" style="margin-top:15px; width:100%">Xem chi tiết</button>
                        </div>
                    </div>
                `).join('');

                grid.innerHTML = `
                    <div style="grid-column: 1 / -1; text-align:center; padding: 50px 20px 30px;">
                        <div style="font-size: 3.5rem; margin-bottom: 16px;">🔍</div>
                        <h3 style="font-size: 1.4rem; font-weight: 700; color: var(--text); margin-bottom: 10px;">Không tìm thấy sản phẩm phù hợp</h3>
                        <p style="color: var(--text-muted); font-size: 0.95rem; margin-bottom: 8px;">Hãy thử từ khóa khác hoặc điều chỉnh bộ lọc của bạn.</p>
                        <button onclick="document.getElementById('searchInput').value=''; applyFilters();" 
                                style="margin-top: 12px; padding: 10px 24px; background: var(--gold); color: white; border: none; font-weight: 600; font-size: 0.85rem; cursor: pointer; letter-spacing: 0.5px;">
                            ✕ Xóa bộ lọc
                        </button>
                    </div>
                    <div style="grid-column: 1 / -1; border-top: 1px solid var(--border); padding-top: 30px; margin-top: 10px;">
                        <p style="text-align:center; font-size: 0.78rem; color: var(--text-muted); text-transform: uppercase; letter-spacing: 1.5px; margin-bottom: 24px; font-weight: 600;">
                            ✨ Gợi ý dành cho bạn — Sản phẩm bán chạy nhất
                        </p>
                        <div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 24px;">
                            ${suggestionCards}
                        </div>
                    </div>
                `;
                if (paginationEl) paginationEl.innerHTML = '';
                return;
            }

            // Pagination calculation
            const totalItems = filtered.length;
            const totalPages = Math.ceil(totalItems / ITEMS_PER_PAGE);
            
            // Adjust current page if out of bounds
            if (currentPage > totalPages) {
                currentPage = totalPages;
            }
            if (currentPage < 1) {
                currentPage = 1;
            }

            const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
            const endIndex = Math.min(startIndex + ITEMS_PER_PAGE, totalItems);
            const pageProducts = filtered.slice(startIndex, endIndex);

            grid.innerHTML = pageProducts.map((p) => {
                const isHot = top4Ids.includes(p.id) || p.name.includes("Áo dài cách tân nữ");
                const categoryName = p.category ? p.category.name.toUpperCase() : 'FASHION';
                const pImages = getProductSlideImages(p);
                const pImg = pImages[0];
                const imagesAttr = encodeURIComponent(JSON.stringify(pImages));
                return `
                <div class="product-card" data-aos="fade-up" style="position:relative;" 
                     data-images="${imagesAttr}"
                     onmouseenter="startCardSlide(this)" 
                     onmouseleave="stopCardSlide(this)"
                     onclick="showProductDetail(${p.id})">
                    ${isHot ? '<div class="hot-badge">🔥 BÁN CHẠY</div>' : ''}
                    <div class="product-img">
                        <img src="${pImg}" 
                             alt="${p.name}" 
                             onerror="this.src='https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&q=80&w=1000'">
                        <div class="card-img-dots">
                            ${pImages.map((_, i) => `<span class="card-img-dot ${i === 0 ? 'active' : ''}"></span>`).join('')}
                        </div>
                    </div>
                    <div class="product-info">
                        <div class="category">${categoryName}</div>
                        <h4 class="name">${p.name}</h4>
                        <p class="price">${p.price.toLocaleString()}đ</p>
                    </div>
                </div>
            `}).join('');

            // Render Pagination UI
            if (paginationEl) {
                if (totalPages <= 1) {
                    paginationEl.innerHTML = '';
                } else {
                    let pagHtml = '';
                    
                    pagHtml += `<button class="page-btn ${currentPage === 1 ? 'disabled' : ''}" onclick="changePage(${currentPage - 1})"><i class="bi bi-chevron-left"></i></button>`;
                    pagHtml += `<span class="page-info">${currentPage} / ${totalPages}</span>`;
                    pagHtml += `<button class="page-btn ${currentPage >= totalPages ? 'disabled' : ''}" onclick="changePage(${currentPage + 1})"><i class="bi bi-chevron-right"></i></button>`;
                    pagHtml += `<div class="page-jump" style="display:inline-flex; align-items:center; gap:6px; margin-left:16px;">
                        <span style="margin:0; font-size:0.85rem; color:var(--text-muted); font-weight:600;">Nhảy tới:</span>
                        <input type="number" min="1" max="${totalPages}" value="${currentPage}" 
                               class="page-input"
                               onkeydown="if(event.key==='Enter'){ const val=parseInt(this.value); if(val>=1 && val<=${totalPages}){ changePage(val); } else { this.value=${currentPage}; } }"
                               onblur="const val=parseInt(this.value); if(val>=1 && val<=${totalPages}){ changePage(val); } else { this.value=${currentPage}; }" />
                    </div>`;
                    
                    paginationEl.innerHTML = pagHtml;
                }
            }
            
            const sportsBanner = document.getElementById('sportsBannerContainer');
            const sportsProductsSec = document.getElementById('sportsProductsSection');
            if (sportsBanner) sportsBanner.style.display = (currentPage === 1) ? 'block' : 'none';
            if (sportsProductsSec) sportsProductsSec.style.display = (currentPage === 1) ? 'block' : 'none';
            window.renderSportsProducts();

            if (window.refreshAOS) window.refreshAOS();
        };

        window.changePage = (page) => {
            currentPage = page;
            window.applyFilters(false);
            const section = document.getElementById('products');
            if (section) {
                section.scrollIntoView({ behavior: 'smooth' });
            }
        };

        window.loadWishlist = () => {
            const uid = currentUser ? currentUser.username : 'guest';
            const stored = localStorage.getItem('wishlist_' + uid);
            wishlist = stored ? JSON.parse(stored) : [];
            updateWishlistUI();
        };

        window.saveWishlist = () => {
            const uid = currentUser ? currentUser.username : 'guest';
            localStorage.setItem('wishlist_' + uid, JSON.stringify(wishlist));
            updateWishlistUI();
        };

        window.addCurrentToWishlist = () => {
            if (!currentProduct) return;
            if (!wishlist.find(x => x.id === currentProduct.id)) {
                wishlist.push(currentProduct);
                saveWishlist();
                notify('Đã thêm vào Wishlist ♥', 'success');
            } else {
                notify('Sản phẩm đã có trong Wishlist!', 'error');
            }
        };

        window.removeFromWishlist = (id) => {
            wishlist = wishlist.filter(x => x.id !== id);
            saveWishlist();
        };

        window.updateWishlistUI = () => {
            const countEl = document.getElementById('wishlistCount');
            if (countEl) countEl.innerText = wishlist.length;
            const itemsEl = document.getElementById('wishlistItems');
            if (itemsEl) {
                if (wishlist.length === 0) {
                    itemsEl.innerHTML = '<p style="text-align:center; padding:40px; color:var(--text-muted)">Wishlist đang trống</p>';
                } else {
                    itemsEl.innerHTML = wishlist.map(item => `
                        <div class="cart-item-row">
                            <img src="${item.imageUrl}" class="cart-item-img">
                            <div class="cart-item-info">
                                <div style="font-weight:600; margin-bottom:5px">${item.name}</div>
                                <div style="color:var(--gold); font-weight:700; margin-top:5px">${item.price.toLocaleString()}đ</div>
                                <button class="filter-btn" style="margin-top:5px; padding:4px 10px; font-size:0.7rem;" onclick="showProductDetail(${item.id})">Xem</button>
                            </div>
                            <button onclick="removeFromWishlist(${item.id})" style="background:none; border:none; color:#e74c3c; cursor:pointer; font-size:1.2rem; margin-left:10px">🗑️</button>
                        </div>
                    `).join('');
                }
            }
        };

        window.toggleWishlist = () => {
            const el = document.getElementById('wishlistSidebar');
            el.classList.toggle('open');
        };

        window.openHistoryModal = async () => {
            document.getElementById('historyModal').style.display = 'flex';
            document.getElementById('historyList').innerHTML = '<p>Đang tải...</p>';
            try {
                const res = await fetch('/api/invoices?t=' + Date.now());
                const all = await res.json();
                invoicesCache = all;
                
                const guestInvs = JSON.parse(localStorage.getItem('guestInvoices') || '[]');
                const myInvs = all.filter(i => {
                    const isMine = currentUser && i.customer && i.customer.id === currentUser.id;
                    const isGuestMine = guestInvs.includes(i.id);
                    return isMine || isGuestMine;
                });
                myInvs.sort((a, b) => b.id - a.id);
                
                if (myInvs.length === 0) {
                    document.getElementById('historyList').innerHTML = '<p>Chưa có lịch sử mua hàng.</p>';
                    return;
                }

                document.getElementById('historyList').innerHTML = `
                    <table style="width:100%; border-collapse:collapse;">
                        <tr style="border-bottom:1px solid var(--border); text-align:left;">
                            <th style="padding:10px">Mã HĐ</th>
                            <th>Ngày mua</th>
                            <th>Tổng tiền</th>
                            <th>Trạng thái</th>
                            <th>Thao tác</th>
                        </tr>
                        ${myInvs.map(inv => `
                            <tr style="border-bottom:1px solid var(--surface-alt)">
                                <td style="padding:10px; font-weight:bold; color:var(--gold)">${inv.invoiceCode}</td>
                                <td>${inv.createdAt ? inv.createdAt.substring(0,19).replace('T', ' ') : ''}</td>
                                <td style="font-weight:bold">${inv.finalAmount.toLocaleString()}đ</td>
                                <td>
                                    <span style="display:block; margin-bottom:4px; font-size:0.85rem">TT: ${inv.paymentStatus === 'DA_THANH_TOAN' ? '<span style="color:green">Đã TT</span>' : '<span style="color:orange">Chưa TT</span>'}</span>
                                    <span style="font-size:0.85rem">Đơn: <b style="color:var(--gold)">${inv.orderStatus || 'Đang chờ duyệt'}</b></span>
                                </td>
                                <td>
                                    <button class="filter-btn" style="padding:6px 12px; font-size:0.75rem;" onclick="viewMyInvoice(${inv.id})">Chi tiết</button>
                                </td>
                            </tr>
                        `).join('')}
                    </table>
                `;
            } catch (e) {
                document.getElementById('historyList').innerHTML = '<p>Lỗi tải dữ liệu.</p>';
            }
        };

        window.closeHistoryModal = () => {
            document.getElementById('historyModal').style.display = 'none';
        };

        window.viewMyInvoice = (invId) => {
            const inv = invoicesCache.find(i => i.id === invId);
            if (!inv) return;
            currentInvForReturn = inv;
            document.getElementById('invoiceDetailModal').style.display = 'flex';
            
            const btnReturn = document.getElementById('btnReturnOrder');
            const btnCancel = document.getElementById('btnCancelOrder');
            const status = inv.orderStatus || 'Đang chờ duyệt';

            // Logic for Cancel and Return buttons
            btnReturn.style.display = 'none';
            btnCancel.style.display = 'none';
            
            if (status === 'Đã giao') {
                btnReturn.style.display = 'inline-block';
            } else if (status === 'Đang chờ duyệt' || status === 'Chờ lấy hàng') {
                btnCancel.style.display = 'inline-block';
            }

            document.getElementById('invDetailContent').innerHTML = `
                <div style="background:var(--surface-alt); padding:15px; border-radius:8px; margin-bottom:15px; font-size:0.95rem;">
                    <p><b>Mã đơn:</b> <span style="color:var(--gold)">${inv.invoiceCode}</span></p>
                    <p><b>Ngày mua:</b> ${inv.createdAt ? inv.createdAt.substring(0,19).replace('T', ' ') : ''}</p>
                    <p><b>Trạng thái đơn:</b> ${status}</p>
                    <p><b>Thanh toán:</b> ${inv.paymentStatus === 'DA_THANH_TOAN' ? '<span style="color:green">Đã thanh toán</span>' : '<span style="color:orange">Chưa thanh toán</span>'} (${inv.paymentMethod || 'COD'})</p>
                </div>
                <div style="border:1px solid var(--border); padding:15px; border-radius:8px; margin-bottom:15px; font-size:0.9rem;">
                    <h5 style="margin-bottom:10px; font-size:1rem;">Thông tin giao hàng</h5>
                    <p><b>Người nhận:</b> ${inv.customerName || (inv.customer ? inv.customer.fullName : 'N/A')}</p>
                    <p><b>SĐT:</b> ${inv.customerPhone || (inv.customer ? inv.customer.phone : 'N/A')}</p>
                    <p><b>Địa chỉ:</b> ${inv.shippingAddress || 'N/A'}</p>
                </div>
                <h4 style="margin-bottom:10px;">Sản phẩm:</h4>
                ${inv.items.map(item => `
                    <div style="display:flex; justify-content:space-between; margin-bottom:8px; font-size:0.95rem;">
                        <span>${item.productName} ${item.variantName ? '('+item.variantName+')' : ''} x${item.quantity}</span>
                        <span style="font-weight:bold">${item.subtotal.toLocaleString()}đ</span>
                    </div>
                `).join('')}
                <hr style="border:0; border-top:1px solid var(--border); margin:15px 0;">
                <div style="text-align:right; font-size:1.1rem;">
                    Tổng cộng: <b style="color:var(--gold)">${inv.finalAmount.toLocaleString()}đ</b>
                </div>
            `;
        };

        window.cancelOrder = async () => {
            if (!currentInvForReturn) return;
            if (!confirm('Bạn có chắc chắn muốn hủy đơn hàng này?')) return;
            try {
                const res = await fetch('/api/invoices/' + currentInvForReturn.id + '/status', {
                    method: 'PUT',
                    headers: {'Content-Type': 'application/json'},
                    body: JSON.stringify({ orderStatus: 'Đã hủy' })
                });
                if (res.ok) {
                    notify('Đã hủy đơn hàng thành công', 'success');
                    document.getElementById('invoiceDetailModal').style.display = 'none';
                    openHistoryModal(); // refresh list
                } else {
                    notify('Không thể hủy đơn hàng', 'error');
                }
            } catch (e) {
                notify('Lỗi kết nối', 'error');
            }
        };

        window.submitReturnOrder = async () => {
            if (!currentInvForReturn) return;
            const reason = prompt('Vui lòng nhập lý do yêu cầu trả hàng:');
            if (reason === null) return;
            if (reason.trim() === '') {
                notify('Vui lòng nhập lý do trả hàng!', 'error');
                return;
            }

            try {
                const body = {
                    invoiceId: currentInvForReturn.id,
                    customerId: currentInvForReturn.customer ? currentInvForReturn.customer.id : null,
                    reason: reason.trim(),
                    items: currentInvForReturn.items.map(i => ({
                        productId: i.productId,
                        variantId: i.variantId,
                        quantity: i.quantity,
                        refundAmount: i.subtotal
                    }))
                };
                
                const res = await fetch('/api/returns', {
                    method: 'POST',
                    headers: {'Content-Type': 'application/json'},
                    body: JSON.stringify(body)
                });
                
                const result = await res.json();
                if (res.ok) {
                    notify('Đã gửi yêu cầu hoàn hàng thành công!', 'success');
                    document.getElementById('invoiceDetailModal').style.display = 'none';
                } else {
                    notify(result.message || 'Lỗi hoàn hàng', 'error');
                }
            } catch (e) {
                notify('Lỗi kết nối', 'error');
            }
        };


        let currentProductImages = [];
        let currentProductImgIndex = 0;

        window.updateProductMainImg = () => {
            const mainImg = document.getElementById('pdImg');
            const prevBtn = document.getElementById('pdPrevBtn');
            const nextBtn = document.getElementById('pdNextBtn');
            const thumbContainer = document.getElementById('pdThumbnails');

            if (!currentProductImages || currentProductImages.length === 0) {
                if (mainImg) mainImg.src = 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&q=80&w=1000';
                if (prevBtn) prevBtn.style.display = 'none';
                if (nextBtn) nextBtn.style.display = 'none';
                if (thumbContainer) thumbContainer.innerHTML = '';
                return;
            }

            if (currentProductImgIndex < 0) currentProductImgIndex = currentProductImages.length - 1;
            if (currentProductImgIndex >= currentProductImages.length) currentProductImgIndex = 0;

            if (mainImg) {
                mainImg.src = currentProductImages[currentProductImgIndex];
            }

            const hasMultiple = currentProductImages.length > 1;
            if (prevBtn) prevBtn.style.display = hasMultiple ? 'flex' : 'none';
            if (nextBtn) nextBtn.style.display = hasMultiple ? 'flex' : 'none';

            if (thumbContainer) {
                thumbContainer.innerHTML = currentProductImages.map((img, idx) => `
                    <img src="${img}" 
                         class="pd-thumb-item ${idx === currentProductImgIndex ? 'active' : ''}" 
                         onclick="setProductImgIndex(${idx})" />
                `).join('');
            }
        };

        window.setProductImgIndex = (index) => {
            currentProductImgIndex = index;
            window.updateProductMainImg();
        };

        window.prevProductImg = () => {
            if (!currentProductImages || currentProductImages.length <= 1) return;
            currentProductImgIndex = (currentProductImgIndex - 1 + currentProductImages.length) % currentProductImages.length;
            window.updateProductMainImg();
        };

        window.nextProductImg = () => {
            if (!currentProductImages || currentProductImages.length <= 1) return;
            currentProductImgIndex = (currentProductImgIndex + 1) % currentProductImages.length;
            window.updateProductMainImg();
        };

        window.addEventListener('keydown', (e) => {
            const detailPage = document.getElementById('productDetailPage');
            if (detailPage && detailPage.style.display !== 'none') {
                if (e.key === 'ArrowLeft') {
                    window.prevProductImg();
                } else if (e.key === 'ArrowRight') {
                    window.nextProductImg();
                } else if (e.key === 'Escape') {
                    window.closeProductDetail();
                }
            }
        });

        window.showProductDetail = async (id) => {
            try {
                let p = null;
                if (products && products.length > 0) {
                    p = products.find(x => x.id === id);
                }
                if (!p) {
                    try {
                        const response = await fetch('/api/products/' + id);
                        if (response.ok) p = await response.json();
                    } catch (e) {}
                }
                if (!p) {
                    const sportsMock = MOCK_SPORTS_PRODUCTS.find(x => x.id === id);
                    if (sportsMock) {
                        p = {
                            id: sportsMock.id,
                            name: sportsMock.name,
                            price: sportsMock.price,
                            category: sportsMock.category,
                            description: sportsMock.description,
                            imageUrl: sportsMock.imageUrl,
                            imageUrls: [sportsMock.imageUrl],
                            variants: [
                                { id: sportsMock.id + 1, size: 'M', color: 'Đen', stock: 50 },
                                { id: sportsMock.id + 2, size: 'L', color: 'Xanh Navy', stock: 50 },
                                { id: sportsMock.id + 3, size: 'XL', color: 'Xám', stock: 30 }
                            ]
                        };
                    }
                }
                if (!p) throw new Error("Product not found");
                currentProduct = p;
                selectedSize = null;
                selectedColor = null;

                currentProductImages = p.imageUrls && p.imageUrls.length ? p.imageUrls : (p.imageUrl ? [p.imageUrl] : []);
                currentProductImgIndex = 0;
                window.updateProductMainImg();

                document.getElementById('pdName').textContent = p.name;
                document.getElementById('pdCat').textContent = 'Danh mục: ' + (p.category ? p.category.name : 'Fashion');
                document.getElementById('pdPrice').textContent = p.price.toLocaleString() + 'đ';
                document.getElementById('pdDesc').innerHTML = p.description || 'Mô tả đang được cập nhật...';
                
                updateVariantUI();

                document.getElementById('storeFront').style.display = 'none';
                document.getElementById('productDetailPage').style.display = 'block';
                window.scrollTo(0, 0);
            } catch (err) {
                console.error("Lỗi tải chi tiết:", err);
            }
        };

        window.updateVariantUI = () => {
            const p = currentProduct;
            const sizes = [...new Set(p.variants.map(v => v.size).filter(s => s))];
            const colors = [...new Set(p.variants.map(v => v.color).filter(c => c))];

            const sizesEl = document.getElementById('pdSizes');
            document.getElementById('pdSizesGroup').style.display = sizes.length ? 'block' : 'none';
            sizesEl.innerHTML = sizes.map(s => {
                const isAvailable = !selectedColor || p.variants.some(v => v.size === s && v.color === selectedColor && v.stock > 0);
                const isSelected = selectedSize === s;
                return `<div class="pd-option ${isSelected ? 'selected' : ''} ${!isAvailable ? 'disabled' : ''}" 
                             onclick="${isAvailable ? `selectVariant('size', '${s}', this)` : ''}">${s}</div>`;
            }).join('');

            const colorsEl = document.getElementById('pdColors');
            document.getElementById('pdColorsGroup').style.display = colors.length ? 'block' : 'none';
            colorsEl.innerHTML = colors.map(c => {
                const isAvailable = !selectedSize || p.variants.some(v => v.color === c && v.size === selectedSize && v.stock > 0);
                const isSelected = selectedColor === c;
                return `<div class="pd-option ${isSelected ? 'selected' : ''} ${!isAvailable ? 'disabled' : ''}" 
                             onclick="${isAvailable ? `selectVariant('color', '${c}', this)` : ''}">${c}</div>`;
            }).join('');

            // Update stock display
            const variant = p.variants.find(v => 
                (!selectedSize || v.size === selectedSize) && 
                (!selectedColor || v.color === selectedColor)
            );
            
            if (selectedSize && selectedColor && variant) {
                document.getElementById('pdStock').textContent = 'Tồn kho: ' + variant.stock;
            } else if (selectedSize || selectedColor) {
                // Show total stock of potential variants
                const potStock = p.variants
                    .filter(v => (!selectedSize || v.size === selectedSize) && (!selectedColor || v.color === selectedColor))
                    .reduce((sum, v) => sum + v.stock, 0);
                document.getElementById('pdStock').textContent = 'Tồn kho khả dụng: ' + potStock;
            } else {
                document.getElementById('pdStock').textContent = 'Tồn kho: ' + p.stock;
            }
        };

        window.selectVariant = (type, value, el) => {
            if (type === 'size') {
                selectedSize = (selectedSize === value) ? null : value;
            } else {
                selectedColor = (selectedColor === value) ? null : value;
            }
            updateVariantUI();
        };

        window.closeProductDetail = () => {
            document.getElementById('productDetailPage').style.display = 'none';
            document.getElementById('storeFront').style.display = 'block';
        };

        window.addCurrentToCart = () => {
            if (!currentProduct) return;
            
            // Check if variants selection is needed
            const hasSizes = document.getElementById('pdSizesGroup').style.display !== 'none';
            const hasColors = document.getElementById('pdColorsGroup').style.display !== 'none';
            
            if (hasSizes && !selectedSize) { alert('Vui lòng chọn size'); return; }
            if (hasColors && !selectedColor) { alert('Vui lòng chọn màu'); return; }

            const variant = currentProduct.variants.find(v => 
                (!selectedSize || v.size === selectedSize) && 
                (!selectedColor || v.color === selectedColor)
            ) || { id: null };

            if (variant && variant.stock === 0 && currentProduct.variants.length > 0) {
                alert('Sản phẩm này đã hết hàng');
                return;
            }

            addToCart(currentProduct.id, variant.id, selectedSize, selectedColor);
            closeProductDetail();
        };

        window.buyNow = () => {
            if (!currentProduct) return;

            // Check variant selection
            const hasSizes = document.getElementById('pdSizesGroup').style.display !== 'none';
            const hasColors = document.getElementById('pdColorsGroup').style.display !== 'none';
            if (hasSizes && !selectedSize) { alert('Vui lòng chọn size'); return; }
            if (hasColors && !selectedColor) { alert('Vui lòng chọn màu'); return; }

            const variant = currentProduct.variants.find(v =>
                (!selectedSize || v.size === selectedSize) &&
                (!selectedColor || v.color === selectedColor)
            ) || { id: null };

            if (variant && variant.stock === 0 && currentProduct.variants.length > 0) {
                alert('Sản phẩm này đã hết hàng');
                return;
            }

            // Thêm vào giỏ rồi chuyển thẳng sang trang thanh toán (không hiện thông báo)
            addToCart(currentProduct.id, variant.id, selectedSize, selectedColor, true);
            closeProductDetail();
            showCheckout();
        };

        window.addToCart = (productId, variantId = null, size = null, color = null, silent = false) => {
            const p = products.find(x => x.id === productId);
            if (p) {
                const cartId = variantId ? `v${variantId}` : `p${productId}`;
                const existing = cart.find(item => item.cartId === cartId);
                
                if (existing) {
                    existing.quantity++;
                } else {
                    cart.push({
                        ...p, 
                        cartId, 
                        variantId, 
                        selectedSize: size, 
                        selectedColor: color, 
                        quantity: 1
                    });
                }
                updateCart();
                // Chỉ mở sidebar và thông báo khi không phải buyNow
                if (!silent) {
                    notify('Đã thêm vào giỏ hàng ✓');
                }
            }
        };

        window.updateCart = () => {
            const checkoutItemsEl = document.getElementById('checkoutCartItems');
            const summarySubtotal = document.getElementById('summarySubtotal');
            const summaryTotal = document.getElementById('summaryTotal');
            const countEl = document.getElementById('cartCount');
            
            let total = 0;
            let count = 0;

            if (checkoutItemsEl) {
                checkoutItemsEl.innerHTML = cart.map(item => {
                    total += item.price * item.quantity;
                    count += item.quantity;
                    const variantInfo = (item.selectedSize || item.selectedColor) ? 
                        `<span style="font-size:0.8rem; color:var(--text-muted)">Phân loại: ${item.selectedSize || ''} ${item.selectedColor || ''}</span>` : '';
                    
                    return `
                        <div class="cart-item-row">
                            <img src="${item.imageUrl}" class="cart-item-img">
                            <div class="cart-item-info">
                                <div style="font-weight:600; margin-bottom:5px">${item.name}</div>
                                ${variantInfo}
                                <div style="color:var(--gold); font-weight:700; margin-top:5px">${item.price.toLocaleString()}đ</div>
                            </div>
                            <div class="cart-item-qty">
                                <button class="qty-btn" onclick="changeQty('${item.cartId}', -1)">-</button>
                                <span>${item.quantity}</span>
                                <button class="qty-btn" onclick="changeQty('${item.cartId}', 1)">+</button>
                            </div>
                            <button onclick="removeFromCart('${item.cartId}')" style="background:none; border:none; color:#e74c3c; cursor:pointer; font-size:1.2rem; margin-left:10px">🗑️</button>
                        </div>
                    `;
                }).join('');

                if (cart.length === 0) {
                    checkoutItemsEl.innerHTML = '<p style="text-align:center; padding:40px; color:var(--text-muted)">Giỏ hàng của bạn đang trống</p>';
                }
            }

            // Recalculate or validate coupon
            if (activeCoupon) {
                if (total < activeCoupon.minOrder) {
                    activeCoupon = null;
                    const msgEl = document.getElementById('couponMessage');
                    if (msgEl) {
                        msgEl.innerText = 'Mã giảm giá đã bị hủy do đơn hàng không đủ điều kiện tối thiểu';
                        msgEl.style.color = '#e74c3c';
                    }
                    const inputEl = document.getElementById('couponCodeInput');
                    if (inputEl) inputEl.value = '';
                }
            }

            let couponDiscountVal = activeCoupon ? activeCoupon.value : 0;
            let finalTotalVal = total - couponDiscountVal;
            if (finalTotalVal < 0) finalTotalVal = 0;

            if (summarySubtotal) summarySubtotal.innerText = total.toLocaleString() + 'đ';
            if (summaryTotal) summaryTotal.innerText = finalTotalVal.toLocaleString() + 'đ';
            if (countEl) countEl.innerText = count;

            // Render coupon picker UI
            renderCouponPicker(total);
        };

        window.renderCouponPicker = (total) => {
            const listEl = document.getElementById('couponList');
            if (!listEl) return;
            
            listEl.innerHTML = AVAILABLE_COUPONS.map(coupon => {
                const isMet = total >= coupon.minOrder;
                const isActive = activeCoupon && activeCoupon.code === coupon.code;
                const formatVal = coupon.value >= 1000 ? (coupon.value / 1000) + 'k' : coupon.value;
                
                return `
                    <div class="coupon-card ${isActive ? 'active' : ''}" 
                         style="${!isMet ? 'opacity: 0.6; cursor: not-allowed; border-color: var(--border);' : ''}" 
                         onclick="${isMet ? `selectCoupon('${coupon.code}')` : `alert('Đơn hàng chưa đạt giá trị tối thiểu ${coupon.minOrder.toLocaleString()}đ để dùng mã này!')`}">
                        <div class="coupon-left" style="${!isMet ? 'border-right-color: var(--border);' : ''}">
                            <span class="coupon-tag" style="${!isMet ? 'color: var(--text-muted); background: var(--surface-alt);' : ''}">Giảm ${formatVal}</span>
                        </div>
                        <div class="coupon-right">
                            <div style="display:flex; justify-content:space-between; align-items:center;">
                                <span class="coupon-code" style="color: ${isActive ? '#27ae60' : 'var(--text-main)'}">${coupon.code}</span>
                                ${isActive ? '<span style="color:#27ae60; font-size:0.75rem; font-weight:bold;">✓ Đã áp dụng</span>' : ''}
                            </div>
                            <span class="coupon-desc">${coupon.desc}</span>
                        </div>
                    </div>
                `;
            }).join('');
        };

        window.selectCoupon = (code) => {
            const inputEl = document.getElementById('couponCodeInput');
            if (inputEl) {
                inputEl.value = code;
                applyCoupon();
            }
        };

        window.applyCoupon = () => {
            const inputEl = document.getElementById('couponCodeInput');
            const msgEl = document.getElementById('couponMessage');
            if (!inputEl || !msgEl) return;

            const code = inputEl.value.trim().toUpperCase();
            if (!code) {
                activeCoupon = null;
                msgEl.innerText = '';
                updateCart();
                return;
            }

            const coupon = AVAILABLE_COUPONS.find(c => c.code === code);
            if (!coupon) {
                activeCoupon = null;
                msgEl.innerText = 'Mã giảm giá không hợp lệ';
                msgEl.style.color = '#e74c3c';
                updateCart();
                return;
            }

            // Calculate total
            const total = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
            if (total < coupon.minOrder) {
                activeCoupon = null;
                msgEl.innerText = `Chưa đủ điều kiện. Đơn hàng tối thiểu phải từ ${coupon.minOrder.toLocaleString()}đ`;
                msgEl.style.color = '#e74c3c';
                updateCart();
                return;
            }

            activeCoupon = coupon;
            msgEl.innerText = `Áp dụng thành công! Đã giảm ${coupon.value.toLocaleString()}đ`;
            msgEl.style.color = '#27ae60';
            updateCart();
        };

        window.changeQty = (cartId, delta) => {
            const item = cart.find(x => x.cartId === cartId);
            if (item) {
                item.quantity += delta;
                if (item.quantity <= 0) {
                    removeFromCart(cartId);
                } else {
                    updateCart();
                }
            }
        };

        window.removeFromCart = (cartId) => {
            cart = cart.filter(item => item.cartId !== cartId);
            updateCart();
        };

        window.toggleCart = () => {
            // Replaced sidebar cart with full checkout page
            if (cart.length === 0 && document.getElementById('checkoutPage').style.display === 'none') {
                notify('Giỏ hàng của bạn đang trống', 'error');
                return;
            }
            if (document.getElementById('checkoutPage').style.display === 'none') {
                showCheckout();
            } else {
                showStoreFront();
            }
        };

        window.showCheckout = () => {
            document.getElementById('storeFront').style.display = 'none';
            document.getElementById('checkoutPage').style.display = 'block';
            window.scrollTo(0, 0);
            updateCart();
        };

        window.showStoreFront = () => {
            document.getElementById('storeFront').style.display = 'block';
            document.getElementById('checkoutPage').style.display = 'none';
        };

        let selectedPayment = 'COD';
        window.selectPayment = (method, el) => {
            selectedPayment = method;
            document.querySelectorAll('.payment-option').forEach(opt => opt.classList.remove('active'));
            el.classList.add('active');
        };

        window.confirmPayment = async () => {
            if (cart.length === 0) {
                notify('Giỏ hàng trống!', 'error');
                return;
            }
            
            const name = document.getElementById('shipName').value.trim();
            const phone = document.getElementById('shipPhone').value.trim();
            const address = document.getElementById('shipAddress').value.trim();
            const city = document.getElementById('shipCity').value;

            if (!name || !phone || !address || !city) {
                notify('Vui lòng điền đầy đủ thông tin giao hàng có đánh dấu *', 'error');
                return;
            }

            if (selectedPayment === 'ZALOPAY') {
                const total = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
                const discount = activeCoupon ? activeCoupon.value : 0;
                let finalAmount = total - discount;
                if (finalAmount < 0) finalAmount = 0;
                handleZaloPayPayment(finalAmount, discount);
            } else if (selectedPayment === 'MOMO') {
                const total = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
                const discount = activeCoupon ? activeCoupon.value : 0;
                let finalAmount = total - discount;
                if (finalAmount < 0) finalAmount = 0;
                handleMoMoPayment(finalAmount, discount);
            } else {
                try {
                    const body = {
                        paymentMethod: 'TIEN_MAT',
                        customerId: currentUser ? currentUser.id : null,
                        customerName: name,
                        customerPhone: phone,
                        shippingAddress: address + (city ? ', ' + city : ''),
                        couponDiscount: activeCoupon ? activeCoupon.value : 0,
                        items: cart.map(item => ({
                            productId: item.id,
                            variantId: item.variantId,
                            quantity: item.quantity
                        }))
                    };
                    const res = await fetch('/api/invoices', {
                        method: 'POST',
                        headers: {'Content-Type': 'application/json'},
                        body: JSON.stringify(body)
                    });
                    if (res.ok) {
                        const data = await res.json();
                        if (!currentUser && data.id) {
                            const guestInvs = JSON.parse(localStorage.getItem('guestInvoices') || '[]');
                            if (!guestInvs.includes(data.id)) guestInvs.push(data.id);
                            localStorage.setItem('guestInvoices', JSON.stringify(guestInvs));
                        }
                        notify('Đặt hàng thành công! Chúng tôi sẽ liên hệ sớm nhất.', 'success');
                        cart = [];
                        activeCoupon = null;
                        updateCart();
                        setTimeout(() => showStoreFront(), 3000);
                    } else {
                        notify('Lỗi tạo đơn hàng', 'error');
                    }
                } catch (e) {
                    notify('Lỗi kết nối server', 'error');
                }
            }
        };

        window.handleMoMoPayment = async (amount, couponDiscount = 0) => {
            // Generate a temporary order code for reference
            const orderCode = 'VF' + Date.now().toString().slice(-8);
            const transferNote = `${orderCode} ${document.getElementById('shipName').value.trim()}`;

            // Build QR URL using vietqr.io (MoMo compatible)
            const momoPhone = '0909123456';
            const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=` +
                encodeURIComponent(`MOMO|${momoPhone}|${amount}|${transferNote}`);

            // Show modal
            document.getElementById('momoAmount').innerText = amount.toLocaleString('vi-VN') + 'đ';
            document.getElementById('momoOrderCode').innerText = 'Mã đơn: ' + orderCode;
            document.getElementById('momoTransferNote').innerText = transferNote;
            document.getElementById('momoQrImg').src = qrUrl;

            // Store context for confirmMomoPayment
            window._momoContext = { orderCode, couponDiscount };

            const modal = document.getElementById('momoModal');
            modal.style.display = 'flex';
        };

        window.closeMomoModal = () => {
            document.getElementById('momoModal').style.display = 'none';
        };

        window.confirmMomoPayment = async () => {
            const ctx = window._momoContext || {};
            const name = document.getElementById('shipName').value.trim();
            const phone = document.getElementById('shipPhone').value.trim();
            const address = document.getElementById('shipAddress').value.trim();
            const city = document.getElementById('shipCity').value;

            try {
                const body = {
                    paymentMethod: 'MOMO',
                    customerId: currentUser ? currentUser.id : null,
                    customerName: name,
                    customerPhone: phone,
                    shippingAddress: address + (city ? ', ' + city : ''),
                    couponDiscount: ctx.couponDiscount || 0,
                    note: 'MoMo - Mã: ' + (ctx.orderCode || ''),
                    items: cart.map(item => ({
                        productId: item.id,
                        variantId: item.variantId,
                        quantity: item.quantity
                    }))
                };
                const res = await fetch('/api/invoices', {
                    method: 'POST',
                    headers: {'Content-Type': 'application/json'},
                    body: JSON.stringify(body)
                });
                if (res.ok) {
                    const data = await res.json();
                    if (!currentUser && data.id) {
                        const guestInvs = JSON.parse(localStorage.getItem('guestInvoices') || '[]');
                        if (!guestInvs.includes(data.id)) guestInvs.push(data.id);
                        localStorage.setItem('guestInvoices', JSON.stringify(guestInvs));
                    }
                    closeMomoModal();
                    cart = [];
                    activeCoupon = null;
                    updateCart();
                    notify('🎉 Xác nhận MoMo thành công! Đơn hàng đang được xử lý.', 'success');
                    setTimeout(() => showStoreFront(), 3000);
                } else {
                    notify('Lỗi tạo đơn hàng, vui lòng thử lại.', 'error');
                }
            } catch (e) {
                notify('Lỗi kết nối server', 'error');
            }
        };

        window.handleZaloPayPayment = async (amount, couponDiscount = 0) => {
            try {
                const response = await fetch('/api/zalopay/create-order', {
                    method: 'POST',
                    headers: {'Content-Type': 'application/json'},
                    body: JSON.stringify({
                        amount: amount,
                        couponDiscount: couponDiscount,
                        customerId: currentUser ? currentUser.id : null,
                        customerName: document.getElementById('shipName').value.trim(),
                        customerPhone: document.getElementById('shipPhone').value.trim(),
                        shippingAddress: document.getElementById('shipAddress').value.trim() + 
                            (document.getElementById('shipCity').value ? ', ' + document.getElementById('shipCity').value : ''),
                        items: cart.map(item => ({
                            productId: item.id,
                            variantId: item.variantId,
                            quantity: item.quantity
                        }))
                    })
                });
                
                const data = await response.json();
                if (response.ok && data.order_url) {
                    if (!currentUser && data.invoiceId) {
                        const guestInvs = JSON.parse(localStorage.getItem('guestInvoices') || '[]');
                        if (!guestInvs.includes(data.invoiceId)) guestInvs.push(data.invoiceId);
                        localStorage.setItem('guestInvoices', JSON.stringify(guestInvs));
                    }
                    window.location.href = data.order_url;
                } else {
                    alert("Lỗi thanh toán: " + (data.message || "Giao dịch không thành công"));
                }
            } catch (err) {
                console.error("Lỗi thanh toán:", err);
                alert("Có lỗi xảy ra khi kết nối với ZaloPay.");
            }
        };

        loadInitialData();

        // Check for payment success
        if (window.location.search.includes('payment=success')) {
            const params = new URLSearchParams(window.location.search);
            const provider = params.get('provider') || 'ZaloPay';
            setTimeout(() => {
                notify(`Thanh toán ${provider} thành công! Đơn hàng đang được xử lý.`, 'success');
                // Clear URL params
                window.history.replaceState({}, document.title, window.location.pathname);
            }, 500);
        }

        // --- Auth Logic ---

        window.openAuthModal = (type) => {
            document.getElementById('authModal').style.display = 'flex';
            switchAuth(type);
        };
        window.closeAuthModal = () => {
            document.getElementById('authModal').style.display = 'none';
        };
        window.switchAuth = (type) => {
            document.getElementById('loginForm').style.display = type === 'login' ? 'block' : 'none';
            document.getElementById('registerForm').style.display = type === 'register' ? 'block' : 'none';
        };
        window.handleLogin = async () => {
            const u = document.getElementById('loginUser').value;
            const p = document.getElementById('loginPass').value;
            try {
                const user = await doLogin(u, p, (user) => {
                    updateUI(user);
                    closeAuthModal();
                });
                if (user.role === 'ADMIN' || user.role === 'NHAN_VIEN') {
                    if (confirm('Chào ' + user.username + '! Bạn có muốn chuyển sang trang quản lý?')) {
                        location.href = '/Admin.html';
                    }
                }
            } catch(e) {}
        };
        window.handleRegister = async () => {
            const u = document.getElementById('regUser').value;
            const p = document.getElementById('regPass').value;
            const pc = document.getElementById('regPassConfirm').value;
            const fn = document.getElementById('regFullName').value;
            const ph = document.getElementById('regPhone').value;
            
            if (!u || !p || !pc || !fn || !ph) {
                notify('Vui lòng điền đầy đủ các trường bắt buộc', 'error');
                return;
            }
            if (p !== pc) { 
                notify('Mật khẩu xác nhận không khớp', 'error'); 
                return; 
            }
            try {
                await doRegister(u, p, fn, ph);
                switchAuth('login');
            } catch(e) {}
        };
        window.doLogout = () => {
            doLogout();
        };

        function updateUI(user) {
            document.getElementById('historyLink').style.display = 'inline-block';
            if (user) {
                document.getElementById('userActions').style.display = 'none';
                document.getElementById('userInfo').style.display = 'flex';
                document.getElementById('welcomeMsg').textContent = 'Chào, ' + user.username;
                if (user.role === 'ADMIN' || user.role === 'NHAN_VIEN') {
                    document.getElementById('adminLink').style.display = 'inline-block';
                }
                loadWishlist();
            } else {
                document.getElementById('userActions').style.display = 'flex';
                document.getElementById('userInfo').style.display = 'none';
                document.getElementById('adminLink').style.display = 'none';
                loadWishlist();
            }
        }

        checkAuth(updateUI);

        const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('aos-animate');
                }
            });
        }, { threshold: 0.1 });

        window.refreshAOS = () => {
            document.querySelectorAll('[data-aos]').forEach(el => {
                observer.observe(el);
            });
        };

        function getCategoryFallbackImage(cName) {
            if (!cName) return 'https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&q=80&w=600';
            const norm = cName.toLowerCase();
            if (norm.includes('polo')) return 'https://images.unsplash.com/photo-1625910513413-5fc2521c7d0d?auto=format&fit=crop&q=80&w=600';
            if (norm.includes('thun') || norm.includes('t-shirt')) return 'https://images.unsplash.com/photo-1521572267360-ee0c2909d518?auto=format&fit=crop&q=80&w=600';
            if (norm.includes('short')) return 'https://images.unsplash.com/photo-1591195853828-11db59a44f6b?auto=format&fit=crop&q=80&w=600';
            if (norm.includes('sơ mi') || norm.includes('so mi')) return 'https://images.unsplash.com/photo-1602810318383-e386cc2a3ccf?auto=format&fit=crop&q=80&w=600';
            if (norm.includes('quần dài') || norm.includes('quan dai') || norm.includes('kaki') || norm.includes('tây')) return 'https://images.unsplash.com/photo-1624378439575-d8705ad7ae80?auto=format&fit=crop&q=80&w=600';
            if (norm.includes('lót') || norm.includes('lot')) return 'https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?auto=format&fit=crop&q=80&w=600';
            if (norm.includes('khoác') || norm.includes('blazer')) return 'https://images.unsplash.com/photo-1548624149-f9b1859aa7d0?auto=format&fit=crop&q=80&w=600';
            return 'https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&q=80&w=600';
        }

        function renderCoolmateCategories(categories) {
            const grid = document.getElementById('coolmateCategoryGrid');
            if (!grid) return;
            
            // Lọc bỏ các danh mục không có sản phẩm nào (productCount === 0)
            const activeCats = (categories || []).filter(c => c.productCount !== undefined && c.productCount > 0);
            
            if (activeCats.length === 0) {
                const section = document.querySelector('.coolmate-categories-section');
                if (section) section.style.display = 'none';
                return;
            }
            
            grid.innerHTML = activeCats.map(c => {
                const img = c.imageUrl && c.imageUrl.trim() !== '' ? c.imageUrl : getCategoryFallbackImage(c.name);
                return `
                    <div class="coolmate-cat-card" onclick="selectCoolmateCategory('${c.name}')" title="${c.name}">
                        <div class="coolmate-cat-img-wrapper">
                            <img class="coolmate-cat-img" src="${img}" alt="${c.name}" onerror="this.onerror=null; this.src='${getCategoryFallbackImage(c.name)}';">
                            <div class="coolmate-cat-overlay"></div>
                        </div>
                        <div class="coolmate-cat-info">
                            <div class="coolmate-cat-name">${c.name}</div>
                            <div class="coolmate-cat-cta">Xem ngay →</div>
                        </div>
                    </div>
                `;
            }).join('');

        }

        window.selectCoolmateCategory = (catName) => {
            const catSel = document.getElementById('categoryFilter');
            if (catSel) {
                catSel.value = catName;
            }
            const prodSection = document.getElementById('products');
            if (prodSection) {
                prodSection.scrollIntoView({ behavior: 'smooth' });
            }
            if (typeof window.applyFilters === 'function') {
                window.applyFilters();
            }
        };

        window.filterCategoryByTag = (tag, btn) => {
            document.querySelectorAll('.coolmate-pill').forEach(b => b.classList.remove('active'));
            if (btn) btn.classList.add('active');
            const catSel = document.getElementById('categoryFilter');
            if (catSel) {
                catSel.value = 'all';
            }
            const prodSection = document.getElementById('products');
            if (prodSection) {
                prodSection.scrollIntoView({ behavior: 'smooth' });
            }
            if (typeof window.applyFilters === 'function') {
                window.applyFilters();
            }
        };

        window.setActiveNav = (tab, e) => {
            if (e) e.preventDefault();
            const navHome = document.getElementById('navHomeLink');
            const navProducts = document.getElementById('navProductsLink');
            if (tab === 'home') {
                if (navHome) navHome.classList.add('active');
                if (navProducts) navProducts.classList.remove('active');
                window.scrollTo({ top: 0, behavior: 'smooth' });
            } else if (tab === 'products') {
                if (navProducts) navProducts.classList.add('active');
                if (navHome) navHome.classList.remove('active');
                const prodEl = document.getElementById('products');
                if (prodEl) {
                    prodEl.scrollIntoView({ behavior: 'smooth' });
                }
            }
        };

        window.scrollToTop = () => {
            window.scrollTo({ top: 0, behavior: 'smooth' });
        };

        // Dynamically update active tab (Trang chủ vs Sản phẩm), Header Shrink & Back to Top on page scroll
        window.addEventListener('scroll', () => {
            const headerEl = document.querySelector('header');
            if (headerEl) {
                if (window.scrollY > 30) {
                    headerEl.classList.add('header-scrolled');
                } else {
                    headerEl.classList.remove('header-scrolled');
                }
            }

            // Nút cuộn lên đầu trang (Bottom Left)
            const bttBtn = document.getElementById('backToTopBtn');
            if (bttBtn) {
                if (window.scrollY > 300) {
                    bttBtn.classList.add('visible');
                } else {
                    bttBtn.classList.remove('visible');
                }
            }

            const navHome = document.getElementById('navHomeLink');
            const navProducts = document.getElementById('navProductsLink');
            if (!navHome || !navProducts) return;
            const prodEl = document.getElementById('products');
            if (!prodEl) return;
            const rect = prodEl.getBoundingClientRect();
            if (rect.top <= 180) {
                navHome.classList.remove('active');
                navProducts.classList.add('active');
            } else {
                navProducts.classList.remove('active');
                navHome.classList.add('active');
            }
        }, { passive: true });

        setTimeout(refreshAOS, 1000);

        function initContactWidget() {
            const container = document.querySelector('.contact-widget-container');
            const mainBtn = document.querySelector('.contact-main-btn');
            if (!container || !mainBtn || container.dataset.contactInit) return;
            container.dataset.contactInit = 'true';

            let isClickPinned = false;
            let hideTimeout = null;

            // Di chuột vào chính xác ô tròn màu đen
            mainBtn.addEventListener('mouseenter', () => {
                clearTimeout(hideTimeout);
                container.classList.add('active');
            });

            // Giữ mở khi chuột di chuyển lên các nút con bên trong container
            container.addEventListener('mouseenter', () => {
                clearTimeout(hideTimeout);
            });

            // Đóng menu khi chuột rời khỏi toàn bộ widget
            container.addEventListener('mouseleave', () => {
                if (!isClickPinned) {
                    hideTimeout = setTimeout(() => {
                        container.classList.remove('active');
                    }, 200);
                }
            });

            // Click vào chính xác ô tròn màu đen để toggle mở/đóng
            mainBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                if (container.classList.contains('active') && isClickPinned) {
                    container.classList.remove('active');
                    isClickPinned = false;
                } else {
                    container.classList.add('active');
                    isClickPinned = true;
                }
            });

            // Click ra ngoài màn hình thì tự động đóng menu
            document.addEventListener('click', (e) => {
                if (!container.contains(e.target)) {
                    container.classList.remove('active');
                    isClickPinned = false;
                }
            });
        }
        initContactWidget();

package com.clothingstore.project.service;

import com.clothingstore.project.model.Banner;
import com.clothingstore.project.repositories.BannerRepository;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import jakarta.transaction.Transactional;
import java.util.*;

@ApplicationScoped
public class BannerService {

    @Inject
    BannerRepository bannerRepository;

    @Transactional
    public Map<String, Object> getBanners() {
        ensureDefaults();
        List<Banner> heroes = bannerRepository.findByTypeOrdered("hero");
        List<Banner> sportsList = bannerRepository.findByTypeOrdered("sports");

        List<Map<String, Object>> heroMaps = new ArrayList<>();
        for (Banner b : heroes) {
            heroMaps.add(toMap(b));
        }

        Map<String, Object> sportsMap = sportsList.isEmpty() ? null : toMap(sportsList.get(0));

        Map<String, Object> res = new LinkedHashMap<>();
        res.put("hero", heroMaps);
        res.put("sports", sportsMap);
        return res;
    }

    @Transactional
    @SuppressWarnings("unchecked")
    public Map<String, Object> saveBanners(Map<String, Object> body) {
        ensureDefaults();

        Object heroObj = body.get("hero");
        if (heroObj instanceof List<?> heroList) {
            int order = 1;
            for (Object item : heroList) {
                if (!(item instanceof Map<?, ?> m)) continue;
                String key = m.get("id") != null && !m.get("id").toString().isBlank()
                        ? m.get("id").toString()
                        : ("hero_" + order);

                Banner b = bannerRepository.findByBannerKey(key);
                if (b == null) {
                    b = new Banner();
                    b.bannerKey = key;
                    b.type = "hero";
                }
                b.sortOrder = order++;
                if (m.containsKey("imageUrl")) b.imageUrl = str(m.get("imageUrl"));
                if (m.containsKey("title")) b.title = str(m.get("title"));
                if (m.containsKey("subtitle")) b.subtitle = str(m.get("subtitle"));
                if (m.containsKey("btnText")) b.btnText = str(m.get("btnText"));
                if (m.containsKey("overlay")) b.overlay = str(m.get("overlay"));
                bannerRepository.persist(b);
            }
        }

        Object sportsObj = body.get("sports");
        if (sportsObj instanceof Map<?, ?> m) {
            String key = m.get("id") != null && !m.get("id").toString().isBlank()
                    ? m.get("id").toString()
                    : "sports_1";
            Banner b = bannerRepository.findByBannerKey(key);
            if (b == null) {
                b = new Banner();
                b.bannerKey = key;
                b.type = "sports";
                b.sortOrder = 1;
            }
            if (m.containsKey("imageUrl")) b.imageUrl = str(m.get("imageUrl"));
            if (m.containsKey("title")) b.title = str(m.get("title"));
            if (m.containsKey("subtitle")) b.subtitle = str(m.get("subtitle"));
            bannerRepository.persist(b);
        }

        return getBanners();
    }

    @Transactional
    public Map<String, Object> resetBanners() {
        bannerRepository.deleteAll();
        ensureDefaults();
        return getBanners();
    }

    private void ensureDefaults() {
        if (bannerRepository.count() > 0) return;

        createDefault("hero_1", "hero", 1,
                "https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&q=80&w=2070",
                "Thời trang\nNâng tầm phong cách",
                "Khám phá bộ sưu tập mới nhất với chất liệu cao cấp và thiết kế vượt thời gian.",
                "Mua ngay",
                "rgba(0,0,0,0.2)");

        createDefault("hero_2", "hero", 2,
                "https://images.unsplash.com/photo-1445205170230-053b83016050?auto=format&fit=crop&q=80&w=2071",
                "Bộ Sưu Tập\nMùa Hè 2026",
                "Rạng rỡ dưới nắng với những gam màu tươi trẻ và chất liệu thoáng mát.",
                "Khám phá",
                "rgba(0,0,0,0.3)");

        createDefault("hero_3", "hero", 3,
                "https://images.unsplash.com/photo-1441984904996-e0b6ba687e04?auto=format&fit=crop&q=80&w=2070",
                "Sang Trọng\nHiện Đại",
                "Sự lựa chọn hoàn hảo cho những bữa tiệc và sự kiện quan trọng.",
                "Xem chi tiết",
                "rgba(0,0,0,0.4)");

        createDefault("sports_1", "sports", 1,
                "https://images.unsplash.com/photo-1517838277536-f5f99be501cd?auto=format&fit=crop&q=80&w=1000",
                "Bứt Phá Giới Hạn — Phong Cách Thể Thao Đẳng Cấp",
                "Khám phá bộ sưu tập trang phục thể thao thoáng khí, co giãn 4 chiều tối ưu cho mọi hoạt động thể thao & vận động mạnh.",
                null,
                null);
    }

    private void createDefault(String key, String type, int order, String imageUrl,
                               String title, String subtitle, String btnText, String overlay) {
        Banner b = new Banner();
        b.bannerKey = key;
        b.type = type;
        b.sortOrder = order;
        b.imageUrl = imageUrl;
        b.title = title;
        b.subtitle = subtitle;
        b.btnText = btnText;
        b.overlay = overlay;
        bannerRepository.persist(b);
    }

    private Map<String, Object> toMap(Banner b) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", b.bannerKey);
        m.put("imageUrl", b.imageUrl != null ? b.imageUrl : "");
        m.put("title", b.title != null ? b.title : "");
        m.put("subtitle", b.subtitle != null ? b.subtitle : "");
        if (b.btnText != null) m.put("btnText", b.btnText);
        if (b.overlay != null) m.put("overlay", b.overlay);
        return m;
    }

    private String str(Object o) {
        return o == null ? "" : o.toString();
    }
}

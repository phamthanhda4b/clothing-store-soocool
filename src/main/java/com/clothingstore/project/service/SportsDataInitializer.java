package com.clothingstore.project.service;

import com.clothingstore.project.model.Category;
import com.clothingstore.project.model.Product;
import com.clothingstore.project.model.ProductVariant;
import com.clothingstore.project.repositories.CategoryRepository;
import com.clothingstore.project.repositories.ProductRepository;
import io.quarkus.runtime.StartupEvent;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.enterprise.event.Observes;
import jakarta.inject.Inject;
import jakarta.transaction.Transactional;
import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

@ApplicationScoped
public class SportsDataInitializer {

    @Inject
    CategoryRepository categoryRepository;

    @Inject
    ProductRepository productRepository;

    private static class SportsSeed {
        String name;
        BigDecimal price;
        String imageUrl;
        String description;

        SportsSeed(String name, BigDecimal price, String imageUrl, String description) {
            this.name = name;
            this.price = price;
            this.imageUrl = imageUrl;
            this.description = description;
        }
    }

    @Transactional
    public void onStart(@Observes StartupEvent ev) {
        try {
            Category sportsCat = categoryRepository.find("name", "Đồ Thể Thao").firstResult();
            if (sportsCat == null) {
                sportsCat = new Category();
                sportsCat.name = "Đồ Thể Thao";
                sportsCat.description = "Bộ sưu tập trang phục thể thao chuyên dụng, thoáng mát, co giãn cho tập gym, chạy bộ, yoga và vận động mạnh";
                sportsCat.imageUrl = "https://images.unsplash.com/photo-1517838277536-f5f99be501cd?auto=format&fit=crop&q=80&w=800";
                categoryRepository.persist(sportsCat);
            }

            List<SportsSeed> seeds = List.of(
                new SportsSeed(
                    "Áo Đấu Thể Thao Pro-Fit VintSport",
                    BigDecimal.valueOf(350000),
                    "https://images.unsplash.com/photo-1517838277536-f5f99be501cd?auto=format&fit=crop&q=80&w=800",
                    "Áo đấu thể thao công nghệ dệt Dri-FIT siêu thoáng khí, co giãn 4 chiều hỗ trợ tối đa cho các buổi tập cường độ cao."
                ),
                new SportsSeed(
                    "Quần Short Tập Gym Co Giãn MaxSpeed",
                    BigDecimal.valueOf(280000),
                    "https://images.unsplash.com/photo-1517438476312-10d79c077509?auto=format&fit=crop&q=80&w=800",
                    "Quần short tập gym tích hợp túi khóa kéo chống rơi đồ, chất liệu polyester cao cấp thấm hút mồ hôi vượt trội."
                ),
                new SportsSeed(
                    "Áo Dynamic Running Breathable Lite",
                    BigDecimal.valueOf(320000),
                    "https://images.unsplash.com/photo-1506126613408-eca07ce68773?auto=format&fit=crop&q=80&w=800",
                    "Áo chạy bộ siêu nhẹ, có dải phản quang an toàn khi chạy ban đêm. Thiết kế ôm vừa vặn cơ thể."
                ),
                new SportsSeed(
                    "Bộ Đồ Tập Yoga High-Elastic Flex",
                    BigDecimal.valueOf(490000),
                    "https://images.unsplash.com/photo-1518611012118-696072aa579a?auto=format&fit=crop&q=80&w=800",
                    "Bộ tập Yoga nữ co giãn đa chiều, giấu viền khéo léo mang lại sự tự tin và thoải mái tuyệt đối."
                ),
                new SportsSeed(
                    "Áo Windbreaker Thể Thao Chống Nước",
                    BigDecimal.valueOf(550000),
                    "https://images.unsplash.com/photo-1556906781-9a412961c28c?auto=format&fit=crop&q=80&w=800",
                    "Áo khoác thể thao cản gió, chống sương mù và nước nhẹ. Thích hợp cho các hoạt động ngoài trời."
                ),
                new SportsSeed(
                    "Quần Jogger Thể Thao SlimFit Vint",
                    BigDecimal.valueOf(390000),
                    "https://images.unsplash.com/photo-1552674605-db6ffd4facb5?auto=format&fit=crop&q=80&w=800",
                    "Quần jogger thể thao tôn dáng, cạp chun thoải mái thích hợp cả đi tập lẫn đi chơi năng động."
                ),
                new SportsSeed(
                    "Áo Polo Thể Thao Active Cooling",
                    BigDecimal.valueOf(360000),
                    "https://images.unsplash.com/photo-1581655353564-df123a1eb820?auto=format&fit=crop&q=80&w=800",
                    "Áo polo thể thao lịch sự, chất liệu sợi làm mát tức thì, chống tia UV bảo vệ làn da."
                ),
                new SportsSeed(
                    "Áo Tanktop Tập Gym Power-Stretch",
                    BigDecimal.valueOf(240000),
                    "https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?auto=format&fit=crop&q=80&w=800",
                    "Áo khoét nách thể thao cho nam giới tập thể hình, khoe cơ bắp khỏe khoắn và thoáng mát tối đa."
                )
            );

            for (SportsSeed seed : seeds) {
                Product existing = productRepository.find("name", seed.name).firstResult();
                if (existing == null) {
                    Product p = new Product();
                    p.name = seed.name;
                    p.price = seed.price;
                    p.stock = 60;
                    p.imageUrl = seed.imageUrl;
                    p.description = seed.description;
                    p.category = sportsCat;
                    p.active = true;

                    p.variants = new ArrayList<>();
                    List<String> sizes = List.of("M", "L", "XL");
                    for (String sz : sizes) {
                        ProductVariant v = new ProductVariant();
                        v.product = p;
                        v.size = sz;
                        v.color = "Đen";
                        v.stock = 20;
                        p.variants.add(v);
                    }
                    productRepository.persist(p);
                }
            }
        } catch (Exception e) {
            System.err.println("[SportsDataInitializer] Notice: " + e.getMessage());
        }
    }
}

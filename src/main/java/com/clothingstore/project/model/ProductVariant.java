package com.clothingstore.project.model;

import jakarta.persistence.*;

@Entity
@Table(name = "product_variants")
public class ProductVariant {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    public Long id;

    public String size;  // Ví dụ: S, M, L, XL, 39, 40...
    public String color; // Ví dụ: Đen, Trắng, Xanh denim...
    public int stock;    // Số lượng tồn kho riêng cho biến thể này

    @ManyToOne
    @JoinColumn(name = "product_id")
    public Product product;

    public String getDisplayName() {
        return size + " - " + color;
    }
}

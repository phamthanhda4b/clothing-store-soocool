package com.clothingstore.project.model;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.util.List;

@Entity
@Table(name = "products")
public class Product {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    public Long id;
    public String name;
    public BigDecimal price;
    public int stock;
    @Column(name = "image_url", columnDefinition = "TEXT")
    public String imageUrl;
    @Column(columnDefinition = "TEXT")
    public String description;
    public boolean active = true;

    @ManyToOne
    @JoinColumn(name = "category_id")
    public Category category;

    @ManyToOne
    @JoinColumn(name = "supplier_id")
    public Supplier supplier;

    @ManyToOne
    @JoinColumn(name = "promotion_id")
    public Promotion promotion;

    @OneToMany(mappedBy = "product", cascade = CascadeType.ALL, orphanRemoval = true, fetch = FetchType.EAGER)
    public List<ProductVariant> variants;

    public int getTotalStock() {
        if (variants == null) return 0;
        return variants.stream().mapToInt(v -> v.stock).sum();
    }

    public String getStatus() {
        if (stock <= 0) return "HET_HANG";
        if (stock <= 10) return "SAP_HET";
        return "CON_HANG";
    }
}

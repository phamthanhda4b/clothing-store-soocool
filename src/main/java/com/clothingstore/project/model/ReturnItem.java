package com.clothingstore.project.model;

import jakarta.persistence.*;
import java.math.BigDecimal;

@Entity
@Table(name = "return_items")
public class ReturnItem {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    public Long id;

    public int quantity;
    
    @Column(name = "refund_amount")
    public BigDecimal refundAmount;

    @ManyToOne
    @JoinColumn(name = "return_id")
    public ProductReturn productReturn;

    @ManyToOne
    @JoinColumn(name = "product_id")
    public Product product;

    @ManyToOne
    @JoinColumn(name = "variant_id")
    public ProductVariant variant;
}

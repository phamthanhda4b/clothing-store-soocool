package com.clothingstore.project.model;


import jakarta.persistence.*;
import java.math.BigDecimal;

@Entity
@Table(name = "invoice_items")
public class InvoiceItem {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    public Long id;
    public int quantity;
    @Column(name = "unit_price")
    public BigDecimal unitPrice;
    public BigDecimal subtotal;

    @ManyToOne
    @JoinColumn(name = "invoice_id")
    public Invoice invoice;

    @ManyToOne
    @JoinColumn(name = "product_id")
    public Product product;

    @ManyToOne
    @JoinColumn(name = "variant_id")
    public ProductVariant variant;
}

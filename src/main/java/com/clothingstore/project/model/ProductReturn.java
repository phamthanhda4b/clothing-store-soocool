package com.clothingstore.project.model;

import jakarta.persistence.*;
import java.time.LocalDateTime;
import java.util.List;

@Entity
@Table(name = "product_returns")
public class ProductReturn {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    public Long id;

    @Column(name = "return_code")
    public String returnCode;

    @ManyToOne
    @JoinColumn(name = "customer_id")
    public Customer customer;

    @ManyToOne
    @JoinColumn(name = "invoice_id")
    public Invoice invoice;

    @Column(name = "reason")
    public String reason;

    @Column(name = "status")
    public String status = "PENDING"; // PENDING, ACCEPTED, REJECTED

    @Column(name = "created_at")
    public LocalDateTime createdAt = LocalDateTime.now();

    @OneToMany(mappedBy = "productReturn", cascade = CascadeType.ALL)
    public List<ReturnItem> items;
}

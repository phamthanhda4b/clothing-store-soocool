package com.clothingstore.project.model;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "warehouse_logs")
public class WarehouseLog {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    public Long id;
    @Column(name = "action_type")
    public String actionType; // NHAP, XUAT
    public int quantity;
    public String note;
    @Column(name = "created_at")
    public LocalDateTime createdAt = LocalDateTime.now();

    @ManyToOne
    @JoinColumn(name = "product_id")
    public Product product;
}

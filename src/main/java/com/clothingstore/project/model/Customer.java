package com.clothingstore.project.model;

import jakarta.persistence.*;
import java.time.LocalDateTime;
import java.util.List;

@Entity
@Table(name = "customers")
public class Customer {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    public Long id;
    @Column(name = "customer_code", unique = true)
    public String customerCode;
    @Column(name = "full_name")
    public String fullName;
    public String phone;
    public String email;
    public String gender;
    public String address;
    @Column(name = "created_at")
    public LocalDateTime createdAt = LocalDateTime.now();

    @OneToOne(cascade = CascadeType.ALL, orphanRemoval = true)
    @JoinColumn(name = "account_id")
    public Account account;

    public Integer points = 0;
    @Column(name = "total_spent")
    public Double totalSpent = 0.0;
}

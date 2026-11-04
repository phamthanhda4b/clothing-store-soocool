package com.clothingstore.project.model;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

@Entity
@Table(name = "invoices")
public class Invoice {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    public Long id;
    @Column(name = "invoice_code")
    public String invoiceCode;
    @Column(name = "total_amount")
    public BigDecimal totalAmount;
    @Column(name = "discount_amount")
    public BigDecimal discountAmount = BigDecimal.ZERO;
    @Column(name = "final_amount")
    public BigDecimal finalAmount;
    @Column(name = "payment_method")
    public String paymentMethod;
    @Column(name = "payment_status")
    public String paymentStatus = "CHUA_THANH_TOAN";
    @Column(name = "order_status")
    public String orderStatus = "Đang chờ duyệt";
    @Column(name = "customer_name")
    public String customerName;
    @Column(name = "customer_phone")
    public String customerPhone;
    @Column(name = "shipping_address")
    public String shippingAddress;
    @Column(name = "created_at")
    public LocalDateTime createdAt = LocalDateTime.now();

    @ManyToOne
    @JoinColumn(name = "customer_id")
    public Customer customer;

    @ManyToOne
    @JoinColumn(name = "employee_id")
    public Employee employee;

    @OneToMany(mappedBy = "invoice", cascade = CascadeType.ALL)
    public List<InvoiceItem> items;

}

package com.clothingstore.project.model;

import jakarta.persistence.*;

@Entity
@Table(name = "employees")
public class Employee {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    public Long id;
    @Column(name = "employee_code", unique = true)
    public String employeeCode;
    @Column(name = "full_name")
    public String fullName;
    public String position;
    public String phone;
    public String email;
    public String gender;
    public String address;
    @Column(name = "avatar_url")
    public String avatarUrl;
    public boolean active = true;

    @OneToOne(cascade = CascadeType.ALL, orphanRemoval = true)
    @JoinColumn(name = "account_id")
    public Account account;
}

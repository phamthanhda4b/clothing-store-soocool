package com.clothingstore.project.model;

import jakarta.persistence.*;

@Entity
@Table(name = "accounts")
public class Account {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    public Long id;

    public String username;
    public String password;
    public boolean active = true;

    @ManyToOne
    @JoinColumn(name = "role_id")
    public Role role;
}

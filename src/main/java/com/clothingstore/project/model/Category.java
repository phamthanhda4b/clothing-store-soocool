package com.clothingstore.project.model;

import jakarta.persistence.*;

@Entity
@Table(name = "categories")
public class Category {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    public Long id;
    public String name;
    public String description;

    @Column(name = "image_url", columnDefinition = "TEXT")
    public String imageUrl;
}

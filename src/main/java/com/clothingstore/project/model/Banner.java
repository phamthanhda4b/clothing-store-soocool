package com.clothingstore.project.model;

import jakarta.persistence.*;

@Entity
@Table(name = "banners")
public class Banner {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    public Long id;

    @Column(name = "banner_key", unique = true, nullable = false, length = 50)
    public String bannerKey;

    @Column(nullable = false, length = 20)
    public String type; // "hero" or "sports"

    @Column(name = "sort_order")
    public Integer sortOrder = 0;

    @Column(name = "image_url", columnDefinition = "LONGTEXT")
    public String imageUrl;

    @Column(length = 500)
    public String title;

    @Column(columnDefinition = "TEXT")
    public String subtitle;

    @Column(name = "btn_text", length = 100)
    public String btnText;

    @Column(length = 100)
    public String overlay;
}

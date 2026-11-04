package com.clothingstore.project.service;

import com.clothingstore.project.model.ProductVariant;
import com.clothingstore.project.repositories.ProductVariantRepository;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;

@ApplicationScoped
public class ProductVariantService {
    @Inject
    ProductVariantRepository repository;
}

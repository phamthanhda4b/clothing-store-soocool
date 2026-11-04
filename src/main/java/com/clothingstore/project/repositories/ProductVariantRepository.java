package com.clothingstore.project.repositories;

import com.clothingstore.project.model.ProductVariant;
import io.quarkus.hibernate.orm.panache.PanacheRepository;
import jakarta.enterprise.context.ApplicationScoped;

@ApplicationScoped
public class ProductVariantRepository implements PanacheRepository<ProductVariant> {
}

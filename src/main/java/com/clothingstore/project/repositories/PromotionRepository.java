package com.clothingstore.project.repositories;

import com.clothingstore.project.model.Promotion;
import io.quarkus.hibernate.orm.panache.PanacheRepository;
import jakarta.enterprise.context.ApplicationScoped;

@ApplicationScoped
public class PromotionRepository implements PanacheRepository<Promotion> {
}

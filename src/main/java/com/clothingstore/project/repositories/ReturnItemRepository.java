package com.clothingstore.project.repositories;

import com.clothingstore.project.model.ReturnItem;
import io.quarkus.hibernate.orm.panache.PanacheRepository;
import jakarta.enterprise.context.ApplicationScoped;

@ApplicationScoped
public class ReturnItemRepository implements PanacheRepository<ReturnItem> {
}

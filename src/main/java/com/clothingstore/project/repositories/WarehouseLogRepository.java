package com.clothingstore.project.repositories;

import com.clothingstore.project.model.WarehouseLog;
import io.quarkus.hibernate.orm.panache.PanacheRepository;
import jakarta.enterprise.context.ApplicationScoped;

@ApplicationScoped
public class WarehouseLogRepository implements PanacheRepository<WarehouseLog> {
}

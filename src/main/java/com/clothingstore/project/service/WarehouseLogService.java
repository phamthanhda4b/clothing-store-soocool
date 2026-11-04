package com.clothingstore.project.service;

import com.clothingstore.project.model.WarehouseLog;
import com.clothingstore.project.repositories.WarehouseLogRepository;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;

@ApplicationScoped
public class WarehouseLogService {
    @Inject
    WarehouseLogRepository repository;
}

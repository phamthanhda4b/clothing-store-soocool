package com.clothingstore.project.service;

import com.clothingstore.project.model.ReturnItem;
import com.clothingstore.project.repositories.ReturnItemRepository;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;

@ApplicationScoped
public class ReturnItemService {
    @Inject
    ReturnItemRepository repository;
}

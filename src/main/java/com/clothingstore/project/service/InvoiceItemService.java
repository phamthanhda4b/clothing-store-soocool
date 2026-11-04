package com.clothingstore.project.service;

import com.clothingstore.project.model.InvoiceItem;
import com.clothingstore.project.repositories.InvoiceItemRepository;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;

@ApplicationScoped
public class InvoiceItemService {
    @Inject
    InvoiceItemRepository repository;
}

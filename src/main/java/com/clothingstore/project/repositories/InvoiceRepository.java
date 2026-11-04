package com.clothingstore.project.repositories;

import com.clothingstore.project.model.Invoice;
import io.quarkus.hibernate.orm.panache.PanacheRepository;
import jakarta.enterprise.context.ApplicationScoped;

@ApplicationScoped
public class InvoiceRepository implements PanacheRepository<Invoice> {
    public Invoice findByCode(String code) {
        return find("invoiceCode", code).firstResult();
    }
}

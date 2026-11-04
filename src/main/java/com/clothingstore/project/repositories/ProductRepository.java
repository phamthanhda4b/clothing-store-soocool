package com.clothingstore.project.repositories;

import com.clothingstore.project.model.Product;
import io.quarkus.hibernate.orm.panache.PanacheRepository;
import jakarta.enterprise.context.ApplicationScoped;
import java.util.List;

@ApplicationScoped
public class ProductRepository implements PanacheRepository<Product> {
    public List<Product> searchByName(String name) {
        return list("name LIKE ?1 AND active = true", "%" + name + "%");
    }
}

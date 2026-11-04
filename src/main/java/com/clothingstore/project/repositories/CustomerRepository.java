package com.clothingstore.project.repositories;

import com.clothingstore.project.model.Customer;
import io.quarkus.hibernate.orm.panache.PanacheRepository;
import jakarta.enterprise.context.ApplicationScoped;
import java.util.List;

@ApplicationScoped
public class CustomerRepository implements PanacheRepository<Customer> {
    public List<Customer> searchByName(String name) {
        return list("fullName LIKE ?1 OR phone LIKE ?1", "%" + name + "%");
    }
}

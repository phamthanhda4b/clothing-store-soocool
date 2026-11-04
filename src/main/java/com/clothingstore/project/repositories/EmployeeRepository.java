package com.clothingstore.project.repositories;

import com.clothingstore.project.model.Employee;
import io.quarkus.hibernate.orm.panache.PanacheRepository;
import jakarta.enterprise.context.ApplicationScoped;
import java.util.List;

@ApplicationScoped
public class EmployeeRepository implements PanacheRepository<Employee> {
    public List<Employee> searchByName(String name) {
        return list("LOWER(fullName) LIKE LOWER(?1) OR phone LIKE ?1", "%" + name + "%");
    }
}

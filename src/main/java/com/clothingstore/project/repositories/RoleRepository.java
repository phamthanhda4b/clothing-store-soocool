package com.clothingstore.project.repositories;

import com.clothingstore.project.model.Role;
import io.quarkus.hibernate.orm.panache.PanacheRepository;
import jakarta.enterprise.context.ApplicationScoped;

@ApplicationScoped
public class RoleRepository implements PanacheRepository<Role> {
    public Role findByName(String name) {
        return find("name", name).firstResult();
    }
}

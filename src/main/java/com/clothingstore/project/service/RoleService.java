package com.clothingstore.project.service;

import com.clothingstore.project.model.Role;
import com.clothingstore.project.repositories.RoleRepository;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;

@ApplicationScoped
public class RoleService {
    @Inject
    RoleRepository repository;
}

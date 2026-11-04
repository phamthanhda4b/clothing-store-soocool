package com.clothingstore.project.service;

import com.clothingstore.project.model.Account;
import com.clothingstore.project.repositories.AccountRepository;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import jakarta.transaction.Transactional;
import java.util.List;

@ApplicationScoped
public class AccountService {

    @Inject
    AccountRepository accountRepository;

    public List<Account> getAll(String role) {
        if (role != null && !role.isEmpty()) {
            return accountRepository.find("role.name = ?1", role).list();
        }
        return accountRepository.listAll();
    }

    @Transactional
    public Account toggleStatus(Long id) {
        Account a = accountRepository.findById(id);
        if (a == null) return null;
        a.active = !a.active;
        return a;
    }

    @Transactional
    public boolean delete(Long id) {
        Account a = accountRepository.findById(id);
        if (a == null) return false;
        return accountRepository.deleteById(id);
    }
}

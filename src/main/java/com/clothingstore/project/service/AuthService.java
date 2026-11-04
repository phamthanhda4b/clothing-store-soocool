package com.clothingstore.project.service;

import com.clothingstore.project.model.Account;
import com.clothingstore.project.model.Customer;
import com.clothingstore.project.model.Role;
import com.clothingstore.project.repositories.AccountRepository;
import com.clothingstore.project.repositories.CustomerRepository;
import com.clothingstore.project.repositories.RoleRepository;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import jakarta.transaction.Transactional;
import java.util.Map;

@ApplicationScoped
public class AuthService {

    @Inject
    AccountRepository accountRepository;

    @Inject
    CustomerRepository customerRepository;

    @Inject
    RoleRepository roleRepository;

    @Transactional
    public Map<String, Object> login(String username, String password) {
        Account account = accountRepository.findByUsername(username);
        if (account == null || !account.password.equals(password) || !account.active) {
            return null;
        }

        Long targetId = account.id;
        if (account.role != null && account.role.name.equalsIgnoreCase("CUSTOMER")) {
            Customer c = customerRepository.find("account", account).firstResult();
            if (c == null) {
                c = new Customer();
                c.fullName = account.username;
                c.account = account;
                customerRepository.persist(c);
                c.customerCode = "KH" + String.format("%05d", c.id);
            }
            targetId = c.id;
        }

        return Map.of(
                "id", targetId,
                "username", account.username,
                "role", account.role != null ? account.role.name.toUpperCase() : "NHAN_VIEN"
        );
    }

    @Transactional
    public void register(String username, String password, String fullName, String phone) {
        if (accountRepository.findByUsername(username) != null) {
            throw new IllegalArgumentException("Tên đăng nhập đã tồn tại");
        }

        Account account = new Account();
        account.username = username;
        account.password = password;
        account.active = true;

        Role customerRole = roleRepository.findByName("CUSTOMER");
        if (customerRole == null) {
            customerRole = new Role();
            customerRole.name = "CUSTOMER";
            roleRepository.persist(customerRole);
        }
        account.role = customerRole;
        accountRepository.persist(account);

        Customer customer = new Customer();
        customer.fullName = fullName != null ? fullName : username;
        customer.phone = phone;
        customer.account = account;
        customerRepository.persist(customer);
        customer.customerCode = "KH" + String.format("%05d", customer.id);
    }
}

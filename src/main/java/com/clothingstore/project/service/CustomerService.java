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
import java.util.*;

@ApplicationScoped
public class CustomerService {

    @Inject
    CustomerRepository customerRepository;

    @Inject
    AccountRepository accountRepository;

    @Inject
    RoleRepository roleRepository;

    public List<Map<String, Object>> getAll(String search) {
        List<Customer> list = (search != null && !search.isEmpty())
                ? customerRepository.searchByName(search)
                : customerRepository.listAll();
        List<Map<String, Object>> result = new ArrayList<>();
        for (Customer c : list) result.add(toMap(c));
        return result;
    }

    public Map<String, Object> getById(Long id) {
        Customer c = customerRepository.findById(id);
        if (c == null) return null;
        return toMap(c);
    }

    @Transactional
    public Map<String, Object> create(Map<String, Object> body) {
        Customer c = new Customer();
        c.fullName = (String) body.get("fullName");
        c.phone = (String) body.get("phone");
        c.email = (String) body.get("email");
        c.gender = (String) body.get("gender");
        c.address = (String) body.get("address");

        String username = (String) body.get("username");
        String password = (String) body.get("password");
        if (username != null && !username.trim().isEmpty()) {
            if (accountRepository.findByUsername(username) != null) {
                throw new IllegalArgumentException("Tên đăng nhập đã tồn tại");
            }
            Account acc = new Account();
            acc.username = username;
            acc.password = (password != null && !password.trim().isEmpty()) ? password : "123";
            acc.active = true;
            Role r = roleRepository.findByName("CUSTOMER");
            if (r == null) {
                r = new Role();
                r.name = "CUSTOMER";
                roleRepository.persist(r);
            }
            acc.role = r;
            accountRepository.persist(acc);
            c.account = acc;
        }

        customerRepository.persist(c);
        if (c.customerCode == null || c.customerCode.isEmpty()) {
            c.customerCode = "KH" + String.format("%05d", c.id);
        }
        return toMap(c);
    }

    @Transactional
    public Map<String, Object> update(Long id, Map<String, Object> body) {
        Customer c = customerRepository.findById(id);
        if (c == null) return null;
        if (body.get("customerCode") != null) c.customerCode = (String) body.get("customerCode");
        if (body.get("fullName") != null) c.fullName = (String) body.get("fullName");
        if (body.get("phone") != null) c.phone = (String) body.get("phone");
        if (body.get("email") != null) c.email = (String) body.get("email");
        if (body.get("gender") != null) c.gender = (String) body.get("gender");
        if (body.get("address") != null) c.address = (String) body.get("address");

        String username = (String) body.get("username");
        String password = (String) body.get("password");

        if (username != null && !username.trim().isEmpty()) {
            if (c.account == null) {
                if (accountRepository.findByUsername(username) != null) {
                    throw new IllegalArgumentException("Tên đăng nhập đã tồn tại");
                }
                Account acc = new Account();
                acc.username = username;
                acc.password = (password != null && !password.trim().isEmpty()) ? password : "123";
                acc.active = true;
                Role r = roleRepository.findByName("CUSTOMER");
                if (r == null) {
                    r = new Role();
                    r.name = "CUSTOMER";
                    roleRepository.persist(r);
                }
                acc.role = r;
                accountRepository.persist(acc);
                c.account = acc;
            } else {
                if (password != null && !password.trim().isEmpty()) {
                    c.account.password = password;
                }
            }
        }

        return toMap(c);
    }

    @Transactional
    public boolean delete(Long id) {
        Customer c = customerRepository.findById(id);
        if (c == null) return false;
        return customerRepository.deleteById(id);
    }

    private Map<String, Object> toMap(Customer c) {
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("id", c.id);
        map.put("customerCode", c.customerCode != null ? c.customerCode : "KH" + String.format("%05d", c.id));
        map.put("fullName", c.fullName);
        map.put("phone", c.phone);
        map.put("email", c.email);
        map.put("gender", c.gender);
        map.put("address", c.address);
        map.put("createdAt", c.createdAt);
        map.put("points", c.points != null ? c.points : 0);
        map.put("totalSpent", c.totalSpent != null ? c.totalSpent : 0.0);
        if (c.account != null) {
            map.put("account", Map.of("username", c.account.username));
        }
        return map;
    }
}

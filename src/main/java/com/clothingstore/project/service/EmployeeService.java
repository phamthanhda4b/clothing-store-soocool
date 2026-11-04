package com.clothingstore.project.service;

import com.clothingstore.project.model.Account;
import com.clothingstore.project.model.Employee;
import com.clothingstore.project.model.Role;
import com.clothingstore.project.repositories.AccountRepository;
import com.clothingstore.project.repositories.EmployeeRepository;
import com.clothingstore.project.repositories.RoleRepository;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import jakarta.transaction.Transactional;
import java.time.LocalDateTime;
import java.time.YearMonth;
import java.util.*;

@ApplicationScoped
public class EmployeeService {

    @Inject
    EmployeeRepository employeeRepository;

    @Inject
    AccountRepository accountRepository;

    @Inject
    RoleRepository roleRepository;

    public List<Map<String, Object>> getLeaderboard() {
        LocalDateTime startOfMonth = YearMonth.now().atDay(1).atStartOfDay();
        LocalDateTime endOfMonth = YearMonth.now().atEndOfMonth().atTime(23, 59, 59);

        List<Object[]> stats = employeeRepository.getEntityManager()
                .createQuery("SELECT e.id, e.fullName, e.employeeCode, e.avatarUrl, SUM(i.finalAmount) as totalSales " +
                            "FROM Invoice i JOIN i.employee e " +
                            "WHERE i.createdAt >= :start AND i.createdAt <= :end " +
                            "GROUP BY e.id, e.fullName, e.employeeCode, e.avatarUrl " +
                            "ORDER BY totalSales DESC", Object[].class)
                .setParameter("start", startOfMonth)
                .setParameter("end", endOfMonth)
                .getResultList();

        List<Map<String, Object>> result = new ArrayList<>();
        for (Object[] row : stats) {
            Map<String, Object> map = new LinkedHashMap<>();
            map.put("employeeId", row[0]);
            map.put("fullName", row[1]);
            map.put("employeeCode", row[2]);
            map.put("avatarUrl", row[3]);
            map.put("totalSales", row[4]);
            result.add(map);
        }
        return result;
    }

    public List<Map<String, Object>> getAll(String search) {
        List<Employee> list = (search != null && !search.isEmpty())
                ? employeeRepository.searchByName(search)
                : employeeRepository.list("active", true);
        List<Map<String, Object>> result = new ArrayList<>();
        for (Employee e : list) result.add(toMap(e));
        return result;
    }

    public Map<String, Object> getById(Long id) {
        Employee e = employeeRepository.findById(id);
        if (e == null) return null;
        return toMap(e);
    }

    @Transactional
    public Map<String, Object> create(Map<String, Object> body) {
        Employee e = new Employee();
        updateEmployeeFromMap(e, body);
        employeeRepository.persist(e);
        if (e.employeeCode == null || e.employeeCode.isEmpty()) {
            e.employeeCode = "NV" + String.format("%05d", e.id);
        }
        return toMap(e);
    }

    @Transactional
    public Map<String, Object> update(Long id, Map<String, Object> body) {
        Employee e = employeeRepository.findById(id);
        if (e == null) return null;
        updateEmployeeFromMap(e, body);
        return toMap(e);
    }

    @Transactional
    public boolean delete(Long id) {
        Employee e = employeeRepository.findById(id);
        if (e == null) return false;
        e.active = false;
        return true;
    }

    private void updateEmployeeFromMap(Employee e, Map<String, Object> body) {
        if (body.get("employeeCode") != null) e.employeeCode = (String) body.get("employeeCode");
        if (body.get("fullName") != null) e.fullName = (String) body.get("fullName");
        if (body.get("position") != null) e.position = (String) body.get("position");
        if (body.get("phone") != null) e.phone = (String) body.get("phone");
        if (body.get("email") != null) e.email = (String) body.get("email");
        if (body.get("gender") != null) e.gender = (String) body.get("gender");
        if (body.get("address") != null) e.address = (String) body.get("address");

        String username = (String) body.get("username");
        String password = (String) body.get("password");
        String roleName = (String) body.get("role");

        if (username != null && !username.isEmpty()) {
            if (e.account == null) {
                if (accountRepository.findByUsername(username) != null) {
                    throw new RuntimeException("Tên đăng nhập '" + username + "' đã được sử dụng!");
                }
                e.account = new Account();
            } else if (!e.account.username.equals(username)) {
                if (accountRepository.findByUsername(username) != null) {
                    throw new RuntimeException("Tên đăng nhập mới '" + username + "' đã được sử dụng!");
                }
            }

            e.account.username = username;
            if (password != null && !password.isEmpty()) {
                e.account.password = password;
            }

            String rName = (roleName == null || roleName.isEmpty()) ? "NHAN_VIEN" : roleName.toUpperCase();
            Role r = roleRepository.findByName(rName);
            if (r == null) {
                r = new Role();
                r.name = rName;
                roleRepository.persist(r);
                roleRepository.getEntityManager().flush();
            }
            e.account.role = r;

            if (e.account.id == null) {
                accountRepository.persist(e.account);
            }
        }
    }

    private Map<String, Object> toMap(Employee e) {
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("id", e.id);
        map.put("employeeCode", e.employeeCode != null ? e.employeeCode : "NV" + String.format("%05d", e.id));
        map.put("fullName", e.fullName);
        map.put("position", e.position);
        map.put("phone", e.phone);
        map.put("email", e.email);
        map.put("gender", e.gender);
        map.put("address", e.address);
        map.put("avatarUrl", e.avatarUrl);
        map.put("active", e.active);
        if (e.account != null) {
            map.put("username", e.account.username);
            if (e.account.role != null) {
                map.put("role", e.account.role.name);
            }
        }
        return map;
    }
}

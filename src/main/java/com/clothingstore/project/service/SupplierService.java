package com.clothingstore.project.service;

import com.clothingstore.project.model.Product;
import com.clothingstore.project.model.Supplier;
import com.clothingstore.project.repositories.ProductRepository;
import com.clothingstore.project.repositories.SupplierRepository;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import jakarta.transaction.Transactional;
import java.util.*;
import java.util.stream.Collectors;

@ApplicationScoped
public class SupplierService {

    @Inject
    SupplierRepository supplierRepository;

    @Inject
    ProductRepository productRepository;

    public List<Map<String, Object>> getAll() {
        List<Supplier> list = supplierRepository.list("active", true);
        List<Map<String, Object>> result = new ArrayList<>();
        for (Supplier s : list) {
            List<Product> products = productRepository.list("supplier", s);
            List<Long> productIds = products.stream().map(p -> p.id).collect(Collectors.toList());
            String productNames = products.stream().map(p -> p.name).collect(Collectors.joining(", "));

            Map<String, Object> map = new LinkedHashMap<>();
            map.put("id", s.id);
            map.put("name", s.name);
            map.put("phone", s.phone != null ? s.phone : "");
            map.put("email", s.email != null ? s.email : "");
            map.put("address", s.address != null ? s.address : "");
            map.put("productNames", productNames.isEmpty() ? "—" : productNames);
            map.put("productIds", productIds);
            result.add(map);
        }
        return result;
    }

    @Transactional
    public Supplier create(Map<String, Object> body) {
        Supplier s = new Supplier();
        s.name = (String) body.get("name");
        s.phone = (String) body.get("phone");
        s.email = (String) body.get("email");
        s.address = (String) body.get("address");
        supplierRepository.persist(s);

        updateSupplierProducts(s, body.get("productIds"));
        return s;
    }

    @Transactional
    public Supplier update(Long id, Map<String, Object> body) {
        Supplier s = supplierRepository.findById(id);
        if (s == null) return null;

        if (body.get("name") != null) s.name = (String) body.get("name");
        if (body.get("phone") != null) s.phone = (String) body.get("phone");
        if (body.get("email") != null) s.email = (String) body.get("email");
        if (body.get("address") != null) s.address = (String) body.get("address");

        updateSupplierProducts(s, body.get("productIds"));
        return s;
    }

    @Transactional
    public boolean delete(Long id) {
        Supplier s = supplierRepository.findById(id);
        if (s == null) return false;

        productRepository.update("supplier = null where supplier = ?1", s);
        s.active = false;
        return true;
    }

    private void updateSupplierProducts(Supplier s, Object productIdsObj) {
        if (productIdsObj instanceof List) {
            List<?> ids = (List<?>) productIdsObj;
            List<Long> newIds = ids.stream()
                    .map(id -> Long.parseLong(id.toString()))
                    .collect(Collectors.toList());

            productRepository.update("supplier = null where supplier = ?1", s);

            if (!newIds.isEmpty()) {
                productRepository.update("supplier = ?1 where id in ?2", s, newIds);
            }
        }
    }
}

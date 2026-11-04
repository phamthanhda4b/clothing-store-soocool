package com.clothingstore.project.service;

import com.clothingstore.project.model.Product;
import com.clothingstore.project.model.ProductVariant;
import com.clothingstore.project.model.WarehouseLog;
import com.clothingstore.project.repositories.ProductRepository;
import com.clothingstore.project.repositories.ProductVariantRepository;
import com.clothingstore.project.repositories.WarehouseLogRepository;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import jakarta.transaction.Transactional;
import java.util.*;

@ApplicationScoped
public class WarehouseService {

    @Inject
    ProductRepository productRepository;

    @Inject
    ProductVariantRepository variantRepository;

    @Inject
    WarehouseLogRepository warehouseLogRepository;

    public List<Map<String, Object>> getLowStock() {
        List<ProductVariant> variants = variantRepository.list("stock <= ?1", 5);
        List<Map<String, Object>> result = new ArrayList<>();
        for (ProductVariant v : variants) {
            result.add(Map.of(
                "id", v.id,
                "name", v.product.name + " (" + v.getDisplayName() + ")",
                "stock", v.stock,
                "status", v.stock == 0 ? "OUT_OF_STOCK" : "LOW_STOCK"
            ));
        }
        return result;
    }

    public List<Map<String, Object>> getLogs() {
        List<WarehouseLog> logs = warehouseLogRepository.list("order by createdAt desc");
        List<Map<String, Object>> result = new ArrayList<>();
        for (WarehouseLog log : logs) {
            result.add(Map.of(
                "id", log.id,
                "product", log.product != null ? log.product.name : "N/A",
                "actionType", log.actionType,
                "quantity", log.quantity,
                "note", log.note != null ? log.note : "",
                "createdAt", log.createdAt.toString()
            ));
        }
        return result;
    }

    @Transactional
    public Map<String, Object> importStock(Map<String, Object> body) {
        Long productId = Long.parseLong(body.get("productId").toString());
        int qty = Integer.parseInt(body.get("quantity").toString());
        String note = (String) body.get("note");

        Product p = productRepository.findById(productId);
        if (p == null) {
            throw new IllegalArgumentException("Không tìm thấy sản phẩm");
        }

        if (body.get("variantId") != null && !body.get("variantId").toString().isEmpty()) {
            Long variantId = Long.parseLong(body.get("variantId").toString());
            ProductVariant v = variantRepository.findById(variantId);
            if (v != null) {
                v.stock += qty;
                note = (note != null ? note : "") + " (Size/Màu: " + v.getDisplayName() + ")";
            }
        } else {
            p.stock += qty;
        }

        WarehouseLog log = new WarehouseLog();
        log.product = p;
        log.actionType = "NHAP";
        log.quantity = qty;
        log.note = note;
        warehouseLogRepository.persist(log);

        p.stock = p.getTotalStock() > 0 ? p.getTotalStock() : p.stock;

        return Map.of(
            "message", "Nhập kho thành công",
            "newStock", p.stock
        );
    }
}

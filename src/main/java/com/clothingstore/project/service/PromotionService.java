package com.clothingstore.project.service;

import com.clothingstore.project.model.Product;
import com.clothingstore.project.model.Promotion;
import com.clothingstore.project.repositories.ProductRepository;
import com.clothingstore.project.repositories.PromotionRepository;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import jakarta.transaction.Transactional;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.*;

@ApplicationScoped
public class PromotionService {

    @Inject
    PromotionRepository promotionRepository;

    @Inject
    ProductRepository productRepository;

    public List<Map<String, Object>> getAll() {
        List<Promotion> list = promotionRepository.list("active", true);
        List<Map<String, Object>> result = new ArrayList<>();
        for (Promotion p : list) {
            Product prod = productRepository.find("promotion", p).firstResult();

            boolean isActive = p.active;
            LocalDate today = LocalDate.now();
            if (p.startDate != null && today.isBefore(p.startDate)) {
                isActive = false;
            }
            if (p.endDate != null && today.isAfter(p.endDate)) {
                isActive = false;
            }

            Map<String, Object> map = new LinkedHashMap<>();
            map.put("id", p.id);
            map.put("name", p.name);
            map.put("discountPercent", p.discountPercent);
            map.put("startDate", p.startDate != null ? p.startDate.toString() : "");
            map.put("endDate", p.endDate != null ? p.endDate.toString() : "");
            map.put("productName", prod != null ? prod.name : "—");
            map.put("productId", prod != null ? prod.id : null);
            map.put("active", isActive);
            result.add(map);
        }
        return result;
    }

    @Transactional
    public Promotion create(Map<String, Object> body) {
        Promotion p = new Promotion();
        updatePromotionFields(p, body);
        promotionRepository.persist(p);

        linkProductToPromotion(p, body.get("productId"));
        return p;
    }

    @Transactional
    public Promotion update(Long id, Map<String, Object> body) {
        Promotion p = promotionRepository.findById(id);
        if (p == null) return null;

        updatePromotionFields(p, body);

        productRepository.update("promotion = null where promotion = ?1", p);
        linkProductToPromotion(p, body.get("productId"));

        return p;
    }

    @Transactional
    public boolean delete(Long id) {
        Promotion p = promotionRepository.findById(id);
        if (p == null) return false;

        productRepository.update("promotion = null where promotion = ?1", p);
        p.active = false;
        return true;
    }

    private void updatePromotionFields(Promotion p, Map<String, Object> body) {
        if (body.get("name") != null) p.name = (String) body.get("name");
        if (body.get("discountPercent") != null)
            p.discountPercent = new BigDecimal(body.get("discountPercent").toString());
        if (body.get("startDate") != null && !body.get("startDate").toString().isEmpty())
            p.startDate = LocalDate.parse(body.get("startDate").toString());
        if (body.get("endDate") != null && !body.get("endDate").toString().isEmpty())
            p.endDate = LocalDate.parse(body.get("endDate").toString());
    }

    private void linkProductToPromotion(Promotion p, Object productIdObj) {
        if (productIdObj != null && !productIdObj.toString().isEmpty()) {
            Long prodId = Long.parseLong(productIdObj.toString());
            Product prod = productRepository.findById(prodId);
            if (prod != null) {
                prod.promotion = p;
            }
        }
    }
}

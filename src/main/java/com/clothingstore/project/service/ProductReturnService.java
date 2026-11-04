package com.clothingstore.project.service;

import com.clothingstore.project.model.*;
import com.clothingstore.project.repositories.*;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import jakarta.transaction.Transactional;
import java.math.BigDecimal;
import java.util.*;

@ApplicationScoped
public class ProductReturnService {

    @Inject
    ProductReturnRepository productReturnRepository;

    @Inject
    ReturnItemRepository returnItemRepository;

    @Inject
    CustomerRepository customerRepository;

    @Inject
    InvoiceRepository invoiceRepository;

    @Inject
    ProductRepository productRepository;

    @Inject
    ProductVariantRepository variantRepository;

    @Inject
    WarehouseLogRepository warehouseLogRepository;

    public List<Map<String, Object>> getAll() {
        List<ProductReturn> list = productReturnRepository.listAllDesc();
        List<Map<String, Object>> result = new ArrayList<>();
        for (ProductReturn r : list) result.add(toMap(r));
        return result;
    }

    @Transactional
    public Map<String, Object> create(Map<String, Object> body) {
        ProductReturn r = new ProductReturn();
        r.reason = (String) body.get("reason");

        Object customerIdObj = body.get("customerId");
        if (customerIdObj != null && !customerIdObj.toString().isEmpty() && !"null".equals(customerIdObj.toString())) {
            r.customer = customerRepository.findById(Long.parseLong(customerIdObj.toString()));
        }

        Long invoiceId = Long.parseLong(body.get("invoiceId").toString());
        if (productReturnRepository.find("invoice.id", invoiceId).firstResult() != null) {
            throw new IllegalArgumentException("Hóa đơn này đã được trả hàng trước đó.");
        }
        r.invoice = invoiceRepository.findById(invoiceId);
        if (r.invoice != null) {
            r.invoice.orderStatus = "Yêu cầu hoàn trả";
        }

        r.returnCode = "RET" + System.currentTimeMillis() / 1000;
        r.status = "PENDING";
        productReturnRepository.persist(r);

        List<Map<String, Object>> itemsData = (List<Map<String, Object>>) body.get("items");
        if (itemsData != null) {
            for (Map<String, Object> iData : itemsData) {
                ReturnItem item = new ReturnItem();
                item.productReturn = r;
                Product p = productRepository.findById(Long.parseLong(iData.get("productId").toString()));
                item.product = p;

                Object vIdObj = iData.get("variantId");
                if (vIdObj != null && !vIdObj.toString().isEmpty() && !"null".equals(vIdObj.toString())) {
                    item.variant = variantRepository.findById(Long.parseLong(vIdObj.toString()));
                }

                item.quantity = Integer.parseInt(iData.get("quantity").toString());
                item.refundAmount = new BigDecimal(iData.get("refundAmount").toString());
                returnItemRepository.persist(item);
            }
        }

        return toMap(r);
    }

    @Transactional
    public Map<String, Object> updateStatus(Long id, Map<String, String> body) {
        ProductReturn r = productReturnRepository.findById(id);
        if (r == null) throw new NoSuchElementException("Không tìm thấy yêu cầu trả hàng");

        String newStatus = body.get("status");
        if (r.status.equals("PENDING") && newStatus.equals("ACCEPTED")) {
            BigDecimal totalRefund = BigDecimal.ZERO;
            if (r.items != null) {
                for (ReturnItem item : r.items) {
                    totalRefund = totalRefund.add(item.refundAmount);

                    if (item.variant != null) {
                        item.variant.stock += item.quantity;
                        Product parent = item.variant.product;
                        parent.stock = parent.getTotalStock();
                    } else if (item.product != null) {
                        item.product.stock += item.quantity;
                    }

                    WarehouseLog log = new WarehouseLog();
                    log.product = item.product;
                    log.actionType = "NHAP";
                    log.quantity = item.quantity;
                    log.note = "Khách trả hàng - Mã phiếu: " + r.returnCode;
                    warehouseLogRepository.persist(log);
                }
            }

            if (r.customer != null) {
                int pointsToDeduct = totalRefund.divide(new BigDecimal("10000"), 0, java.math.RoundingMode.DOWN).intValue();
                if (r.customer.points == null) r.customer.points = 0;
                r.customer.points = Math.max(0, r.customer.points - pointsToDeduct);

                if (r.customer.totalSpent == null) r.customer.totalSpent = 0.0;
                r.customer.totalSpent = Math.max(0, r.customer.totalSpent - totalRefund.doubleValue());
            }

            if (r.invoice != null) {
                r.invoice.orderStatus = "Đã hoàn trả";
            }
        } else if (r.status.equals("PENDING") && newStatus.equals("REJECTED")) {
            if (r.invoice != null) {
                r.invoice.orderStatus = "Từ chối hoàn trả";
            }
        }
        r.status = newStatus;
        return toMap(r);
    }

    private Map<String, Object> toMap(ProductReturn r) {
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("id", r.id);
        map.put("returnCode", r.returnCode);
        map.put("reason", r.reason);
        map.put("status", r.status);
        map.put("createdAt", r.createdAt);
        map.put("customer", r.customer != null ? Map.of("id", r.customer.id, "fullName", r.customer.fullName, "customerCode", r.customer.customerCode != null ? r.customer.customerCode : "") : null);
        map.put("invoice", r.invoice != null ? Map.of("id", r.invoice.id, "invoiceCode", r.invoice.invoiceCode) : null);

        List<Map<String, Object>> items = new ArrayList<>();
        if (r.items != null) {
            for (ReturnItem i : r.items) {
                items.add(Map.of(
                    "id", i.id,
                    "productName", i.product != null ? i.product.name : "N/A",
                    "variantName", i.variant != null ? i.variant.getDisplayName() : "",
                    "quantity", i.quantity,
                    "refundAmount", i.refundAmount
                ));
            }
        }
        map.put("items", items);
        return map;
    }
}

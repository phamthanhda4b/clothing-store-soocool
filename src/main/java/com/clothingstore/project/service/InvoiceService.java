package com.clothingstore.project.service;

import com.clothingstore.project.model.*;
import com.clothingstore.project.repositories.*;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import jakarta.transaction.Transactional;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.*;

@ApplicationScoped
public class InvoiceService {

    @Inject
    InvoiceRepository invoiceRepository;

    @Inject
    InvoiceItemRepository invoiceItemRepository;

    @Inject
    ProductRepository productRepository;

    @Inject
    ProductVariantRepository variantRepository;

    @Inject
    CustomerRepository customerRepository;

    @Inject
    EmployeeRepository employeeRepository;

    @Inject
    ProductReturnRepository productReturnRepository;

    @Inject
    WarehouseLogRepository warehouseLogRepository;

    public List<Map<String, Object>> getAll() {
        List<Invoice> list = invoiceRepository.listAll();
        List<Map<String, Object>> result = new ArrayList<>();
        for (Invoice inv : list) {
            result.add(toMap(inv));
        }
        return result;
    }

    public Map<String, Object> getById(Long id) {
        Invoice inv = invoiceRepository.findById(id);
        if (inv == null) return null;
        return toMap(inv);
    }

    public Map<String, Object> getByCode(String code) {
        Invoice inv = invoiceRepository.findByCode(code);
        if (inv == null) return null;
        return toMap(inv);
    }

    @Transactional
    public Map<String, Object> create(Map<String, Object> body) {
        Invoice inv = new Invoice();
        inv.invoiceCode = "HD" + System.currentTimeMillis();
        inv.paymentMethod = (String) body.get("paymentMethod");
        inv.paymentStatus = "DA_THANH_TOAN";

        if (body.get("customerId") != null && !body.get("customerId").toString().isEmpty())
            inv.customer = customerRepository.findById(Long.parseLong(body.get("customerId").toString()));

        if (body.get("employeeId") != null && !body.get("employeeId").toString().isEmpty())
            inv.employee = employeeRepository.findById(Long.parseLong(body.get("employeeId").toString()));

        if (body.get("customerName") != null) inv.customerName = body.get("customerName").toString();
        if (body.get("customerPhone") != null) inv.customerPhone = body.get("customerPhone").toString();
        if (body.get("shippingAddress") != null) inv.shippingAddress = body.get("shippingAddress").toString();

        invoiceRepository.persist(inv);

        List<Map<String, Object>> itemsData = (List<Map<String, Object>>) body.get("items");
        if (itemsData == null || itemsData.isEmpty()) {
            throw new IllegalArgumentException("Hóa đơn không có sản phẩm");
        }

        BigDecimal originalTotal = BigDecimal.ZERO;
        BigDecimal finalTotal = BigDecimal.ZERO;
        List<InvoiceItem> items = new ArrayList<>();
        LocalDate today = LocalDate.now();

        for (Map<String, Object> itemData : itemsData) {
            Long productId = Long.parseLong(itemData.get("productId").toString());
            Product p = productRepository.findById(productId);
            if (p == null) continue;

            int qty = Integer.parseInt(itemData.get("quantity").toString());
            if (qty <= 0) continue;

            InvoiceItem item = new InvoiceItem();
            item.invoice = inv;
            item.product = p;
            item.quantity = qty;

            if (itemData.get("variantId") != null && !itemData.get("variantId").toString().isEmpty()) {
                ProductVariant v = variantRepository.findById(Long.parseLong(itemData.get("variantId").toString()));
                if (v != null) {
                    item.variant = v;
                    v.stock -= qty;
                }
            } else {
                p.stock -= qty;
            }

            BigDecimal unitPrice = p.price;
            Promotion promo = p.promotion;
            if (promo != null && promo.active) {
                if ((promo.startDate == null || !today.isBefore(promo.startDate)) &&
                    (promo.endDate == null || !today.isAfter(promo.endDate))) {
                    BigDecimal discountRate = promo.discountPercent.divide(new BigDecimal("100"), 4, RoundingMode.HALF_UP);
                    unitPrice = unitPrice.multiply(BigDecimal.ONE.subtract(discountRate));
                }
            }

            item.unitPrice = unitPrice;
            item.subtotal = unitPrice.multiply(BigDecimal.valueOf(qty));
            invoiceItemRepository.persist(item);

            WarehouseLog log = new WarehouseLog();
            log.product = p;
            log.actionType = "XUAT";
            log.quantity = qty;
            log.note = "Bán hàng - HĐ: " + inv.invoiceCode + (item.variant != null ? " (Size/Màu: " + item.variant.getDisplayName() + ")" : "");
            warehouseLogRepository.persist(log);

            originalTotal = originalTotal.add(p.price.multiply(BigDecimal.valueOf(qty)));
            finalTotal = finalTotal.add(item.subtotal);
            items.add(item);
        }

        inv.totalAmount = originalTotal;
        inv.discountAmount = originalTotal.subtract(finalTotal);

        int usedPoints = 0;
        if (body.get("usedPoints") != null) {
            usedPoints = Integer.parseInt(body.get("usedPoints").toString());
        }

        if (usedPoints > 0 && inv.customer != null && inv.customer.points != null && inv.customer.points >= usedPoints) {
            BigDecimal pointsDiscount = BigDecimal.valueOf((usedPoints / 100) * 10000);
            inv.discountAmount = inv.discountAmount.add(pointsDiscount);
            inv.customer.points -= usedPoints;
            finalTotal = finalTotal.subtract(pointsDiscount);
        }

        BigDecimal couponDiscount = BigDecimal.ZERO;
        if (body.get("couponDiscount") != null) {
            couponDiscount = new BigDecimal(body.get("couponDiscount").toString());
        }
        if (couponDiscount.compareTo(BigDecimal.ZERO) > 0) {
            inv.discountAmount = inv.discountAmount.add(couponDiscount);
            finalTotal = finalTotal.subtract(couponDiscount);
        }

        if (finalTotal.compareTo(BigDecimal.ZERO) < 0) {
            finalTotal = BigDecimal.ZERO;
        }

        inv.finalAmount = finalTotal;
        inv.items = items;

        if (inv.customer != null) {
            int earnedPoints = finalTotal.divide(BigDecimal.valueOf(10000), 0, RoundingMode.DOWN).intValue();
            if (inv.customer.points == null) inv.customer.points = 0;
            inv.customer.points += earnedPoints;

            if (inv.customer.totalSpent == null) inv.customer.totalSpent = 0.0;
            inv.customer.totalSpent += finalTotal.doubleValue();
        }

        return toMap(inv);
    }

    public Map<String, Object> getSummaryStats() {
        return Map.of(
            "products", productRepository.count(),
            "customers", customerRepository.count(),
            "employees", employeeRepository.count()
        );
    }

    public List<Map<String, Object>> getOrderStatusStats() {
        List<Invoice> all = invoiceRepository.listAll();
        Map<String, long[]> groups = new LinkedHashMap<>();
        // Khởi tạo các trạng thái cố định để đảm bảo thứ tự hiển thị
        for (String s : new String[]{"Đang chờ duyệt", "Đang giao hàng", "Đã giao hàng", "Đã hủy"}) {
            groups.put(s, new long[]{0});
        }
        for (Invoice inv : all) {
            String status = inv.orderStatus != null ? inv.orderStatus : "Khác";
            groups.computeIfAbsent(status, k -> new long[]{0})[0]++;
        }
        List<Map<String, Object>> result = new ArrayList<>();
        for (Map.Entry<String, long[]> e : groups.entrySet()) {
            if (e.getValue()[0] > 0) {
                result.add(Map.of("label", e.getKey(), "count", e.getValue()[0]));
            }
        }
        return result;
    }

    public List<Map<String, Object>> getPaymentMethodStats() {
        List<Invoice> all = invoiceRepository.listAll();
        Map<String, BigDecimal[]> groups = new LinkedHashMap<>();
        for (Invoice inv : all) {
            String method = inv.paymentMethod != null ? inv.paymentMethod : "Khác";
            groups.computeIfAbsent(method, k -> new BigDecimal[]{BigDecimal.ZERO});
            BigDecimal amt = inv.finalAmount != null ? inv.finalAmount : BigDecimal.ZERO;
            groups.get(method)[0] = groups.get(method)[0].add(amt);
        }
        List<Map<String, Object>> result = new ArrayList<>();
        for (Map.Entry<String, BigDecimal[]> e : groups.entrySet()) {
            result.add(Map.of("label", e.getKey(), "total", e.getValue()[0]));
        }
        return result;
    }

    public Map<String, Object> getTodayStats() {
        LocalDate today = LocalDate.now();
        List<Invoice> list = invoiceRepository.list("CAST(createdAt AS date) = ?1", today);
        BigDecimal totalRevenue = BigDecimal.ZERO;
        for (Invoice inv : list) {
            totalRevenue = totalRevenue.add(inv.finalAmount);
        }

        List<ProductReturn> returns = productReturnRepository.list("CAST(createdAt AS date) = ?1", today);
        BigDecimal totalRefund = BigDecimal.ZERO;
        for (ProductReturn r : returns) {
            if (r.items != null) {
                for (ReturnItem item : r.items) {
                    totalRefund = totalRefund.add(item.refundAmount);
                }
            }
        }

        return Map.of("count", list.size(), "total", totalRevenue.subtract(totalRefund));
    }

    public Map<String, Object> getMonthStats() {
        LocalDate now = LocalDate.now();
        LocalDate start = now.withDayOfMonth(1);
        LocalDate end = now.withDayOfMonth(now.lengthOfMonth());

        List<Invoice> list = invoiceRepository.list("CAST(createdAt AS date) BETWEEN ?1 AND ?2", start, end);
        BigDecimal totalRevenue = BigDecimal.ZERO;
        for (Invoice inv : list) {
            totalRevenue = totalRevenue.add(inv.finalAmount);
        }

        List<ProductReturn> returns = productReturnRepository.list("CAST(createdAt AS date) BETWEEN ?1 AND ?2", start, end);
        BigDecimal totalRefund = BigDecimal.ZERO;
        for (ProductReturn r : returns) {
            if (r.items != null) {
                for (ReturnItem item : r.items) {
                    totalRefund = totalRefund.add(item.refundAmount);
                }
            }
        }

        return Map.of("count", list.size(), "total", totalRevenue.subtract(totalRefund));
    }

    public Map<String, Object> getWeekStats() {
        LocalDate now = LocalDate.now();
        int dayOfWeek = now.getDayOfWeek().getValue();
        LocalDate start = now.minusDays(dayOfWeek - 1);
        LocalDate end = start.plusDays(6);

        List<Invoice> list = invoiceRepository.list("CAST(createdAt AS date) BETWEEN ?1 AND ?2", start, end);
        BigDecimal totalRevenue = BigDecimal.ZERO;
        for (Invoice inv : list) {
            totalRevenue = totalRevenue.add(inv.finalAmount);
        }

        List<ProductReturn> returns = productReturnRepository.list("CAST(createdAt AS date) BETWEEN ?1 AND ?2", start, end);
        BigDecimal totalRefund = BigDecimal.ZERO;
        for (ProductReturn r : returns) {
            if (r.items != null) {
                for (ReturnItem item : r.items) {
                    totalRefund = totalRefund.add(item.refundAmount);
                }
            }
        }

        return Map.of("count", list.size(), "total", totalRevenue.subtract(totalRefund));
    }

    public Map<String, Object> getYearStats() {
        LocalDate now = LocalDate.now();
        LocalDate start = now.withDayOfYear(1);
        LocalDate end = now.withDayOfYear(now.lengthOfYear());

        List<Invoice> list = invoiceRepository.list("CAST(createdAt AS date) BETWEEN ?1 AND ?2", start, end);
        BigDecimal totalRevenue = BigDecimal.ZERO;
        for (Invoice inv : list) {
            totalRevenue = totalRevenue.add(inv.finalAmount);
        }

        List<ProductReturn> returns = productReturnRepository.list("CAST(createdAt AS date) BETWEEN ?1 AND ?2", start, end);
        BigDecimal totalRefund = BigDecimal.ZERO;
        for (ProductReturn r : returns) {
            if (r.items != null) {
                for (ReturnItem item : r.items) {
                    totalRefund = totalRefund.add(item.refundAmount);
                }
            }
        }

        return Map.of("count", list.size(), "total", totalRevenue.subtract(totalRefund));
    }

    public List<Map<String, Object>> getMonthChartStats() {
        LocalDate now = LocalDate.now();
        LocalDate start = now.withDayOfMonth(1);
        LocalDate end = now.withDayOfMonth(now.lengthOfMonth());

        List<Invoice> list = invoiceRepository.list("CAST(createdAt AS date) BETWEEN ?1 AND ?2", start, end);
        List<ProductReturn> returns = productReturnRepository.list("CAST(createdAt AS date) BETWEEN ?1 AND ?2", start, end);

        Map<Integer, BigDecimal> dailyRevenue = new HashMap<>();
        for (int i = 1; i <= now.lengthOfMonth(); i++) {
            dailyRevenue.put(i, BigDecimal.ZERO);
        }

        for (Invoice inv : list) {
            if (inv.createdAt != null) {
                int day = inv.createdAt.getDayOfMonth();
                dailyRevenue.put(day, dailyRevenue.get(day).add(inv.finalAmount));
            }
        }

        for (ProductReturn r : returns) {
            if (r.createdAt != null) {
                int day = r.createdAt.getDayOfMonth();
                BigDecimal totalRefund = BigDecimal.ZERO;
                if (r.items != null) {
                    for (ReturnItem item : r.items) {
                        totalRefund = totalRefund.add(item.refundAmount);
                    }
                }
                dailyRevenue.put(day, dailyRevenue.get(day).subtract(totalRefund));
            }
        }

        List<Map<String, Object>> chartData = new ArrayList<>();
        for (int i = 1; i <= now.lengthOfMonth(); i++) {
            Map<String, Object> point = new HashMap<>();
            point.put("day", i);
            point.put("revenue", dailyRevenue.get(i));
            chartData.add(point);
        }

        return chartData;
    }

    public Map<String, Object> getBestSeller(String period) {
        LocalDateTime start;
        LocalDateTime now = LocalDateTime.now();

        if ("month".equals(period)) {
            start = now.withDayOfMonth(1).withHour(0).withMinute(0).withSecond(0);
        } else {
            start = now.minusDays(7).withHour(0).withMinute(0).withSecond(0);
        }

        List<Object[]> results = invoiceItemRepository.getEntityManager()
            .createQuery("SELECT ii.product.id, SUM(ii.quantity) as total FROM InvoiceItem ii " +
                        "WHERE ii.invoice.createdAt >= :start " +
                        "AND ii.product.category.name IN ('Áo', 'Quần', 'Đồ bộ') " +
                        "GROUP BY ii.product.id " +
                        "ORDER BY total DESC", Object[].class)
            .setParameter("start", start)
            .setMaxResults(1)
            .getResultList();

        if (results.isEmpty()) return Map.of("message", "Chưa có dữ liệu");

        Object[] best = results.get(0);
        Long productId = (Long) best[0];
        Long totalSold = ((Number) best[1]).longValue();
        Product p = productRepository.findById(productId);

        if (p == null) return Map.of("message", "Sản phẩm không tồn tại");

        String firstUrl = "";
        List<String> imageUrls = new ArrayList<>();
        if (p.imageUrl != null && !p.imageUrl.trim().isEmpty()) {
            String[] split = p.imageUrl.split(",");
            if (split.length > 0 && !split[0].trim().isEmpty()) {
                firstUrl = split[0].trim();
            }
            for (String url : split) {
                if (!url.trim().isEmpty()) {
                    imageUrls.add(url.trim());
                }
            }
        }

        return Map.of(
            "name", p.name,
            "price", p.price,
            "totalSold", totalSold,
            "imageUrl", firstUrl,
            "imageUrls", imageUrls
        );
    }

    @Transactional
    public Map<String, Object> updateStatus(Long id, Map<String, Object> body) {
        Invoice inv = invoiceRepository.findById(id);
        if (inv == null) throw new NoSuchElementException("Hóa đơn không tồn tại");

        if ("Đang giao hàng".equals(inv.orderStatus) || "Đã giao".equals(inv.orderStatus) || "Đã hủy".equals(inv.orderStatus)) {
            throw new IllegalArgumentException("Không thể cập nhật trạng thái khi đơn đã " + inv.orderStatus);
        }

        if (body.containsKey("orderStatus")) {
            String newStatus = body.get("orderStatus").toString();
            inv.orderStatus = newStatus;

            if ("Đã hủy".equals(newStatus)) {
                if (inv.items != null) {
                    for (InvoiceItem item : inv.items) {
                        if (item.variant != null) {
                            item.variant.stock += item.quantity;
                        } else if (item.product != null) {
                            item.product.stock += item.quantity;
                        }
                    }
                }
            }
        }
        if (body.containsKey("paymentStatus")) {
            inv.paymentStatus = body.get("paymentStatus").toString();
        }

        return toMap(inv);
    }

    private Map<String, Object> toMap(Invoice inv) {
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("id", inv.id);
        map.put("invoiceCode", inv.invoiceCode);
        map.put("paymentMethod", inv.paymentMethod);
        map.put("paymentStatus", inv.paymentStatus);
        map.put("orderStatus", inv.orderStatus);
        map.put("customerName", inv.customerName);
        map.put("customerPhone", inv.customerPhone);
        map.put("shippingAddress", inv.shippingAddress);
        map.put("totalAmount", inv.totalAmount);
        map.put("discountAmount", inv.discountAmount);
        map.put("finalAmount", inv.finalAmount);
        map.put("createdAt", inv.createdAt != null ? inv.createdAt.toString() : "");
        map.put("customer", inv.customer != null ?
                Map.of("id", inv.customer.id, "fullName", inv.customer.fullName, "phone", inv.customer.phone != null ? inv.customer.phone : "") : null);
        map.put("employee", inv.employee != null ?
                Map.of("id", inv.employee.id, "fullName", inv.employee.fullName) : null);

        if (inv.items != null) {
            List<Map<String, Object>> itemList = new ArrayList<>();
            for (InvoiceItem item : inv.items) {
                Map<String, Object> iMap = new LinkedHashMap<>();
                iMap.put("id", item.id);
                iMap.put("productId", item.product != null ? item.product.id : null);
                iMap.put("productName", item.product != null ? item.product.name : "Sản phẩm đã xóa");

                String productImg = "";
                if (item.product != null && item.product.imageUrl != null && !item.product.imageUrl.trim().isEmpty()) {
                    String[] split = item.product.imageUrl.split(",");
                    if (split.length > 0 && !split[0].trim().isEmpty()) {
                        productImg = split[0].trim();
                    }
                }
                iMap.put("productImage", productImg);

                iMap.put("variantId", item.variant != null ? item.variant.id : null);
                iMap.put("variantName", item.variant != null ? item.variant.getDisplayName() : null);
                iMap.put("quantity", item.quantity);
                iMap.put("unitPrice", item.unitPrice);
                iMap.put("subtotal", item.subtotal);
                itemList.add(iMap);
            }
            map.put("items", itemList);
        }
        return map;
    }
}

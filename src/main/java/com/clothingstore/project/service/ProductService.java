package com.clothingstore.project.service;

import com.clothingstore.project.model.*;
import com.clothingstore.project.repositories.*;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import jakarta.transaction.Transactional;
import java.math.BigDecimal;
import java.util.*;

@ApplicationScoped
public class ProductService {

    @Inject
    ProductRepository productRepository;

    @Inject
    ProductVariantRepository variantRepository;

    @Inject
    CategoryRepository categoryRepository;

    @Inject
    SupplierRepository supplierRepository;

    @Inject
    InvoiceItemRepository invoiceItemRepository;

    private String normalize(String str) {
        if (str == null) return "";
        return str.replace("Á", "A").replace("À", "A").replace("Ả", "A").replace("Ã", "A").replace("Ạ", "A")
                .replace("Â", "A").replace("Ấ", "A").replace("Ầ", "A").replace("Ẩ", "A").replace("Ẫ", "A").replace("Ậ", "A")
                .replace("Ă", "A").replace("Ắ", "A").replace("Ằ", "A").replace("Ẳ", "A").replace("Ẵ", "A").replace("Ặ", "A")
                .replace("É", "E").replace("È", "E").replace("Ẻ", "E").replace("Ẽ", "E").replace("Ẹ", "E")
                .replace("Ê", "E").replace("Ế", "E").replace("Ề", "E").replace("Ể", "E").replace("Ễ", "E").replace("Ệ", "E")
                .replace("Í", "I").replace("Ì", "I").replace("Ỉ", "I").replace("Ĩ", "I").replace("Ị", "I")
                .replace("Ó", "O").replace("Ò", "O").replace("Ỏ", "O").replace("Õ", "O").replace("Ọ", "O")
                .replace("Ô", "O").replace("Ố", "O").replace("Ồ", "O").replace("Ổ", "O").replace("Ỗ", "O").replace("Ộ", "O")
                .replace("Ơ", "O").replace("Ớ", "O").replace("Ờ", "O").replace("Ở", "O").replace("Ỡ", "O").replace("Ợ", "O")
                .replace("Ú", "U").replace("Ù", "U").replace("Ủ", "U").replace("Ũ", "U").replace("Ụ", "U")
                .replace("Ư", "U").replace("Ứ", "U").replace("Ừ", "U").replace("Ử", "U").replace("Ữ", "U").replace("Ự", "U")
                .replace("Ý", "Y").replace("Ỳ", "Y").replace("Ỷ", "Y").replace("Ỹ", "Y").replace("Ỵ", "Y")
                .replace("Đ", "D");
    }

    public List<Map<String, Object>> getLowStockVariants() {
        List<Map<String, Object>> result = new ArrayList<>();
        List<ProductVariant> lowVariants = variantRepository.find("stock < ?1 AND product.active = true", 5).list();
        for (ProductVariant v : lowVariants) {
            Map<String, Object> map = new LinkedHashMap<>();
            map.put("productId", v.product.id);
            map.put("productName", v.product.name + " (" + v.getDisplayName() + ")");
            map.put("stock", v.stock);
            result.add(map);
        }

        List<Product> lowProducts = productRepository.find("active = true AND stock < 5 AND (variants IS EMPTY)").list();
        for (Product p : lowProducts) {
            Map<String, Object> map = new LinkedHashMap<>();
            map.put("productId", p.id);
            map.put("productName", p.name);
            map.put("stock", p.stock);
            result.add(map);
        }

        return result;
    }

    public List<Map<String, Object>> getAll(String status, String search) {
        final String finalStatus = (status != null) ? normalize(status.toUpperCase()) : null;

        List<Product> products;
        if (search != null && !search.isEmpty()) {
            products = productRepository.searchByName(search);
        } else {
            products = productRepository.list("active", true);
        }

        List<Map<String, Object>> result = new ArrayList<>();
        for (Product p : products) {
            String pStatus = p.getStatus();
            String pCatName = (p.category != null) ? p.category.name.toUpperCase() : "";
            String normalizedCat = normalize(pCatName);

            if (finalStatus != null && !finalStatus.isEmpty() && !finalStatus.equals("TAT_CA")) {
                if (finalStatus.equals("SAP_HET") || finalStatus.equals("HET_HANG")) {
                    if (!pStatus.equals(finalStatus)) continue;
                } else {
                    if (!normalizedCat.contains(finalStatus)) continue;
                }
            }
            result.add(toMap(p));
        }
        return result;
    }

    public Map<String, Object> getById(Long id) {
        Product p = productRepository.findById(id);
        if (p == null) return null;
        return toMap(p);
    }

    @Transactional
    public Map<String, Object> create(Map<String, Object> body) {
        Product p = new Product();
        updateProductFromMap(p, body);
        productRepository.persist(p);

        if (body.get("variants") != null) {
            updateVariants(p, (List<Map<String, Object>>) body.get("variants"));
        }

        return toMap(p);
    }

    @Transactional
    public Map<String, Object> update(Long id, Map<String, Object> body) {
        Product p = productRepository.findById(id);
        if (p == null) return null;
        updateProductFromMap(p, body);

        if (body.get("variants") != null) {
            updateVariants(p, (List<Map<String, Object>>) body.get("variants"));
        }

        return toMap(p);
    }

    @Transactional
    public boolean delete(Long id) {
        Product p = productRepository.findById(id);
        if (p == null) return false;
        p.active = false;
        return true;
    }

    private void updateProductFromMap(Product p, Map<String, Object> body) {
        if (body == null) return;

        if (body.get("name") != null) p.name = body.get("name").toString();

        try {
            Object priceObj = body.get("price");
            if (priceObj != null && !priceObj.toString().trim().isEmpty()) {
                p.price = new BigDecimal(priceObj.toString().trim());
            }
        } catch (Exception e) {}

        try {
            Object stockObj = body.get("stock");
            if (stockObj != null && !stockObj.toString().trim().isEmpty()) {
                p.stock = Integer.parseInt(stockObj.toString().trim());
            }
        } catch (Exception e) {}

        if (body.get("description") != null) p.description = body.get("description").toString();

        if (body.get("imageUrls") != null) {
            List<?> urls = (List<?>) body.get("imageUrls");
            List<String> validUrls = new ArrayList<>();
            for (Object u : urls) {
                if (u != null && !u.toString().trim().isEmpty()) {
                    validUrls.add(u.toString().trim());
                }
            }
            p.imageUrl = String.join(",", validUrls);
        } else if (body.get("imageUrl") != null) {
            p.imageUrl = body.get("imageUrl").toString();
        }

        try {
            Object catIdObj = body.get("categoryId");
            if (catIdObj != null && !catIdObj.toString().trim().isEmpty()) {
                p.category = categoryRepository.findById(Long.parseLong(catIdObj.toString().trim()));
            }
        } catch (Exception e) {}

        try {
            Object supIdObj = body.get("supplierId");
            if (supIdObj != null && !supIdObj.toString().trim().isEmpty()) {
                p.supplier = supplierRepository.findById(Long.parseLong(supIdObj.toString().trim()));
            }
        } catch (Exception e) {}
    }

    private void updateVariants(Product p, List<Map<String, Object>> variantsData) {
        if (p.variants == null) p.variants = new ArrayList<>();
        if (variantsData == null) return;

        Set<Long> incomingIds = new HashSet<>();
        for (Map<String, Object> vData : variantsData) {
            Object idObj = vData.get("id");
            if (idObj != null && !idObj.toString().trim().isEmpty() && !"null".equals(idObj.toString().trim())) {
                try {
                    incomingIds.add(Long.parseLong(idObj.toString().trim()));
                } catch (Exception e) {}
            }
        }

        List<ProductVariant> toRemove = new ArrayList<>();
        for (ProductVariant existing : p.variants) {
            if (existing.id != null && !incomingIds.contains(existing.id)) {
                long count = invoiceItemRepository.count("variant.id", existing.id);
                if (count == 0) toRemove.add(existing);
            }
        }
        for (ProductVariant vr : toRemove) {
            p.variants.remove(vr);
            variantRepository.delete(vr);
        }

        for (Map<String, Object> vData : variantsData) {
            Object idObj = vData.get("id");
            ProductVariant v = null;

            if (idObj != null && !idObj.toString().trim().isEmpty() && !"null".equals(idObj.toString().trim())) {
                try {
                    Long vid = Long.parseLong(idObj.toString().trim());
                    v = p.variants.stream().filter(x -> x.id != null && x.id.equals(vid)).findFirst().orElse(null);
                    if (v == null) v = variantRepository.findById(vid);
                } catch (Exception e) {}
            }

            if (v == null) {
                v = new ProductVariant();
                v.product = p;
                try {
                    Object stockObj = vData.get("stock");
                    v.stock = (stockObj != null && !stockObj.toString().trim().isEmpty())
                            ? Integer.parseInt(stockObj.toString().trim()) : 0;
                } catch (Exception e) { v.stock = 0; }
                v.size = vData.get("size") != null ? vData.get("size").toString().trim() : "";
                v.color = vData.get("color") != null ? vData.get("color").toString().trim() : "";
                variantRepository.persist(v);
                if (!p.variants.contains(v)) p.variants.add(v);
            } else {
                v.size = vData.get("size") != null ? vData.get("size").toString().trim() : "";
                v.color = vData.get("color") != null ? vData.get("color").toString().trim() : "";
            }
        }

        p.stock = p.getTotalStock();
    }

    public Map<String, String> uploadImage(Map<String, String> payload) {
        String filename = payload.get("filename");
        String base64Data = payload.get("base64Data");
        if (filename == null || base64Data == null) {
            throw new IllegalArgumentException("Thiếu dữ liệu tệp");
        }

        if (base64Data.contains(",")) {
            base64Data = base64Data.substring(base64Data.indexOf(",") + 1);
        }

        byte[] bytes = Base64.getDecoder().decode(base64Data.trim());

        String ext = "";
        int dotIdx = filename.lastIndexOf(".");
        if (dotIdx > 0) {
            ext = filename.substring(dotIdx);
        }
        String uniqueName = UUID.randomUUID().toString() + ext;

        try {
            java.io.File srcDir = new java.io.File("src/main/resources/META-INF/resources/uploads");
            if (!srcDir.exists()) srcDir.mkdirs();

            java.io.File targetDir = new java.io.File("target/classes/META-INF/resources/uploads");
            if (!targetDir.exists()) targetDir.mkdirs();

            java.nio.file.Path srcPath = srcDir.toPath().resolve(uniqueName);
            java.nio.file.Files.write(srcPath, bytes);

            try {
                java.nio.file.Path targetPath = targetDir.toPath().resolve(uniqueName);
                java.nio.file.Files.write(targetPath, bytes);
            } catch (Exception e) {}

            return Map.of("url", "/uploads/" + uniqueName);
        } catch (Exception e) {
            throw new RuntimeException("Lỗi tải ảnh: " + e.getMessage());
        }
    }

    private Map<String, Object> toMap(Product p) {
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("id", p.id);
        map.put("name", p.name);
        map.put("price", p.price);
        map.put("stock", p.variants != null && !p.variants.isEmpty() ? p.getTotalStock() : p.stock);

        List<String> images = new ArrayList<>();
        if (p.imageUrl != null && !p.imageUrl.trim().isEmpty()) {
            for (String url : p.imageUrl.split(",")) {
                if (!url.trim().isEmpty()) {
                    images.add(url.trim());
                }
            }
        }
        map.put("imageUrls", images);
        map.put("imageUrl", images.isEmpty() ? "" : images.get(0));

        map.put("description", p.description);
        map.put("status", p.getStatus());
        map.put("category", p.category != null ? Map.of("id", p.category.id, "name", p.category.name) : null);
        map.put("supplier", p.supplier != null ? Map.of("id", p.supplier.id, "name", p.supplier.name) : null);

        if (p.promotion != null && p.promotion.active) {
            map.put("promotion", Map.of("id", p.promotion.id, "discountPercent", p.promotion.discountPercent));
        }

        if (p.variants != null) {
            List<Map<String, Object>> variantList = new ArrayList<>();
            for (ProductVariant v : p.variants) {
                Map<String, Object> vm = new LinkedHashMap<>();
                vm.put("id", v.id);
                vm.put("size", v.size != null ? v.size : "");
                vm.put("color", v.color != null ? v.color : "");
                vm.put("stock", v.stock);
                variantList.add(vm);
            }
            map.put("variants", variantList);
        }

        return map;
    }
}

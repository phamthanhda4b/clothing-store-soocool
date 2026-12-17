package com.clothingstore.project.service;

import com.clothingstore.project.model.*;
import com.clothingstore.project.repositories.*;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import jakarta.transaction.Transactional;
import jakarta.ws.rs.client.Client;
import jakarta.ws.rs.client.ClientBuilder;
import jakarta.ws.rs.client.Entity;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import org.json.JSONObject;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.text.SimpleDateFormat;
import java.util.*;

@ApplicationScoped
public class ZaloPayService {

    private static final String APP_ID = "2553";
    private static final String KEY1 = "PcY4iZIKFCIdgZvA6ueMcMHHUbRLYjPL";
    private static final String KEY2 = "kLtgPl8HHhfvMuDHPwKfgfsY4Ydm9eIz";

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

    @Transactional
    public String createOrder(Map<String, Object> body) throws Exception {
        long amount = Long.parseLong(body.get("amount").toString());
        List<Map<String, Object>> itemsData = (List<Map<String, Object>>) body.get("items");
        Long customerId = body.get("customerId") != null
                ? Long.parseLong(body.get("customerId").toString())
                : null;

        Invoice inv = new Invoice();
        inv.invoiceCode = "VNT" + System.currentTimeMillis() + UUID.randomUUID().toString().substring(0, 4).toUpperCase();
        inv.paymentMethod = "ZALOPAY";
        inv.paymentStatus = "CHUA_THANH_TOAN";

        BigDecimal originalTotal = BigDecimal.ZERO;
        if (itemsData != null) {
            for (Map<String, Object> itemData : itemsData) {
                Long pId = Long.parseLong(itemData.get("productId").toString());
                Product p = productRepository.findById(pId);
                if (p != null) {
                    int qty = Integer.parseInt(itemData.get("quantity").toString());
                    originalTotal = originalTotal.add(p.price.multiply(BigDecimal.valueOf(qty)));
                }
            }
        }
        inv.totalAmount = originalTotal;
        inv.finalAmount = BigDecimal.valueOf(amount);
        inv.discountAmount = originalTotal.subtract(inv.finalAmount);
        if (inv.discountAmount.compareTo(BigDecimal.ZERO) < 0) {
            inv.discountAmount = BigDecimal.ZERO;
        }

        if (customerId != null) {
            inv.customer = customerRepository.findById(customerId);
        }
        if (body.get("customerName") != null) inv.customerName = body.get("customerName").toString();
        if (body.get("customerPhone") != null) inv.customerPhone = body.get("customerPhone").toString();
        if (body.get("shippingAddress") != null) inv.shippingAddress = body.get("shippingAddress").toString();
        invoiceRepository.persist(inv);

        if (itemsData != null) {
            for (Map<String, Object> itemData : itemsData) {
                Long pId = Long.parseLong(itemData.get("productId").toString());
                Object vIdObj = itemData.get("variantId");
                Long vId = (vIdObj != null && !vIdObj.toString().equals("null"))
                        ? Long.parseLong(vIdObj.toString())
                        : null;
                int qty = Integer.parseInt(itemData.get("quantity").toString());

                Product p = productRepository.findById(pId);
                if (p != null) {
                    InvoiceItem item = new InvoiceItem();
                    item.invoice = inv;
                    item.product = p;
                    item.quantity = qty;
                    item.unitPrice = p.price;
                    item.subtotal = p.price.multiply(BigDecimal.valueOf(qty));

                    if (vId != null) {
                        ProductVariant pv = variantRepository.findById(vId);
                        if (pv != null) {
                            item.variant = pv;
                            pv.stock -= qty;
                        }
                    } else {
                        p.stock -= qty;
                    }

                    invoiceItemRepository.persist(item);
                }
            }
        }

        long appTimeLong = System.currentTimeMillis();
        String appTimeStr = String.valueOf(appTimeLong);
        String uniqueId = UUID.randomUUID().toString().substring(0, 12).toUpperCase().replace("-", "");
        String appTransId = new SimpleDateFormat("yyMMdd").format(new Date()) + "_" + uniqueId;
        String appUser = "vint_user";
        String amountStr = String.valueOf(amount);

        String embedData = "{\"invoice_id\":" + inv.id + "}";
        String itemStr = "[]";
        String description = "Thanh toan don hang #" + inv.id;

        String macData = APP_ID + "|" + appTransId + "|" + appUser + "|" + amountStr + "|" + appTimeStr + "|" + embedData + "|" + itemStr;
        String mac = hmacSHA256(macData, KEY1);

        String appUrl = System.getenv("APP_URL");
        if (appUrl == null || appUrl.isBlank()) {
            appUrl = "http://localhost:8080";
        }
        appUrl = appUrl.replaceAll("/+$", "");

        String jsonBody = "{"
                + "\"app_id\":" + Integer.parseInt(APP_ID) + ","
                + "\"app_user\":\"" + appUser + "\","
                + "\"app_trans_id\":\"" + appTransId + "\","
                + "\"app_time\":" + appTimeLong + ","
                + "\"amount\":" + amount + ","
                + "\"embed_data\":\"" + embedData.replace("\"", "\\\"") + "\","
                + "\"item\":\"" + itemStr + "\","
                + "\"description\":\"" + description + "\","
                + "\"bank_code\":\"\","
                + "\"callback_url\":\"" + appUrl + "/api/zalopay/callback\","
                + "\"redirect_url\":\"" + appUrl + "/index.html?payment=success\","
                + "\"mac\":\"" + mac + "\""
                + "}";

        try (Client client = ClientBuilder.newClient()) {
            Response zlpResponse = client.target("https://sb-openapi.zalopay.vn/v2/create")
                    .request(MediaType.APPLICATION_JSON)
            .post(Entity.entity(jsonBody, MediaType.APPLICATION_JSON));

            String responseBody = zlpResponse.readEntity(String.class);
            JSONObject zlpJson = new JSONObject(responseBody);

            if (zlpJson.has("return_code") && zlpJson.getInt("return_code") == 1) {
                zlpJson.put("invoiceId", inv.id);
                return zlpJson.toString();
            } else {
                String msg = zlpJson.optString("return_message", "Lỗi ZaloPay");
                throw new RuntimeException(msg);
            }
        }
    }

    @Transactional
    public String handleCallback(String jsonStr) {
        JSONObject result = new JSONObject();
        try {
            JSONObject cbData = new JSONObject(jsonStr);
            String dataStr = cbData.getString("data");
            String reqMac = cbData.getString("mac");

            String expMac = hmacSHA256(dataStr, KEY2);
            if (!expMac.equals(reqMac)) {
                result.put("return_code", -1);
                result.put("return_message", "mac not equal");
            } else {
                JSONObject data = new JSONObject(dataStr);
                JSONObject embedData = new JSONObject(data.getString("embed_data"));
                Long invoiceId = embedData.getLong("invoice_id");

                Invoice inv = invoiceRepository.findById(invoiceId);
                if (inv != null) {
                    inv.paymentStatus = "DA_THANH_TOAN";
                }

                result.put("return_code", 1);
                result.put("return_message", "success");
            }
        } catch (Exception e) {
            result.put("return_code", 0);
            result.put("return_message", e.getMessage());
        }
        return result.toString();
    }

    private String hmacSHA256(String data, String key) throws Exception {
        Mac sha256_HMAC = Mac.getInstance("HmacSHA256");
        SecretKeySpec secretKey = new SecretKeySpec(key.getBytes(StandardCharsets.UTF_8), "HmacSHA256");
        sha256_HMAC.init(secretKey);
        byte[] hash = sha256_HMAC.doFinal(data.getBytes(StandardCharsets.UTF_8));
        return bytesToHex(hash);
    }

    private String bytesToHex(byte[] bytes) {
        StringBuilder sb = new StringBuilder();
        for (byte b : bytes) {
            sb.append(String.format("%02x", b));
        }
        return sb.toString();
    }
}

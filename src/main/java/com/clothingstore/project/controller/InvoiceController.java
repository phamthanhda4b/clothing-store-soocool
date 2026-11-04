package com.clothingstore.project.controller;

import com.clothingstore.project.service.InvoiceService;
import io.smallrye.common.annotation.Blocking;
import jakarta.inject.Inject;
import jakarta.ws.rs.*;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import java.util.*;

@Path("/api/invoices")
@Produces(MediaType.APPLICATION_JSON)
@Consumes(MediaType.APPLICATION_JSON)
public class InvoiceController {

    @Inject
    InvoiceService invoiceService;

    @GET
    @Blocking
    public List<Map<String, Object>> getAll() {
        return invoiceService.getAll();
    }

    @GET
    @Path("/{id}")
    @Blocking
    public Response getById(@PathParam("id") Long id) {
        Map<String, Object> map = invoiceService.getById(id);
        if (map == null) return Response.status(404).build();
        return Response.ok(map).build();
    }

    @GET
    @Path("/code/{code}")
    @Blocking
    public Response getByCode(@PathParam("code") String code) {
        Map<String, Object> map = invoiceService.getByCode(code);
        if (map == null) return Response.status(404).build();
        return Response.ok(map).build();
    }

    @POST
    @Blocking
    public Response create(Map<String, Object> body) {
        try {
            Map<String, Object> map = invoiceService.create(body);
            return Response.ok(map).build();
        } catch (IllegalArgumentException e) {
            return Response.status(400).entity(Map.of("message", e.getMessage())).build();
        } catch (Exception e) {
            return Response.status(500).entity(Map.of("message", "Lỗi tạo hóa đơn: " + e.getMessage())).build();
        }
    }

    @GET
    @Blocking
    @Path("/stats/summary")
    public Response getSummaryStats() {
        return Response.ok(invoiceService.getSummaryStats()).build();
    }

    @GET
    @Blocking
    @Path("/stats/today")
    public Response getTodayStats() {
        return Response.ok(invoiceService.getTodayStats()).build();
    }

    @GET
    @Blocking
    @Path("/stats/month")
    public Response getMonthStats() {
        return Response.ok(invoiceService.getMonthStats()).build();
    }

    @GET
    @Blocking
    @Path("/stats/week")
    public Response getWeekStats() {
        return Response.ok(invoiceService.getWeekStats()).build();
    }

    @GET
    @Blocking
    @Path("/stats/year")
    public Response getYearStats() {
        return Response.ok(invoiceService.getYearStats()).build();
    }

    @GET
    @Blocking
    @Path("/stats/month-chart")
    public Response getMonthChartStats() {
        return Response.ok(invoiceService.getMonthChartStats()).build();
    }

    @GET
    @Blocking
    @Path("/stats/best-seller")
    public Response getBestSeller(@QueryParam("period") String period) {
        return Response.ok(invoiceService.getBestSeller(period)).build();
    }

    @GET
    @Blocking
    @Path("/stats/order-status")
    public Response getOrderStatusStats() {
        return Response.ok(invoiceService.getOrderStatusStats()).build();
    }

    @GET
    @Blocking
    @Path("/stats/payment-method")
    public Response getPaymentMethodStats() {
        return Response.ok(invoiceService.getPaymentMethodStats()).build();
    }

    @PUT
    @Path("/{id}/status")
    @Blocking
    public Response updateStatus(@PathParam("id") Long id, Map<String, Object> body) {
        try {
            Map<String, Object> map = invoiceService.updateStatus(id, body);
            return Response.ok(map).build();
        } catch (NoSuchElementException e) {
            return Response.status(404).entity(Map.of("message", e.getMessage())).build();
        } catch (IllegalArgumentException e) {
            return Response.status(400).entity(Map.of("message", e.getMessage())).build();
        } catch (Exception e) {
            return Response.status(500).entity(Map.of("message", e.getMessage())).build();
        }
    }
}

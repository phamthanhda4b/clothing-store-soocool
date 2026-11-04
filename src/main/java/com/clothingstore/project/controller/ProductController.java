package com.clothingstore.project.controller;

import com.clothingstore.project.service.ProductService;
import io.smallrye.common.annotation.Blocking;
import jakarta.inject.Inject;
import jakarta.ws.rs.*;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import java.util.*;

@Path("/api/products")
@Produces(MediaType.APPLICATION_JSON)
@Consumes(MediaType.APPLICATION_JSON)
public class ProductController {

    @Inject
    ProductService productService;

    @GET
    @Path("/low-stock")
    @Blocking
    public List<Map<String, Object>> getLowStockVariants() {
        return productService.getLowStockVariants();
    }

    @GET
    @Blocking
    public List<Map<String, Object>> getAll(@QueryParam("status") String status,
                                            @QueryParam("search") String search) {
        return productService.getAll(status, search);
    }

    @GET
    @Blocking
    @Path("/{id}")
    public Response getById(@PathParam("id") Long id) {
        Map<String, Object> map = productService.getById(id);
        if (map == null) return Response.status(404).build();
        return Response.ok(map).build();
    }

    @POST
    @Blocking
    public Response create(Map<String, Object> body) {
        try {
            Map<String, Object> map = productService.create(body);
            return Response.ok(map).build();
        } catch (Exception e) {
            return Response.status(500).entity(Map.of("message", "Lỗi lưu: " + e.getMessage())).build();
        }
    }

    @PUT
    @Path("/{id}")
    @Blocking
    public Response update(@PathParam("id") Long id, Map<String, Object> body) {
        try {
            Map<String, Object> map = productService.update(id, body);
            if (map == null) return Response.status(404).build();
            return Response.ok(map).build();
        } catch (Exception e) {
            return Response.status(500).entity(Map.of("message", "Lỗi cập nhật: " + e.getMessage())).build();
        }
    }

    @DELETE
    @Path("/{id}")
    @Blocking
    public Response delete(@PathParam("id") Long id) {
        boolean deleted = productService.delete(id);
        if (!deleted) return Response.status(404).build();
        return Response.ok(Map.of("message", "Đã xóa sản phẩm")).build();
    }

    @POST
    @Path("/upload")
    @Consumes(MediaType.APPLICATION_JSON)
    @Produces(MediaType.APPLICATION_JSON)
    @Blocking
    public Response uploadImage(Map<String, String> payload) {
        try {
            Map<String, String> result = productService.uploadImage(payload);
            return Response.ok(result).build();
        } catch (IllegalArgumentException e) {
            return Response.status(400).entity(Map.of("message", e.getMessage())).build();
        } catch (Exception e) {
            return Response.status(500).entity(Map.of("message", e.getMessage())).build();
        }
    }
}

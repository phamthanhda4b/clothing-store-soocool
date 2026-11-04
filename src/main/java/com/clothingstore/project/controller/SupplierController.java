package com.clothingstore.project.controller;

import com.clothingstore.project.model.Supplier;
import com.clothingstore.project.service.SupplierService;
import io.smallrye.common.annotation.Blocking;
import jakarta.inject.Inject;
import jakarta.ws.rs.*;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import java.util.*;

@Path("/api/suppliers")
@Produces(MediaType.APPLICATION_JSON)
@Consumes(MediaType.APPLICATION_JSON)
public class SupplierController {

    @Inject
    SupplierService supplierService;

    @GET
    @Blocking
    public List<Map<String, Object>> getAll() {
        return supplierService.getAll();
    }

    @POST
    @Blocking
    public Response create(Map<String, Object> body) {
        Supplier s = supplierService.create(body);
        return Response.ok(Map.of("id", s.id, "name", s.name)).build();
    }

    @PUT
    @Path("/{id}")
    @Blocking
    public Response update(@PathParam("id") Long id, Map<String, Object> body) {
        Supplier s = supplierService.update(id, body);
        if (s == null) return Response.status(404).build();
        return Response.ok(Map.of("id", s.id, "name", s.name)).build();
    }

    @DELETE
    @Path("/{id}")
    @Blocking
    public Response delete(@PathParam("id") Long id) {
        boolean deleted = supplierService.delete(id);
        if (!deleted) return Response.status(404).build();
        return Response.ok(Map.of("message", "Đã xóa nhà cung cấp")).build();
    }
}

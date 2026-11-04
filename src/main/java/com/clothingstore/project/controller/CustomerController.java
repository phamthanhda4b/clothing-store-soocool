package com.clothingstore.project.controller;

import com.clothingstore.project.service.CustomerService;
import io.smallrye.common.annotation.Blocking;
import jakarta.inject.Inject;
import jakarta.ws.rs.*;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import java.util.*;

@Path("/api/customers")
@Produces(MediaType.APPLICATION_JSON)
@Consumes(MediaType.APPLICATION_JSON)
public class CustomerController {

    @Inject
    CustomerService customerService;

    @GET
    @Blocking
    public List<Map<String, Object>> getAll(@QueryParam("search") String search) {
        return customerService.getAll(search);
    }

    @GET
    @Blocking
    @Path("/{id}")
    public Response getById(@PathParam("id") Long id) {
        Map<String, Object> map = customerService.getById(id);
        if (map == null) return Response.status(404).build();
        return Response.ok(map).build();
    }

    @POST
    @Blocking
    public Response create(Map<String, Object> body) {
        try {
            Map<String, Object> map = customerService.create(body);
            return Response.ok(map).build();
        } catch (IllegalArgumentException e) {
            return Response.status(400).entity(Map.of("message", e.getMessage())).build();
        }
    }

    @PUT
    @Path("/{id}")
    @Blocking
    public Response update(@PathParam("id") Long id, Map<String, Object> body) {
        try {
            Map<String, Object> map = customerService.update(id, body);
            if (map == null) return Response.status(404).build();
            return Response.ok(map).build();
        } catch (IllegalArgumentException e) {
            return Response.status(400).entity(Map.of("message", e.getMessage())).build();
        }
    }

    @DELETE
    @Path("/{id}")
    @Blocking
    public Response delete(@PathParam("id") Long id) {
        boolean deleted = customerService.delete(id);
        if (!deleted) return Response.status(404).build();
        return Response.ok(Map.of("message", "Đã xóa khách hàng")).build();
    }
}

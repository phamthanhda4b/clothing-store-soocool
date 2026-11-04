package com.clothingstore.project.controller;

import com.clothingstore.project.service.ProductReturnService;
import io.smallrye.common.annotation.Blocking;
import jakarta.inject.Inject;
import jakarta.ws.rs.*;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import java.util.*;

@Path("/api/returns")
@Produces(MediaType.APPLICATION_JSON)
@Consumes(MediaType.APPLICATION_JSON)
public class ReturnController {

    @Inject
    ProductReturnService productReturnService;

    @GET
    @Blocking
    public List<Map<String, Object>> getAll() {
        return productReturnService.getAll();
    }

    @POST
    @Blocking
    public Response create(Map<String, Object> body) {
        try {
            Map<String, Object> map = productReturnService.create(body);
            return Response.ok(map).build();
        } catch (IllegalArgumentException e) {
            return Response.status(400).entity(Map.of("message", e.getMessage())).build();
        } catch (Exception e) {
            return Response.status(500).entity(Map.of("message", "Lỗi: " + e.getMessage())).build();
        }
    }

    @PUT
    @Path("/{id}/status")
    @Blocking
    public Response updateStatus(@PathParam("id") Long id, Map<String, String> body) {
        try {
            Map<String, Object> map = productReturnService.updateStatus(id, body);
            return Response.ok(map).build();
        } catch (NoSuchElementException e) {
            return Response.status(404).entity(Map.of("message", e.getMessage())).build();
        } catch (Exception e) {
            return Response.status(500).entity(Map.of("message", "Lỗi: " + e.getMessage())).build();
        }
    }
}

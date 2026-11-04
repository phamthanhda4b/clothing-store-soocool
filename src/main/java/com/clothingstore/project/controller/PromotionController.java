package com.clothingstore.project.controller;

import com.clothingstore.project.model.Promotion;
import com.clothingstore.project.service.PromotionService;
import io.smallrye.common.annotation.Blocking;
import jakarta.inject.Inject;
import jakarta.ws.rs.*;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import java.util.*;

@Path("/api/promotions")
@Produces(MediaType.APPLICATION_JSON)
@Consumes(MediaType.APPLICATION_JSON)
public class PromotionController {

    @Inject
    PromotionService promotionService;

    @GET
    @Blocking
    public List<Map<String, Object>> getAll() {
        return promotionService.getAll();
    }

    @POST
    @Blocking
    public Response create(Map<String, Object> body) {
        Promotion p = promotionService.create(body);
        return Response.ok(Map.of("id", p.id, "name", p.name)).build();
    }

    @PUT
    @Path("/{id}")
    @Blocking
    public Response update(@PathParam("id") Long id, Map<String, Object> body) {
        Promotion p = promotionService.update(id, body);
        if (p == null) return Response.status(404).build();
        return Response.ok(Map.of("id", p.id, "name", p.name)).build();
    }

    @DELETE
    @Path("/{id}")
    @Blocking
    public Response delete(@PathParam("id") Long id) {
        boolean deleted = promotionService.delete(id);
        if (!deleted) return Response.status(404).build();
        return Response.ok(Map.of("message", "Đã xóa khuyến mãi")).build();
    }
}

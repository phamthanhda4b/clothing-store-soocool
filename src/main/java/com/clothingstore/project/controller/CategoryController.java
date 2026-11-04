package com.clothingstore.project.controller;

import com.clothingstore.project.model.Category;
import com.clothingstore.project.service.CategoryService;
import io.smallrye.common.annotation.Blocking;
import jakarta.inject.Inject;
import jakarta.ws.rs.*;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import java.util.*;

@Path("/api/categories")
@Produces(MediaType.APPLICATION_JSON)
@Consumes(MediaType.APPLICATION_JSON)
public class CategoryController {

    @Inject
    CategoryService categoryService;

    @GET
    @Blocking
    public List<Map<String, Object>> getAll() {
        return categoryService.getAll();
    }

    @POST
    @Blocking
    public Response create(Map<String, Object> body) {
        String name = (String) body.get("name");
        String description = (String) body.get("description");
        String imageUrl = (String) body.get("imageUrl");
        Category c = categoryService.create(name, description, imageUrl);
        return Response.ok(Map.of("id", c.id, "name", c.name, "imageUrl", c.imageUrl != null ? c.imageUrl : "")).build();
    }

    @PUT
    @Path("/{id}")
    @Blocking
    public Response update(@PathParam("id") Long id, Map<String, Object> body) {
        String name = (String) body.get("name");
        String description = (String) body.get("description");
        String imageUrl = (String) body.get("imageUrl");
        Category c = categoryService.update(id, name, description, imageUrl);
        if (c == null) return Response.status(404).build();
        return Response.ok(Map.of("id", c.id, "name", c.name, "imageUrl", c.imageUrl != null ? c.imageUrl : "")).build();
    }

    @DELETE
    @Path("/{id}")
    @Blocking
    public Response delete(@PathParam("id") Long id) {
        try {
            boolean deleted = categoryService.delete(id);
            if (!deleted) return Response.status(404).build();
            return Response.ok(Map.of("message", "Đã xóa danh mục thành công")).build();
        } catch (IllegalArgumentException e) {
            return Response.status(400).entity(Map.of("message", e.getMessage())).build();
        }
    }
}

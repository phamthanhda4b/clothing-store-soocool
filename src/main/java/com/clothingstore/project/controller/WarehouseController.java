package com.clothingstore.project.controller;

import com.clothingstore.project.service.WarehouseService;
import io.smallrye.common.annotation.Blocking;
import jakarta.inject.Inject;
import jakarta.ws.rs.*;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import java.util.*;

@Path("/api/warehouse")
@Produces(MediaType.APPLICATION_JSON)
@Consumes(MediaType.APPLICATION_JSON)
public class WarehouseController {

    @Inject
    WarehouseService warehouseService;

    @GET
    @Path("/low-stock")
    @Blocking
    public List<Map<String, Object>> getLowStock() {
        return warehouseService.getLowStock();
    }

    @GET
    @Path("/logs")
    @Blocking
    public List<Map<String, Object>> getLogs() {
        return warehouseService.getLogs();
    }

    @POST
    @Path("/import")
    @Blocking
    public Response importStock(Map<String, Object> body) {
        try {
            Map<String, Object> res = warehouseService.importStock(body);
            return Response.ok(res).build();
        } catch (IllegalArgumentException e) {
            return Response.status(404).entity(Map.of("message", e.getMessage())).build();
        } catch (Exception e) {
            return Response.status(500).entity(Map.of("message", "Lỗi: " + e.getMessage())).build();
        }
    }
}

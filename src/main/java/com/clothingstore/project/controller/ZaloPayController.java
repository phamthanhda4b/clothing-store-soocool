package com.clothingstore.project.controller;

import com.clothingstore.project.service.ZaloPayService;
import io.smallrye.common.annotation.Blocking;
import jakarta.inject.Inject;
import jakarta.ws.rs.*;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import java.util.Map;

@Path("/api/zalopay")
@Produces(MediaType.APPLICATION_JSON)
@Consumes(MediaType.APPLICATION_JSON)
public class ZaloPayController {

    @Inject
    ZaloPayService zaloPayService;

    @POST
    @Path("/create-order")
    @Blocking
    public Response createOrder(Map<String, Object> body) {
        try {
            String jsonResult = zaloPayService.createOrder(body);
            return Response.ok(jsonResult).build();
        } catch (RuntimeException e) {
            return Response.status(400).entity(Map.of("message", e.getMessage())).build();
        } catch (Exception e) {
            return Response.status(500).entity(Map.of("message", "Lỗi hệ thống: " + e.getMessage())).build();
        }
    }

    @POST
    @Path("/callback")
    @Blocking
    public Response callback(String jsonStr) {
        String res = zaloPayService.handleCallback(jsonStr);
        return Response.ok(res).build();
    }
}

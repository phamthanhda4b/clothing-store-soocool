package com.clothingstore.project.controller;

import com.clothingstore.project.service.BannerService;
import io.smallrye.common.annotation.Blocking;
import jakarta.inject.Inject;
import jakarta.ws.rs.*;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import java.util.Map;

@Path("/api/banners")
@Produces(MediaType.APPLICATION_JSON)
@Consumes(MediaType.APPLICATION_JSON)
public class BannerController {

    @Inject
    BannerService bannerService;

    @GET
    @Blocking
    public Response getBanners() {
        return Response.ok(bannerService.getBanners()).build();
    }

    @PUT
    @Blocking
    public Response saveBanners(Map<String, Object> body) {
        try {
            return Response.ok(bannerService.saveBanners(body)).build();
        } catch (Exception e) {
            return Response.status(500).entity(Map.of("message", "Lỗi lưu banner: " + e.getMessage())).build();
        }
    }

    @POST
    @Path("/reset")
    @Blocking
    public Response resetBanners() {
        return Response.ok(bannerService.resetBanners()).build();
    }
}

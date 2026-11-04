package com.clothingstore.project.controller;

import com.clothingstore.project.service.AuthService;
import io.smallrye.common.annotation.Blocking;
import jakarta.inject.Inject;
import jakarta.ws.rs.*;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import java.util.Map;

@Path("/api/auth")
@Produces(MediaType.APPLICATION_JSON)
@Consumes(MediaType.APPLICATION_JSON)
public class AuthController {

    @Inject
    AuthService authService;

    @POST
    @Blocking
    @Path("/login")
    public Response login(Map<String, String> body) {
        String username = body.get("username");
        String password = body.get("password");

        Map<String, Object> result = authService.login(username, password);
        if (result == null) {
            return Response.status(401)
                    .entity(Map.of("message", "Tên đăng nhập hoặc mật khẩu không đúng"))
                    .build();
        }

        return Response.ok(result).build();
    }

    @POST
    @Blocking
    @Path("/register")
    public Response register(Map<String, String> body) {
        try {
            String username = body.get("username");
            String password = body.get("password");
            String fullName = body.get("fullName");
            String phone = body.get("phone");

            authService.register(username, password, fullName, phone);
            return Response.ok(Map.of("message", "Đăng ký thành công")).build();
        } catch (IllegalArgumentException e) {
            return Response.status(400)
                    .entity(Map.of("message", e.getMessage()))
                    .build();
        }
    }
}

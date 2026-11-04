package com.clothingstore.project.controller;

import com.clothingstore.project.service.EmployeeService;
import io.smallrye.common.annotation.Blocking;
import jakarta.inject.Inject;
import jakarta.ws.rs.*;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import java.util.*;

@Path("/api/employees")
@Produces(MediaType.APPLICATION_JSON)
@Consumes(MediaType.APPLICATION_JSON)
public class EmployeeController {

    @Inject
    EmployeeService employeeService;

    @GET
    @Path("/leaderboard")
    @Blocking
    public List<Map<String, Object>> getLeaderboard() {
        return employeeService.getLeaderboard();
    }

    @GET
    @Blocking
    public List<Map<String, Object>> getAll(@QueryParam("search") String search) {
        return employeeService.getAll(search);
    }

    @GET
    @Blocking
    @Path("/{id}")
    public Response getById(@PathParam("id") Long id) {
        Map<String, Object> map = employeeService.getById(id);
        if (map == null) return Response.status(404).build();
        return Response.ok(map).build();
    }

    @POST
    @Blocking
    public Response create(Map<String, Object> body) {
        try {
            Map<String, Object> map = employeeService.create(body);
            return Response.ok(map).build();
        } catch (Exception ex) {
            return Response.status(500).entity(Map.of("message", "Lỗi: " + ex.getMessage())).build();
        }
    }

    @PUT
    @Blocking
    @Path("/{id}")
    public Response update(@PathParam("id") Long id, Map<String, Object> body) {
        try {
            Map<String, Object> map = employeeService.update(id, body);
            if (map == null) return Response.status(404).build();
            return Response.ok(map).build();
        } catch (Exception ex) {
            return Response.status(500).entity(Map.of("message", "Lỗi: " + ex.getMessage())).build();
        }
    }

    @DELETE
    @Blocking
    @Path("/{id}")
    public Response delete(@PathParam("id") Long id) {
        boolean deleted = employeeService.delete(id);
        if (!deleted) return Response.status(404).build();
        return Response.ok(Map.of("message", "Đã xóa nhân viên")).build();
    }
}

package com.clothingstore.project.controller;

import com.clothingstore.project.model.Account;
import com.clothingstore.project.service.AccountService;
import io.smallrye.common.annotation.Blocking;
import jakarta.inject.Inject;
import jakarta.ws.rs.*;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import java.util.List;

@Path("/api/accounts")
@Produces(MediaType.APPLICATION_JSON)
@Consumes(MediaType.APPLICATION_JSON)
public class AccountController {

    @Inject
    AccountService accountService;

    @GET
    @Blocking
    public List<Account> getAll(@QueryParam("role") String role) {
        return accountService.getAll(role);
    }

    @PUT
    @Path("/{id}/toggle-status")
    public Response toggleStatus(@PathParam("id") Long id) {
        Account a = accountService.toggleStatus(id);
        if (a == null) return Response.status(404).build();
        return Response.ok(a).build();
    }

    @DELETE
    @Path("/{id}")
    public Response delete(@PathParam("id") Long id) {
        boolean deleted = accountService.delete(id);
        if (!deleted) return Response.status(404).build();
        return Response.noContent().build();
    }
}

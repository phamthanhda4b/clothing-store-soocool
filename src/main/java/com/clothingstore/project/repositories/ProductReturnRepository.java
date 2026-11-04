package com.clothingstore.project.repositories;

import com.clothingstore.project.model.ProductReturn;
import io.quarkus.hibernate.orm.panache.PanacheRepository;
import jakarta.enterprise.context.ApplicationScoped;
import java.util.List;

@ApplicationScoped
public class ProductReturnRepository implements PanacheRepository<ProductReturn> {
    public List<ProductReturn> listAllDesc() {
        return list("order by createdAt desc");
    }
}

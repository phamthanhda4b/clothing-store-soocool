package com.clothingstore.project.repositories;

import com.clothingstore.project.model.Banner;
import io.quarkus.hibernate.orm.panache.PanacheRepository;
import jakarta.enterprise.context.ApplicationScoped;
import java.util.List;

@ApplicationScoped
public class BannerRepository implements PanacheRepository<Banner> {

    public Banner findByBannerKey(String bannerKey) {
        return find("bannerKey", bannerKey).firstResult();
    }

    public List<Banner> findByTypeOrdered(String type) {
        return list("type = ?1 order by sortOrder asc, id asc", type);
    }
}

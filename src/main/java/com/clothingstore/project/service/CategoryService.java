package com.clothingstore.project.service;

import com.clothingstore.project.model.Category;
import com.clothingstore.project.repositories.CategoryRepository;
import com.clothingstore.project.repositories.ProductRepository;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import jakarta.transaction.Transactional;
import java.util.*;

@ApplicationScoped
public class CategoryService {
    @Inject
    CategoryRepository categoryRepository;

    @Inject
    ProductRepository productRepository;

    public List<Map<String, Object>> getAll() {
        List<Category> list = categoryRepository.listAll();
        List<Map<String, Object>> result = new ArrayList<>();
        for (Category c : list) {
            long productCount = productRepository.count("category", c);
            Map<String, Object> map = new LinkedHashMap<>();
            map.put("id", c.id);
            map.put("name", c.name);
            map.put("description", c.description != null ? c.description : "");
            map.put("imageUrl", c.imageUrl != null ? c.imageUrl : "");
            map.put("productCount", productCount);
            result.add(map);
        }
        return result;
    }

    @Transactional
    public Category create(String name, String description, String imageUrl) {
        Category c = new Category();
        c.name = name;
        c.description = description;
        c.imageUrl = imageUrl;
        categoryRepository.persist(c);
        return c;
    }

    @Transactional
    public Category update(Long id, String name, String description, String imageUrl) {
        Category c = categoryRepository.findById(id);
        if (c == null) return null;
        if (name != null) c.name = name;
        if (description != null) c.description = description;
        if (imageUrl != null) c.imageUrl = imageUrl;
        return c;
    }

    @Transactional
    public boolean delete(Long id) {
        Category c = categoryRepository.findById(id);
        if (c == null) return false;
        long count = productRepository.count("category", c);
        if (count > 0) {
            throw new IllegalArgumentException("Không thể xóa danh mục vì đang có sản phẩm sử dụng.");
        }
        return categoryRepository.deleteById(id);
    }
}

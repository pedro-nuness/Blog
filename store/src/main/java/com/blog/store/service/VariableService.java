package com.blog.store.service;

import com.blog.store.domain.entity.Blog;
import com.blog.store.domain.entity.Variable;
import com.blog.store.domain.enums.VariableScope;
import com.blog.store.dto.request.VariableRequest;
import com.blog.store.dto.response.VariableResponse;
import com.blog.store.exception.ResourceNotFoundException;
import com.blog.store.mapper.VariableMapper;
import com.blog.store.repository.BlogRepository;
import com.blog.store.repository.VariableRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class VariableService {

    private final VariableRepository variableRepository;
    private final BlogRepository blogRepository;
    private final VariableMapper variableMapper;

    @CacheEvict(value = "blog-config", allEntries = true)
    @Transactional
    public VariableResponse createOrUpdateVariable(VariableRequest request) {
        Variable variable;
        boolean isNewGlobalVariable = false;

        if (request.getScope() == VariableScope.GLOBAL) {
            variable = variableRepository.findByKeyAndScopeAndBlogIsNull(request.getKey(), VariableScope.GLOBAL)
                    .orElse(null);
            if (variable == null) {
                isNewGlobalVariable = true;
            }
        } else {
            if (request.getBlogId() == null) {
                throw new IllegalArgumentException("Blog ID is required for BLOG scope variables");
            }
            variable = variableRepository.findByKeyAndBlogId(request.getKey(), request.getBlogId())
                    .orElse(null);
        }

        if (variable == null) {
            variable = variableMapper.toEntity(request);
            if (request.getBlogId() != null) {
                Blog blog = blogRepository.findById(request.getBlogId())
                        .orElseThrow(() -> new ResourceNotFoundException("Blog", "id", request.getBlogId()));
                variable.setBlog(blog);
            }
        } else {
            variable.setValue(request.getValue());
            if (request.getDescription() != null) {
                variable.setDescription(request.getDescription());
            }
        }

        Variable savedVariable = variableRepository.save(variable);
        log.info("Saved variable '{}' with scope {}", request.getKey(), request.getScope());
        
        // If this is a new global variable, propagate to all existing blogs
        if (isNewGlobalVariable) {
            propagateGlobalVariableToAllBlogs(savedVariable);
        }
        
        return variableMapper.toResponse(savedVariable);
    }

    @CacheEvict(value = "blog-config", allEntries = true)
    @Transactional
    public List<VariableResponse> batchUpdateVariables(List<VariableRequest> requests) {
        return requests.stream()
                .map(this::createOrUpdateVariable)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<VariableResponse> getGlobalVariables() {
        return variableRepository.findGlobalVariables().stream()
                .map(variableMapper::toResponse)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<VariableResponse> getBlogVariables(UUID blogId) {
        return variableRepository.findByBlogId(blogId).stream()
                .map(variableMapper::toResponse)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public Map<String, String> getMergedVariablesForBlog(UUID blogId) {
        List<Variable> allVariables = variableRepository.findAllVariablesForBlog(blogId);
        
        // First, add all global variables
        Map<String, String> merged = new LinkedHashMap<>();
        allVariables.stream()
                .filter(v -> v.getScope() == VariableScope.GLOBAL)
                .forEach(v -> merged.put(v.getKey(), v.getValue()));
        
        // Then, override with blog-specific variables
        allVariables.stream()
                .filter(v -> v.getScope() == VariableScope.BLOG)
                .forEach(v -> merged.put(v.getKey(), v.getValue()));
        
        return merged;
    }

    @CacheEvict(value = "blog-config", allEntries = true)
    @Transactional
    public void deleteVariable(UUID id) {
        Variable variable = variableRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Variable", "id", id));
        
        // If it's a global variable, delete all blog copies with same key
        if (variable.getScope() == VariableScope.GLOBAL) {
            variableRepository.deleteByKey(variable.getKey());
            log.info("Deleted global variable '{}' and all blog copies", variable.getKey());
        } else {
            variableRepository.delete(variable);
            log.info("Deleted variable with id: {}", id);
        }
    }

    @CacheEvict(value = "blog-config", allEntries = true)
    @Transactional
    public void deleteVariableByKey(String key, UUID blogId) {
        Variable variable;
        if (blogId != null) {
            variable = variableRepository.findByKeyAndBlogId(key, blogId)
                    .orElseThrow(() -> new ResourceNotFoundException("Variable", "key", key));
        } else {
            variable = variableRepository.findByKeyAndScopeAndBlogIsNull(key, VariableScope.GLOBAL)
                    .orElseThrow(() -> new ResourceNotFoundException("Variable", "key", key));
        }
        variableRepository.delete(variable);
        log.info("Deleted variable '{}' for blog {}", key, blogId);
    }

    /**
     * Copy all global variables to a specific blog.
     * Used when a new blog is created to inherit global variables.
     */
    @Transactional
    public void copyGlobalVariablesToBlog(UUID blogId) {
        Blog blog = blogRepository.findById(blogId)
                .orElseThrow(() -> new ResourceNotFoundException("Blog", "id", blogId));
        
        List<Variable> globalVariables = variableRepository.findGlobalVariables();
        
        for (Variable globalVar : globalVariables) {
            // Check if blog already has this variable
            Optional<Variable> existing = variableRepository.findByKeyAndBlogId(globalVar.getKey(), blogId);
            if (existing.isEmpty()) {
                Variable blogVar = Variable.builder()
                        .key(globalVar.getKey())
                        .value(globalVar.getValue())
                        .description(globalVar.getDescription())
                        .scope(VariableScope.BLOG)
                        .blog(blog)
                        .build();
                variableRepository.save(blogVar);
            }
        }
        log.info("Copied {} global variables to blog {}", globalVariables.size(), blogId);
    }

    /**
     * Propagate a global variable to all existing blogs that don't have it.
     * Used when a new global variable is created.
     */
    @Transactional
    public void propagateGlobalVariableToAllBlogs(Variable globalVariable) {
        List<Blog> allBlogs = blogRepository.findAll();
        
        for (Blog blog : allBlogs) {
            Optional<Variable> existing = variableRepository.findByKeyAndBlogId(globalVariable.getKey(), blog.getId());
            if (existing.isEmpty()) {
                Variable blogVar = Variable.builder()
                        .key(globalVariable.getKey())
                        .value(globalVariable.getValue())
                        .description(globalVariable.getDescription())
                        .scope(VariableScope.BLOG)
                        .blog(blog)
                        .build();
                variableRepository.save(blogVar);
            }
        }
        log.info("Propagated global variable '{}' to {} blogs", globalVariable.getKey(), allBlogs.size());
    }
}

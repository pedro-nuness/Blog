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

    // ==================== GLOBAL VARIABLES ====================

    @CacheEvict(value = "blog-config", allEntries = true)
    @Transactional
    public VariableResponse createOrUpdateGlobalVariable(VariableRequest request) {
        Variable variable = variableRepository.findByKeyAndScopeAndBlogIsNull(request.getKey(), VariableScope.GLOBAL)
                .orElse(null);

        boolean isNew = (variable == null);

        if (variable == null) {
            variable = Variable.builder()
                    .key(request.getKey())
                    .value(request.getValue())
                    .description(request.getDescription())
                    .scope(VariableScope.GLOBAL)
                    .isSystem(false)
                    .build();
        } else {
            variable.setValue(request.getValue());
            if (request.getDescription() != null) {
                variable.setDescription(request.getDescription());
            }
        }

        Variable savedVariable = variableRepository.save(variable);
        log.info("Saved global variable '{}'", request.getKey());

        // If this is a new global variable, propagate to all existing blogs
        if (isNew) {
            propagateGlobalVariableToAllBlogs(savedVariable);
        }

        return variableMapper.toResponse(savedVariable);
    }

    @Transactional(readOnly = true)
    public List<VariableResponse> getGlobalVariables() {
        return variableRepository.findGlobalVariables().stream()
                .map(variableMapper::toResponse)
                .collect(Collectors.toList());
    }

    @CacheEvict(value = "blog-config", allEntries = true)
    @Transactional
    public void deleteGlobalVariable(UUID id) {
        Variable variable = variableRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Variable", "id", id));

        if (variable.getScope() != VariableScope.GLOBAL || variable.getBlog() != null) {
            throw new IllegalArgumentException("This is not a global variable");
        }

        // Prevent deletion of system variables
        if (Boolean.TRUE.equals(variable.getIsSystem())) {
            throw new IllegalArgumentException("System variables cannot be deleted, only edited");
        }

        // Delete the global variable and all blog copies with the same key
        variableRepository.deleteByKey(variable.getKey());
        log.info("Deleted global variable '{}' and all blog copies", variable.getKey());
    }

    /**
     * Propagate a global variable to all existing blogs that don't have it.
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
                        .isSystem(globalVariable.getIsSystem())
                        .build();
                variableRepository.save(blogVar);
            }
        }
        log.info("Propagated global variable '{}' to {} blogs", globalVariable.getKey(), allBlogs.size());
    }

    // ==================== BLOG VARIABLES ====================

    @CacheEvict(value = "blog-config", allEntries = true)
    @Transactional
    public VariableResponse createOrUpdateBlogVariable(VariableRequest request) {
        if (request.getBlogId() == null) {
            throw new IllegalArgumentException("Blog ID is required for blog variables");
        }

        Variable variable = variableRepository.findByKeyAndBlogId(request.getKey(), request.getBlogId())
                .orElse(null);

        if (variable == null) {
            Blog blog = blogRepository.findById(request.getBlogId())
                    .orElseThrow(() -> new ResourceNotFoundException("Blog", "id", request.getBlogId()));

            variable = Variable.builder()
                    .key(request.getKey())
                    .value(request.getValue())
                    .description(request.getDescription())
                    .scope(VariableScope.BLOG)
                    .blog(blog)
                    .isSystem(false)
                    .build();
        } else {
            variable.setValue(request.getValue());
            if (request.getDescription() != null) {
                variable.setDescription(request.getDescription());
            }
        }

        Variable savedVariable = variableRepository.save(variable);
        log.info("Saved variable '{}' for blog {}", request.getKey(), request.getBlogId());

        return variableMapper.toResponse(savedVariable);
    }

    @Transactional(readOnly = true)
    public List<VariableResponse> getBlogVariables(UUID blogId) {
        return variableRepository.findByBlogId(blogId).stream()
                .map(variableMapper::toResponse)
                .collect(Collectors.toList());
    }

    @CacheEvict(value = "blog-config", allEntries = true)
    @Transactional
    public void deleteBlogVariable(UUID id) {
        Variable variable = variableRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Variable", "id", id));

        if (variable.getBlog() == null) {
            throw new IllegalArgumentException("This is a global variable, use deleteGlobalVariable instead");
        }

        // Prevent deletion of system variables
        if (Boolean.TRUE.equals(variable.getIsSystem())) {
            throw new IllegalArgumentException("System variables cannot be deleted, only edited");
        }

        variableRepository.delete(variable);
        log.info("Deleted blog variable with id: {}", id);
    }

    // ==================== MERGED VARIABLES FOR PUBLIC API ====================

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

    // ==================== BLOG CREATION ====================

    /**
     * Copy all global variables to a specific blog.
     * Used when a new blog is created to inherit global variables.
     */
    @Transactional
    public void copyGlobalVariablesToBlog(UUID blogId) {
        Blog blog = blogRepository.findById(blogId)
                .orElseThrow(() -> new ResourceNotFoundException("Blog", "id", blogId));

        List<Variable> globalVariables = variableRepository.findGlobalVariables();

        int copied = 0;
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
                        .isSystem(globalVar.getIsSystem())
                        .build();
                variableRepository.save(blogVar);
                copied++;
            }
        }
        log.info("Copied {} global variables to blog {}", copied, blogId);
    }

    // ==================== GENERIC METHODS ====================

    @CacheEvict(value = "blog-config", allEntries = true)
    @Transactional
    public VariableResponse createOrUpdateVariable(VariableRequest request) {
        // If ID is provided, update by ID directly
        if (request.getId() != null) {
            return updateVariableById(request);
        }
        
        // Otherwise, use the original logic based on scope
        if (request.getScope() == VariableScope.GLOBAL && request.getBlogId() == null) {
            return createOrUpdateGlobalVariable(request);
        } else {
            return createOrUpdateBlogVariable(request);
        }
    }

    @CacheEvict(value = "blog-config", allEntries = true)
    @Transactional
    public VariableResponse updateVariableById(VariableRequest request) {
        Variable variable = variableRepository.findById(request.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Variable", "id", request.getId()));

        variable.setValue(request.getValue());
        if (request.getDescription() != null) {
            variable.setDescription(request.getDescription());
        }

        Variable savedVariable = variableRepository.save(variable);
        log.info("Updated variable '{}' by ID {}", variable.getKey(), request.getId());

        return variableMapper.toResponse(savedVariable);
    }

    @CacheEvict(value = "blog-config", allEntries = true)
    @Transactional
    public void deleteVariable(UUID id) {
        Variable variable = variableRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Variable", "id", id));

        if (variable.getBlog() == null) {
            deleteGlobalVariable(id);
        } else {
            deleteBlogVariable(id);
        }
    }

    @CacheEvict(value = "blog-config", allEntries = true)
    @Transactional
    public List<VariableResponse> batchUpdateVariables(List<VariableRequest> requests) {
        return requests.stream()
                .map(this::createOrUpdateVariable)
                .collect(Collectors.toList());
    }
}

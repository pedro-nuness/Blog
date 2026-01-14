package com.blog.store.repository;

import com.blog.store.domain.entity.Variable;
import com.blog.store.domain.enums.VariableScope;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface VariableRepository extends JpaRepository<Variable, UUID> {

    List<Variable> findByScope(VariableScope scope);

    List<Variable> findByBlogId(UUID blogId);

    @Query("SELECT v FROM Variable v WHERE v.scope = 'GLOBAL' OR v.blog.id = :blogId")
    List<Variable> findAllVariablesForBlog(@Param("blogId") UUID blogId);

    Optional<Variable> findByKeyAndBlogId(String key, UUID blogId);

    Optional<Variable> findByKeyAndScopeAndBlogIsNull(String key, VariableScope scope);

    @Query("SELECT v FROM Variable v WHERE v.scope = 'GLOBAL' AND v.blog IS NULL")
    List<Variable> findGlobalVariables();

    void deleteByBlogId(UUID blogId);
    
    void deleteByKey(String key);
    
    long countByKey(String key);
}

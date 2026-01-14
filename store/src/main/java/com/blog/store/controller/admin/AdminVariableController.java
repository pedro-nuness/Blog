package com.blog.store.controller.admin;

import com.blog.store.dto.request.VariableRequest;
import com.blog.store.dto.response.VariableResponse;
import com.blog.store.service.VariableService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/admin/v1/variables")
@RequiredArgsConstructor
@SecurityRequirement(name = "bearerAuth")
@Tag(name = "Admin - Variables", description = "Theme variable management endpoints")
public class AdminVariableController {

    private final VariableService variableService;

    @GetMapping("/global")
    @Operation(summary = "Get global variables", description = "Get all global variables (templates for new blogs)")
    public ResponseEntity<List<VariableResponse>> getGlobalVariables() {
        return ResponseEntity.ok(variableService.getGlobalVariables());
    }

    @GetMapping("/blog/{blogId}")
    @Operation(summary = "Get blog variables", description = "Get all variables for a specific blog (including system variables)")
    public ResponseEntity<List<VariableResponse>> getBlogVariables(@PathVariable UUID blogId) {
        return ResponseEntity.ok(variableService.getBlogVariables(blogId));
    }

    @PatchMapping
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    @Operation(summary = "Update variable", description = "Create or update a single variable")
    public ResponseEntity<VariableResponse> updateVariable(@Valid @RequestBody VariableRequest request) {
        return ResponseEntity.ok(variableService.createOrUpdateVariable(request));
    }

    @PatchMapping("/batch")
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    @Operation(summary = "Batch update variables", description = "Create or update multiple variables at once")
    public ResponseEntity<List<VariableResponse>> batchUpdateVariables(
            @Valid @RequestBody List<VariableRequest> requests) {
        return ResponseEntity.ok(variableService.batchUpdateVariables(requests));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    @Operation(summary = "Delete variable", description = "Delete a variable by ID")
    public ResponseEntity<Void> deleteVariable(@PathVariable UUID id) {
        variableService.deleteVariable(id);
        return ResponseEntity.noContent().build();
    }
}

package com.blog.store.controller.admin;

import com.blog.store.domain.entity.User;
import com.blog.store.dto.response.FileResponse;
import com.blog.store.dto.response.PageResponse;
import com.blog.store.service.FileService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.UUID;

@RestController
@RequestMapping("/api/admin/v1/files")
@RequiredArgsConstructor
@SecurityRequirement(name = "bearerAuth")
@Tag(name = "Admin - Files", description = "File upload management endpoints")
public class AdminFileController {

    private final FileService fileService;

    @GetMapping
    @Operation(summary = "List files", description = "List all files with pagination and optional filters")
    public ResponseEntity<PageResponse<FileResponse>> getFiles(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String type) {
        return ResponseEntity.ok(fileService.getFiles(page, size, search, type));
    }

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @Operation(summary = "Upload file", description = "Upload a file (image, video, PDF)")
    public ResponseEntity<FileResponse> uploadFile(
            @RequestParam("file") MultipartFile file,
            @AuthenticationPrincipal User uploader) {
        FileResponse response = fileService.uploadFile(file, uploader);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @GetMapping("/{fileId}")
    @Operation(summary = "Get file metadata", description = "Get file metadata by ID")
    public ResponseEntity<FileResponse> getFileMetadata(@PathVariable UUID fileId) {
        return ResponseEntity.ok(fileService.getFileResponse(fileId));
    }

    @DeleteMapping("/{fileId}")
    @Operation(summary = "Delete file", description = "Delete a file by ID")
    public ResponseEntity<Void> deleteFile(@PathVariable UUID fileId) {
        fileService.deleteFile(fileId);
        return ResponseEntity.noContent().build();
    }
}

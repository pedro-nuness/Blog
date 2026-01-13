package com.blog.store.controller.pub;

import com.blog.store.domain.entity.PublicFile;
import com.blog.store.service.FileService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("/api/v1/files")
@RequiredArgsConstructor
@Tag(name = "Public - Files", description = "Public endpoints for file downloads")
public class PublicFileController {

    private final FileService fileService;

    @GetMapping("/{fileId}/download")
    @Operation(summary = "Download file", 
               description = "Downloads a file by its ID. Supports Range requests for video streaming.")
    public ResponseEntity<Resource> downloadFile(@PathVariable UUID fileId) {
        Resource resource = fileService.downloadFile(fileId);
        PublicFile metadata = fileService.getFileMetadata(fileId);

        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, 
                        "inline; filename=\"" + metadata.getOriginalName() + "\"")
                .header(HttpHeaders.CACHE_CONTROL, "public, max-age=31536000, immutable")
                .contentType(MediaType.parseMediaType(metadata.getMimeType()))
                .body(resource);
    }
}

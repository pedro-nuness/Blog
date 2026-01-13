package com.blog.store.mapper;

import com.blog.store.domain.entity.PublicFile;
import com.blog.store.dto.response.FileResponse;
import org.springframework.stereotype.Component;

@Component
public class FileMapper {

    private static final String DOWNLOAD_URL_TEMPLATE = "/api/v1/files/%s/download";

    public FileResponse toResponse(PublicFile file) {
        return FileResponse.builder()
                .fileId(file.getFileId())
                .originalName(file.getOriginalName())
                .mimeType(file.getMimeType())
                .sizeBytes(file.getSizeBytes())
                .downloadUrl(String.format(DOWNLOAD_URL_TEMPLATE, file.getFileId()))
                .createdAt(file.getCreatedAt())
                .build();
    }
}

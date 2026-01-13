package com.blog.store.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;
import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class FileResponse {

    private UUID fileId;
    private String originalName;
    private String mimeType;
    private Long sizeBytes;
    private String downloadUrl;
    private Instant createdAt;
}

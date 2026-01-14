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
public class ContactMessageResponse {

    private UUID id;
    private String name;
    private String email;
    private String subject;
    private String message;
    private String status;
    private String ipAddress;
    private String adminNotes;
    private Instant respondedAt;
    private Instant createdAt;
    private Instant updatedAt;
}

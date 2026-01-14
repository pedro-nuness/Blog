package com.blog.store.mapper;

import com.blog.store.domain.entity.ContactMessage;
import com.blog.store.dto.request.ContactMessageRequest;
import com.blog.store.dto.response.ContactMessageResponse;
import org.springframework.stereotype.Component;

@Component
public class ContactMessageMapper {

    public ContactMessage toEntity(ContactMessageRequest request) {
        return ContactMessage.builder()
                .name(request.getName())
                .email(request.getEmail())
                .subject(request.getSubject())
                .message(request.getMessage())
                .status("PENDING")
                .build();
    }

    public ContactMessageResponse toResponse(ContactMessage message) {
        return ContactMessageResponse.builder()
                .id(message.getId())
                .name(message.getName())
                .email(message.getEmail())
                .subject(message.getSubject())
                .message(message.getMessage())
                .status(message.getStatus())
                .ipAddress(message.getIpAddress())
                .adminNotes(message.getAdminNotes())
                .respondedAt(message.getRespondedAt())
                .createdAt(message.getCreatedAt())
                .updatedAt(message.getUpdatedAt())
                .build();
    }
}

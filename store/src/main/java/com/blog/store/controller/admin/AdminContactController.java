package com.blog.store.controller.admin;

import com.blog.store.dto.response.ContactMessageResponse;
import com.blog.store.dto.response.PageResponse;
import com.blog.store.service.BlogService;
import com.blog.store.service.ContactService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/admin/v1/blogs/{blogSlug}/contact-messages")
@RequiredArgsConstructor
@SecurityRequirement(name = "bearerAuth")
@Tag(name = "Admin - Contact Messages", description = "Contact message management endpoints")
public class AdminContactController {

    private final ContactService contactService;
    private final BlogService blogService;

    @GetMapping
    @Operation(summary = "List contact messages", description = "Get all contact messages for a blog")
    public ResponseEntity<PageResponse<ContactMessageResponse>> getContactMessages(
            @PathVariable String blogSlug,
            @RequestParam(required = false) String status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        UUID blogId = blogService.getBlogBySlug(blogSlug).getId();
        return ResponseEntity.ok(contactService.getContactMessages(blogId, status, page, size));
    }

    @GetMapping("/{messageId}")
    @Operation(summary = "Get contact message", description = "Get a specific contact message")
    public ResponseEntity<ContactMessageResponse> getContactMessage(
            @PathVariable String blogSlug,
            @PathVariable UUID messageId) {
        UUID blogId = blogService.getBlogBySlug(blogSlug).getId();
        return ResponseEntity.ok(contactService.getContactMessage(blogId, messageId));
    }

    @PatchMapping("/{messageId}")
    @Operation(summary = "Update message status", description = "Update status and admin notes")
    public ResponseEntity<ContactMessageResponse> updateMessageStatus(
            @PathVariable String blogSlug,
            @PathVariable UUID messageId,
            @RequestBody Map<String, String> updates) {
        UUID blogId = blogService.getBlogBySlug(blogSlug).getId();
        String status = updates.get("status");
        String adminNotes = updates.get("adminNotes");
        return ResponseEntity.ok(contactService.updateMessageStatus(blogId, messageId, status, adminNotes));
    }

    @DeleteMapping("/{messageId}")
    @Operation(summary = "Delete contact message", description = "Delete a contact message")
    public ResponseEntity<Void> deleteContactMessage(
            @PathVariable String blogSlug,
            @PathVariable UUID messageId) {
        UUID blogId = blogService.getBlogBySlug(blogSlug).getId();
        contactService.deleteContactMessage(blogId, messageId);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/count/pending")
    @Operation(summary = "Count pending messages", description = "Get count of pending messages")
    public ResponseEntity<Map<String, Long>> countPendingMessages(
            @PathVariable String blogSlug) {
        UUID blogId = blogService.getBlogBySlug(blogSlug).getId();
        return ResponseEntity.ok(Map.of("count", contactService.countPendingMessages(blogId)));
    }
}

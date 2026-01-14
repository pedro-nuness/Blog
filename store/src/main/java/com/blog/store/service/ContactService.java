package com.blog.store.service;

import com.blog.store.domain.entity.Blog;
import com.blog.store.domain.entity.ContactMessage;
import com.blog.store.dto.request.ContactMessageRequest;
import com.blog.store.dto.response.ContactMessageResponse;
import com.blog.store.dto.response.PageResponse;
import com.blog.store.exception.ResourceNotFoundException;
import com.blog.store.exception.RateLimitException;
import com.blog.store.mapper.ContactMessageMapper;
import com.blog.store.repository.BlogRepository;
import com.blog.store.repository.ContactMessageRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class ContactService {

    private final ContactMessageRepository contactMessageRepository;
    private final ContactMessageMapper contactMessageMapper;
    private final BlogRepository blogRepository;

    private static final int MAX_MESSAGES_PER_IP_PER_DAY = 5;
    private static final int MAX_MESSAGES_PER_EMAIL_PER_DAY = 10;

    @Transactional
    public ContactMessageResponse submitContactMessage(String blogSlug, ContactMessageRequest request, String ipAddress, String userAgent) {
        Blog blog = blogRepository.findBySlug(blogSlug)
                .orElseThrow(() -> new ResourceNotFoundException("Blog não encontrado: " + blogSlug));

        // Rate limiting checks
        checkRateLimits(ipAddress, request.getEmail());

        ContactMessage message = contactMessageMapper.toEntity(request);
        message.setBlog(blog);
        message.setIpAddress(ipAddress);
        message.setUserAgent(userAgent);

        message = contactMessageRepository.save(message);
        return contactMessageMapper.toResponse(message);
    }

    private void checkRateLimits(String ipAddress, String email) {
        Instant oneDayAgo = Instant.now().minus(24, ChronoUnit.HOURS);
        
        // Check IP rate limit (5 messages per 24 hours)
        long ipCount = contactMessageRepository.countRecentByIpAddress(ipAddress, oneDayAgo);
        if (ipCount >= MAX_MESSAGES_PER_IP_PER_DAY) {
            throw new RateLimitException("Limite de mensagens excedido. Você pode enviar até 5 mensagens a cada 24 horas.");
        }

        // Check email rate limit (10 messages per 24 hours)
        long emailCount = contactMessageRepository.countRecentByEmail(email, oneDayAgo);
        if (emailCount >= MAX_MESSAGES_PER_EMAIL_PER_DAY) {
            throw new RateLimitException("Limite de mensagens por dia excedido para este email.");
        }
    }

    @Transactional(readOnly = true)
    public PageResponse<ContactMessageResponse> getContactMessages(UUID blogId, String status, int page, int size) {
        Pageable pageable = PageRequest.of(page, size);
        Page<ContactMessage> messagePage;

        if (status != null && !status.isBlank()) {
            messagePage = contactMessageRepository.findByBlogIdAndStatus(blogId, status, pageable);
        } else {
            messagePage = contactMessageRepository.findByBlogId(blogId, pageable);
        }

        List<ContactMessageResponse> content = messagePage.getContent().stream()
                .map(contactMessageMapper::toResponse)
                .collect(Collectors.toList());

        return PageResponse.<ContactMessageResponse>builder()
                .content(content)
                .totalElements(messagePage.getTotalElements())
                .totalPages(messagePage.getTotalPages())
                .page(page)
                .size(size)
                .first(messagePage.isFirst())
                .last(messagePage.isLast())
                .build();
    }

    @Transactional(readOnly = true)
    public ContactMessageResponse getContactMessage(UUID blogId, UUID messageId) {
        ContactMessage message = contactMessageRepository.findByBlogIdAndId(blogId, messageId)
                .orElseThrow(() -> new ResourceNotFoundException("Mensagem não encontrada"));
        return contactMessageMapper.toResponse(message);
    }

    @Transactional
    public ContactMessageResponse updateMessageStatus(UUID blogId, UUID messageId, String status, String adminNotes) {
        ContactMessage message = contactMessageRepository.findByBlogIdAndId(blogId, messageId)
                .orElseThrow(() -> new ResourceNotFoundException("Mensagem não encontrada"));

        if (status != null) {
            message.setStatus(status);
            if ("RESPONDED".equals(status)) {
                message.setRespondedAt(Instant.now());
            }
        }
        
        if (adminNotes != null) {
            message.setAdminNotes(adminNotes);
        }

        message = contactMessageRepository.save(message);
        return contactMessageMapper.toResponse(message);
    }

    @Transactional
    public void deleteContactMessage(UUID blogId, UUID messageId) {
        ContactMessage message = contactMessageRepository.findByBlogIdAndId(blogId, messageId)
                .orElseThrow(() -> new ResourceNotFoundException("Mensagem não encontrada"));
        contactMessageRepository.delete(message);
    }

    @Transactional(readOnly = true)
    public long countPendingMessages(UUID blogId) {
        return contactMessageRepository.countPendingByBlogId(blogId);
    }
}

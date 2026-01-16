package com.blog.store.service;

import com.blog.store.domain.entity.PublicFile;
import com.blog.store.domain.entity.User;
import com.blog.store.dto.response.FileResponse;
import com.blog.store.dto.response.PageResponse;
import com.blog.store.exception.FileStorageException;
import com.blog.store.exception.InvalidFileException;
import com.blog.store.exception.ResourceNotFoundException;
import com.blog.store.mapper.FileMapper;
import com.blog.store.repository.PublicFileRepository;
import jakarta.annotation.PostConstruct;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.io.InputStream;
import java.net.MalformedURLException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class FileService {

    private final PublicFileRepository publicFileRepository;
    private final FileMapper fileMapper;

    @Value("${file.storage.path:./uploads}")
    private String storagePath;

    @Value("${file.max-size.image:5242880}") // 5MB
    private long maxImageSize;

    @Value("${file.max-size.video:52428800}") // 50MB
    private long maxVideoSize;

    private Path storageLocation;

    // Allowed MIME types with their magic numbers
    private static final Map<String, byte[]> MAGIC_NUMBERS = Map.of(
            "image/png", new byte[]{(byte) 0x89, 0x50, 0x4E, 0x47},
            "image/jpeg", new byte[]{(byte) 0xFF, (byte) 0xD8, (byte) 0xFF},
            "image/gif", new byte[]{0x47, 0x49, 0x46, 0x38},
            "image/webp", new byte[]{0x52, 0x49, 0x46, 0x46},
            "image/x-icon", new byte[]{0x00, 0x00, 0x01, 0x00},
            "image/vnd.microsoft.icon", new byte[]{0x00, 0x00, 0x01, 0x00}
    );

    private static final Set<String> ALLOWED_MIME_TYPES = Set.of(
            "image/png", "image/jpeg", "image/gif", "image/webp", "image/svg+xml",
            "image/x-icon", "image/vnd.microsoft.icon",
            "video/mp4", "video/webm",
            "application/pdf"
    );

    private static final Set<String> BLOCKED_EXTENSIONS = Set.of(
            ".exe", ".sh", ".bat", ".cmd", ".php", ".js", ".html", ".htm"
    );

    @PostConstruct
    public void init() {
        try {
            storageLocation = Paths.get(storagePath).toAbsolutePath().normalize();
            Files.createDirectories(storageLocation);
            
            // Verify write permissions
            if (!Files.isWritable(storageLocation)) {
                throw new FileStorageException("Storage directory is not writable: " + storageLocation);
            }
            
            log.info("File storage initialized at: {}", storageLocation);
        } catch (IOException e) {
            throw new FileStorageException("Could not create storage directory at " + storagePath + 
                    ". Please ensure the directory exists and has write permissions.", e);
        }
    }

    @Transactional
    public FileResponse uploadFile(MultipartFile file, User uploader) {
        validateFile(file);

        String hash = calculateSha256(file);

        // Check for duplicate by hash (deduplication)
        Optional<PublicFile> existingFile = publicFileRepository.findByHashSha256(hash);
        if (existingFile.isPresent()) {
            log.info("File already exists with hash: {}", hash);
            return fileMapper.toResponse(existingFile.get());
        }

        String fileName = UUID.randomUUID().toString();
        String extension = getExtension(file.getOriginalFilename());
        String storedFileName = fileName + extension;

        try {
            // Ensure storage directory still exists
            if (!Files.exists(storageLocation)) {
                Files.createDirectories(storageLocation);
            }
            
            Path targetLocation = storageLocation.resolve(storedFileName);
            Files.copy(file.getInputStream(), targetLocation, StandardCopyOption.REPLACE_EXISTING);

            PublicFile publicFile = PublicFile.builder()
                    .originalName(file.getOriginalFilename())
                    .mimeType(file.getContentType())
                    .storagePath(storedFileName)
                    .sizeBytes(file.getSize())
                    .hashSha256(hash)
                    .uploadedBy(uploader)
                    .build();

            PublicFile savedFile = publicFileRepository.save(publicFile);
            log.info("Uploaded file: {} -> {}", file.getOriginalFilename(), storedFileName);
            return fileMapper.toResponse(savedFile);
        } catch (IOException e) {
            log.error("Failed to store file {} at {}: {}", storedFileName, storageLocation, e.getMessage());
            throw new FileStorageException("Failed to store file. Storage may be full or inaccessible. Error: " + e.getMessage(), e);
        }
    }

    @Transactional(readOnly = true)
    public Resource downloadFile(UUID fileId) {
        PublicFile publicFile = publicFileRepository.findById(fileId)
                .orElseThrow(() -> new ResourceNotFoundException("File", "id", fileId));

        try {
            Path filePath = storageLocation.resolve(publicFile.getStoragePath()).normalize();
            Resource resource = new UrlResource(filePath.toUri());

            if (resource.exists() && resource.isReadable()) {
                return resource;
            } else {
                throw new ResourceNotFoundException("File not found on disk: " + fileId);
            }
        } catch (MalformedURLException e) {
            throw new ResourceNotFoundException("File not found: " + fileId);
        }
    }

    @Transactional(readOnly = true)
    public PublicFile getFileMetadata(UUID fileId) {
        return publicFileRepository.findById(fileId)
                .orElseThrow(() -> new ResourceNotFoundException("File", "id", fileId));
    }

    @Transactional(readOnly = true)
    public FileResponse getFileResponse(UUID fileId) {
        PublicFile file = getFileMetadata(fileId);
        return fileMapper.toResponse(file);
    }

    @Transactional(readOnly = true)
    public PageResponse<FileResponse> getFiles(int page, int size, String search, String mimeTypeFilter) {
        Pageable pageable = PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "createdAt"));
        Page<PublicFile> filePage;
        
        if (search != null && !search.isBlank()) {
            String searchTerm = "%" + search.toLowerCase() + "%";
            if (mimeTypeFilter != null && !mimeTypeFilter.isBlank()) {
                filePage = publicFileRepository.searchByOriginalNameAndMimeType(searchTerm, mimeTypeFilter + "%", pageable);
            } else {
                filePage = publicFileRepository.searchByOriginalName(searchTerm, pageable);
            }
        } else if (mimeTypeFilter != null && !mimeTypeFilter.isBlank()) {
            filePage = publicFileRepository.findByMimeTypeStartingWith(mimeTypeFilter, pageable);
        } else {
            filePage = publicFileRepository.findAll(pageable);
        }
        
        List<FileResponse> content = filePage.getContent().stream()
                .map(fileMapper::toResponse)
                .collect(Collectors.toList());
        
        return PageResponse.<FileResponse>builder()
                .content(content)
                .page(filePage.getNumber())
                .size(filePage.getSize())
                .totalElements(filePage.getTotalElements())
                .totalPages(filePage.getTotalPages())
                .first(filePage.isFirst())
                .last(filePage.isLast())
                .build();
    }

    @Transactional
    public void deleteFile(UUID fileId) {
        PublicFile publicFile = publicFileRepository.findById(fileId)
                .orElseThrow(() -> new ResourceNotFoundException("File", "id", fileId));

        try {
            Path filePath = storageLocation.resolve(publicFile.getStoragePath());
            Files.deleteIfExists(filePath);
            publicFileRepository.delete(publicFile);
            log.info("Deleted file: {}", fileId);
        } catch (IOException e) {
            throw new FileStorageException("Failed to delete file: " + e.getMessage(), e);
        }
    }

    private void validateFile(MultipartFile file) {
        if (file.isEmpty()) {
            throw new InvalidFileException("File is empty");
        }

        String originalName = file.getOriginalFilename();
        if (originalName == null) {
            throw new InvalidFileException("File name is required");
        }

        // Check blocked extensions
        String lowerName = originalName.toLowerCase();
        for (String blocked : BLOCKED_EXTENSIONS) {
            if (lowerName.endsWith(blocked)) {
                throw new InvalidFileException("File type not allowed: " + blocked);
            }
        }

        // Check MIME type
        String mimeType = file.getContentType();
        if (mimeType == null || !ALLOWED_MIME_TYPES.contains(mimeType)) {
            throw new InvalidFileException("MIME type not allowed: " + mimeType);
        }

        // Check file size
        long maxSize = mimeType.startsWith("video/") ? maxVideoSize : maxImageSize;
        if (file.getSize() > maxSize) {
            throw new InvalidFileException("File size exceeds limit: " + maxSize + " bytes");
        }

        // Validate magic numbers for images
        if (mimeType.startsWith("image/") && !mimeType.equals("image/svg+xml")) {
            validateMagicNumbers(file, mimeType);
        }
    }

    private void validateMagicNumbers(MultipartFile file, String expectedMimeType) {
        byte[] expectedMagic = MAGIC_NUMBERS.get(expectedMimeType);
        if (expectedMagic == null) {
            return; // No magic number check for this type
        }

        try (InputStream is = file.getInputStream()) {
            byte[] fileHeader = new byte[expectedMagic.length];
            if (is.read(fileHeader) != expectedMagic.length) {
                throw new InvalidFileException("Invalid file format");
            }

            for (int i = 0; i < expectedMagic.length; i++) {
                if (fileHeader[i] != expectedMagic[i]) {
                    throw new InvalidFileException("File content does not match declared MIME type");
                }
            }
        } catch (IOException e) {
            throw new InvalidFileException("Could not read file for validation");
        }
    }

    private String calculateSha256(MultipartFile file) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            byte[] hash = digest.digest(file.getBytes());
            StringBuilder hexString = new StringBuilder();
            for (byte b : hash) {
                String hex = Integer.toHexString(0xff & b);
                if (hex.length() == 1) hexString.append('0');
                hexString.append(hex);
            }
            return hexString.toString();
        } catch (NoSuchAlgorithmException | IOException e) {
            throw new FileStorageException("Could not calculate file hash: " + e.getMessage(), e);
        }
    }

    private String getExtension(String filename) {
        if (filename == null) return "";
        int lastDot = filename.lastIndexOf('.');
        return lastDot > 0 ? filename.substring(lastDot) : "";
    }
}

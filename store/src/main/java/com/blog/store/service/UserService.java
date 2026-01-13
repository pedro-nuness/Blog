package com.blog.store.service;

import com.blog.store.domain.entity.Blog;
import com.blog.store.domain.entity.User;
import com.blog.store.domain.enums.UserRole;
import com.blog.store.dto.request.AuthRequest;
import com.blog.store.dto.request.CreateUserRequest;
import com.blog.store.dto.response.AuthResponse;
import com.blog.store.dto.response.UserResponse;
import com.blog.store.exception.ResourceAlreadyExistsException;
import com.blog.store.exception.ResourceNotFoundException;
import com.blog.store.mapper.UserMapper;
import com.blog.store.repository.BlogRepository;
import com.blog.store.repository.UserRepository;
import com.blog.store.security.JwtTokenProvider;
import lombok.extern.slf4j.Slf4j;
import org.springframework.context.annotation.Lazy;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@Slf4j
public class UserService implements UserDetailsService {

    private final UserRepository userRepository;
    private final BlogRepository blogRepository;
    private final UserMapper userMapper;
    private final PasswordEncoder passwordEncoder;
    private final JwtTokenProvider jwtTokenProvider;
    private final AuthenticationManager authenticationManager;

    public UserService(
            UserRepository userRepository,
            BlogRepository blogRepository,
            UserMapper userMapper,
            PasswordEncoder passwordEncoder,
            JwtTokenProvider jwtTokenProvider,
            @Lazy AuthenticationManager authenticationManager) {
        this.userRepository = userRepository;
        this.blogRepository = blogRepository;
        this.userMapper = userMapper;
        this.passwordEncoder = passwordEncoder;
        this.jwtTokenProvider = jwtTokenProvider;
        this.authenticationManager = authenticationManager;
    }

    @Override
    public UserDetails loadUserByUsername(String email) throws UsernameNotFoundException {
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new UsernameNotFoundException("User not found with email: " + email));
    }

    @Transactional
    public AuthResponse login(AuthRequest request) {
        Authentication authentication = authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(request.getEmail(), request.getPassword())
        );

        User user = (User) authentication.getPrincipal();
        String token = jwtTokenProvider.generateToken(user);
        long expiresIn = jwtTokenProvider.getExpirationMs();

        log.info("User logged in: {}", user.getEmail());

        return AuthResponse.builder()
                .accessToken(token)
                .tokenType("Bearer")
                .expiresIn(expiresIn)
                .user(userMapper.toResponse(user))
                .build();
    }

    @Transactional
    public UserResponse createUser(CreateUserRequest request) {
        if (userRepository.existsByEmail(request.getEmail())) {
            throw new ResourceAlreadyExistsException("User", "email", request.getEmail());
        }

        User user = userMapper.toEntity(request);
        user.setPassword(passwordEncoder.encode(request.getPassword()));
        
        if (request.getRole() == null) {
            user.setRole(UserRole.EDITOR);
        }

        if (request.getAssignedBlogIds() != null && !request.getAssignedBlogIds().isEmpty()) {
            Set<Blog> blogs = new HashSet<>();
            for (UUID blogId : request.getAssignedBlogIds()) {
                Blog blog = blogRepository.findById(blogId)
                        .orElseThrow(() -> new ResourceNotFoundException("Blog", "id", blogId));
                blogs.add(blog);
            }
            user.setAssignedBlogs(blogs);
        }

        User savedUser = userRepository.save(user);
        log.info("Created user: {}", savedUser.getEmail());
        return userMapper.toResponse(savedUser);
    }

    @Transactional(readOnly = true)
    public UserResponse getUserById(UUID id) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", id));
        return userMapper.toResponse(user);
    }

    @Transactional(readOnly = true)
    public UserResponse getUserByEmail(String email) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("User", "email", email));
        return userMapper.toResponse(user);
    }

    @Transactional(readOnly = true)
    public List<UserResponse> getAllUsers() {
        return userRepository.findAll().stream()
                .map(userMapper::toResponse)
                .collect(Collectors.toList());
    }

    @Transactional
    public UserResponse assignBlogsToUser(UUID userId, Set<UUID> blogIds) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", userId));

        Set<Blog> blogs = new HashSet<>();
        for (UUID blogId : blogIds) {
            Blog blog = blogRepository.findById(blogId)
                    .orElseThrow(() -> new ResourceNotFoundException("Blog", "id", blogId));
            blogs.add(blog);
        }

        user.setAssignedBlogs(blogs);
        User savedUser = userRepository.save(user);
        log.info("Updated blog assignments for user: {}", user.getEmail());
        return userMapper.toResponse(savedUser);
    }

    @Transactional
    public void deactivateUser(UUID userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", userId));
        user.setActive(false);
        userRepository.save(user);
        log.info("Deactivated user: {}", user.getEmail());
    }

    @Transactional
    public void activateUser(UUID userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", userId));
        user.setActive(true);
        userRepository.save(user);
        log.info("Activated user: {}", user.getEmail());
    }

    @Transactional
    public void deleteUser(UUID userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", userId));
        userRepository.delete(user);
        log.info("Permanently deleted user: {}", user.getEmail());
    }

    public boolean canUserAccessBlog(UUID userId, UUID blogId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", userId));

        if (user.getRole() == UserRole.SUPER_ADMIN) {
            return true;
        }

        return userRepository.isUserAssignedToBlog(userId, blogId);
    }

    public User findByEmail(String email) {
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("User", "email", email));
    }
}

package com.blog.store.config;

import com.blog.store.domain.entity.Blog;
import com.blog.store.domain.entity.Post;
import com.blog.store.domain.entity.User;
import com.blog.store.domain.entity.Variable;
import com.blog.store.domain.enums.BlogStatus;
import com.blog.store.domain.enums.PostStatus;
import com.blog.store.domain.enums.UserRole;
import com.blog.store.domain.enums.VariableScope;
import com.blog.store.repository.BlogRepository;
import com.blog.store.repository.PostRepository;
import com.blog.store.repository.UserRepository;
import com.blog.store.repository.VariableRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * Initializes development data when running with H2 database.
 * Only active in 'dev' profile.
 */
@Component
@Profile("docker")
@RequiredArgsConstructor
@Slf4j
public class DevDataLoader implements CommandLineRunner {

    private final UserRepository userRepository;
    private final BlogRepository blogRepository;
    private final VariableRepository variableRepository;
    private final PostRepository postRepository;
    private final PasswordEncoder passwordEncoder;

    @Override
    @Transactional
    public void run(String... args) {
        if (userRepository.count() > 0) {
            log.info("Database already contains data, skipping initialization");
            return;
        }

        log.info("Initializing development data...");

        // Create SUPER_ADMIN user
        User admin = User.builder()
                .email("admin@affiliateblog.com")
                .password(passwordEncoder.encode("admin123"))
                .fullName("System Administrator")
                .role(UserRole.SUPER_ADMIN)
                .active(true)
                .build();
        userRepository.save(admin);
        log.info("Created admin user: admin@affiliateblog.com / admin123");

        // Create EDITOR user
        User editor = User.builder()
                .email("editor@affiliateblog.com")
                .password(passwordEncoder.encode("editor123"))
                .fullName("Content Editor")
                .role(UserRole.EDITOR)
                .active(true)
                .build();
        userRepository.save(editor);
        log.info("Created editor user: editor@affiliateblog.com / editor123");

        // Create global variables
        List<Variable> globalVars = List.of(
                createVariable("primary_color", "#3B82F6", "Primary brand color"),
                createVariable("secondary_color", "#10B981", "Secondary accent color"),
                createVariable("font_family", "Inter, sans-serif", "Main font family"),
                createVariable("header_font", "Poppins, sans-serif", "Header font family"),
                createVariable("cta_text", "Comprar Agora", "Default CTA button text"),
                createVariable("footer_text", "© 2026 Affiliate Blog Platform", "Default footer text")
        );
        variableRepository.saveAll(globalVars);
        log.info("Created {} global variables", globalVars.size());

        // Create sample blog
        Map<String, Object> themeConfig = new HashMap<>();
        themeConfig.put("headerStyle", "centered");
        themeConfig.put("footerStyle", "minimal");

        Blog blog = Blog.builder()
                .slug("beleza-pro")
                .name("Beleza Pro Blog")
                .baseUrl("https://belezapro.com.br")
                .status(BlogStatus.ACTIVE)
                .themeConfig(themeConfig)
                .build();
        blogRepository.save(blog);
        log.info("Created sample blog: beleza-pro");

        // Create blog-specific variable override
        Variable blogVar = Variable.builder()
                .key("primary_color")
                .value("#EC4899")
                .scope(VariableScope.BLOG)
                .blog(blog)
                .description("Blog-specific primary color (pink for beauty)")
                .build();
        variableRepository.save(blogVar);

        // Assign editor to the blog
        editor.getAssignedBlogs().add(blog);
        userRepository.save(editor);

        log.info("Development data initialization complete!");
        log.info("===========================================");
        log.info("Admin credentials: admin@affiliateblog.com / admin123");
        log.info("Editor credentials: editor@affiliateblog.com / editor123");
        log.info("Sample blog slug: beleza-pro");
        log.info("===========================================");
    }

    private Variable createVariable(String key, String value, String description) {
        return Variable.builder()
                .key(key)
                .value(value)
                .scope(VariableScope.GLOBAL)
                .description(description)
                .build();
    }
}

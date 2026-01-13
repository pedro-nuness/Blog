-- V2__Seed_Data.sql
-- Initial seed data for development/testing

-- Create default SUPER_ADMIN user (password: admin123)
-- BCrypt hash for 'admin123'
INSERT INTO users (id, email, password, full_name, role, active)
VALUES (
    uuid_generate_v4(),
    'admin@affiliateblog.com',
    '$2a$10$N.zmdr9k7uOCQb376NoUnuTJ8iAt6Z5EHsM8lE9lBOsl7iAt6Z5EH',
    'System Administrator',
    'SUPER_ADMIN',
    TRUE
);

-- Create sample global variables
INSERT INTO variables (key, value, scope, description) VALUES
    ('primary_color', '#3B82F6', 'GLOBAL', 'Primary brand color'),
    ('secondary_color', '#10B981', 'GLOBAL', 'Secondary accent color'),
    ('font_family', 'Inter, sans-serif', 'GLOBAL', 'Main font family'),
    ('header_font', 'Poppins, sans-serif', 'GLOBAL', 'Header font family'),
    ('cta_text', 'Comprar Agora', 'GLOBAL', 'Default CTA button text'),
    ('footer_text', '© 2026 Affiliate Blog Platform', 'GLOBAL', 'Default footer text');

-- Create sample blog
INSERT INTO blogs (id, slug, name, base_url, status, theme_config)
VALUES (
    uuid_generate_v4(),
    'beleza-pro',
    'Beleza Pro Blog',
    'https://belezapro.com.br',
    'ACTIVE',
    '{
        "logo": null,
        "favicon": null,
        "headerStyle": "centered",
        "footerStyle": "minimal"
    }'::jsonb
);

-- Create blog-specific variable override
INSERT INTO variables (key, value, scope, blog_id, description)
SELECT 
    'primary_color',
    '#EC4899',
    'BLOG',
    id,
    'Blog-specific primary color (pink for beauty)'
FROM blogs WHERE slug = 'beleza-pro';

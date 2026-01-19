-- Initialize database with required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";

-- ============================================
-- USERS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    email VARCHAR(255) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    full_name VARCHAR(255) NOT NULL,
    role VARCHAR(20) NOT NULL DEFAULT 'EDITOR',
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_user_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_user_role ON users(role);

-- ============================================
-- BLOGS TABLE (Tenants)
-- ============================================
CREATE TABLE IF NOT EXISTS blogs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    slug VARCHAR(100) NOT NULL UNIQUE,
    name VARCHAR(255) NOT NULL,
    base_url VARCHAR(500) NOT NULL,
    theme_config JSONB DEFAULT '{}',
    status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE',
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_blog_slug ON blogs(slug);
CREATE INDEX IF NOT EXISTS idx_blog_status ON blogs(status);

-- ============================================
-- USER_BLOGS (Many-to-Many)
-- ============================================
CREATE TABLE IF NOT EXISTS user_blogs (
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    blog_id UUID NOT NULL REFERENCES blogs(id) ON DELETE CASCADE,
    PRIMARY KEY (user_id, blog_id)
);

CREATE INDEX IF NOT EXISTS idx_user_blogs_user ON user_blogs(user_id);
CREATE INDEX IF NOT EXISTS idx_user_blogs_blog ON user_blogs(blog_id);

-- ============================================
-- VARIABLES TABLE (Theme Engine)
-- Each blog has its own set of variables (including system variables)
-- System variables are created when a blog is created via the application
-- ============================================
CREATE TABLE IF NOT EXISTS variables (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    key VARCHAR(100) NOT NULL,
    value TEXT NOT NULL,
    scope VARCHAR(20) NOT NULL DEFAULT 'BLOG',
    blog_id UUID REFERENCES blogs(id) ON DELETE CASCADE,
    description VARCHAR(500),
    is_system BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    CONSTRAINT uk_variable_key_blog UNIQUE (key, blog_id)
);

CREATE INDEX IF NOT EXISTS idx_variable_key_scope ON variables(key, scope);
CREATE INDEX IF NOT EXISTS idx_variable_blog ON variables(blog_id);

-- Unique index for global variables (where blog_id IS NULL)
CREATE UNIQUE INDEX IF NOT EXISTS idx_variable_key_global ON variables(key) WHERE blog_id IS NULL;

-- ============================================
-- GLOBAL SYSTEM VARIABLES (Theme Engine Defaults)
-- These are the default theme variables that will be copied to each blog
-- ============================================
-- Primary Colors
INSERT INTO variables (key, value, scope, blog_id, description, is_system) 
SELECT '--primary-color', '#667eea', 'GLOBAL', NULL, 'Cor primária do tema', TRUE
WHERE NOT EXISTS (SELECT 1 FROM variables WHERE key = '--primary-color' AND blog_id IS NULL);

INSERT INTO variables (key, value, scope, blog_id, description, is_system) 
SELECT '--primary-dark', '#764ba2', 'GLOBAL', NULL, 'Cor primária escura', TRUE
WHERE NOT EXISTS (SELECT 1 FROM variables WHERE key = '--primary-dark' AND blog_id IS NULL);

INSERT INTO variables (key, value, scope, blog_id, description, is_system) 
SELECT '--secondary-color', '#764ba2', 'GLOBAL', NULL, 'Cor secundária do tema', TRUE
WHERE NOT EXISTS (SELECT 1 FROM variables WHERE key = '--secondary-color' AND blog_id IS NULL);

INSERT INTO variables (key, value, scope, blog_id, description, is_system) 
SELECT '--accent-color', '#f093fb', 'GLOBAL', NULL, 'Cor de destaque', TRUE
WHERE NOT EXISTS (SELECT 1 FROM variables WHERE key = '--accent-color' AND blog_id IS NULL);

-- Text Colors
INSERT INTO variables (key, value, scope, blog_id, description, is_system) 
SELECT '--text-color', '#1a1a2e', 'GLOBAL', NULL, 'Cor principal do texto', TRUE
WHERE NOT EXISTS (SELECT 1 FROM variables WHERE key = '--text-color' AND blog_id IS NULL);

INSERT INTO variables (key, value, scope, blog_id, description, is_system) 
SELECT '--text-secondary', '#666666', 'GLOBAL', NULL, 'Cor secundária do texto', TRUE
WHERE NOT EXISTS (SELECT 1 FROM variables WHERE key = '--text-secondary' AND blog_id IS NULL);

INSERT INTO variables (key, value, scope, blog_id, description, is_system) 
SELECT '--text-muted', '#888888', 'GLOBAL', NULL, 'Cor de texto suave', TRUE
WHERE NOT EXISTS (SELECT 1 FROM variables WHERE key = '--text-muted' AND blog_id IS NULL);

-- Background Colors
INSERT INTO variables (key, value, scope, blog_id, description, is_system) 
SELECT '--background-color', '#f5f7fa', 'GLOBAL', NULL, 'Cor de fundo principal', TRUE
WHERE NOT EXISTS (SELECT 1 FROM variables WHERE key = '--background-color' AND blog_id IS NULL);

INSERT INTO variables (key, value, scope, blog_id, description, is_system) 
SELECT '--card-background', '#ffffff', 'GLOBAL', NULL, 'Cor de fundo dos cards', TRUE
WHERE NOT EXISTS (SELECT 1 FROM variables WHERE key = '--card-background' AND blog_id IS NULL);

INSERT INTO variables (key, value, scope, blog_id, description, is_system) 
SELECT '--surface-color', '#ffffff', 'GLOBAL', NULL, 'Cor de superfície', TRUE
WHERE NOT EXISTS (SELECT 1 FROM variables WHERE key = '--surface-color' AND blog_id IS NULL);

-- Border & Dividers
INSERT INTO variables (key, value, scope, blog_id, description, is_system) 
SELECT '--border-color', '#e0e0e0', 'GLOBAL', NULL, 'Cor das bordas', TRUE
WHERE NOT EXISTS (SELECT 1 FROM variables WHERE key = '--border-color' AND blog_id IS NULL);

-- Status Colors
INSERT INTO variables (key, value, scope, blog_id, description, is_system) 
SELECT '--success-color', '#28a745', 'GLOBAL', NULL, 'Cor de sucesso', TRUE
WHERE NOT EXISTS (SELECT 1 FROM variables WHERE key = '--success-color' AND blog_id IS NULL);

INSERT INTO variables (key, value, scope, blog_id, description, is_system) 
SELECT '--error-color', '#dc3545', 'GLOBAL', NULL, 'Cor de erro', TRUE
WHERE NOT EXISTS (SELECT 1 FROM variables WHERE key = '--error-color' AND blog_id IS NULL);

INSERT INTO variables (key, value, scope, blog_id, description, is_system) 
SELECT '--warning-color', '#ffc107', 'GLOBAL', NULL, 'Cor de aviso', TRUE
WHERE NOT EXISTS (SELECT 1 FROM variables WHERE key = '--warning-color' AND blog_id IS NULL);

INSERT INTO variables (key, value, scope, blog_id, description, is_system) 
SELECT '--info-color', '#17a2b8', 'GLOBAL', NULL, 'Cor de informação', TRUE
WHERE NOT EXISTS (SELECT 1 FROM variables WHERE key = '--info-color' AND blog_id IS NULL);

-- Typography
INSERT INTO variables (key, value, scope, blog_id, description, is_system) 
SELECT '--font-family', '''Montserrat'', -apple-system, BlinkMacSystemFont, ''Segoe UI'', Roboto, sans-serif', 'GLOBAL', NULL, 'Família de fontes', TRUE
WHERE NOT EXISTS (SELECT 1 FROM variables WHERE key = '--font-family' AND blog_id IS NULL);

INSERT INTO variables (key, value, scope, blog_id, description, is_system) 
SELECT '--font-size-base', '16px', 'GLOBAL', NULL, 'Tamanho base da fonte', TRUE
WHERE NOT EXISTS (SELECT 1 FROM variables WHERE key = '--font-size-base' AND blog_id IS NULL);

INSERT INTO variables (key, value, scope, blog_id, description, is_system) 
SELECT '--line-height-base', '1.6', 'GLOBAL', NULL, 'Altura de linha base', TRUE
WHERE NOT EXISTS (SELECT 1 FROM variables WHERE key = '--line-height-base' AND blog_id IS NULL);

-- Spacing
INSERT INTO variables (key, value, scope, blog_id, description, is_system) 
SELECT '--spacing-xs', '0.25rem', 'GLOBAL', NULL, 'Espaçamento extra pequeno', TRUE
WHERE NOT EXISTS (SELECT 1 FROM variables WHERE key = '--spacing-xs' AND blog_id IS NULL);

INSERT INTO variables (key, value, scope, blog_id, description, is_system) 
SELECT '--spacing-sm', '0.5rem', 'GLOBAL', NULL, 'Espaçamento pequeno', TRUE
WHERE NOT EXISTS (SELECT 1 FROM variables WHERE key = '--spacing-sm' AND blog_id IS NULL);

INSERT INTO variables (key, value, scope, blog_id, description, is_system) 
SELECT '--spacing-md', '1rem', 'GLOBAL', NULL, 'Espaçamento médio', TRUE
WHERE NOT EXISTS (SELECT 1 FROM variables WHERE key = '--spacing-md' AND blog_id IS NULL);

INSERT INTO variables (key, value, scope, blog_id, description, is_system) 
SELECT '--spacing-lg', '1.5rem', 'GLOBAL', NULL, 'Espaçamento grande', TRUE
WHERE NOT EXISTS (SELECT 1 FROM variables WHERE key = '--spacing-lg' AND blog_id IS NULL);

INSERT INTO variables (key, value, scope, blog_id, description, is_system) 
SELECT '--spacing-xl', '2rem', 'GLOBAL', NULL, 'Espaçamento extra grande', TRUE
WHERE NOT EXISTS (SELECT 1 FROM variables WHERE key = '--spacing-xl' AND blog_id IS NULL);

-- Border Radius
INSERT INTO variables (key, value, scope, blog_id, description, is_system) 
SELECT '--border-radius-sm', '4px', 'GLOBAL', NULL, 'Borda arredondada pequena', TRUE
WHERE NOT EXISTS (SELECT 1 FROM variables WHERE key = '--border-radius-sm' AND blog_id IS NULL);

INSERT INTO variables (key, value, scope, blog_id, description, is_system) 
SELECT '--border-radius-md', '8px', 'GLOBAL', NULL, 'Borda arredondada média', TRUE
WHERE NOT EXISTS (SELECT 1 FROM variables WHERE key = '--border-radius-md' AND blog_id IS NULL);

INSERT INTO variables (key, value, scope, blog_id, description, is_system) 
SELECT '--border-radius-lg', '12px', 'GLOBAL', NULL, 'Borda arredondada grande', TRUE
WHERE NOT EXISTS (SELECT 1 FROM variables WHERE key = '--border-radius-lg' AND blog_id IS NULL);

INSERT INTO variables (key, value, scope, blog_id, description, is_system) 
SELECT '--border-radius-xl', '16px', 'GLOBAL', NULL, 'Borda arredondada extra grande', TRUE
WHERE NOT EXISTS (SELECT 1 FROM variables WHERE key = '--border-radius-xl' AND blog_id IS NULL);

-- Shadows
INSERT INTO variables (key, value, scope, blog_id, description, is_system) 
SELECT '--shadow-sm', '0 1px 2px rgba(0, 0, 0, 0.05)', 'GLOBAL', NULL, 'Sombra pequena', TRUE
WHERE NOT EXISTS (SELECT 1 FROM variables WHERE key = '--shadow-sm' AND blog_id IS NULL);

INSERT INTO variables (key, value, scope, blog_id, description, is_system) 
SELECT '--shadow-md', '0 4px 6px rgba(0, 0, 0, 0.1)', 'GLOBAL', NULL, 'Sombra média', TRUE
WHERE NOT EXISTS (SELECT 1 FROM variables WHERE key = '--shadow-md' AND blog_id IS NULL);

INSERT INTO variables (key, value, scope, blog_id, description, is_system) 
SELECT '--shadow-lg', '0 10px 15px rgba(0, 0, 0, 0.1)', 'GLOBAL', NULL, 'Sombra grande', TRUE
WHERE NOT EXISTS (SELECT 1 FROM variables WHERE key = '--shadow-lg' AND blog_id IS NULL);

-- Layout
INSERT INTO variables (key, value, scope, blog_id, description, is_system) 
SELECT '--container-max-width', '1200px', 'GLOBAL', NULL, 'Largura máxima do container', TRUE
WHERE NOT EXISTS (SELECT 1 FROM variables WHERE key = '--container-max-width' AND blog_id IS NULL);

INSERT INTO variables (key, value, scope, blog_id, description, is_system) 
SELECT '--header-height', '64px', 'GLOBAL', NULL, 'Altura do cabeçalho', TRUE
WHERE NOT EXISTS (SELECT 1 FROM variables WHERE key = '--header-height' AND blog_id IS NULL);

-- Transitions
INSERT INTO variables (key, value, scope, blog_id, description, is_system) 
SELECT '--transition-fast', '150ms ease', 'GLOBAL', NULL, 'Transição rápida', TRUE
WHERE NOT EXISTS (SELECT 1 FROM variables WHERE key = '--transition-fast' AND blog_id IS NULL);

INSERT INTO variables (key, value, scope, blog_id, description, is_system) 
SELECT '--transition-normal', '300ms ease', 'GLOBAL', NULL, 'Transição normal', TRUE
WHERE NOT EXISTS (SELECT 1 FROM variables WHERE key = '--transition-normal' AND blog_id IS NULL);

INSERT INTO variables (key, value, scope, blog_id, description, is_system) 
SELECT '--transition-slow', '500ms ease', 'GLOBAL', NULL, 'Transição lenta', TRUE
WHERE NOT EXISTS (SELECT 1 FROM variables WHERE key = '--transition-slow' AND blog_id IS NULL);

-- Branding & Identity
INSERT INTO variables (key, value, scope, blog_id, description, is_system) 
SELECT '--logo-url', '', 'GLOBAL', NULL, 'URL da logo do blog (deixe vazio para usar texto)', TRUE
WHERE NOT EXISTS (SELECT 1 FROM variables WHERE key = '--logo-url' AND blog_id IS NULL);

INSERT INTO variables (key, value, scope, blog_id, description, is_system) 
SELECT '--logo-height', '40px', 'GLOBAL', NULL, 'Altura da logo', TRUE
WHERE NOT EXISTS (SELECT 1 FROM variables WHERE key = '--logo-height' AND blog_id IS NULL);

INSERT INTO variables (key, value, scope, blog_id, description, is_system) 
SELECT '--favicon-url', '', 'GLOBAL', NULL, 'URL do favicon', TRUE
WHERE NOT EXISTS (SELECT 1 FROM variables WHERE key = '--favicon-url' AND blog_id IS NULL);

-- Header Settings
INSERT INTO variables (key, value, scope, blog_id, description, is_system) 
SELECT '--header-bg', '#ffffff', 'GLOBAL', NULL, 'Cor de fundo do header', TRUE
WHERE NOT EXISTS (SELECT 1 FROM variables WHERE key = '--header-bg' AND blog_id IS NULL);

INSERT INTO variables (key, value, scope, blog_id, description, is_system) 
SELECT '--header-text', '#1a1a2e', 'GLOBAL', NULL, 'Cor do texto do header', TRUE
WHERE NOT EXISTS (SELECT 1 FROM variables WHERE key = '--header-text' AND blog_id IS NULL);

INSERT INTO variables (key, value, scope, blog_id, description, is_system) 
SELECT '--header-sticky', 'true', 'GLOBAL', NULL, 'Header fixo no topo (true/false)', TRUE
WHERE NOT EXISTS (SELECT 1 FROM variables WHERE key = '--header-sticky' AND blog_id IS NULL);

-- Hero Section
INSERT INTO variables (key, value, scope, blog_id, description, is_system) 
SELECT '--hero-enabled', 'true', 'GLOBAL', NULL, 'Exibir seção hero (true/false)', TRUE
WHERE NOT EXISTS (SELECT 1 FROM variables WHERE key = '--hero-enabled' AND blog_id IS NULL);

INSERT INTO variables (key, value, scope, blog_id, description, is_system) 
SELECT '--hero-title', 'Bem-vindo ao nosso Blog', 'GLOBAL', NULL, 'Título principal do hero', TRUE
WHERE NOT EXISTS (SELECT 1 FROM variables WHERE key = '--hero-title' AND blog_id IS NULL);

INSERT INTO variables (key, value, scope, blog_id, description, is_system) 
SELECT '--hero-subtitle', 'Descubra conteúdos incríveis e as melhores recomendações', 'GLOBAL', NULL, 'Subtítulo do hero', TRUE
WHERE NOT EXISTS (SELECT 1 FROM variables WHERE key = '--hero-subtitle' AND blog_id IS NULL);

INSERT INTO variables (key, value, scope, blog_id, description, is_system) 
SELECT '--hero-bg-image', '', 'GLOBAL', NULL, 'URL da imagem de fundo do hero', TRUE
WHERE NOT EXISTS (SELECT 1 FROM variables WHERE key = '--hero-bg-image' AND blog_id IS NULL);

INSERT INTO variables (key, value, scope, blog_id, description, is_system) 
SELECT '--hero-bg-overlay', 'rgba(26, 26, 46, 0.7)', 'GLOBAL', NULL, 'Overlay sobre a imagem do hero', TRUE
WHERE NOT EXISTS (SELECT 1 FROM variables WHERE key = '--hero-bg-overlay' AND blog_id IS NULL);

INSERT INTO variables (key, value, scope, blog_id, description, is_system) 
SELECT '--hero-cta-text', 'Ver Posts', 'GLOBAL', NULL, 'Texto do botão CTA do hero', TRUE
WHERE NOT EXISTS (SELECT 1 FROM variables WHERE key = '--hero-cta-text' AND blog_id IS NULL);

INSERT INTO variables (key, value, scope, blog_id, description, is_system) 
SELECT '--hero-cta-url', '#posts', 'GLOBAL', NULL, 'URL do botão CTA do hero', TRUE
WHERE NOT EXISTS (SELECT 1 FROM variables WHERE key = '--hero-cta-url' AND blog_id IS NULL);

-- Featured Posts Section
INSERT INTO variables (key, value, scope, blog_id, description, is_system) 
SELECT '--featured-enabled', 'true', 'GLOBAL', NULL, 'Exibir posts em destaque (true/false)', TRUE
WHERE NOT EXISTS (SELECT 1 FROM variables WHERE key = '--featured-enabled' AND blog_id IS NULL);

INSERT INTO variables (key, value, scope, blog_id, description, is_system) 
SELECT '--featured-title', 'Destaques', 'GLOBAL', NULL, 'Título da seção de destaques', TRUE
WHERE NOT EXISTS (SELECT 1 FROM variables WHERE key = '--featured-title' AND blog_id IS NULL);

INSERT INTO variables (key, value, scope, blog_id, description, is_system) 
SELECT '--featured-count', '3', 'GLOBAL', NULL, 'Quantidade de posts em destaque', TRUE
WHERE NOT EXISTS (SELECT 1 FROM variables WHERE key = '--featured-count' AND blog_id IS NULL);

-- Categories Section
INSERT INTO variables (key, value, scope, blog_id, description, is_system) 
SELECT '--categories-enabled', 'true', 'GLOBAL', NULL, 'Exibir filtro de categorias (true/false)', TRUE
WHERE NOT EXISTS (SELECT 1 FROM variables WHERE key = '--categories-enabled' AND blog_id IS NULL);

INSERT INTO variables (key, value, scope, blog_id, description, is_system) 
SELECT '--categories-style', 'pills', 'GLOBAL', NULL, 'Estilo das categorias (pills/tabs/dropdown)', TRUE
WHERE NOT EXISTS (SELECT 1 FROM variables WHERE key = '--categories-style' AND blog_id IS NULL);

-- Footer Settings
INSERT INTO variables (key, value, scope, blog_id, description, is_system) 
SELECT '--footer-bg', '#1a1a2e', 'GLOBAL', NULL, 'Cor de fundo do footer', TRUE
WHERE NOT EXISTS (SELECT 1 FROM variables WHERE key = '--footer-bg' AND blog_id IS NULL);

INSERT INTO variables (key, value, scope, blog_id, description, is_system) 
SELECT '--footer-text', '#ffffff', 'GLOBAL', NULL, 'Cor do texto do footer', TRUE
WHERE NOT EXISTS (SELECT 1 FROM variables WHERE key = '--footer-text' AND blog_id IS NULL);

INSERT INTO variables (key, value, scope, blog_id, description, is_system) 
SELECT '--footer-about', 'Somos apaixonados por compartilhar conhecimento e ajudar você a encontrar os melhores produtos.', 'GLOBAL', NULL, 'Texto sobre o blog no footer', TRUE
WHERE NOT EXISTS (SELECT 1 FROM variables WHERE key = '--footer-about' AND blog_id IS NULL);

INSERT INTO variables (key, value, scope, blog_id, description, is_system) 
SELECT '--footer-copyright', '© 2026 Blog. Todos os direitos reservados.', 'GLOBAL', NULL, 'Texto de copyright', TRUE
WHERE NOT EXISTS (SELECT 1 FROM variables WHERE key = '--footer-copyright' AND blog_id IS NULL);

-- Social Links
INSERT INTO variables (key, value, scope, blog_id, description, is_system) 
SELECT '--social-facebook', '', 'GLOBAL', NULL, 'URL do Facebook', TRUE
WHERE NOT EXISTS (SELECT 1 FROM variables WHERE key = '--social-facebook' AND blog_id IS NULL);

INSERT INTO variables (key, value, scope, blog_id, description, is_system) 
SELECT '--social-instagram', '', 'GLOBAL', NULL, 'URL do Instagram', TRUE
WHERE NOT EXISTS (SELECT 1 FROM variables WHERE key = '--social-instagram' AND blog_id IS NULL);

INSERT INTO variables (key, value, scope, blog_id, description, is_system) 
SELECT '--social-twitter', '', 'GLOBAL', NULL, 'URL do Twitter/X', TRUE
WHERE NOT EXISTS (SELECT 1 FROM variables WHERE key = '--social-twitter' AND blog_id IS NULL);

INSERT INTO variables (key, value, scope, blog_id, description, is_system) 
SELECT '--social-youtube', '', 'GLOBAL', NULL, 'URL do YouTube', TRUE
WHERE NOT EXISTS (SELECT 1 FROM variables WHERE key = '--social-youtube' AND blog_id IS NULL);

INSERT INTO variables (key, value, scope, blog_id, description, is_system) 
SELECT '--social-tiktok', '', 'GLOBAL', NULL, 'URL do TikTok', TRUE
WHERE NOT EXISTS (SELECT 1 FROM variables WHERE key = '--social-tiktok' AND blog_id IS NULL);

INSERT INTO variables (key, value, scope, blog_id, description, is_system) 
SELECT '--social-pinterest', '', 'GLOBAL', NULL, 'URL do Pinterest', TRUE
WHERE NOT EXISTS (SELECT 1 FROM variables WHERE key = '--social-pinterest' AND blog_id IS NULL);

-- Contact Information
INSERT INTO variables (key, value, scope, blog_id, description, is_system) 
SELECT '--contact-email', '', 'GLOBAL', NULL, 'Email de contato', TRUE
WHERE NOT EXISTS (SELECT 1 FROM variables WHERE key = '--contact-email' AND blog_id IS NULL);

INSERT INTO variables (key, value, scope, blog_id, description, is_system) 
SELECT '--contact-phone', '', 'GLOBAL', NULL, 'Telefone de contato', TRUE
WHERE NOT EXISTS (SELECT 1 FROM variables WHERE key = '--contact-phone' AND blog_id IS NULL);

INSERT INTO variables (key, value, scope, blog_id, description, is_system) 
SELECT '--contact-address', '', 'GLOBAL', NULL, 'Endereço de contato', TRUE
WHERE NOT EXISTS (SELECT 1 FROM variables WHERE key = '--contact-address' AND blog_id IS NULL);

-- About Page Variables
INSERT INTO variables (key, value, scope, blog_id, description, is_system) 
SELECT '--about-lead', '', 'GLOBAL', NULL, 'Texto de introdução da página Sobre', TRUE
WHERE NOT EXISTS (SELECT 1 FROM variables WHERE key = '--about-lead' AND blog_id IS NULL);

INSERT INTO variables (key, value, scope, blog_id, description, is_system) 
SELECT '--about-mission', '', 'GLOBAL', NULL, 'Texto da missão na página Sobre', TRUE
WHERE NOT EXISTS (SELECT 1 FROM variables WHERE key = '--about-mission' AND blog_id IS NULL);

INSERT INTO variables (key, value, scope, blog_id, description, is_system) 
SELECT '--about-what-we-do', '', 'GLOBAL', NULL, 'Texto sobre o que fazemos na página Sobre', TRUE
WHERE NOT EXISTS (SELECT 1 FROM variables WHERE key = '--about-what-we-do' AND blog_id IS NULL);

INSERT INTO variables (key, value, scope, blog_id, description, is_system) 
SELECT '--about-posts-count', '50', 'GLOBAL', NULL, 'Contador de posts na página Sobre', TRUE
WHERE NOT EXISTS (SELECT 1 FROM variables WHERE key = '--about-posts-count' AND blog_id IS NULL);

INSERT INTO variables (key, value, scope, blog_id, description, is_system) 
SELECT '--about-products-count', '100', 'GLOBAL', NULL, 'Contador de produtos na página Sobre', TRUE
WHERE NOT EXISTS (SELECT 1 FROM variables WHERE key = '--about-products-count' AND blog_id IS NULL);

INSERT INTO variables (key, value, scope, blog_id, description, is_system) 
SELECT '--about-readers-count', '10K', 'GLOBAL', NULL, 'Contador de leitores mensais na página Sobre', TRUE
WHERE NOT EXISTS (SELECT 1 FROM variables WHERE key = '--about-readers-count' AND blog_id IS NULL);

-- Primary Color Variants
INSERT INTO variables (key, value, scope, blog_id, description, is_system) 
SELECT '--primary-color-light', 'rgba(102, 126, 234, 0.1)', 'GLOBAL', NULL, 'Cor primária clara (para fundos sutis)', TRUE
WHERE NOT EXISTS (SELECT 1 FROM variables WHERE key = '--primary-color-light' AND blog_id IS NULL);

INSERT INTO variables (key, value, scope, blog_id, description, is_system) 
SELECT '--primary-contrast', '#ffffff', 'GLOBAL', NULL, 'Cor de contraste sobre cor primária', TRUE
WHERE NOT EXISTS (SELECT 1 FROM variables WHERE key = '--primary-contrast' AND blog_id IS NULL);

-- Footer Colors (Extended)
INSERT INTO variables (key, value, scope, blog_id, description, is_system) 
SELECT '--footer-text-secondary', 'rgba(255, 255, 255, 0.7)', 'GLOBAL', NULL, 'Cor secundária do texto do footer', TRUE
WHERE NOT EXISTS (SELECT 1 FROM variables WHERE key = '--footer-text-secondary' AND blog_id IS NULL);

INSERT INTO variables (key, value, scope, blog_id, description, is_system) 
SELECT '--footer-text-muted', 'rgba(255, 255, 255, 0.5)', 'GLOBAL', NULL, 'Cor de texto suave do footer', TRUE
WHERE NOT EXISTS (SELECT 1 FROM variables WHERE key = '--footer-text-muted' AND blog_id IS NULL);

INSERT INTO variables (key, value, scope, blog_id, description, is_system) 
SELECT '--footer-social-bg', 'rgba(255, 255, 255, 0.1)', 'GLOBAL', NULL, 'Cor de fundo dos ícones sociais', TRUE
WHERE NOT EXISTS (SELECT 1 FROM variables WHERE key = '--footer-social-bg' AND blog_id IS NULL);

INSERT INTO variables (key, value, scope, blog_id, description, is_system) 
SELECT '--footer-social-hover-bg', 'var(--primary-color)', 'GLOBAL', NULL, 'Cor de fundo dos ícones sociais ao hover', TRUE
WHERE NOT EXISTS (SELECT 1 FROM variables WHERE key = '--footer-social-hover-bg' AND blog_id IS NULL);

INSERT INTO variables (key, value, scope, blog_id, description, is_system) 
SELECT '--footer-input-bg', 'rgba(255, 255, 255, 0.1)', 'GLOBAL', NULL, 'Cor de fundo dos inputs do footer', TRUE
WHERE NOT EXISTS (SELECT 1 FROM variables WHERE key = '--footer-input-bg' AND blog_id IS NULL);

INSERT INTO variables (key, value, scope, blog_id, description, is_system) 
SELECT '--footer-input-border', 'rgba(255, 255, 255, 0.2)', 'GLOBAL', NULL, 'Cor da borda dos inputs do footer', TRUE
WHERE NOT EXISTS (SELECT 1 FROM variables WHERE key = '--footer-input-border' AND blog_id IS NULL);

INSERT INTO variables (key, value, scope, blog_id, description, is_system) 
SELECT '--footer-border', 'rgba(255, 255, 255, 0.1)', 'GLOBAL', NULL, 'Cor das bordas do footer', TRUE
WHERE NOT EXISTS (SELECT 1 FROM variables WHERE key = '--footer-border' AND blog_id IS NULL);

-- Hero CTA Button Colors
INSERT INTO variables (key, value, scope, blog_id, description, is_system) 
SELECT '--hero-cta-bg', '#ffffff', 'GLOBAL', NULL, 'Cor de fundo do botão CTA do hero', TRUE
WHERE NOT EXISTS (SELECT 1 FROM variables WHERE key = '--hero-cta-bg' AND blog_id IS NULL);

INSERT INTO variables (key, value, scope, blog_id, description, is_system) 
SELECT '--hero-cta-text', '#667eea', 'GLOBAL', NULL, 'Cor do texto do botão CTA do hero', TRUE
WHERE NOT EXISTS (SELECT 1 FROM variables WHERE key = '--hero-cta-text' AND blog_id IS NULL);

INSERT INTO variables (key, value, scope, blog_id, description, is_system) 
SELECT '--hero-text-color', '#ffffff', 'GLOBAL', NULL, 'Cor do texto do hero', TRUE
WHERE NOT EXISTS (SELECT 1 FROM variables WHERE key = '--hero-text-color' AND blog_id IS NULL);

-- Products Section Colors
INSERT INTO variables (key, value, scope, blog_id, description, is_system) 
SELECT '--products-section-bg', 'var(--background-color)', 'GLOBAL', NULL, 'Cor de fundo da seção de produtos', TRUE
WHERE NOT EXISTS (SELECT 1 FROM variables WHERE key = '--products-section-bg' AND blog_id IS NULL);

INSERT INTO variables (key, value, scope, blog_id, description, is_system) 
SELECT '--featured-border', 'var(--primary-color)', 'GLOBAL', NULL, 'Cor da borda de produtos em destaque', TRUE
WHERE NOT EXISTS (SELECT 1 FROM variables WHERE key = '--featured-border' AND blog_id IS NULL);

INSERT INTO variables (key, value, scope, blog_id, description, is_system) 
SELECT '--featured-bg', 'rgba(102, 126, 234, 0.05)', 'GLOBAL', NULL, 'Cor de fundo de produtos em destaque', TRUE
WHERE NOT EXISTS (SELECT 1 FROM variables WHERE key = '--featured-bg' AND blog_id IS NULL);

INSERT INTO variables (key, value, scope, blog_id, description, is_system) 
SELECT '--featured-badge-bg', 'linear-gradient(135deg, var(--primary-color), var(--secondary-color))', 'GLOBAL', NULL, 'Gradiente do badge de destaque', TRUE
WHERE NOT EXISTS (SELECT 1 FROM variables WHERE key = '--featured-badge-bg' AND blog_id IS NULL);

-- Rating & Reviews Colors
INSERT INTO variables (key, value, scope, blog_id, description, is_system) 
SELECT '--rating-star-color', '#ffc107', 'GLOBAL', NULL, 'Cor das estrelas de avaliação', TRUE
WHERE NOT EXISTS (SELECT 1 FROM variables WHERE key = '--rating-star-color' AND blog_id IS NULL);

INSERT INTO variables (key, value, scope, blog_id, description, is_system) 
SELECT '--rating-star-empty', '#e0e0e0', 'GLOBAL', NULL, 'Cor das estrelas vazias', TRUE
WHERE NOT EXISTS (SELECT 1 FROM variables WHERE key = '--rating-star-empty' AND blog_id IS NULL);

-- Button Gradients
INSERT INTO variables (key, value, scope, blog_id, description, is_system) 
SELECT '--gradient-success', 'linear-gradient(135deg, #28a745, #20c997)', 'GLOBAL', NULL, 'Gradiente de sucesso (botão comprar)', TRUE
WHERE NOT EXISTS (SELECT 1 FROM variables WHERE key = '--gradient-success' AND blog_id IS NULL);

INSERT INTO variables (key, value, scope, blog_id, description, is_system) 
SELECT '--gradient-primary', 'linear-gradient(135deg, var(--primary-color), var(--primary-dark))', 'GLOBAL', NULL, 'Gradiente primário', TRUE
WHERE NOT EXISTS (SELECT 1 FROM variables WHERE key = '--gradient-primary' AND blog_id IS NULL);

-- Code Block Colors
INSERT INTO variables (key, value, scope, blog_id, description, is_system) 
SELECT '--code-bg', '#f8f9fa', 'GLOBAL', NULL, 'Cor de fundo de blocos de código', TRUE
WHERE NOT EXISTS (SELECT 1 FROM variables WHERE key = '--code-bg' AND blog_id IS NULL);

INSERT INTO variables (key, value, scope, blog_id, description, is_system) 
SELECT '--code-text', '#e83e8c', 'GLOBAL', NULL, 'Cor do texto de código inline', TRUE
WHERE NOT EXISTS (SELECT 1 FROM variables WHERE key = '--code-text' AND blog_id IS NULL);

INSERT INTO variables (key, value, scope, blog_id, description, is_system) 
SELECT '--code-block-bg', '#2d2d2d', 'GLOBAL', NULL, 'Cor de fundo de blocos de código (pre)', TRUE
WHERE NOT EXISTS (SELECT 1 FROM variables WHERE key = '--code-block-bg' AND blog_id IS NULL);

INSERT INTO variables (key, value, scope, blog_id, description, is_system) 
SELECT '--code-block-text', '#f8f9fa', 'GLOBAL', NULL, 'Cor do texto de blocos de código (pre)', TRUE
WHERE NOT EXISTS (SELECT 1 FROM variables WHERE key = '--code-block-text' AND blog_id IS NULL);

-- Blockquote Colors
INSERT INTO variables (key, value, scope, blog_id, description, is_system) 
SELECT '--blockquote-border', 'var(--primary-color)', 'GLOBAL', NULL, 'Cor da borda de citações', TRUE
WHERE NOT EXISTS (SELECT 1 FROM variables WHERE key = '--blockquote-border' AND blog_id IS NULL);

INSERT INTO variables (key, value, scope, blog_id, description, is_system) 
SELECT '--blockquote-bg', 'rgba(102, 126, 234, 0.05)', 'GLOBAL', NULL, 'Cor de fundo de citações', TRUE
WHERE NOT EXISTS (SELECT 1 FROM variables WHERE key = '--blockquote-bg' AND blog_id IS NULL);

-- Post Meta Colors
INSERT INTO variables (key, value, scope, blog_id, description, is_system) 
SELECT '--post-meta-color', '#6c757d', 'GLOBAL', NULL, 'Cor das metadados do post (data, autor)', TRUE
WHERE NOT EXISTS (SELECT 1 FROM variables WHERE key = '--post-meta-color' AND blog_id IS NULL);

-- Navigation Colors
INSERT INTO variables (key, value, scope, blog_id, description, is_system) 
SELECT '--nav-link-color', 'var(--text-color)', 'GLOBAL', NULL, 'Cor dos links de navegação', TRUE
WHERE NOT EXISTS (SELECT 1 FROM variables WHERE key = '--nav-link-color' AND blog_id IS NULL);

INSERT INTO variables (key, value, scope, blog_id, description, is_system) 
SELECT '--nav-link-hover', 'var(--primary-color)', 'GLOBAL', NULL, 'Cor dos links de navegação ao hover', TRUE
WHERE NOT EXISTS (SELECT 1 FROM variables WHERE key = '--nav-link-hover' AND blog_id IS NULL);

-- SEO Variables
INSERT INTO variables (key, value, scope, blog_id, description, is_system) 
SELECT 'seo_keywords', '', 'GLOBAL', NULL, 'Palavras-chave para SEO (separadas por vírgula). Ex: blog, dicas, reviews, produtos', TRUE
WHERE NOT EXISTS (SELECT 1 FROM variables WHERE key = 'seo_keywords' AND blog_id IS NULL);

INSERT INTO variables (key, value, scope, blog_id, description, is_system) 
SELECT 'seo_description', '', 'GLOBAL', NULL, 'Descrição do site para mecanismos de busca (máx 160 caracteres)', TRUE
WHERE NOT EXISTS (SELECT 1 FROM variables WHERE key = 'seo_description' AND blog_id IS NULL);

INSERT INTO variables (key, value, scope, blog_id, description, is_system) 
SELECT 'seo_author', '', 'GLOBAL', NULL, 'Nome do autor padrão para meta tags', TRUE
WHERE NOT EXISTS (SELECT 1 FROM variables WHERE key = 'seo_author' AND blog_id IS NULL);

INSERT INTO variables (key, value, scope, blog_id, description, is_system) 
SELECT 'seo_og_image', '', 'GLOBAL', NULL, 'URL da imagem padrão para compartilhamento em redes sociais (Open Graph)', TRUE
WHERE NOT EXISTS (SELECT 1 FROM variables WHERE key = 'seo_og_image' AND blog_id IS NULL);

INSERT INTO variables (key, value, scope, blog_id, description, is_system) 
SELECT 'seo_logo', '', 'GLOBAL', NULL, 'URL da logo para resultados de busca do Google (recomendado: 112x112px, formato quadrado)', TRUE
WHERE NOT EXISTS (SELECT 1 FROM variables WHERE key = 'seo_logo' AND blog_id IS NULL);

INSERT INTO variables (key, value, scope, blog_id, description, is_system) 
SELECT 'seo_twitter_handle', '', 'GLOBAL', NULL, 'Handle do Twitter para meta tags (ex: @meublog)', TRUE
WHERE NOT EXISTS (SELECT 1 FROM variables WHERE key = 'seo_twitter_handle' AND blog_id IS NULL);

INSERT INTO variables (key, value, scope, blog_id, description, is_system) 
SELECT 'seo_google_site_verification', '', 'GLOBAL', NULL, 'Código de verificação do Google Search Console', TRUE
WHERE NOT EXISTS (SELECT 1 FROM variables WHERE key = 'seo_google_site_verification' AND blog_id IS NULL);

-- ============================================
-- PUBLIC_FILES TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS public_files (
    file_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    original_name VARCHAR(500) NOT NULL,
    mime_type VARCHAR(100) NOT NULL,
    storage_path VARCHAR(1000) NOT NULL,
    size_bytes BIGINT NOT NULL,
    hash_sha256 VARCHAR(64) NOT NULL,
    uploaded_by UUID REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_file_hash ON public_files(hash_sha256);
CREATE INDEX IF NOT EXISTS idx_file_mime ON public_files(mime_type);

-- ============================================
-- POSTS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS posts (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    blog_id UUID NOT NULL REFERENCES blogs(id) ON DELETE CASCADE,
    title VARCHAR(500) NOT NULL,
    slug VARCHAR(255) NOT NULL,
    content TEXT NOT NULL,
    excerpt VARCHAR(1000),
    status VARCHAR(20) NOT NULL DEFAULT 'DRAFT',
    published_at TIMESTAMP WITH TIME ZONE,
    seo_metadata JSONB DEFAULT '{}',
    author_id UUID REFERENCES users(id) ON DELETE SET NULL,
    featured_image_id UUID REFERENCES public_files(file_id) ON DELETE SET NULL,
    view_count BIGINT NOT NULL DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    CONSTRAINT uk_post_blog_slug UNIQUE (blog_id, slug)
);

CREATE INDEX IF NOT EXISTS idx_post_blog_slug ON posts(blog_id, slug);
CREATE INDEX IF NOT EXISTS idx_post_status ON posts(status);
CREATE INDEX IF NOT EXISTS idx_post_published_at ON posts(published_at);
CREATE INDEX IF NOT EXISTS idx_post_author ON posts(author_id);

-- ============================================
-- ANALYTICS_EVENTS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS analytics_events (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    blog_id UUID NOT NULL,
    post_id UUID,
    event_type VARCHAR(50) NOT NULL,
    user_agent VARCHAR(1000),
    referrer VARCHAR(500),
    ip_hash VARCHAR(64),
    utm_params JSONB DEFAULT '{}',
    time_on_page INTEGER,
    scroll_percentage INTEGER,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_analytics_post ON analytics_events(post_id);
CREATE INDEX IF NOT EXISTS idx_analytics_blog ON analytics_events(blog_id);
CREATE INDEX IF NOT EXISTS idx_analytics_created ON analytics_events(created_at);
CREATE INDEX IF NOT EXISTS idx_analytics_event_type ON analytics_events(event_type);

-- ============================================
-- POST_METRICS TABLE (Aggregated Analytics)
-- ============================================
CREATE TABLE IF NOT EXISTS post_metrics (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    blog_id UUID NOT NULL,
    post_id UUID NOT NULL,
    metric_date DATE NOT NULL,
    page_views BIGINT NOT NULL DEFAULT 0,
    unique_visitors BIGINT NOT NULL DEFAULT 0,
    avg_time_on_page DOUBLE PRECISION DEFAULT 0,
    avg_scroll_percentage DOUBLE PRECISION DEFAULT 0,
    bounce_rate DOUBLE PRECISION DEFAULT 0,
    CONSTRAINT uk_metrics_post_date UNIQUE (post_id, metric_date)
);

CREATE INDEX IF NOT EXISTS idx_metrics_post_date ON post_metrics(post_id, metric_date);
CREATE INDEX IF NOT EXISTS idx_metrics_blog ON post_metrics(blog_id);

-- ============================================
-- STORES TABLE (Amazon, Mercado Livre, etc.)
-- ============================================
CREATE TABLE IF NOT EXISTS stores (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    slug VARCHAR(100) NOT NULL UNIQUE,
    name VARCHAR(255) NOT NULL,
    logo_url VARCHAR(2000),
    logo_id UUID REFERENCES public_files(file_id) ON DELETE SET NULL,
    base_url VARCHAR(2000),
    color VARCHAR(20),
    active BOOLEAN NOT NULL DEFAULT true,
    display_order INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_store_slug ON stores(slug);
CREATE INDEX IF NOT EXISTS idx_store_active ON stores(active);

-- Insert default stores
INSERT INTO stores (slug, name, logo_url, base_url, color, display_order) VALUES
    ('amazon', 'Amazon', 'https://upload.wikimedia.org/wikipedia/commons/a/a9/Amazon_logo.svg', 'https://www.amazon.com.br', '#FF9900', 1),
    ('mercado-livre', 'Mercado Livre', 'https://http2.mlstatic.com/frontend-assets/ml-web-navigation/ui-navigation/5.21.22/mercadolibre/logo__large_plus.png', 'https://www.mercadolivre.com.br', '#FFE600', 2),
    ('aliexpress', 'AliExpress', 'https://ae01.alicdn.com/kf/S7d34b3aeb2a245069f3a2c75af8fca95e.png', 'https://www.aliexpress.com', '#FF4747', 3),
    ('shopee', 'Shopee', 'https://deo.shopeemobile.com/shopee/shopee-pcmall-live-sg/assets/icon_favicon_1_32.png', 'https://shopee.com.br', '#EE4D2D', 4),
    ('magazine-luiza', 'Magazine Luiza', 'https://www.magazineluiza.com.br/favicon.ico', 'https://www.magazineluiza.com.br', '#0086FF', 5)
ON CONFLICT (slug) DO NOTHING;

-- ============================================
-- PRODUCTS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS products (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    blog_id UUID NOT NULL REFERENCES blogs(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    description VARCHAR(1000),
    image_url VARCHAR(2000),
    image_id UUID REFERENCES public_files(file_id) ON DELETE SET NULL,
    brand VARCHAR(100),
    rating DOUBLE PRECISION,
    review_count INTEGER,
    attributes JSONB DEFAULT '{}',
    active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_product_blog ON products(blog_id);
CREATE INDEX IF NOT EXISTS idx_product_active ON products(active);

-- ============================================
-- PRODUCT_LINKS TABLE (affiliate links per store)
-- ============================================
CREATE TABLE IF NOT EXISTS product_links (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    store_id UUID NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
    affiliate_url VARCHAR(2000) NOT NULL,
    price DECIMAL(10, 2),
    original_price DECIMAL(10, 2),
    currency VARCHAR(10) DEFAULT 'BRL',
    active BOOLEAN NOT NULL DEFAULT true,
    is_best_price BOOLEAN NOT NULL DEFAULT false,
    click_count BIGINT DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uk_product_store UNIQUE (product_id, store_id)
);

CREATE INDEX IF NOT EXISTS idx_product_link_product ON product_links(product_id);
CREATE INDEX IF NOT EXISTS idx_product_link_store ON product_links(store_id);

-- ============================================
-- POST_PRODUCTS TABLE (link products to posts)
-- ============================================
CREATE TABLE IF NOT EXISTS post_products (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    post_id UUID NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
    product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    position INTEGER NOT NULL DEFAULT 0,
    featured BOOLEAN NOT NULL DEFAULT false,
    custom_title VARCHAR(500),
    custom_description VARCHAR(2000),
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uk_post_product UNIQUE (post_id, product_id)
);

CREATE INDEX IF NOT EXISTS idx_post_product_post ON post_products(post_id);
CREATE INDEX IF NOT EXISTS idx_post_product_product ON post_products(product_id);
CREATE INDEX IF NOT EXISTS idx_post_product_position ON post_products(position);

-- ============================================
-- FLYWAY SCHEMA HISTORY (for baseline)
-- ============================================
CREATE TABLE IF NOT EXISTS flyway_schema_history (
    installed_rank INTEGER NOT NULL,
    version VARCHAR(50),
    description VARCHAR(200) NOT NULL,
    type VARCHAR(20) NOT NULL,
    script VARCHAR(1000) NOT NULL,
    checksum INTEGER,
    installed_by VARCHAR(100) NOT NULL,
    installed_on TIMESTAMP NOT NULL DEFAULT NOW(),
    execution_time INTEGER NOT NULL,
    success BOOLEAN NOT NULL,
    PRIMARY KEY (installed_rank)
);

-- Insert baseline record if table was just created
INSERT INTO flyway_schema_history (installed_rank, version, description, type, script, checksum, installed_by, execution_time, success)
SELECT 1, '1', 'Initial Schema', 'BASELINE', '<< Flyway Baseline >>', NULL, 'init-db', 0, TRUE
WHERE NOT EXISTS (SELECT 1 FROM flyway_schema_history WHERE installed_rank = 1);

-- Mark V2 as applied (SEO Variables is included in init-db.sql)
INSERT INTO flyway_schema_history (installed_rank, version, description, type, script, checksum, installed_by, execution_time, success)
SELECT 2, '2', 'Add SEO Variables', 'SQL', 'V2__Add_SEO_Variables.sql', NULL, 'init-db', 0, TRUE
WHERE NOT EXISTS (SELECT 1 FROM flyway_schema_history WHERE version = '2');

-- ============================================
-- CATEGORIES TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS categories (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    blog_id UUID NOT NULL REFERENCES blogs(id) ON DELETE CASCADE,
    name VARCHAR(100) NOT NULL,
    slug VARCHAR(100) NOT NULL,
    description VARCHAR(500),
    icon VARCHAR(50),
    color VARCHAR(7),
    image_id UUID REFERENCES public_files(file_id) ON DELETE SET NULL,
    display_order INTEGER DEFAULT 0,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    featured BOOLEAN DEFAULT FALSE,
    for_posts BOOLEAN NOT NULL DEFAULT TRUE,
    for_products BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    UNIQUE(blog_id, slug)
);

CREATE INDEX IF NOT EXISTS idx_category_blog_slug ON categories(blog_id, slug);
CREATE INDEX IF NOT EXISTS idx_category_active ON categories(active);
CREATE INDEX IF NOT EXISTS idx_category_display_order ON categories(display_order);
CREATE INDEX IF NOT EXISTS idx_category_for_posts ON categories(for_posts);
CREATE INDEX IF NOT EXISTS idx_category_for_products ON categories(for_products);

-- ============================================
-- POST_CATEGORIES TABLE (Many-to-Many)
-- ============================================
CREATE TABLE IF NOT EXISTS post_categories (
    post_id UUID NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
    category_id UUID NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
    PRIMARY KEY (post_id, category_id)
);

CREATE INDEX IF NOT EXISTS idx_post_categories_post ON post_categories(post_id);
CREATE INDEX IF NOT EXISTS idx_post_categories_category ON post_categories(category_id);

-- ============================================
-- PRODUCT_CATEGORIES TABLE (Many-to-Many)
-- ============================================
CREATE TABLE IF NOT EXISTS product_categories (
    product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    category_id UUID NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
    PRIMARY KEY (product_id, category_id)
);

CREATE INDEX IF NOT EXISTS idx_product_categories_product ON product_categories(product_id);
CREATE INDEX IF NOT EXISTS idx_product_categories_category ON product_categories(category_id);

-- Add featured field to posts if not exists
ALTER TABLE posts ADD COLUMN IF NOT EXISTS featured BOOLEAN DEFAULT FALSE;
CREATE INDEX IF NOT EXISTS idx_post_featured ON posts(featured);

-- ============================================
-- CONTACT_MESSAGES TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS contact_messages (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    blog_id UUID NOT NULL REFERENCES blogs(id) ON DELETE CASCADE,
    name VARCHAR(200) NOT NULL,
    email VARCHAR(200) NOT NULL,
    subject VARCHAR(100) NOT NULL,
    message TEXT NOT NULL,
    status VARCHAR(50) DEFAULT 'PENDING',
    ip_address VARCHAR(50),
    user_agent VARCHAR(500),
    admin_notes TEXT,
    responded_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_contact_blog ON contact_messages(blog_id);
CREATE INDEX IF NOT EXISTS idx_contact_status ON contact_messages(status);
CREATE INDEX IF NOT EXISTS idx_contact_created ON contact_messages(created_at);

-- ============================================
-- DEFAULT CATEGORIES FOR DEMO BLOG
-- ============================================
INSERT INTO categories (blog_id, name, slug, description, icon, color, display_order, active, featured)
SELECT b.id, 'Beleza', 'beleza', 'Dicas de beleza, skincare e cuidados pessoais', 'spa', '#E91E63', 1, TRUE, TRUE
FROM blogs b WHERE b.slug = 'beleza-pro'
ON CONFLICT DO NOTHING;

INSERT INTO categories (blog_id, name, slug, description, icon, color, display_order, active, featured)
SELECT b.id, 'Maquiagem', 'maquiagem', 'Tutoriais e dicas de maquiagem', 'brush', '#9C27B0', 2, TRUE, TRUE
FROM blogs b WHERE b.slug = 'beleza-pro'
ON CONFLICT DO NOTHING;

INSERT INTO categories (blog_id, name, slug, description, icon, color, display_order, active, featured)
SELECT b.id, 'Cabelos', 'cabelos', 'Cuidados e estilos para cabelos', 'content_cut', '#673AB7', 3, TRUE, TRUE
FROM blogs b WHERE b.slug = 'beleza-pro'
ON CONFLICT DO NOTHING;

INSERT INTO categories (blog_id, name, slug, description, icon, color, display_order, active, featured)
SELECT b.id, 'Skincare', 'skincare', 'Rotinas e produtos de skincare', 'face_retouching_natural', '#2196F3', 4, TRUE, FALSE
FROM blogs b WHERE b.slug = 'beleza-pro'
ON CONFLICT DO NOTHING;

INSERT INTO categories (blog_id, name, slug, description, icon, color, display_order, active, featured)
SELECT b.id, 'Lifestyle', 'lifestyle', 'Estilo de vida e bem-estar', 'self_improvement', '#00BCD4', 5, TRUE, FALSE
FROM blogs b WHERE b.slug = 'beleza-pro'
ON CONFLICT DO NOTHING;

INSERT INTO categories (blog_id, name, slug, description, icon, color, display_order, active, featured)
SELECT b.id, 'Reviews', 'reviews', 'Análises e reviews de produtos', 'rate_review', '#FF9800', 6, TRUE, FALSE
FROM blogs b WHERE b.slug = 'beleza-pro'
ON CONFLICT DO NOTHING;

-- ============================================
-- DEMO DATA - Test User, Blog & Posts
-- ============================================

-- Create demo admin user (password: admin123)
INSERT INTO users (id, email, full_name, password, role, active, created_at, updated_at)
VALUES (
    '00000000-0000-0000-0000-000000000001',
    'admin@example.com',
    'Administrador',
    '$2a$10$k1YgG9kNyZbyy6e7OvRRTu3A.r57MUElQTPVW12GN2hqm9PGoBevu', -- password: admin123
    'SUPER_ADMIN',
    TRUE,
    NOW(),
    NOW()
)
ON CONFLICT (email) DO NOTHING;

-- Create demo blog
INSERT INTO blogs (id, slug, name, base_url, status, theme_config, created_at, updated_at)
VALUES (
    '00000000-0000-0000-0000-000000000002',
    'beleza-pro',
    'Beleza Pro',
    'http://localhost:4200',
    'ACTIVE',
    '{}',
    NOW(),
    NOW()
)
ON CONFLICT (slug) DO NOTHING;

-- Create demo posts
INSERT INTO posts (id, blog_id, title, slug, content, excerpt, status, published_at, author_id, view_count, created_at, updated_at)
VALUES
(
    '00000000-0000-0000-0000-000000000003',
    '00000000-0000-0000-0000-000000000002',
    'Como Cuidar da Pele no Inverno',
    'como-cuidar-da-pele-no-inverno',
    '# Como Cuidar da Pele no Inverno

O inverno é uma estação desafiadora para nossa pele. Com o ar seco e as baixas temperaturas, é comum que a pele fique ressecada, áspera e até mesmo com rachaduras.

## Hidratação é Fundamental

A primeira regra para cuidar da pele no inverno é **hidratar, hidratar e hidratar**! Use cremes mais densos e nutritivos durante esta época do ano.

### Dicas importantes:

1. Beba muita água
2. Use hidratante corporal logo após o banho
3. Não tome banhos muito quentes
4. Use protetor solar todos os dias

Lembre-se: o cuidado com a pele deve ser diário e constante!',
    'Descubra as melhores dicas para manter sua pele saudável e hidratada durante o inverno.',
    'PUBLISHED',
    NOW() - INTERVAL '5 days',
    '00000000-0000-0000-0000-000000000001',
    0,
    NOW() - INTERVAL '5 days',
    NOW()
),
(
    '00000000-0000-0000-0000-000000000004',
    '00000000-0000-0000-0000-000000000002',
    'Top 10 Produtos de Maquiagem 2026',
    'top-10-produtos-maquiagem-2026',
    '# Top 10 Produtos de Maquiagem 2026

Confira nossa seleção dos melhores produtos de maquiagem que estão fazendo sucesso em 2026!

## 1. Base de Alta Cobertura

A base perfeita existe! Descubra qual é...

## 2. Paleta de Sombras Versátil

Cores incríveis para todos os looks...

_Continue lendo para conhecer todos os produtos!_',
    'Os produtos de maquiagem que você precisa conhecer em 2026.',
    'PUBLISHED',
    NOW() - INTERVAL '3 days',
    '00000000-0000-0000-0000-000000000001',
    0,
    NOW() - INTERVAL '3 days',
    NOW()
),
(
    '00000000-0000-0000-0000-000000000005',
    '00000000-0000-0000-0000-000000000002',
    'Rotina de Skincare para Iniciantes',
    'rotina-skincare-iniciantes',
    '# Rotina de Skincare para Iniciantes

Começar uma rotina de skincare pode parecer complicado, mas não é! Veja o passo a passo simples.

## Manhã

1. Limpeza
2. Tônico
3. Hidratante
4. Protetor solar

## Noite

1. Dupla limpeza
2. Tônico
3. Sérum
4. Hidratante

É mais simples do que parece!',
    'Um guia completo para começar sua rotina de cuidados com a pele.',
    'PUBLISHED',
    NOW() - INTERVAL '1 day',
    '00000000-0000-0000-0000-000000000001',
    0,
    NOW() - INTERVAL '1 day',
    NOW()
)
ON CONFLICT (blog_id, slug) DO NOTHING;

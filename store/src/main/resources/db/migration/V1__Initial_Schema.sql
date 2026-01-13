-- V1__Initial_Schema.sql
-- Affiliate Blog Platform - Initial Database Schema

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================
-- USERS TABLE
-- ============================================
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    email VARCHAR(255) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    full_name VARCHAR(255) NOT NULL,
    role VARCHAR(20) NOT NULL DEFAULT 'EDITOR',
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_user_email ON users(email);
CREATE INDEX idx_user_role ON users(role);

-- ============================================
-- BLOGS TABLE (Tenants)
-- ============================================
CREATE TABLE blogs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    slug VARCHAR(100) NOT NULL UNIQUE,
    name VARCHAR(255) NOT NULL,
    base_url VARCHAR(500) NOT NULL,
    theme_config JSONB DEFAULT '{}',
    status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE',
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_blog_slug ON blogs(slug);
CREATE INDEX idx_blog_status ON blogs(status);

-- ============================================
-- USER_BLOGS (Many-to-Many)
-- ============================================
CREATE TABLE user_blogs (
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    blog_id UUID NOT NULL REFERENCES blogs(id) ON DELETE CASCADE,
    PRIMARY KEY (user_id, blog_id)
);

CREATE INDEX idx_user_blogs_user ON user_blogs(user_id);
CREATE INDEX idx_user_blogs_blog ON user_blogs(blog_id);

-- ============================================
-- VARIABLES TABLE (Theme Engine)
-- ============================================
CREATE TABLE variables (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    key VARCHAR(100) NOT NULL,
    value TEXT NOT NULL,
    scope VARCHAR(20) NOT NULL,
    blog_id UUID REFERENCES blogs(id) ON DELETE CASCADE,
    description VARCHAR(500),
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    CONSTRAINT uk_variable_key_blog UNIQUE (key, blog_id)
);

CREATE INDEX idx_variable_key_scope ON variables(key, scope);
CREATE INDEX idx_variable_blog ON variables(blog_id);

-- ============================================
-- PUBLIC_FILES TABLE
-- ============================================
CREATE TABLE public_files (
    file_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    original_name VARCHAR(500) NOT NULL,
    mime_type VARCHAR(100) NOT NULL,
    storage_path VARCHAR(1000) NOT NULL,
    size_bytes BIGINT NOT NULL,
    hash_sha256 VARCHAR(64) NOT NULL,
    uploaded_by UUID REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_file_hash ON public_files(hash_sha256);
CREATE INDEX idx_file_mime ON public_files(mime_type);

-- ============================================
-- POSTS TABLE
-- ============================================
CREATE TABLE posts (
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

CREATE INDEX idx_post_blog_slug ON posts(blog_id, slug);
CREATE INDEX idx_post_status ON posts(status);
CREATE INDEX idx_post_published_at ON posts(published_at);
CREATE INDEX idx_post_author ON posts(author_id);

-- ============================================
-- ANALYTICS_EVENTS TABLE
-- ============================================
CREATE TABLE analytics_events (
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

CREATE INDEX idx_analytics_post ON analytics_events(post_id);
CREATE INDEX idx_analytics_blog ON analytics_events(blog_id);
CREATE INDEX idx_analytics_created ON analytics_events(created_at);
CREATE INDEX idx_analytics_event_type ON analytics_events(event_type);

-- ============================================
-- POST_METRICS TABLE (Aggregated Analytics)
-- ============================================
CREATE TABLE post_metrics (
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

CREATE INDEX idx_metrics_post_date ON post_metrics(post_id, metric_date);
CREATE INDEX idx_metrics_blog ON post_metrics(blog_id);

-- ============================================
-- UPDATED_AT TRIGGER FUNCTION
-- ============================================
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Apply trigger to tables with updated_at
CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_blogs_updated_at BEFORE UPDATE ON blogs
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_variables_updated_at BEFORE UPDATE ON variables
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_posts_updated_at BEFORE UPDATE ON posts
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

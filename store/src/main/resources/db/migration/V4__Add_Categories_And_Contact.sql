-- Add Categories table
CREATE TABLE IF NOT EXISTS categories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    blog_id UUID NOT NULL REFERENCES blogs(id) ON DELETE CASCADE,
    name VARCHAR(100) NOT NULL,
    slug VARCHAR(100) NOT NULL,
    description VARCHAR(500),
    icon VARCHAR(50),
    color VARCHAR(7),
    image_id UUID REFERENCES public_files(id) ON DELETE SET NULL,
    display_order INTEGER DEFAULT 0,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    featured BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    UNIQUE(blog_id, slug)
);

CREATE INDEX IF NOT EXISTS idx_category_blog_slug ON categories(blog_id, slug);
CREATE INDEX IF NOT EXISTS idx_category_active ON categories(active);
CREATE INDEX IF NOT EXISTS idx_category_display_order ON categories(display_order);

-- Add Post Categories junction table
CREATE TABLE IF NOT EXISTS post_categories (
    post_id UUID NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
    category_id UUID NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
    PRIMARY KEY (post_id, category_id)
);

CREATE INDEX IF NOT EXISTS idx_post_categories_post ON post_categories(post_id);
CREATE INDEX IF NOT EXISTS idx_post_categories_category ON post_categories(category_id);

-- Add featured field to posts
ALTER TABLE posts ADD COLUMN IF NOT EXISTS featured BOOLEAN DEFAULT FALSE;
CREATE INDEX IF NOT EXISTS idx_post_featured ON posts(featured);

-- Add Contact Messages table
CREATE TABLE IF NOT EXISTS contact_messages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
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

-- Insert some default categories for the demo blog
INSERT INTO categories (blog_id, name, slug, description, icon, color, display_order, active, featured)
SELECT 
    b.id,
    'Beleza',
    'beleza',
    'Dicas de beleza, skincare e cuidados pessoais',
    'spa',
    '#E91E63',
    1,
    TRUE,
    TRUE
FROM blogs b WHERE b.slug = 'beleza-pro'
ON CONFLICT DO NOTHING;

INSERT INTO categories (blog_id, name, slug, description, icon, color, display_order, active, featured)
SELECT 
    b.id,
    'Maquiagem',
    'maquiagem',
    'Tutoriais e dicas de maquiagem',
    'brush',
    '#9C27B0',
    2,
    TRUE,
    TRUE
FROM blogs b WHERE b.slug = 'beleza-pro'
ON CONFLICT DO NOTHING;

INSERT INTO categories (blog_id, name, slug, description, icon, color, display_order, active, featured)
SELECT 
    b.id,
    'Cabelos',
    'cabelos',
    'Cuidados e estilos para cabelos',
    'content_cut',
    '#673AB7',
    3,
    TRUE,
    TRUE
FROM blogs b WHERE b.slug = 'beleza-pro'
ON CONFLICT DO NOTHING;

INSERT INTO categories (blog_id, name, slug, description, icon, color, display_order, active, featured)
SELECT 
    b.id,
    'Skincare',
    'skincare',
    'Rotinas e produtos de skincare',
    'face_retouching_natural',
    '#2196F3',
    4,
    TRUE,
    FALSE
FROM blogs b WHERE b.slug = 'beleza-pro'
ON CONFLICT DO NOTHING;

INSERT INTO categories (blog_id, name, slug, description, icon, color, display_order, active, featured)
SELECT 
    b.id,
    'Lifestyle',
    'lifestyle',
    'Estilo de vida e bem-estar',
    'self_improvement',
    '#00BCD4',
    5,
    TRUE,
    FALSE
FROM blogs b WHERE b.slug = 'beleza-pro'
ON CONFLICT DO NOTHING;

INSERT INTO categories (blog_id, name, slug, description, icon, color, display_order, active, featured)
SELECT 
    b.id,
    'Reviews',
    'reviews',
    'Análises e reviews de produtos',
    'rate_review',
    '#FF9800',
    6,
    TRUE,
    FALSE
FROM blogs b WHERE b.slug = 'beleza-pro'
ON CONFLICT DO NOTHING;

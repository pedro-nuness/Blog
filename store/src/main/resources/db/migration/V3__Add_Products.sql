-- V3: Add Stores, Products, Product Links and Post Products tables

-- Stores table (Amazon, Mercado Livre, etc.)
CREATE TABLE stores (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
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

CREATE UNIQUE INDEX idx_store_slug ON stores(slug);
CREATE INDEX idx_store_active ON stores(active);

-- Insert default stores
INSERT INTO stores (slug, name, logo_url, base_url, color, display_order) VALUES
    ('amazon', 'Amazon', 'https://upload.wikimedia.org/wikipedia/commons/a/a9/Amazon_logo.svg', 'https://www.amazon.com.br', '#FF9900', 1),
    ('mercado-livre', 'Mercado Livre', 'https://http2.mlstatic.com/frontend-assets/ml-web-navigation/ui-navigation/5.21.22/mercadolibre/logo__large_plus.png', 'https://www.mercadolivre.com.br', '#FFE600', 2),
    ('aliexpress', 'AliExpress', 'https://ae01.alicdn.com/kf/S7d34b3aeb2a245069f3a2c75af8fca95e.png', 'https://www.aliexpress.com', '#FF4747', 3),
    ('shopee', 'Shopee', 'https://deo.shopeemobile.com/shopee/shopee-pcmall-live-sg/assets/icon_favicon_1_32.png', 'https://shopee.com.br', '#EE4D2D', 4),
    ('magazine-luiza', 'Magazine Luiza', 'https://www.magazineluiza.com.br/favicon.ico', 'https://www.magazineluiza.com.br', '#0086FF', 5);

-- Products table
CREATE TABLE products (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    blog_id UUID NOT NULL REFERENCES blogs(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    description VARCHAR(1000),
    image_url VARCHAR(2000),
    image_id UUID REFERENCES public_files(file_id) ON DELETE SET NULL,
    brand VARCHAR(100),
    category VARCHAR(50),
    rating DOUBLE PRECISION,
    review_count INTEGER,
    attributes JSONB DEFAULT '{}',
    active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_product_blog ON products(blog_id);
CREATE INDEX idx_product_active ON products(active);

-- Product Links table (affiliate links per store)
CREATE TABLE product_links (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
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

CREATE INDEX idx_product_link_product ON product_links(product_id);
CREATE INDEX idx_product_link_store ON product_links(store_id);

-- Post Products table (link products to posts)
CREATE TABLE post_products (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    post_id UUID NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
    product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    position INTEGER NOT NULL DEFAULT 0,
    featured BOOLEAN NOT NULL DEFAULT false,
    custom_title VARCHAR(500),
    custom_description VARCHAR(2000),
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uk_post_product UNIQUE (post_id, product_id)
);

CREATE INDEX idx_post_product_post ON post_products(post_id);
CREATE INDEX idx_post_product_product ON post_products(product_id);
CREATE INDEX idx_post_product_position ON post_products(position);

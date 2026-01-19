-- ============================================
-- V2: Add SEO Variables
-- ============================================
-- Adds SEO-related variables for blog keyword optimization

-- SEO Keywords (comma-separated list)
INSERT INTO variables (key, value, scope, blog_id, description, is_system) 
SELECT 'seo_keywords', '', 'GLOBAL', NULL, 'Palavras-chave para SEO (separadas por vírgula). Ex: blog, dicas, reviews, produtos', TRUE
WHERE NOT EXISTS (SELECT 1 FROM variables WHERE key = 'seo_keywords' AND blog_id IS NULL);

-- SEO Description
INSERT INTO variables (key, value, scope, blog_id, description, is_system) 
SELECT 'seo_description', '', 'GLOBAL', NULL, 'Descrição do site para mecanismos de busca (máx 160 caracteres)', TRUE
WHERE NOT EXISTS (SELECT 1 FROM variables WHERE key = 'seo_description' AND blog_id IS NULL);

-- SEO Author
INSERT INTO variables (key, value, scope, blog_id, description, is_system) 
SELECT 'seo_author', '', 'GLOBAL', NULL, 'Nome do autor padrão para meta tags', TRUE
WHERE NOT EXISTS (SELECT 1 FROM variables WHERE key = 'seo_author' AND blog_id IS NULL);

-- SEO Open Graph Image
INSERT INTO variables (key, value, scope, blog_id, description, is_system) 
SELECT 'seo_og_image', '', 'GLOBAL', NULL, 'URL da imagem padrão para compartilhamento em redes sociais (Open Graph)', TRUE
WHERE NOT EXISTS (SELECT 1 FROM variables WHERE key = 'seo_og_image' AND blog_id IS NULL);

-- SEO Logo for Google Search Results
INSERT INTO variables (key, value, scope, blog_id, description, is_system) 
SELECT 'seo_logo', '', 'GLOBAL', NULL, 'URL da logo para resultados de busca do Google (recomendado: 112x112px, formato quadrado)', TRUE
WHERE NOT EXISTS (SELECT 1 FROM variables WHERE key = 'seo_logo' AND blog_id IS NULL);

-- SEO Twitter Handle
INSERT INTO variables (key, value, scope, blog_id, description, is_system) 
SELECT 'seo_twitter_handle', '', 'GLOBAL', NULL, 'Handle do Twitter para meta tags (ex: @meublog)', TRUE
WHERE NOT EXISTS (SELECT 1 FROM variables WHERE key = 'seo_twitter_handle' AND blog_id IS NULL);

-- Google Site Verification
INSERT INTO variables (key, value, scope, blog_id, description, is_system) 
SELECT 'seo_google_site_verification', '', 'GLOBAL', NULL, 'Código de verificação do Google Search Console', TRUE
WHERE NOT EXISTS (SELECT 1 FROM variables WHERE key = 'seo_google_site_verification' AND blog_id IS NULL);

-- Propagate to all existing blogs
INSERT INTO variables (key, value, scope, blog_id, description, is_system)
SELECT 
    g.key,
    g.value,
    'BLOG',
    b.id,
    g.description,
    g.is_system
FROM variables g
CROSS JOIN blogs b
WHERE g.scope = 'GLOBAL' 
  AND g.blog_id IS NULL
  AND g.key LIKE 'seo_%'
  AND NOT EXISTS (
    SELECT 1 FROM variables v2 
    WHERE v2.key = g.key AND v2.blog_id = b.id
  );

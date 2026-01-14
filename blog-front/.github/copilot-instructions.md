# Project Context: Affiliate Blog Platform (Frontend)

You are an expert Senior Frontend Engineer specialized in Angular (v18+). You are building the frontend for a **Multi-tenant Affiliate Blog Platform**. 

You are an expert in TypeScript, Angular, and scalable web application development. You write functional, maintainable, performant, and accessible code following Angular and TypeScript best practices.

The system is a "Read-Heavy" SaaS where multiple niche blogs exist on a single codebase. The core goals are extreme SEO performance, dynamic theming (without code deploys), and high-performance content rendering.

## CRITICAL: Database Migration Pattern

**IMPORTANT:** Flyway migrations (V1, V2, V3, etc.) do NOT work reliably in Docker. The ONLY migration file that works is `store/docker/init-db.sql`.

When adding new database tables or schema changes:
1. **DO NOT** rely on Flyway migration files (src/main/resources/db/migration/V*__*.sql)
2. **ALWAYS** add new tables/columns directly to `store/docker/init-db.sql`
3. **ALWAYS** add a corresponding entry to the `flyway_schema_history` table in init-db.sql to mark the migration as applied
4. After modifying init-db.sql, run: `docker compose down -v && docker compose up -d --build`

Example of marking a migration as applied in init-db.sql:
```sql
INSERT INTO flyway_schema_history (installed_rank, version, description, type, script, checksum, installed_by, execution_time, success)
SELECT 4, '4', 'Add Categories And Contact', 'SQL', 'V4__Add_Categories_And_Contact.sql', NULL, 'init-db', 0, TRUE
WHERE NOT EXISTS (SELECT 1 FROM flyway_schema_history WHERE version = '4');
```

## TypeScript Best Practices

- Use strict type checking
- Prefer type inference when the type is obvious
- Avoid the `any` type; use `unknown` when type is uncertain

## Angular Best Practices

- Always use standalone components over NgModules
- Must NOT set `standalone: true` inside Angular decorators. It's the default in Angular v20+.
- Use signals for state management
- Implement lazy loading for feature routes
- Do NOT use the `@HostBinding` and `@HostListener` decorators. Put host bindings inside the `host` object of the `@Component` or `@Directive` decorator instead
- Use `NgOptimizedImage` for all static images.
  - `NgOptimizedImage` does not work for inline base64 images.

## Accessibility Requirements

- It MUST pass all AXE checks.
- It MUST follow all WCAG AA minimums, including focus management, color contrast, and ARIA attributes.

### Components

- Keep components small and focused on a single responsibility
- Use `input()` and `output()` functions instead of decorators
- Use `computed()` for derived state
- Set `changeDetection: ChangeDetectionStrategy.OnPush` in `@Component` decorator
- Prefer inline templates for small components
- Prefer Reactive forms instead of Template-driven ones
- Do NOT use `ngClass`, use `class` bindings instead
- Do NOT use `ngStyle`, use `style` bindings instead
- When using external templates/styles, use paths relative to the component TS file.

## State Management

- Use signals for local component state
- Use `computed()` for derived state
- Keep state transformations pure and predictable
- Do NOT use `mutate` on signals, use `update` or `set` instead

## Templates

- Keep templates simple and avoid complex logic
- Use native control flow (`@if`, `@for`, `@switch`) instead of `*ngIf`, `*ngFor`, `*ngSwitch`
- Use the async pipe to handle observables
- Do not assume globals like (`new Date()`) are available.
- Do not write arrow functions in templates (they are not supported).

## Services

- Design services around a single responsibility
- Use the `providedIn: 'root'` option for singleton services
- Use the `inject()` function instead of constructor injection

## Domain & Business Logic

## 1. Visão Geral Executiva

O objetivo é desenvolver uma plataforma **SaaS Multi-tenant** centralizada para a gestão de múltiplos blogs de nicho focados em marketing de afiliados. O sistema deve priorizar **leitura massiva (Read-Heavy)**, **SEO técnico impecável** e **flexibilidade visual extrema** sem *deploy* de código frontend.

### 1.1 Glossário

- **Tenant:** Um blog específico (ex: Blog de Beleza).
- **PublicFile:** Sistema proprietário de armazenamento e distribuição de assets.
- **Variavéis (Vars):** Unidades de configuração de tema (Globais ou Locais).

---

## 2. Arquitetura do Sistema

### 2.1 Padrão Arquitetural

Adotaremos uma **Arquitetura Modular Monolítica** (Modular Monolith). Dado que todos os blogs compartilham a mesma lógica de negócio, microsserviços adicionariam complexidade desnecessária de orquestração. O isolamento será lógico (via código e dados), não físico.

**Stack Tecnológica Recomendada:**

- **Backend:** Java 21 + Spring Boot 3.3+ (Virtual Threads habilitadas para I/O).
- **Banco de Dados:** PostgreSQL 16 (Relacional + JSONB para metadados).
- **Cache:** Redis 7 (Cache de 2ª camada e Buffer de Analytics).
- **Frontend:** Next.js 15 (Server-Side Rendering obrigatório para SEO).

### 2.2 Diagrama de Alto Nível

O tráfego é roteado baseando-se no `Host` ou num identificador de rota, permitindo que o Backend identifique o Tenant.

Snippet de código

# 

`graph TD
    User[Usuário Final] -->|HTTPS GET| CDN[CDN / Load Balancer]
    CDN -->|Cache Miss| Front[Frontend Next.js]
    Front -->|API REST| Back[Backend Spring Boot]
    
    subgraph "Camada de Dados"
        Back -->|Leitura Rápida| Redis[Redis Cache]
        Back -->|Persistência| DB[(PostgreSQL)]
        Back -->|I/O| Disk[Storage Local / Volume]
    end

    subgraph "Painel Admin"
        Admin[Administrador] -->|Auth JWT| Back
    end`

---

## 3. Modelagem de Dados (Core Domain)

O banco de dados deve utilizar estratégias de particionamento lógico via `tenant_id` (Discriminator Column).

### 3.1 Entidades Principais

### **3.1.1 Blog (Tenant)**

Tabela mestre dos blogs.

- `id` (UUID): PK.
- `slug` (String): Identificador único na URL (ex: `beleza-pro`).
- `name` (String): Nome de exibição.
- `base_url` (String): Domínio canônico (para SEO).
- `theme_config` (JSONB): Snapshot compilado das variáveis atuais para performance.
- `status` (Enum): ACTIVE, INACTIVE, ARCHIVED.

### **3.1.2 Variables (Theme Engine)**

Sistema hierárquico de configuração.

- `key` (String): Chave da variável (ex: `primary_color`, `cta_text`).
- `value` (String): Valor (Hex, Texto, Bool).
- `scope` (Enum): GLOBAL, BLOG.
- `blog_id` (FK): Nulo se for GLOBAL.
- **Regra de Negócio:** Ao carregar um blog, o backend faz um *merge*: `Global Vars + Blog Vars` (Blog sobrescreve Global).

### **3.1.3 Post**

- `id` (UUID): PK.
- `blog_id` (FK): Isolamento do tenant.
- `title` (String): H1 do post.
- `slug` (String): URL amigável (único por blog).
- `content` (Text): Conteúdo em Markdown cru.
- `status` (Enum): DRAFT, SCHEDULED, PUBLISHED.
- `published_at` (Timestamp): Data de publicação (futura para agendamento).
- `seo_metadata` (JSONB):JSON
    
    # 
    
    `{
      "title": "Melhores Shampoos 2025",
      "description": "Review completo...",
      "canonical": "...",
      "ogImage": "file-uuid-ref",
      "keywords": ["shampoo", "beleza"]
    }`
    

### **3.1.4 PublicFile**

Armazena apenas metadados. O arquivo binário reside no disco.

- `file_id` (UUID): Identificador público.
- `original_name` (String).
- `mime_type` (String): Validação estrita (image/png, video/mp4).
- `storage_path` (String): Caminho relativo no disco seguro.
- `size_bytes` (Long).
- `hash_sha256` (String): Para integridade e deduplicação lógica.

---

## 4. Detalhamento dos Módulos

### 4.1 Módulo de Files (PublicFile)

Este módulo abstrai o sistema de arquivos.

- **Upload (Admin):**
    1. Recebe `MultipartFile`.
    2. Calcula SHA-256.
    3. Valida Magic Numbers (não confiar na extensão do arquivo).
    4. Salva em disco com nome aleatório (UUID) para evitar sobrescrita e travessia de diretório.
    5. Persiste metadados no DB.
- **Download (Público):**
    - Endpoint: `GET /api/v1/files/{fileId}/download`
    - Header `Cache-Control`: `public, max-age=31536000, immutable` (Cache agressivo no navegador/CDN).
    - Suporte a `Range Request` para streaming de vídeo eficiente.

### 4.2 Módulo de Conteúdo & Markdown Parser

O backend não deve renderizar HTML, mas deve validar a estrutura.

- **Custom Extensions:** O editor salvará referências de mídia no formato customizado para desacoplamento.
    - *Sintaxe:* `{{media:file-uuid-123|caption="Legenda"}}`
    - O Frontend é responsável por converter essa tag em `<img src="/api/files/file-uuid-123" />`.
- **Sanitização:** O conteúdo Markdown deve ser limpo de scripts maliciosos (XSS) antes de salvar, embora a renderização final seja no front.

### 4.3 Módulo de Analytics (High Performance)

Para não "matar" o banco relacional com *inserts* a cada *pageview*.

- **Estratégia Write-Behind (Buffer):**
    1. Frontend envia beacon: `POST /api/v1/analytics/collect`.
    2. Backend valida e empurra evento para uma lista no **Redis** ou Tópico (Kafka/RabbitMQ - *Redis Stream* é suficiente aqui).
    3. Um *Worker* assíncrono consome o Redis a cada X segundos ou Y itens (Batch Processing).
    4. Grava em lote na tabela `post_metrics` no PostgreSQL.
- **Dados coletados:** User-Agent, Referrer, UTM Parameters, Time on Page, Scroll %.

---

## 5. Estratégia de Cache (Redis)

O sistema é "Read-Heavy", cache é mandatório.

1. **Cache de Configuração (Tenant Config):**
    - Key: `config:{blog_slug}`
    - TTL: Longo (24h).
    - Invalidação: Webhook interno no update do Admin (`@CacheEvict`).
2. **Cache de Postagem (Full Response):**
    - Key: `content:{blog_slug}:post:{post_slug}`
    - TTL: Médio (1h - 6h).
    - Lógica: Se o post é editado, remove a chave.
3. **Diferenciação:**
    - Dados públicos vêm do Redis.
    - Dados administrativos (Preview) vão direto ao DB (`Cache-Control: no-store`).

---

## 6. Segurança

### 6.1 Autenticação e Autorização

- **Admin:** Spring Security com JWT (Stateless).
- **Roles:** `SUPER_ADMIN` (Gere blogs), `EDITOR` (Gere posts apenas de seus blogs designados).

### 6.2 Proteção de Dados e Infraestrutura

- **CORS Dinâmico:** O backend deve aceitar requisições apenas dos domínios listados na tabela `Blog`.
- **File Upload Security:** Bloqueio de executáveis (.exe, .sh, .php). Limite de tamanho (ex: 5MB img, 50MB vídeo).
- **Rate Limiting:** Implementado no Gateway ou Nginx para prevenir DDoS nos endpoints públicos (ex: 100 req/min por IP).
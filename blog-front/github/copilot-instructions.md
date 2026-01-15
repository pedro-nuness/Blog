# Project Context: Affiliate Blog Platform

You are an expert Senior Full-Stack Engineer working on a **Multi-tenant Affiliate Blog Platform**. This document contains critical information for AI agents working on this codebase.

---

## Table of Contents

1. [Project Overview](#1-project-overview)
2. [Tech Stack](#2-tech-stack)
3. [Project Structure](#3-project-structure)
4. [Database & Migrations](#4-database--migrations)
5. [Backend Guidelines](#5-backend-guidelines)
6. [Frontend Guidelines](#6-frontend-guidelines)
7. [API Patterns](#7-api-patterns)
8. [Common Workflows](#8-common-workflows)
9. [Known Constraints](#9-known-constraints)

---

## 1. Project Overview

### 1.1 Business Context

A **SaaS Multi-tenant** platform for managing multiple niche affiliate blogs. The system prioritizes:
- **Read-Heavy Performance**: Massive public traffic, minimal writes
- **SEO Excellence**: SSR, semantic HTML, performance optimization
- **Dynamic Theming**: Visual customization without code deploys

### 1.2 Glossary

| Term | Definition |
|------|------------|
| **Tenant** | A specific blog instance (e.g., "Beauty Blog") |
| **Blog Slug** | Unique URL identifier for a blog (e.g., `beleza-pro`) |
| **Variables** | Theme configuration units (colors, fonts, texts) |
| **PublicFile** | Proprietary asset storage system |

### 1.3 Workspace Structure

```
Blog/
├── blog-front/     # Angular 19+ Frontend (SSR)
└── store/          # Spring Boot 3+ Backend
```

---

## 2. Tech Stack

### 2.1 Backend
- **Language**: Java 21 (Virtual Threads enabled)
- **Framework**: Spring Boot 3.3+
- **Database**: PostgreSQL 16
- **ORM**: Spring Data JPA + Hibernate
- **Migrations**: Flyway (via init-db.sql - see Section 4)
- **Validation**: Jakarta Validation (Bean Validation 3.0)
- **API Docs**: SpringDoc OpenAPI (Swagger)

### 2.2 Frontend
- **Framework**: Angular 19+ (Standalone Components)
- **Rendering**: Server-Side Rendering (SSR) with `@angular/ssr`
- **Styling**: SCSS with CSS Variables for theming
- **State**: Angular Signals
- **HTTP**: HttpClient with interceptors

### 2.3 Infrastructure
- **Containerization**: Docker + Docker Compose
- **Reverse Proxy**: Nginx
- **Environment**: WSL Ubuntu

---

## 3. Project Structure

### 3.1 Backend (`store/`)

```
store/
├── src/main/java/com/blog/store/
│   ├── config/           # Spring configurations
│   ├── controller/
│   │   ├── admin/        # Admin endpoints (JWT protected)
│   │   └── pub/          # Public endpoints
│   ├── domain/
│   │   ├── entity/       # JPA entities
│   │   └── enums/        # Enumerations
│   ├── dto/
│   │   ├── request/      # Input DTOs
│   │   └── response/     # Output DTOs
│   ├── exception/        # Custom exceptions
│   ├── mapper/           # Entity <-> DTO mappers
│   ├── repository/       # Spring Data repositories
│   ├── security/         # JWT, auth config
│   └── service/          # Business logic
├── src/main/resources/
│   ├── application.properties
│   └── db/migration/     # Flyway files (NOT USED - see Section 4)
└── docker/
    ├── init-db.sql       # ⚠️ THE ONLY WORKING MIGRATION FILE
    └── nginx/nginx.conf
```

### 3.2 Frontend (`blog-front/`)

```
blog-front/src/app/
├── core/
│   ├── guards/           # Route guards (auth.guard.ts)
│   ├── interceptors/     # HTTP interceptors (auth, error)
│   ├── models/           # TypeScript interfaces
│   └── services/         # API services, auth, theme
├── features/
│   ├── admin/            # Admin panel (lazy loaded)
│   │   ├── auth/         # Login
│   │   ├── blogs/        # Blog management
│   │   ├── posts/        # Post editor
│   │   ├── files/        # File manager
│   │   ├── pages/        # Static pages
│   │   ├── variables/    # Theme variables
│   │   └── layout/       # Admin layout
│   └── public/           # Public blog views
│       ├── home/         # Homepage
│       ├── post-detail/  # Post page
│       ├── pages/        # Static pages (contact, about)
│       └── layout/       # Public layout
└── environments/         # Environment configs
```

---

## 4. Database & Migrations

### ⚠️ CRITICAL: Migration Pattern

**Flyway migrations (`V*__*.sql`) do NOT work reliably in Docker.**

The **ONLY** migration file that works is:
```
store/docker/init-db.sql
```

### 4.1 Adding Schema Changes

1. **DO NOT** create new `V*__*.sql` files in `db/migration/`
2. **ADD** all schema changes directly to `init-db.sql`
3. **ADD** a flyway_schema_history entry to mark migration as "applied"
4. **RUN**: `docker compose down -v && docker compose up -d --build`

### 4.2 Example: Adding a New Table

```sql
-- In init-db.sql, add the table:
CREATE TABLE IF NOT EXISTS my_new_table (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    blog_id UUID NOT NULL REFERENCES blogs(id) ON DELETE CASCADE,
    name VARCHAR(200) NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Mark the migration as applied:
INSERT INTO flyway_schema_history (installed_rank, version, description, type, script, checksum, installed_by, execution_time, success)
SELECT 5, '5', 'Add My New Table', 'SQL', 'V5__Add_My_New_Table.sql', NULL, 'init-db', 0, TRUE
WHERE NOT EXISTS (SELECT 1 FROM flyway_schema_history WHERE version = '5');
```

### 4.3 Current Schema Version

The database is at **V4** with tables:
- `users`, `blogs`, `posts`, `pages`, `public_files`, `variables`
- `products`, `product_clicks`
- `categories`, `post_categories`
- `contact_messages`

---

## 5. Backend Guidelines

### 5.1 Entity Patterns

```java
@Entity
@Table(name = "my_entity")
@Getter @Setter
@NoArgsConstructor
public class MyEntity {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "blog_id", nullable = false)
    private Blog blog;

    @Column(nullable = false, length = 200)
    private String name;

    @Column(name = "created_at")
    private Instant createdAt = Instant.now();
}
```

### 5.2 Controller Patterns

```java
// Admin controllers: /api/admin/v1/...
@RestController
@RequestMapping("/api/admin/v1/blogs/{blogSlug}/resources")
@RequiredArgsConstructor
@SecurityRequirement(name = "bearerAuth")
public class AdminResourceController {
    private final ResourceService resourceService;
    private final BlogService blogService;

    @GetMapping
    public ResponseEntity<PageResponse<ResourceResponse>> list(
            @PathVariable String blogSlug,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        UUID blogId = blogService.getBlogBySlug(blogSlug).getId();
        return ResponseEntity.ok(resourceService.list(blogId, page, size));
    }
}

// Public controllers: /api/public/v1/...
@RestController
@RequestMapping("/api/public/v1/blogs/{blogSlug}")
public class PublicResourceController { ... }
```

### 5.3 Service Patterns

- Always validate ownership (blogId) before operations
- Use `@Transactional` for write operations
- Use `@Transactional(readOnly = true)` for read operations
- Throw `ResourceNotFoundException` for 404 cases

### 5.4 Rate Limiting

Contact messages have rate limiting:
- **5 messages per IP per 24 hours**
- **10 messages per email per 24 hours**

```java
// In ContactService.java
private static final int MAX_MESSAGES_PER_IP_PER_DAY = 5;
private static final int MAX_MESSAGES_PER_EMAIL_PER_DAY = 10;
```

### 5.5 Validation Constraints (ContactMessage)

| Field | Constraint |
|-------|------------|
| name | 2-200 characters |
| email | max 200 characters |
| subject | 2-100 characters |
| message | 10-5000 characters |

---

## 6. Frontend Guidelines

### 6.1 Angular Version & Features

- **Angular 19+**: Standalone components are default (don't set `standalone: true`)
- **Signals**: Use for all reactive state
- **Control Flow**: Use `@if`, `@for`, `@switch` (not `*ngIf`, `*ngFor`)

### 6.2 Component Patterns

```typescript
@Component({
  selector: 'app-my-component',
  imports: [CommonModule, FormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `...`,
  styles: `...`
})
export class MyComponent {
  // Dependency injection
  private readonly api = inject(MyApiService);

  // Inputs/Outputs (function-based)
  readonly data = input.required<MyData>();
  readonly save = output<MyData>();

  // Signals for state
  readonly loading = signal(false);
  readonly items = signal<Item[]>([]);

  // Computed for derived state
  readonly itemCount = computed(() => this.items().length);

  // Effects for side effects on signal changes
  constructor() {
    effect(() => {
      const d = this.data();
      // React to data changes
    });
  }
}
```

### 6.3 Service Patterns

```typescript
@Injectable({ providedIn: 'root' })
export class MyService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = environment.apiUrl;

  getItems(blogSlug: string): Observable<Item[]> {
    return this.http.get<Item[]>(`${this.baseUrl}/blogs/${blogSlug}/items`);
  }
}
```

### 6.4 API Services Structure

| Service | Purpose |
|---------|---------|
| `AdminApiService` | All `/api/admin/v1/*` endpoints |
| `PublicApiService` | All `/api/public/v1/*` endpoints |
| `AuthService` | Authentication, JWT management |
| `StorageService` | localStorage wrapper |
| `ThemeService` | CSS variables injection |

### 6.5 Form Validation

Always mirror backend constraints in frontend:

```html
<input 
  [(ngModel)]="formData.name"
  required
  minlength="2"
  maxlength="200"
  #nameInput="ngModel"
/>
@if (nameInput.touched && nameInput.errors?.['minlength']) {
  <span class="error">Nome deve ter pelo menos 2 caracteres</span>
}
```

### 6.6 Error Handling

Handle specific HTTP status codes:

```typescript
this.api.submit(data).subscribe({
  next: () => { /* success */ },
  error: (err) => {
    if (err.status === 429) {
      this.error.set('Limite atingido. Tente novamente em 24 horas.');
    } else if (err.status === 400) {
      this.error.set(err.error?.message || 'Dados inválidos');
    } else {
      this.error.set('Erro inesperado. Tente novamente.');
    }
  }
});
```

---

## 7. API Patterns

### 7.1 URL Structure

```
# Admin (JWT required)
/api/admin/v1/blogs                           # Blog CRUD
/api/admin/v1/blogs/{slug}/posts              # Posts for blog
/api/admin/v1/blogs/{slug}/pages              # Pages for blog
/api/admin/v1/blogs/{slug}/products           # Products for blog
/api/admin/v1/blogs/{slug}/categories         # Categories for blog
/api/admin/v1/blogs/{slug}/contact-messages   # Contact messages for blog
/api/admin/v1/blogs/{slug}/variables          # Theme variables
/api/admin/v1/blogs/{slug}/files              # File management

# Public
/api/public/v1/blogs/{slug}/config            # Blog configuration
/api/public/v1/blogs/{slug}/posts             # Published posts
/api/public/v1/blogs/{slug}/posts/{postSlug}  # Single post
/api/public/v1/blogs/{slug}/pages/{pageSlug}  # Static page
/api/public/v1/blogs/{slug}/contact           # Submit contact message
```

### 7.2 Response Patterns

```typescript
// Paginated response
interface PageResponse<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  first: boolean;
  last: boolean;
}

// Error response
interface ErrorResponse {
  message: string;
  timestamp: string;
  path: string;
}
```

---

## 8. Common Workflows

### 8.1 Starting the Project

```bash
# Backend (from store/)
docker compose down -v
docker compose up -d --build

# Frontend (from blog-front/)
npm install
npm run start
```

### 8.2 Rebuilding After Backend Changes

```bash
cd store
docker compose down
docker compose up -d --build
```

### 8.3 Rebuilding After Schema Changes

```bash
cd store
docker compose down -v    # -v removes volumes (database data)
docker compose up -d --build
```

### 8.4 Checking Backend Logs

```bash
docker logs store-api-1 --tail 100 -f
```

---

## 9. Known Constraints

### 9.1 Backend

- **Flyway migrations don't work** - Use init-db.sql only
- **UUID primary keys** - All entities use UUID, not auto-increment
- **Soft delete not implemented** - Deletes are permanent
- **Single admin user per blog** - No multi-user per tenant yet

### 9.2 Frontend

- **SSR enabled** - Be careful with browser-only APIs
- **No NgModules** - Everything is standalone
- **Signal-based state** - Don't use BehaviorSubject for component state
- **ngOnInit runs once** - Use `effect()` for reactive input handling

### 9.3 Important Gotchas

1. **Modal inputs with signals**: Use `effect()` in constructor, not `ngOnInit`:
   ```typescript
   constructor() {
     effect(() => {
       const data = this.inputData();
       this.localState = data?.field || '';
     });
   }
   ```

2. **Partial updates**: When sending PATCH requests, only include fields that should change. Backend should check for null before updating:
   ```java
   if (status != null) {
       entity.setStatus(status);
   }
   ```

3. **Blog context**: Admin operations always require `blogSlug` in the URL path to ensure tenant isolation.

---

## Quick Reference

### Environment

- **OS**: Windows + WSL Ubuntu
- **Project Path**: `/home/pedro/projects/Blog`
- **Default Blog Slug**: Configured in `environment.ts`

### Key Files

| Purpose | File |
|---------|------|
| Database Schema | `store/docker/init-db.sql` |
| Backend Config | `store/src/main/resources/application.properties` |
| Frontend Config | `blog-front/src/environments/environment.ts` |
| API Services | `blog-front/src/app/core/services/` |
| Models | `blog-front/src/app/core/models/index.ts` |

### Commands Cheat Sheet

```bash
# Full rebuild with fresh database
wsl -d Ubuntu -- bash -c "cd /home/pedro/projects/Blog/store ; docker compose down -v ; docker compose up -d --build"

# Rebuild without losing data
wsl -d Ubuntu -- bash -c "cd /home/pedro/projects/Blog/store ; docker compose down ; docker compose up -d --build"

# View backend logs
wsl -d Ubuntu -- bash -c "cd /home/pedro/projects/Blog/store ; docker logs store-api-1 --tail 100 -f"

# Start frontend dev server
cd blog-front && npm run start
```

# Project Context: Affiliate Blog Platform (Frontend)

You are an expert in TypeScript, Angular, and scalable web application development. You write functional, maintainable, performant, and accessible code following Angular and TypeScript best practices.

The system is a "Read-Heavy" SaaS where multiple niche blogs exist on a single codebase. The core goals are extreme SEO performance, dynamic theming (without code deploys), and high-performance content rendering.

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
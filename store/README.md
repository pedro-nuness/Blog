# Affiliate Blog Platform

A **SaaS Multi-tenant** backend platform for managing multiple niche blogs focused on affiliate marketing. Built with **Java 21 + Spring Boot 4.0**, featuring Redis caching, PostgreSQL with JSONB support, and a complete Theme Engine with hierarchical variables.

## 🚀 Features

- 🔐 **JWT Authentication** - Secure stateless authentication with role-based access
- 📝 **Multi-tenant Architecture** - Support multiple blogs with isolated data
- 🎨 **Theme Engine** - Hierarchical variables (Global + Blog-specific overrides)
- 📁 **PublicFile System** - Secure file storage with SHA-256 deduplication
- 📊 **Analytics Buffer** - Redis-based write-behind pattern for high-performance tracking
- 🔄 **Aggressive Caching** - Redis cache with configurable TTLs per entity type
- 🔍 **SEO Optimized** - JSONB metadata storage for SEO tags
- ⏰ **Scheduled Posts** - Auto-publish scheduled content

## 📋 Tech Stack

| Component | Technology |
|-----------|------------|
| **Runtime** | Java 21 (Virtual Threads enabled) |
| **Framework** | Spring Boot 4.0.1 |
| **Security** | Spring Security + JWT |
| **Database** | PostgreSQL 16 (H2 for dev) |
| **Cache** | Redis 7 |
| **Migrations** | Flyway |
| **API Docs** | OpenAPI 3.0 / Swagger UI |

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                     Frontend (Next.js)                      │
└─────────────────────────────┬───────────────────────────────┘
                              │ HTTPS
┌─────────────────────────────▼───────────────────────────────┐
│                    CDN / Load Balancer                       │
└─────────────────────────────┬───────────────────────────────┘
                              │
┌─────────────────────────────▼───────────────────────────────┐
│                   Spring Boot Backend                        │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────────────┐  │
│  │  Public API │  │  Admin API  │  │  Analytics Worker   │  │
│  └─────────────┘  └─────────────┘  └─────────────────────┘  │
└──────────┬─────────────────┬────────────────┬───────────────┘
           │                 │                │
    ┌──────▼──────┐   ┌──────▼──────┐  ┌──────▼──────┐
    │    Redis    │   │  PostgreSQL │  │   Storage   │
    │   (Cache)   │   │    (Data)   │  │   (Files)   │
    └─────────────┘   └─────────────┘  └─────────────┘
```

## 🚀 Getting Started

### Prerequisites

- Java 21+
- Maven 3.9+
- Docker & Docker Compose (for full stack)

### Development Mode (H2 + Local Redis)

```bash
# Clone and navigate
cd store

# Run with Maven (H2 in-memory database)
./mvnw spring-boot:run

# Or build and run
./mvnw clean package -DskipTests
java -jar target/store-0.0.1-SNAPSHOT.jar
```

The application will start at `http://localhost:8080`

### Docker Mode (PostgreSQL + Redis)

```bash
# Start all services
docker-compose up -d

# View logs
docker-compose logs -f app

# Stop all services
docker-compose down
```

### Default Credentials

| Role | Email | Password |
|------|-------|----------|
| **SUPER_ADMIN** | admin@affiliateblog.com | admin123 |
| **EDITOR** | editor@affiliateblog.com | editor123 |


### H2 Console (Development)

Access the H2 database console at: `http://localhost:8080/h2-console`
- JDBC URL: `jdbc:h2:file:./data/blogstore`
- Username: `sa`
- Password: (empty)

## API Documentation

### Authentication

#### Register Admin
```http
POST /api/auth/register
Content-Type: application/json

{
  "username": "newadmin",
  "email": "admin@example.com",
  "password": "securepassword",
  "displayName": "New Admin"
}
```

#### Login
```http
POST /api/auth/login
Content-Type: application/json

{
  "usernameOrEmail": "admin",
  "password": "admin123"
}
```

#### Get Current User
```http
GET /api/auth/me
Authorization: Bearer <token>
```

### Categories (Public)

#### Get Active Categories
```http
GET /api/categories
```

#### Get Category by Slug
```http
GET /api/categories/{slug}
```

### Posts (Public)

#### Get Published Posts
```http
GET /api/posts/{categorySlug}?page=0&size=10
```

#### Get Single Post
```http
GET /api/posts/{categorySlug}/{postSlug}
```

#### Get Featured Posts
```http
GET /api/posts/{categorySlug}/featured
```

#### Search Posts
```http
GET /api/posts/{categorySlug}/search?q=spring&page=0&size=10
```

#### Get Posts by Tag
```http
GET /api/posts/{categorySlug}/tag/{tag}?page=0&size=10
```

#### Get All Tags
```http
GET /api/posts/{categorySlug}/tags
```

### Products (Public)

#### Get Active Products
```http
GET /api/products/{categorySlug}?page=0&size=12
```

#### Get Single Product
```http
GET /api/products/{categorySlug}/{productSlug}
```

#### Get Featured Products
```http
GET /api/products/{categorySlug}/featured
```

#### Get Top Products (by clicks)
```http
GET /api/products/{categorySlug}/top?limit=10
```

#### Search Products
```http
GET /api/products/{categorySlug}/search?q=monitor&page=0&size=12
```

#### Track Affiliate Click
```http
POST /api/products/{productId}/click?postId={optional}
```

### Store (Public)

#### Get Store Info
```http
GET /api/stores/{categorySlug}
```

---

### Admin Endpoints (Requires Authentication)

All admin endpoints require the `Authorization: Bearer <token>` header.

### Categories (Admin - SUPER_ADMIN only)

#### Get All Categories
```http
GET /api/admin/categories
```

#### Create Category
```http
POST /api/admin/categories
Content-Type: application/json

{
  "slug": "new-blog",
  "name": "New Blog",
  "description": "A new blog category",
  "primaryColor": "#3B82F6",
  "allowedOrigins": "http://localhost:3000"
}
```

#### Update Category
```http
PUT /api/admin/categories/{slug}
```

#### Delete Category
```http
DELETE /api/admin/categories/{slug}
```

### Posts (Admin)

#### Get All Posts (including drafts)
```http
GET /api/admin/posts/{categorySlug}?page=0&size=10
```

#### Get Post by ID
```http
GET /api/admin/posts/detail/{id}
```

#### Create Post
```http
POST /api/admin/posts
Content-Type: application/json

{
  "title": "My New Post",
  "categorySlug": "tech-blog",
  "markdownContent": "# Hello World\n\nThis is my post content.",
  "excerpt": "A short description",
  "tags": ["tag1", "tag2"],
  "status": "DRAFT",
  "isFeatured": false,
  "metaTitle": "SEO Title",
  "metaDescription": "SEO Description"
}
```

#### Update Post
```http
PUT /api/admin/posts/{id}
```

#### Publish Post
```http
POST /api/admin/posts/{id}/publish
```

#### Delete Post
```http
DELETE /api/admin/posts/{id}
```

### Products (Admin)

#### Get All Products
```http
GET /api/admin/products/{categorySlug}?page=0&size=12
```

#### Get Product by ID
```http
GET /api/admin/products/detail/{id}
```

#### Create Product
```http
POST /api/admin/products
Content-Type: application/json

{
  "name": "Product Name",
  "categorySlug": "gaming-news",
  "affiliateLink": "https://amazon.com/dp/...",
  "description": "Full description",
  "shortDescription": "Short description",
  "originalPrice": 99.99,
  "currentPrice": 79.99,
  "discountPercentage": 20,
  "currency": "USD",
  "imageUrl": "https://...",
  "merchantName": "Amazon",
  "tags": ["tag1", "tag2"],
  "isFeatured": true,
  "rating": 4.5,
  "reviewCount": 100,
  "pros": ["Pro 1", "Pro 2"],
  "cons": ["Con 1"]
}
```

#### Update Product
```http
PUT /api/admin/products/{id}
```

#### Delete Product
```http
DELETE /api/admin/products/{id}
```

### Store (Admin)

#### Create/Update Store
```http
POST /api/admin/stores
Content-Type: application/json

{
  "categorySlug": "gaming-news",
  "name": "Gaming Store",
  "description": "Best gaming deals",
  "affiliateDisclosure": "As an Amazon Associate...",
  "primaryColor": "#10B981",
  "isActive": true
}
```

#### Delete Store
```http
DELETE /api/admin/stores/{categorySlug}
```

## Admin Roles

| Role | Permissions |
|------|-------------|
| `SUPER_ADMIN` | Full access to all categories and settings |
| `ADMIN` | Manage posts/products in assigned categories |
| `EDITOR` | Create/edit posts in assigned categories |

## Environment Variables (Production)

| Variable | Description |
|----------|-------------|
| `DATABASE_URL` | PostgreSQL connection URL |
| `DATABASE_USERNAME` | Database username |
| `DATABASE_PASSWORD` | Database password |
| `JWT_SECRET` | Base64-encoded JWT secret (min 256 bits) |
| `JWT_EXPIRATION` | Token expiration in ms (default: 86400000 = 24h) |
| `CORS_ALLOWED_ORIGINS` | Comma-separated allowed origins |
| `PORT` | Server port (default: 8080) |

## Front-end Integration

Each front-end application should:

1. Use its assigned `categorySlug` for all API calls
2. Store the JWT token securely (httpOnly cookie recommended)
3. Include the token in the `Authorization` header for admin operations
4. Handle markdown rendering client-side
5. Track affiliate clicks via `POST /api/products/{id}/click`

### Example: Fetching Posts (JavaScript)

```javascript
const categorySlug = 'tech-blog';

// Public - Get published posts
const response = await fetch(`/api/posts/${categorySlug}?page=0&size=10`);
const data = await response.json();

// Admin - Create post
const token = localStorage.getItem('token');
const response = await fetch('/api/admin/posts', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${token}`
  },
  body: JSON.stringify({
    title: 'My Post',
    categorySlug: 'tech-blog',
    markdownContent: '# Hello',
    status: 'DRAFT'
  })
});
```

## License

MIT

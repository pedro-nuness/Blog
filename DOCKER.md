# Blog Fullstack - Docker Deployment

Este projeto usa uma arquitetura de **múltiplos containers** para Backend (Spring Boot), Frontend (Angular SSR) e Nginx como proxy reverso.

## 🚀 Quick Start - Desenvolvimento Local

Para desenvolvimento local (sem SSL, sem resolução de domínio):

```bash
# 1. Copiar configuração local
cp .env.local.example .env

# 2. Iniciar ambiente local
./start-local.sh up

# 3. Acessar
# Frontend: http://localhost
# API:      http://localhost/api
```

## Modos de Execução

| Modo | Arquivo | Uso |
|------|---------|-----|
| **Local** | `docker-compose.local.yml` | Desenvolvimento local sem SSL |
| **Produção** | `docker-compose.yml` | Produção com SSL e Certbot |

## Arquitetura

```
                    ┌──────────────────────┐
                    │   Nginx (Port 80)    │
                    │   blog-nginx         │
                    └──────────┬───────────┘
                               │
           ┌───────────────────┴───────────────────┐
           │                                       │
           ▼                                       ▼
┌──────────────────────┐             ┌──────────────────────┐
│  Backend (Port 8080) │             │ Frontend (Port 4000) │
│  blog-backend        │             │ blog-frontend        │
│  Spring Boot + Java  │             │ Angular SSR + Node   │
└──────────┬───────────┘             └──────────────────────┘
           │
    ┌──────┴──────┐
    │             │
    ▼             ▼
┌────────┐   ┌────────┐
│Postgres│   │ Redis  │
│ :5432  │   │ :6379  │
└────────┘   └────────┘
```

## Containers

| Container       | Imagem                  | Porta  | Descrição                    |
|-----------------|-------------------------|--------|------------------------------|
| `blog-postgres` | postgres:16-alpine      | 5432   | Banco de dados PostgreSQL    |
| `blog-redis`    | redis:7-alpine          | 6379   | Cache Redis                  |
| `blog-backend`  | Custom (Java 21)        | 8080   | API Spring Boot              |
| `blog-frontend` | Custom (Node 20)        | 4000   | Angular SSR                  |
| `blog-nginx`    | nginx:alpine            | 80     | Reverse Proxy                |

## Requisitos

- Docker 20.10+
- Docker Compose 2.0+
- 4GB RAM disponível (recomendado)

## Quick Start

### 1. Usando o script (recomendado)

**Para Produção (com SSL):**
```bash
# Iniciar tudo (build + up)
./start.sh up

# Apenas build
./start.sh build

# Rebuild completo
./start.sh rebuild

# Parar
./start.sh down

# Ver logs
./start.sh logs

# Limpar tudo (remove volumes e imagens)
./start.sh clean
```

**Para Desenvolvimento Local (sem SSL):**
```bash
# Copiar configuração local
cp .env.local.example .env

# Iniciar ambiente local
./start-local.sh up

# Rebuild (após mudanças)
./start-local.sh rebuild

# Parar
./start-local.sh down

# Ver logs
./start-local.sh logs

# Limpar volumes
./start-local.sh clean
```

### 2. Usando docker-compose diretamente

**Produção:**
```bash
# Copiar .env de exemplo
cp .env.example .env

# Editar variáveis (IMPORTANTE em produção!)
nano .env

# Build e iniciar
docker-compose up -d --build

# Ver logs
docker-compose logs -f

# Parar
docker-compose down

# Parar e remover volumes
docker-compose down -v
```

**Local:**
```bash
# Copiar .env local
cp .env.local.example .env

# Build e iniciar
docker-compose -f docker-compose.local.yml up -d --build

# Ver logs
docker-compose -f docker-compose.local.yml logs -f

# Parar
docker-compose -f docker-compose.local.yml down
```

## Acessando a Aplicação

- **Frontend:** http://localhost
- **API:** http://localhost/api/
- **Health Check:** http://localhost/api/health

## Estrutura de Arquivos

```
Blog/
├── docker-compose.yml        # Produção (com SSL)
├── docker-compose.local.yml  # Desenvolvimento local (sem SSL)
├── .env.example              # Template para produção
├── .env.local.example        # Template para desenvolvimento local
├── .env                      # Variáveis de ambiente (criar)
├── .dockerignore             # Arquivos ignorados no build
├── start.sh                  # Script para produção
├── start-local.sh            # Script para desenvolvimento local
├── docker/
│   └── nginx/
│       ├── Dockerfile        # Dockerfile do Nginx
│       ├── nginx.conf        # Configuração Nginx (produção/SSL)
│       └── nginx.local.conf  # Configuração Nginx (local/sem SSL)
├── store/
│   └── Dockerfile            # Dockerfile do Backend
└── blog-front/
    ├── Dockerfile            # Dockerfile do Frontend
    └── src/environments/
        ├── environment.ts        # Ambiente desenvolvimento (localhost, sem resolução de domínio)
        └── environment.prod.ts   # Ambiente produção (URLs relativas, resolução de domínio)
```

## Diferenças: Local vs Produção

| Feature | Local | Produção |
|---------|-------|----------|
| SSL/HTTPS | ❌ Não | ✅ Sim (Certbot) |
| Resolução por Domínio | ❌ Usa `defaultBlogSlug` | ✅ Resolve por domínio/subdomínio |
| Certificados | ❌ Não | ✅ Let's Encrypt |
| Nginx Config | `nginx.local.conf` | `nginx.conf` |
| Frontend Build | `--configuration=production` | `--configuration=production` |
| CORS | `*` (permissivo) | Origem específica |

## Configuração

### Variáveis de Ambiente

O Docker Compose carrega automaticamente o arquivo `.env` da raiz do projeto.

```bash
# Criar arquivo de configuração
cp .env.example .env
```

**Variáveis disponíveis:**

| Variável | Descrição | Default |
|----------|-----------|---------|
| `POSTGRES_DB` | Nome do banco | `blog_db` |
| `POSTGRES_USER` | Usuário do banco | `blog_user` |
| `POSTGRES_PASSWORD` | Senha do banco | `blog_password` |
| `REDIS_HOST` | Host do Redis | `redis` |
| `REDIS_PORT` | Porta do Redis | `6379` |
| `JWT_SECRET` | Chave secreta JWT | (deve ser alterada em produção) |
| `FILE_STORAGE_PATH` | Diretório de uploads | `/app/uploads` |
| `SPRING_PROFILES_ACTIVE` | Profile do Spring | `docker` |
| `NODE_ENV` | Ambiente Node.js | `production` |

### Para Produção

1. **Copie e configure o `.env`:**
   ```bash
   cp .env.example .env
   ```

2. **Altere valores sensíveis:**
   ```env
   POSTGRES_PASSWORD=uma_senha_forte_e_segura
   JWT_SECRET=$(openssl rand -base64 64)
   ```

3. **Use HTTPS** (configure SSL no Nginx ou use um reverse proxy externo)

4. **Configure backups** para os volumes `postgres_data` e `uploads_data`

## Troubleshooting

### Ver logs de cada serviço

```bash
# Logs de todos os serviços
docker-compose logs -f

# Logs do backend apenas
docker-compose logs -f backend

# Logs do frontend apenas
docker-compose logs -f frontend

# Logs do nginx apenas
docker-compose logs -f nginx

# Logs do postgres
docker-compose logs -f postgres
```

### Reiniciar um serviço específico

```bash
docker-compose restart backend
docker-compose restart frontend
docker-compose restart nginx
```

### Verificar status dos containers

```bash
docker-compose ps
```

### Executar comandos em um container

```bash
# Shell no backend
docker exec -it blog-backend sh

# Shell no frontend
docker exec -it blog-frontend sh

# Shell no postgres
docker exec -it blog-postgres psql -U blog_user -d blog_db
```

### Build falhou?

```bash
# Limpar cache do Docker
docker builder prune -f

# Rebuild sem cache
docker-compose build --no-cache
```

## Desenvolvimento

Para desenvolvimento local (sem Docker):

```bash
# Backend
cd store
./mvnw spring-boot:run

# Frontend (outro terminal)
cd blog-front
npm install
npm start
```

## Portas Utilizadas

| Serviço   | Container        | Porta Interna | Porta Externa |
|-----------|------------------|---------------|---------------|
| Nginx     | blog-nginx       | 80            | 80            |
| Backend   | blog-backend     | 8080          | -             |
| Frontend  | blog-frontend    | 4000          | -             |
| PostgreSQL| blog-postgres    | 5432          | 5432          |
| Redis     | blog-redis       | 6379          | 6379          |
| Redis | 6379 | 6379 |

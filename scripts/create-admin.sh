#!/bin/bash
# ===========================================
# Script para criar usuários admin no sistema
# ===========================================
# Usage: ./create-admin.sh [email] [password] [fullName] [role]
#
# Roles disponíveis:
#   - SUPER_ADMIN: Acesso total a todos os blogs
#   - EDITOR: Acesso apenas aos blogs atribuídos
#
# Exemplos:
#   ./create-admin.sh admin@example.com senhaSegura123 "Admin User" SUPER_ADMIN
#   ./create-admin.sh editor@example.com senha456 "Editor User" EDITOR

set -e

# Cores para output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Configurações padrão (podem ser sobrescritas por variáveis de ambiente)
DB_NAME="${POSTGRES_DB:-blog_db}"
DB_USER="${POSTGRES_USER:-blog_user}"
DOCKER_CONTAINER="${POSTGRES_CONTAINER:-blog-postgres}"

# Parâmetros do usuário
USER_EMAIL="${1:-}"
USER_PASSWORD="${2:-}"
USER_FULLNAME="${3:-}"
USER_ROLE="${4:-SUPER_ADMIN}"

# Função para mostrar uso
show_usage() {
    echo -e "${YELLOW}Uso:${NC} ./create-admin.sh [email] [password] [fullName] [role]"
    echo ""
    echo "Parâmetros:"
    echo "  email      - Email do usuário (obrigatório)"
    echo "  password   - Senha do usuário (obrigatório)"
    echo "  fullName   - Nome completo (obrigatório)"
    echo "  role       - SUPER_ADMIN ou EDITOR (padrão: SUPER_ADMIN)"
    echo ""
    echo "Variáveis de ambiente:"
    echo "  POSTGRES_CONTAINER - Nome do container Docker (padrão: blog-postgres)"
    echo "  POSTGRES_DB        - Nome do banco (padrão: blog_db)"
    echo "  POSTGRES_USER      - Usuário do banco (padrão: blog_user)"
    echo ""
    echo "Exemplo:"
    echo "  ./create-admin.sh admin@example.com MinhaSenh@Forte \"Admin Sistema\" SUPER_ADMIN"git
    exit 1
}

# Validações
if [ -z "$USER_EMAIL" ] || [ -z "$USER_PASSWORD" ] || [ -z "$USER_FULLNAME" ]; then
    echo -e "${RED}Erro: Todos os parâmetros são obrigatórios${NC}"
    show_usage
fi

if [[ ! "$USER_EMAIL" =~ ^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$ ]]; then
    echo -e "${RED}Erro: Email inválido${NC}"
    exit 1
fi

if [ ${#USER_PASSWORD} -lt 8 ]; then
    echo -e "${RED}Erro: Senha deve ter no mínimo 8 caracteres${NC}"
    exit 1
fi

if [ "$USER_ROLE" != "SUPER_ADMIN" ] && [ "$USER_ROLE" != "EDITOR" ]; then
    echo -e "${RED}Erro: Role deve ser SUPER_ADMIN ou EDITOR${NC}"
    exit 1
fi

# Verificar se o utilitário htpasswd está disponível ou usar docker
generate_bcrypt_hash() {
    local password="$1"
    
    # Tentar usar Python (mais comum em ambientes Linux)
    if command -v python3 &> /dev/null; then
        python3 -c "import bcrypt; print(bcrypt.hashpw('$password'.encode(), bcrypt.gensalt(10)).decode())" 2>/dev/null && return
    fi
    
    # Tentar usar Node.js
    if command -v node &> /dev/null; then
        node -e "const bcrypt = require('bcryptjs'); console.log(bcrypt.hashSync('$password', 10));" 2>/dev/null && return
    fi
    
    # Usar Docker como fallback
    if command -v docker &> /dev/null; then
        docker run --rm python:3-alpine sh -c "pip install bcrypt -q && python -c \"import bcrypt; print(bcrypt.hashpw(b'$password', bcrypt.gensalt(10)).decode())\"" 2>/dev/null && return
    fi
    
    echo -e "${RED}Erro: Não foi possível gerar hash BCrypt. Instale Python com bcrypt ou Node.js com bcryptjs.${NC}" >&2
    exit 1
}

echo -e "${YELLOW}🔐 Gerando hash da senha...${NC}"
PASSWORD_HASH=$(generate_bcrypt_hash "$USER_PASSWORD")

if [ -z "$PASSWORD_HASH" ]; then
    echo -e "${RED}Erro: Falha ao gerar hash da senha${NC}"
    exit 1
fi

echo -e "${YELLOW}📝 Criando usuário no banco de dados...${NC}"

# Verificar se o container está rodando
if ! docker ps --format '{{.Names}}' | grep -q "^${DOCKER_CONTAINER}$"; then
    echo -e "${RED}❌ Erro: Container '${DOCKER_CONTAINER}' não está rodando.${NC}"
    echo "Execute: docker-compose -f docker-compose.local.yml up -d"
    exit 1
fi

# SQL para criar o usuário
SQL="INSERT INTO users (id, email, password, full_name, role, active, totp_enabled, created_at, updated_at)
VALUES (
    uuid_generate_v4(),
    '${USER_EMAIL}',
    '${PASSWORD_HASH}',
    '${USER_FULLNAME}',
    '${USER_ROLE}',
    TRUE,
    FALSE,
    NOW(),
    NOW()
)
ON CONFLICT (email) DO UPDATE SET
    password = EXCLUDED.password,
    full_name = EXCLUDED.full_name,
    role = EXCLUDED.role,
    updated_at = NOW()
RETURNING id, email, role;"

# Executar no banco via Docker
RESULT=$(docker exec -i "$DOCKER_CONTAINER" psql -U "$DB_USER" -d "$DB_NAME" -t -A -c "$SQL" 2>&1)

if [ $? -eq 0 ] && [ -n "$RESULT" ]; then
    echo -e "${GREEN}✅ Usuário criado/atualizado com sucesso!${NC}"
    echo ""
    echo "Detalhes do usuário:"
    echo "  Email:    $USER_EMAIL"
    echo "  Nome:     $USER_FULLNAME"
    echo "  Role:     $USER_ROLE"
    echo "  ID:       $(echo $RESULT | cut -d'|' -f1)"
    echo ""
    echo -e "${YELLOW}⚠️  Na primeira vez que este usuário fizer login, será solicitado que configure a autenticação em duas etapas (2FA).${NC}"
else
    echo -e "${RED}❌ Erro ao criar usuário:${NC}"
    echo "$RESULT"
    exit 1
fi

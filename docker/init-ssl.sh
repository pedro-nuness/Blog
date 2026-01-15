#!/bin/bash
# init-ssl.sh - Initialize SSL certificates for the blog platform
# Usage: ./init-ssl.sh [domain] [email]
# Example: ./init-ssl.sh belezapro.com.br admin@belezapro.com.br

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

DOMAIN=${1:-"localhost"}
EMAIL=${2:-"admin@example.com"}
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
CERTBOT_DIR="$SCRIPT_DIR/certbot"

echo -e "${GREEN}=== Blog SSL Certificate Setup ===${NC}"
echo -e "Domain: ${YELLOW}$DOMAIN${NC}"
echo -e "Email: ${YELLOW}$EMAIL${NC}"
echo ""

# Create directories
mkdir -p "$CERTBOT_DIR/conf/live/default"
mkdir -p "$CERTBOT_DIR/www"

if [ "$DOMAIN" = "localhost" ] || [ "$DOMAIN" = "127.0.0.1" ]; then
    echo -e "${YELLOW}Creating self-signed certificate for development...${NC}"
    
    # Generate self-signed certificate for localhost
    openssl req -x509 -nodes -newkey rsa:4096 \
        -days 365 \
        -keyout "$CERTBOT_DIR/conf/live/default/privkey.pem" \
        -out "$CERTBOT_DIR/conf/live/default/fullchain.pem" \
        -subj "/CN=$DOMAIN" \
        -addext "subjectAltName=DNS:$DOMAIN,DNS:www.$DOMAIN,IP:127.0.0.1"
    
    echo -e "${GREEN}✓ Self-signed certificate created for development${NC}"
    echo -e "${YELLOW}Note: Browser will show security warning - this is normal for localhost${NC}"
else
    echo -e "${GREEN}Setting up Let's Encrypt certificate for production...${NC}"
    
    # Check if certificates already exist
    if [ -f "$CERTBOT_DIR/conf/live/default/fullchain.pem" ]; then
        echo -e "${YELLOW}Certificates already exist. Use 'certbot renew' to refresh.${NC}"
        exit 0
    fi
    
    # Create dummy certificates first (nginx needs them to start)
    echo -e "${YELLOW}Creating temporary dummy certificates...${NC}"
    openssl req -x509 -nodes -newkey rsa:2048 \
        -days 1 \
        -keyout "$CERTBOT_DIR/conf/live/default/privkey.pem" \
        -out "$CERTBOT_DIR/conf/live/default/fullchain.pem" \
        -subj "/CN=$DOMAIN"
    
    echo ""
    echo -e "${GREEN}Dummy certificates created. Now start nginx and run certbot:${NC}"
    echo ""
    echo -e "  ${YELLOW}1. Start the containers:${NC}"
    echo "     docker-compose up -d nginx"
    echo ""
    echo -e "  ${YELLOW}2. Get real certificates:${NC}"
    echo "     docker-compose run --rm certbot certonly \\"
    echo "       --webroot \\"
    echo "       --webroot-path=/var/www/certbot \\"
    echo "       -d $DOMAIN \\"
    echo "       -d www.$DOMAIN \\"
    echo "       --email $EMAIL \\"
    echo "       --agree-tos \\"
    echo "       --no-eff-email"
    echo ""
    echo -e "  ${YELLOW}3. Copy certificates to default location:${NC}"
    echo "     cp $CERTBOT_DIR/conf/live/$DOMAIN/* $CERTBOT_DIR/conf/live/default/"
    echo ""
    echo -e "  ${YELLOW}4. Reload nginx:${NC}"
    echo "     docker-compose exec nginx nginx -s reload"
    echo ""
fi

echo ""
echo -e "${GREEN}=== SSL Setup Complete ===${NC}"
echo -e "Certificate location: ${YELLOW}$CERTBOT_DIR/conf/live/default/${NC}"

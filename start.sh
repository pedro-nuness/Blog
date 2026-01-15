#!/bin/bash

# ===========================================
# Blog Fullstack - Docker Build & Run Script
# ===========================================

set -e

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

echo -e "${GREEN}=========================================${NC}"
echo -e "${GREEN}  Blog Fullstack - Docker Build Script  ${NC}"
echo -e "${GREEN}=========================================${NC}"
echo ""

# Check if docker is running
if ! docker info > /dev/null 2>&1; then
    echo -e "${RED}Error: Docker is not running. Please start Docker first.${NC}"
    exit 1
fi

# Check/create .env file
if [ ! -f .env ]; then
    if [ -f .env.example ]; then
        echo -e "${YELLOW}Creating .env from .env.example...${NC}"
        cp .env.example .env
        echo -e "${GREEN}.env file created! Please review and update the values for production.${NC}"
        echo ""
    else
        echo -e "${RED}Warning: No .env or .env.example file found.${NC}"
    fi
fi

# Parse arguments
COMMAND=${1:-"up"}
BUILD_FLAG=""

case $COMMAND in
    "build")
        echo -e "${YELLOW}Building Docker image...${NC}"
        docker-compose build --no-cache
        echo -e "${GREEN}Build completed!${NC}"
        ;;
    "up")
        echo -e "${YELLOW}Starting containers...${NC}"
        docker-compose up -d
        echo ""
        echo -e "${GREEN}Containers started!${NC}"
        echo -e "Access the application at: ${YELLOW}http://localhost${NC}"
        echo ""
        echo "Useful commands:"
        echo "  - View logs:    docker-compose logs -f"
        echo "  - Stop:         docker-compose down"
        echo "  - Rebuild:      ./start.sh rebuild"
        ;;
    "rebuild")
        echo -e "${YELLOW}Rebuilding and starting containers...${NC}"
        docker-compose down
        docker-compose build --no-cache
        docker-compose up -d
        echo ""
        echo -e "${GREEN}Rebuild completed!${NC}"
        echo -e "Access the application at: ${YELLOW}http://localhost${NC}"
        ;;
    "down")
        echo -e "${YELLOW}Stopping containers...${NC}"
        docker-compose down
        echo -e "${GREEN}Containers stopped!${NC}"
        ;;
    "logs")
        docker-compose logs -f
        ;;
    "clean")
        echo -e "${YELLOW}Cleaning up Docker resources...${NC}"
        docker-compose down -v --rmi local
        echo -e "${GREEN}Cleanup completed!${NC}"
        ;;
    "env")
        if [ -f .env.example ]; then
            cp .env.example .env
            echo -e "${GREEN}.env file created from .env.example${NC}"
        else
            echo -e "${RED}.env.example not found${NC}"
        fi
        ;;
    *)
        echo "Usage: $0 {build|up|rebuild|down|logs|clean|env}"
        echo ""
        echo "Commands:"
        echo "  build   - Build the Docker image"
        echo "  up      - Start containers (default)"
        echo "  rebuild - Rebuild and start containers"
        echo "  down    - Stop containers"
        echo "  logs    - View container logs"
        echo "  clean   - Stop and remove containers, volumes, and images"
        echo "  env     - Create .env from .env.example"
        exit 1
        ;;
esac

#!/bin/bash
# ===========================================
# Start Local Development Environment
# ===========================================
# Usage: ./start-local.sh [command]
# Commands:
#   up      - Start all services (default)
#   down    - Stop all services
#   rebuild - Rebuild and start services
#   logs    - Follow logs
#   clean   - Stop and remove volumes

set -e

COMPOSE_FILE="docker-compose.local.yml"

case "${1:-up}" in
    up)
        echo "🚀 Starting local development environment..."
        docker compose -f $COMPOSE_FILE up -d
        echo ""
        echo "✅ Services started!"
        echo ""
        echo "📌 Access points:"
        echo "   - Frontend:  http://localhost"
        echo "   - API:       http://localhost/api"
        echo "   - Backend:   http://localhost:8080 (direct)"
        echo "   - Frontend:  http://localhost:4000 (direct)"
        echo "   - Database:  localhost:5432"
        echo "   - Redis:     localhost:6379"
        echo ""
        echo "📝 Logs: ./start-local.sh logs"
        ;;
    down)
        echo "🛑 Stopping services..."
        docker compose -f $COMPOSE_FILE down
        echo "✅ Services stopped!"
        ;;
    rebuild)
        echo "🔄 Rebuilding and starting services..."
        docker compose -f $COMPOSE_FILE down
        docker compose -f $COMPOSE_FILE build --no-cache
        docker compose -f $COMPOSE_FILE up -d
        echo "✅ Services rebuilt and started!"
        ;;
    logs)
        docker compose -f $COMPOSE_FILE logs -f
        ;;
    clean)
        echo "🧹 Cleaning up..."
        docker  compose -f $COMPOSE_FILE down -v
        echo "✅ Services stopped and volumes removed!"
        ;;
    *)
        echo "Usage: ./start-local.sh [up|down|rebuild|logs|clean]"
        exit 1
        ;;
esac

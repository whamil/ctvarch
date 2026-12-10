#!/usr/bin/env bash
set -e

echo "=========================================="
echo "   CTV Archive — Interactive Installer    "
echo "=========================================="

# 1. Verify Docker & Compose
if ! command -v docker &> /dev/null; then
  echo "Error: Docker is not installed. Install Docker first: https://get.docker.com"
  exit 1
fi

if ! docker compose version &> /dev/null; then
  echo "Error: Docker Compose plugin is missing."
  exit 1
fi

# 2. Interactive Prompts (reads from /dev/tty so curl | bash works properly)
read -p "Install directory [./ctv-archive]: " INSTALL_DIR < /dev/tty
INSTALL_DIR=${INSTALL_DIR:-./ctv-archive}

read -p "App Port [3000]: " APP_PORT < /dev/tty
APP_PORT=${APP_PORT:-3000}

read -p "Host path for video media [./media]: " MEDIA_PATH < /dev/tty
MEDIA_PATH=${MEDIA_PATH:-./media}

read -p "Host path for thumbnails [./thumbnails]: " THUMB_PATH < /dev/tty
THUMB_PATH=${THUMB_PATH:-./thumbnails}

read -p "Public URL [http://localhost:${APP_PORT}]: " APP_URL < /dev/tty
APP_URL=${APP_URL:-http://localhost:${APP_PORT}}

# 3. Prepare directories
mkdir -p "$INSTALL_DIR"
cd "$INSTALL_DIR"
mkdir -p "$MEDIA_PATH" "$THUMB_PATH"

# 4. Generate .env with auto-generated secrets (preserves existing .env on upgrade)
if [ ! -f .env ]; then
  cat > .env <<EOF
APP_PORT=${APP_PORT}
APP_URL=${APP_URL}
MEDIA_PATH=${MEDIA_PATH}
THUMB_PATH=${THUMB_PATH}
DB_PASSWORD=$(openssl rand -hex 16)
NEXTAUTH_SECRET=$(openssl rand -hex 32)
EOF
  echo "Generated new .env with secure random credentials."
else
  echo "Existing .env detected — keeping current database password and secrets."
fi

# 5. Write self-contained docker-compose.yml
cat > docker-compose.yml <<'EOF'
services:
  db:
    image: postgres:16-alpine
    restart: unless-stopped
    environment:
      POSTGRES_USER: ctv_admin
      POSTGRES_PASSWORD: ${DB_PASSWORD}
      POSTGRES_DB: ctv_archive
    volumes:
      - pg_data:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U ctv_admin -d ctv_archive"]
      interval: 5s
      timeout: 5s
      retries: 5

  app:
    image: ghcr.io/whamil/ctv-archive:latest
    pull_policy: always
    restart: unless-stopped
    ports:
      - "${APP_PORT}:3000"
    depends_on:
      db:
        condition: service_healthy
    environment:
      DATABASE_URL: postgresql://ctv_admin:${DB_PASSWORD}@db:5432/ctv_archive
      NEXTAUTH_SECRET: ${NEXTAUTH_SECRET}
      NEXTAUTH_URL: ${APP_URL}
      MEDIA_STORAGE_PATH: /app/storage/media
      THUMBNAIL_STORAGE_PATH: /app/storage/thumbnails
    volumes:
      - ${MEDIA_PATH}:/app/storage/media
      - ${THUMB_PATH}:/app/storage/thumbnails

volumes:
  pg_data:
EOF

# 6. Pull image & launch stack
echo "Pulling latest CTV Archive container image..."
docker compose pull

echo "Starting CTV Archive..."
docker compose up -d

echo ""
echo "=========================================="
echo " Installation Complete!"
echo " Access CTV Archive at: ${APP_URL}"
echo " Config location: $(pwd)"
echo "=========================================="

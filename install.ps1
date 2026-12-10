$ErrorActionPreference = "Stop"

Write-Host "==========================================" -ForegroundColor Cyan
Write-Host "   CTV Archive — Windows Installer        " -ForegroundColor Cyan
Write-Host "==========================================" -ForegroundColor Cyan

# 1. Check Docker
if (-not (Get-Command docker -ErrorAction SilentlyContinue)) {
    Write-Error "Docker Desktop is not installed or not running. Install it from https://www.docker.com/products/docker-desktop/"
    exit 1
}

# 2. Interactive Prompts
$InstallDir = Read-Host "Install directory [.\ctv-archive]"
if ([string]::IsNullOrWhiteSpace($InstallDir)) { $InstallDir = ".\ctv-archive" }

$AppPort = Read-Host "App Port [3000]"
if ([string]::IsNullOrWhiteSpace($AppPort)) { $AppPort = "3000" }

$MediaPath = Read-Host "Host path for video media [.\media]"
if ([string]::IsNullOrWhiteSpace($MediaPath)) { $MediaPath = ".\media" }

$ThumbPath = Read-Host "Host path for thumbnails [.\thumbnails]"
if ([string]::IsNullOrWhiteSpace($ThumbPath)) { $ThumbPath = ".\thumbnails" }

$AppUrl = "http://localhost:$AppPort"

# 3. Create Folders
New-Item -ItemType Directory -Force -Path $InstallDir | Out-Null
Set-Location $InstallDir
New-Item -ItemType Directory -Force -Path $MediaPath, $ThumbPath | Out-Null

# 4. Generate .env with random passwords
if (-not (Test-Path ".env")) {
    $DbPass = -join ((48..57) + (97..102) | Get-Random -Count 32 | ForEach-Object {[char]$_})
    $AuthSecret = -join ((48..57) + (97..102) | Get-Random -Count 64 | ForEach-Object {[char]$_})

    @"
APP_PORT=$AppPort
APP_URL=$AppUrl
MEDIA_PATH=$MediaPath
THUMB_PATH=$ThumbPath
DB_PASSWORD=$DbPass
NEXTAUTH_SECRET=$AuthSecret
"@ | Set-Content -Path ".env" -Encoding UTF8
    Write-Host "Generated .env with random credentials." -ForegroundColor Green
}

# 5. Write docker-compose.yml
@'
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
    image: ghcr.io/whamil/ctvarch:latest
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
'@ | Set-Content -Path "docker-compose.yml" -Encoding UTF8

# 6. Pull and Start
Write-Host "Pulling CTV Archive image..." -ForegroundColor Yellow
docker compose pull

Write-Host "Starting containers..." -ForegroundColor Yellow
docker compose up -d

Write-Host "`nInstallation Complete! Open $AppUrl in your browser." -ForegroundColor Green

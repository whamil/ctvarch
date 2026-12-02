# CTV Archive Infrastructure

## Jellyfin Media Server

Jellyfin is used as the media server for video streaming.

### Setup

1. Start Jellyfin:
   ```bash
   docker compose up -d
   ```

2. Access Jellyfin at: http://localhost:8096

3. Complete the initial setup wizard:
   - Create admin account
   - Add library: `/media/ctvarchive` (Movies)
   - Note the API key from Dashboard → API Keys

4. Configure CTV Archive environment variables:
   ```env
   JELLYFIN_URL=http://localhost:8096
   JELLYFIN_API_KEY=<your-api-key>
   JELLYFIN_UPLOAD_LIBRARY_ID=<library-id>
   ```

### Volumes

- `./jellyfin/config` - Jellyfin configuration
- `./jellyfin/cache` - Jellyfin cache
- `../upload` - CTV Archive uploads (mounted read-only)

### Ports

- 8096 - Web UI
- 8920 - HTTPS (optional)

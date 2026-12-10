# ctvarch

## Quickstart

1. **Clone and setup** (cross-platform: Windows/macOS/Linux):

   ```bash
   git clone https://github.com/whamil/ctvarch.git
   cd ctvarch
   npm run setup
   ```

   `npm run setup` copies `.env.example` to `.env` (without overwriting an existing one), installs dependencies, generates the Prisma client, and pushes the database schema.

2. **Start local services** (Postgres + MinIO):

   ```bash
   docker compose up -d
   ```

3. **Launch** in VS Code: open the folder and press **F5** (runs `npm run dev`). The app is available at http://localhost:3000.

### Useful commands

- `npm run dev` — start the Next.js dev server
- `npm run typecheck` — TypeScript type check
- `npm run db:seed` — seed the database with sample users and events
- `npm run db:studio` — open Prisma Studio
- `docker compose up -d` / `docker compose down` — start/stop local services

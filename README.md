# Rathinam AI Assistant — Frontend (`AI-Bot-FE`)

Modern React 18 + TypeScript + Vite + Tailwind CSS v4 frontend for the Campus Server AI Assistant & Operations Hub.

## Features
- **Operations Dashboard**: Live KPIs across CCTV, Food, and Transport with Recharts visualizations and sync history.
- **AI Assistant Chat**: Collapsible session sidebar, `react-markdown` + `remark-gfm` rich replies, report export, and actionable Gemini API diagnostics.
- **Executive Audit Reports**: Monthly audit summary, CSV export, and procurement demand forecasting.
- **Records Inspector**: Searchable, filterable multi-DB record browser with JSON payload modal.
- **Sync & Backups**: Manual Refresh Point sync, HexTorq Cloud Console backup mirroring, Food Tracker live sync, SQL/ZIP uploader, and DB management.
- **RBAC User Control**: Manage team accounts, departments, roles, and granular permissions.
- **Dark / Light Theme**: Class-based Tailwind theme with `localStorage` persistence.

## Development

```bash
npm install
npm run dev
```

The Vite dev server runs on `http://localhost:5173` and proxies `/api` and `/health` to the FastAPI backend at `http://127.0.0.1:8000`.

## Production Build

```bash
npm run build
```

Outputs static assets to `dist/`.

## Legacy Assets
The original vanilla HTML/CSS/JS assets remain preserved in `css/` and `js/` for reference until the React rebuild is fully promoted.

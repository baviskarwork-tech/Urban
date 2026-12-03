# Verve & Ledger — website starter

This folder contains the Stitch screens and a small Node.js backend for the website preview. It uses only Node's built-in modules; there are no packages to install.

## Run locally

1. Install Node.js 20 or newer.
2. Open a terminal in this folder.
3. Run `npm start`.
4. Open <http://localhost:4173> to see the desktop website first.
5. Open <http://localhost:4173/screens> to browse all desktop and mobile Stitch screens.

The root route opens the desktop dashboard website. The screen gallery is available at `/screens`; mobile mockups are included there for later review.

## Backend

- `GET /api/health` reports whether the local API is running.
- `POST /api/requests` accepts `inquiry` and `booking` JSON requests from the dashboard and service detail forms.
- Accepted requests are appended to `data/requests.jsonl` in this folder. This is local development storage, not a production database.
- The UI's generated page links are mapped to the matching Stitch screen files by the server.

Example request body:

```json
{
  "type": "inquiry",
  "name": "Aarav Mehta",
  "email": "aarav@example.com",
  "service": "Graphic Design",
  "notes": "Brand identity project"
}
```

## Design source

`verve_ledger_design_system.md` describes the visual system used by the supplied Stitch screens. It is design guidance, not a backend setup script.

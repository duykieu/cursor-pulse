# Cursor Pulse

Cursor IDE extension to monitor team usage with Cursor Analytics API.

## Implemented API integration

This extension currently calls the following team-level endpoints:

- `GET /analytics/team/dau`
- `GET /analytics/team/tabs`
- `GET /analytics/team/agent-edits`
- `GET /analytics/team/models`
- `GET /analytics/team/leaderboard`

All requests use Basic Auth with `admin:*` API key:

- Header: `Authorization: Basic base64(<apiKey>:)`
- Base URL: `https://api.cursor.com`

## Setup

1. Generate an admin API key in team settings (`admin:*` scope required).
2. In Cursor settings, set:
   - `cursorPulse.apiKey`
   - optional `cursorPulse.defaultStartDate` (default: `7d`)
   - optional `cursorPulse.defaultEndDate` (default: `today`)
3. Run command: `Cursor Pulse: Open Usage Dashboard`.

## Development

```bash
npm install
npm run build
```

Then press `F5` in Cursor/VS Code to launch Extension Development Host.

## Notes

- Analytics API is available for Enterprise teams.
- Team-level rate limit: 100 requests/min.
- By-user rate limit (not yet integrated in UI): 50 requests/min.

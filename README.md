# Cursor Pulse

Open-source Cursor IDE extension to monitor team usage via the Cursor Analytics API.

Repository: [duykieu/cursor-pulse](https://github.com/duykieu/cursor-pulse)

## What it does

`Cursor Pulse` adds a dashboard inside Cursor to help teams track AI usage quickly.

Current dashboard includes:

- Total usage in selected range
  - accepted/suggested lines (Tab + Agent)
  - total model messages
  - average DAU
- Per-refresh request usage after request completion
  - endpoint-by-endpoint usage summary
  - request duration and completion timestamp
- Leaderboard and model usage tables

## API coverage

Implemented team-level endpoints:

- `GET /analytics/team/dau`
- `GET /analytics/team/tabs`
- `GET /analytics/team/agent-edits`
- `GET /analytics/team/models`
- `GET /analytics/team/leaderboard`

All requests use Basic Auth with `admin:*` API key:

- Header: `Authorization: Basic base64(<apiKey>:)`
- Base URL: `https://api.cursor.com`

Reference docs:

- [Cursor Analytics API](https://cursor.com/docs/account/teams/analytics-api)

## Requirements

- Cursor Analytics API access (Enterprise team)
- Admin-scoped API key with `admin:*`

## Quick start

1. Generate an admin API key in team settings (`admin:*` scope required).
2. Configure extension settings in Cursor:
   - `cursorPulse.apiKey`
   - optional `cursorPulse.baseUrl` (default: `https://api.cursor.com`)
   - optional `cursorPulse.defaultStartDate` (default: `7d`)
   - optional `cursorPulse.defaultEndDate` (default: `today`)
3. Run command: `Cursor Pulse: Open Usage Dashboard`

## Local development

```bash
npm install
npm run build
```

Press `F5` in Cursor/VS Code to launch an Extension Development Host.

## Configuration

Available settings:

- `cursorPulse.apiKey`: API key for Basic auth
- `cursorPulse.baseUrl`: API base URL
- `cursorPulse.defaultStartDate`: default date range start
- `cursorPulse.defaultEndDate`: default date range end

## Rate limits and notes

- Team-level rate limit: 100 requests/min.
- By-user rate limit (not yet integrated in UI): 50 requests/min.
- Date range per request is limited by Analytics API rules.

## Contributing

Contributions are welcome.

1. Fork this repo
2. Create a feature branch
3. Open a pull request with a clear description and test steps

## License

MIT

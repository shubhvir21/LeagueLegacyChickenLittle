# Chicken Little

League history site for the ESPN fantasy football league Chicken Little (league ID 1697893362).

```bash
npm install
npm run dev    # local site at http://localhost:5173
npm run sync   # rebuild public/data/league.json
```

- Seasons on record: 2023, 2024, 2025, and 2026.
- 2026 is public. Resync refreshes 2026 from ESPN, including weekly box scores and transactions.
- 2023-2025 are private. They were loaded from exported ESPN files and cannot be refreshed without an ESPN login.
- Those past exports include scores, standings, rosters, and drafts. They do not include weekly player box scores or transaction logs.

This is a 12-team redraft league. Six teams make the playoffs. There is no keeper page, no futures page, and no toilet bowl.

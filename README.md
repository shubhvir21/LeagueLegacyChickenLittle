# Chicken Little

League history site for the ESPN fantasy football league Chicken Little (league ID 1697893362).

```bash
npm install
npm run dev    # local site at http://localhost:5173
npm run sync   # rebuild public/data/league.json
```

- Seasons on record: 2023, 2024, 2025, and 2026.
- 2026 is public. Resync refreshes 2026 from ESPN, including weekly box scores and transactions.
- 2023-2025 were loaded from exported ESPN files and cannot be refreshed without an ESPN login.
- The published site is https://shubhvir21.github.io/LeagueLegacyChickenLittle/
- Those past exports include scores, standings, rosters, and drafts. They do not include weekly player box scores or transaction logs.

This is a 12-team redraft league. Six teams make the playoffs. There is no keeper page, no futures page, and no toilet bowl.

## Deploy

GitHub Actions (`.github/workflows/deploy.yml`) builds and publishes to GitHub Pages at https://shubhvir21.github.io/LeagueLegacyChickenLittle/ on every push to `main`. It also runs nightly and Tuesday mornings to refresh 2026 from ESPN, commit the new snapshot, and redeploy. Past seasons stay as saved, because 2023-2025 cannot be refreshed without an ESPN login. Trigger it manually from the repo's **Actions → Sync & Deploy → Run workflow**.

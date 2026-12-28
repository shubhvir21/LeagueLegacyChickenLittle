# Chicken Little

League history site for the ESPN fantasy football league Chicken Little (league ID 1697893362).

```bash
npm install
npm run dev    # local site at http://localhost:5173
npm run sync   # rebuild public/data/league.json
```

- Seasons on record: 2023, 2024, 2025, and 2026.
- 2026 is public. Resync refreshes 2026 from ESPN, including weekly box scores and transactions.
- 2023-2025 were loaded from exported ESPN files. Those exports include scores, standings, rosters, and drafts, but not weekly player box scores or transaction logs.
- To refresh 2023-2025, add the GitHub Actions secrets `ESPN_S2` and `ESPN_SWID` from a logged-in ESPN league session, then run **Actions → Sync & Deploy**. Do not commit those values.
- The published site is https://shubhvir21.github.io/LeagueLegacyChickenLittle/
- The Resync button in the browser still refreshes 2026 only. The ESPN login stays in GitHub secrets, not in the public site.

This is a 12-team redraft league. Six teams make the playoffs. There is no keeper page, no futures page, and no toilet bowl.

## Deploy

GitHub Actions (`.github/workflows/deploy.yml`) builds and publishes to GitHub Pages at https://shubhvir21.github.io/LeagueLegacyChickenLittle/ on every push to `main`. It also runs nightly and Tuesday mornings to refresh ESPN, commit the new snapshot, and redeploy. If `ESPN_S2` and `ESPN_SWID` are set, that refresh includes 2023-2025 box scores and transactions. Otherwise past seasons stay as saved. Trigger it manually from the repo's **Actions → Sync & Deploy → Run workflow**.

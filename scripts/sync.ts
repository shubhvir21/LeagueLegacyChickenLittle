// Builds the committed snapshot. 2026 is public. 2023-2025 need ESPN_S2 and ESPN_SWID.
// Without that login, past seasons stay as saved in league.json, or come from the local export files.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { absorbPlayers, convertSeason, fetchAll, fetchBox, fetchPlayerList, fetchPublicLeague, fetchSeason, fetchTransactions, hasEspnLogin, PUBLIC_SEASON, SEASONS, type EspnLeague, type EspnTxn } from '../src/lib/espn.ts'
import type { PlayerMap, RawData } from '../src/lib/sleeper.ts'

const FILE = 'public/data/league.json'
const UPLOADS = '/Users/shubhvir/Library/Application Support/Cursor/AgentStores/cursor_agent_stores/bc-4b13fa26-44c8-48db-9385-096e9ec1cc6a/files/uploads'
const PAST: Record<number, string> = {
  2023: `${UPLOADS}/1697893362.json`,
  2024: `${UPLOADS}/1697893362 (12.json`,
  2025: `${UPLOADS}/1697893362 (14.json`,
}

const NOTE_PUBLIC = 'Seasons 2023-2025 come from exported ESPN files and cannot be refreshed without an ESPN login. Resync updates 2026 only. Weekly player lineups and transactions are available for 2026. The 2023-2025 exports include scores, standings, rosters, and drafts, but not weekly box scores or transaction logs.'
const NOTE_LOGIN = 'Seasons 2023-2026 were refreshed from ESPN with a league login. Weekly player lineups and transactions are included for every season. The public site does not store that login.'

function writeSnapshot(raw: RawData) {
  mkdirSync('public/data', { recursive: true })
  writeFileSync(FILE, JSON.stringify(raw))
  console.log(`Wrote ${FILE} (${raw.seasons.length} seasons, ${Object.keys(raw.players).length} players)`)
}

if (hasEspnLogin()) {
  const players: PlayerMap = {}
  const seasons = []
  for (const year of SEASONS) {
    const season = await fetchSeason(year, players)
    seasons.push(season)
    console.log(`Fetched ${year}: ${season.league.total_rosters} teams, last scored week ${season.lastScored}, transactions ${season.transactions.length}`)
  }
  const current = seasons.at(-1)!
  writeSnapshot({
    syncedAt: new Date().toISOString(),
    nflState: { season: String(PUBLIC_SEASON), week: current.lastScored || 1, season_type: current.league.status === 'complete' ? 'off' : 'regular' },
    seasons,
    players,
    dataNote: NOTE_LOGIN,
  })
  process.exit(0)
}

const haveUploads = Object.values(PAST).every((path) => existsSync(path))
if (!haveUploads) {
  if (!existsSync(FILE)) {
    console.error('Past-season files are missing, and there is no saved snapshot to refresh.')
    process.exit(1)
  }
  const prev = JSON.parse(readFileSync(FILE, 'utf8')) as RawData
  const raw = await fetchAll(prev)
  const current = raw.seasons.find((season) => Number(season.league.season) === PUBLIC_SEASON)
  const sample = current?.matchups[0]?.find((row) => row.starters.length)
  if (!sample) throw new Error('2026 box scores came back without lineups')
  writeSnapshot(raw)
  process.exit(0)
}

const players: PlayerMap = {}
const seasons = []
for (const year of [2023, 2024, 2025]) {
  const league = JSON.parse(readFileSync(PAST[year], 'utf8')) as EspnLeague
  if (league.seasonId !== year) throw new Error(`${PAST[year]} is season ${league.seasonId}, expected ${year}`)
  try { absorbPlayers(players, await fetchPlayerList(year)) } catch (e) { console.log(`Player list ${year} unavailable: ${(e as Error).message}`) }
  seasons.push(convertSeason(league, {}, [], players))
  console.log(`Converted ${year}: ${league.teams?.length ?? 0} teams, last scored week ${seasons.at(-1)!.lastScored}`)
}

const league = await fetchPublicLeague(PUBLIC_SEASON)
const last = Math.max(league.status?.currentMatchupPeriod ?? 1, 1)
const boxes: Record<number, EspnLeague> = {}
const txns: EspnTxn[] = []
for (let week = 1; week <= last; week++) {
  boxes[week] = await fetchBox(PUBLIC_SEASON, week)
  const sample = boxes[week].schedule?.find((m) => m.matchupPeriodId === week)
  const roster = sample?.home?.rosterForCurrentScoringPeriod ?? sample?.home?.rosterForMatchupPeriod
  if (!roster?.entries?.length) throw new Error(`2026 week ${week} box score came back without lineups`)
  txns.push(...await fetchTransactions(PUBLIC_SEASON, week))
  console.log(`Fetched 2026 week ${week}`)
}
try { absorbPlayers(players, await fetchPlayerList(PUBLIC_SEASON)) } catch (e) { console.log(`Player list 2026 unavailable: ${(e as Error).message}`) }
const current = convertSeason(league, boxes, txns, players)
seasons.push(current)

writeSnapshot({
  syncedAt: new Date().toISOString(),
  nflState: { season: String(PUBLIC_SEASON), week: current.lastScored || 1, season_type: current.league.status === 'complete' ? 'off' : 'regular' },
  seasons,
  players,
  dataNote: NOTE_PUBLIC,
})

// ESPN league reads, converted into the site's internal season model.
// Shared by the browser Resync button and scripts/sync.ts.
import { lineupSlots, optimalLineup } from './lineup'
import type {
  BracketMatch, DraftPick, PlayerMap, RawData, RawSeason, SleeperMatchup, SleeperRoster, SleeperUser, Transaction,
} from './sleeper'

export const LEAGUE_ID = 1697893362
export const SEASONS = [2023, 2024, 2025, 2026]
export const PUBLIC_SEASON = 2026

const API = 'https://lm-api-reads.fantasy.espn.com/apis/v3/games/ffl'
const VIEWS = 'view=mTeam&view=mRoster&view=mMatchup&view=mMatchupScore&view=mSettings&view=mDraftDetail&view=mStatus'

const POS: Record<number, string> = { 1: 'QB', 2: 'RB', 3: 'WR', 4: 'TE', 5: 'K', 16: 'DEF' }
const NFL: Record<number, string> = {
  0: 'FA', 1: 'ATL', 2: 'BUF', 3: 'CHI', 4: 'CIN', 5: 'CLE', 6: 'DAL', 7: 'DEN', 8: 'DET', 9: 'GB',
  10: 'TEN', 11: 'IND', 12: 'KC', 13: 'LV', 14: 'LAR', 15: 'MIA', 16: 'MIN', 17: 'NE', 18: 'NO', 19: 'NYG',
  20: 'NYJ', 21: 'PHI', 22: 'ARI', 23: 'PIT', 24: 'LAC', 25: 'SF', 26: 'SEA', 27: 'TB', 28: 'WSH', 29: 'CAR',
  30: 'JAX', 33: 'BAL', 34: 'HOU',
}
const SLOT: Record<number, string> = { 0: 'QB', 2: 'RB', 4: 'WR', 6: 'TE', 16: 'DEF', 17: 'K', 23: 'FLEX', 20: 'BN', 21: 'IR' }
const BENCH = new Set([20, 21, 24])

export interface EspnLeague {
  id: number
  seasonId: number
  scoringPeriodId: number
  members?: EspnMember[]
  teams?: EspnTeam[]
  schedule?: EspnMatchup[]
  draftDetail?: { picks?: EspnPick[]; drafted?: boolean }
  settings?: {
    name?: string
    size?: number
    isPublic?: boolean
    scheduleSettings?: { matchupPeriodCount?: number; playoffTeamCount?: number }
    rosterSettings?: { lineupSlotCounts?: Record<string, number> }
    scoringSettings?: { scoringType?: string; playerRankType?: string }
    draftSettings?: { type?: string }
    acquisitionSettings?: { isUsingAcquisitionBudget?: boolean; acquisitionBudget?: number }
  }
  status?: {
    currentMatchupPeriod?: number
    latestScoringPeriod?: number
    finalScoringPeriod?: number
    isActive?: boolean
  }
  transactions?: EspnTxn[]
}

interface EspnMember { id: string; displayName?: string; firstName?: string; lastName?: string }
interface EspnTeam {
  id: number
  name?: string
  abbrev?: string
  logo?: string
  owners?: string[]
  primaryOwner?: string
  playoffSeed?: number
  rankCalculatedFinal?: number
  roster?: { entries?: EspnRosterEntry[] }
}
interface EspnRosterEntry {
  playerId: number
  lineupSlotId: number
  playerPoolEntry?: { player?: EspnPlayer; appliedStatTotal?: number }
}
interface EspnPlayer {
  id: number
  fullName?: string
  firstName?: string
  lastName?: string
  defaultPositionId?: number
  proTeamId?: number
  stats?: { scoringPeriodId?: number; statSourceId?: number; appliedTotal?: number }[]
}
interface EspnSide {
  teamId?: number
  totalPoints?: number
  pointsByScoringPeriod?: Record<string, number>
  rosterForCurrentScoringPeriod?: { entries?: EspnRosterEntry[] }
  rosterForMatchupPeriod?: { entries?: EspnRosterEntry[] }
}
interface EspnMatchup {
  matchupPeriodId: number
  playoffTierType?: string
  winner?: string
  home?: EspnSide
  away?: EspnSide
}
interface EspnPick {
  roundId: number
  overallPickNumber: number
  teamId: number
  playerId: number
  keeper?: boolean
}
export interface EspnTxn {
  type: string
  status: string
  scoringPeriodId: number
  proposedDate?: number
  processDate?: number
  teamId?: number
  bidAmount?: number
  items?: { type: string; playerId: number; fromTeamId?: number; toTeamId?: number }[]
}

export interface PlayerRow {
  id: number
  fullName?: string
  firstName?: string
  lastName?: string
  defaultPositionId?: number
  proTeamId?: number
}

/** Sync-only ESPN login. The browser bundle never receives these values. */
function loginHeaders(): Record<string, string> {
  const env = typeof process !== 'undefined' ? process.env : undefined
  const s2 = env?.ESPN_S2?.trim()
  const swid = env?.ESPN_SWID?.trim()
  if (!s2 || !swid) return {}
  return { Cookie: `espn_s2=${s2}; SWID=${swid}` }
}

export function hasEspnLogin() {
  return Boolean(loginHeaders().Cookie)
}

async function getJson<T>(url: string, headers?: Record<string, string>): Promise<T> {
  const merged = { ...loginHeaders(), ...headers }
  const res = await fetch(url, Object.keys(merged).length ? { headers: merged } : undefined)
  if (!res.ok) throw new Error(`ESPN ${res.status} for ${url}`)
  return res.json() as Promise<T>
}

export function leagueUrl(season: number) {
  return `${API}/seasons/${season}/segments/0/leagues/${LEAGUE_ID}?${VIEWS}`
}

export async function fetchPublicLeague(season: number) {
  return getJson<EspnLeague>(leagueUrl(season))
}

export async function fetchBox(season: number, week: number) {
  return getJson<EspnLeague>(`${API}/seasons/${season}/segments/0/leagues/${LEAGUE_ID}?scoringPeriodId=${week}&view=mBoxscore&view=mMatchupScore`)
}

export async function fetchTransactions(season: number, week: number) {
  const data = await getJson<EspnLeague>(`${API}/seasons/${season}/segments/0/leagues/${LEAGUE_ID}?scoringPeriodId=${week}&view=mTransactions2`)
  return data.transactions ?? []
}

export async function fetchPlayerList(season: number): Promise<PlayerRow[]> {
  return getJson<PlayerRow[]>(`${API}/seasons/${season}/players?scoringPeriodId=0&view=players_wl`, {
    'X-Fantasy-Filter': '{"filterActive":{"value":true}}',
  })
}

function personName(m: EspnMember | undefined, fallback: string) {
  const full = `${m?.firstName ?? ''} ${m?.lastName ?? ''}`.trim()
  return full || m?.displayName || fallback
}

/** ESPN does not publish Sleeper-style potential points, so rebuild them from weekly box scores. */
function fillPotentialPoints(
  rosters: SleeperRoster[],
  matchups: SleeperMatchup[][],
  players: PlayerMap,
  positions: string[],
  playoffStart: number,
  lastScored: number,
) {
  const slots = lineupSlots(positions)
  const max: Record<number, number> = {}
  for (let week = 1; week < playoffStart && week <= lastScored; week++) {
    for (const m of matchups[week - 1] ?? []) {
      const pts = Object.entries(m.players_points ?? {}).map(([pid, pts]) => ({ pos: players[pid]?.[1] ?? '?', pts }))
      if (!pts.length) continue
      max[m.roster_id] = (max[m.roster_id] ?? 0) + optimalLineup(slots, pts)
    }
  }
  for (const r of rosters) {
    const total = max[r.roster_id]
    if (total == null) continue
    r.settings.ppts = Math.floor(total)
    r.settings.ppts_decimal = Math.round((total - Math.floor(total)) * 100)
  }
}

function rosterPositions(league: EspnLeague) {
  const counts = league.settings?.rosterSettings?.lineupSlotCounts ?? {}
  const out: string[] = []
  for (const [slot, name] of Object.entries(SLOT)) {
    const n = Number(counts[slot] ?? 0)
    for (let i = 0; i < n; i++) out.push(name)
  }
  return out.length ? out : ['QB', 'RB', 'RB', 'WR', 'WR', 'TE', 'FLEX', 'DEF', 'K', 'BN', 'BN', 'BN', 'BN', 'BN', 'BN', 'BN', 'IR']
}

function sidePoints(side: EspnSide | undefined, week: number) {
  if (!side) return 0
  const by = side.pointsByScoringPeriod?.[String(week)]
  if (by != null) return by
  return side.totalPoints ?? 0
}

function entriesOf(side: EspnSide | undefined) {
  return side?.rosterForCurrentScoringPeriod?.entries ?? side?.rosterForMatchupPeriod?.entries ?? []
}

function rememberPlayer(players: PlayerMap, player: EspnPlayer | undefined, id: number) {
  if (players[String(id)]) return
  const name = player?.fullName || `${player?.firstName ?? ''} ${player?.lastName ?? ''}`.trim() || String(id)
  players[String(id)] = [name, POS[player?.defaultPositionId ?? -1] ?? '?', NFL[player?.proTeamId ?? 0] ?? 'FA']
}

function boxFromSide(side: EspnSide | undefined, week: number, players: PlayerMap) {
  const starters: string[] = []
  const starters_points: number[] = []
  const ids: string[] = []
  const points: Record<string, number> = {}
  for (const e of entriesOf(side)) {
    const id = String(e.playerId)
    const pl = e.playerPoolEntry?.player
    rememberPlayer(players, pl, e.playerId)
    const actual = pl?.stats?.find((s) => s.scoringPeriodId === week && s.statSourceId === 0)?.appliedTotal
    const pts = actual ?? e.playerPoolEntry?.appliedStatTotal ?? 0
    ids.push(id)
    points[id] = pts
    if (!BENCH.has(e.lineupSlotId)) {
      starters.push(id)
      starters_points.push(pts)
    }
  }
  return { starters, starters_points, players: ids, players_points: points }
}

function lastScoredWeek(schedule: EspnMatchup[], current: number) {
  const weeks = [...new Set(schedule.map((m) => m.matchupPeriodId))].sort((a, b) => a - b)
  let last = 0
  for (const week of weeks) {
    const games = schedule.filter((m) => m.matchupPeriodId === week && m.home?.teamId != null && m.away?.teamId != null)
    if (!games.length) continue
    const done = games.every((m) => m.winner && m.winner !== 'UNDECIDED' && (sidePoints(m.home, week) > 0 || sidePoints(m.away, week) > 0))
    if (!done) break
    last = week
  }
  // A finished season can sit on the final matchup period after every game is decided.
  if (!last && current) last = Math.max(0, current - 1)
  return last
}

function buildBracket(schedule: EspnMatchup[], tier: string, lastScored: number, playoffStart: number): BracketMatch[] {
  const games = schedule
    .filter((m) => m.playoffTierType === tier && m.home?.teamId != null && m.away?.teamId != null)
    .sort((a, b) => a.matchupPeriodId - b.matchupPeriodId)
  return games.map((m, i) => {
    const week = m.matchupPeriodId
    const scored = week <= lastScored && m.winner && m.winner !== 'UNDECIDED'
    const home = m.home!.teamId!
    const away = m.away!.teamId!
    const w = !scored ? null : m.winner === 'HOME' ? home : m.winner === 'AWAY' ? away : sidePoints(m.home, week) >= sidePoints(m.away, week) ? home : away
    const l = w == null ? null : w === home ? away : home
    return { m: i + 1, r: week - playoffStart + 1, t1: home, t2: away, w, l }
  })
}

function convertTransactions(rows: EspnTxn[]): Transaction[] {
  const out: Transaction[] = []
  for (const t of rows) {
    if (t.status !== 'EXECUTED') continue
    const kind = t.type === 'TRADE_ACCEPT' || t.type === 'TRADE_UPHOLD' || t.type === 'TRADE'
      ? 'trade'
      : t.type === 'WAIVER' ? 'waiver'
        : t.type === 'FREEAGENT' ? 'free_agent'
          : null
    if (!kind) continue
    const adds: Record<string, number> = {}
    const drops: Record<string, number> = {}
    const rosterIds = new Set<number>()
    for (const item of t.items ?? []) {
      if (item.type === 'ADD' && item.toTeamId) {
        adds[String(item.playerId)] = item.toTeamId
        rosterIds.add(item.toTeamId)
      } else if (item.type === 'DROP' && item.fromTeamId) {
        drops[String(item.playerId)] = item.fromTeamId
        rosterIds.add(item.fromTeamId)
      } else if (item.type === 'TRADE') {
        if (item.toTeamId) { adds[String(item.playerId)] = item.toTeamId; rosterIds.add(item.toTeamId) }
        if (item.fromTeamId) { drops[String(item.playerId)] = item.fromTeamId; rosterIds.add(item.fromTeamId) }
      }
    }
    if (!rosterIds.size && t.teamId) rosterIds.add(t.teamId)
    out.push({
      type: kind,
      status: 'complete',
      leg: t.scoringPeriodId,
      created: t.processDate ?? t.proposedDate ?? 0,
      roster_ids: [...rosterIds],
      adds: Object.keys(adds).length ? adds : null,
      drops: Object.keys(drops).length ? drops : null,
      draft_picks: [],
      waiver_bid: t.bidAmount,
    })
  }
  return out
}

export function convertSeason(league: EspnLeague, boxes: Record<number, EspnLeague>, txns: EspnTxn[], players: PlayerMap): RawSeason {
  const year = league.seasonId
  const teams = league.teams ?? []
  const members = new Map((league.members ?? []).map((m) => [m.id, m]))
  const schedule = [...(league.schedule ?? [])]
  // Each box-score response only fills lineups for its own scoring period. Other weeks in that
  // payload can repeat the matchup without a roster, so never let those overwrite a filled week.
  for (const [weekKey, box] of Object.entries(boxes)) {
    const week = Number(weekKey)
    for (const m of box.schedule ?? []) {
      if (m.matchupPeriodId !== week) continue
      const i = schedule.findIndex((x) => x.matchupPeriodId === m.matchupPeriodId && x.home?.teamId === m.home?.teamId && (x.away?.teamId ?? null) === (m.away?.teamId ?? null))
      if (i >= 0) schedule[i] = m
      else schedule.push(m)
    }
  }
  const playoffStart = (league.settings?.scheduleSettings?.matchupPeriodCount ?? 14) + 1
  const playoffTeams = league.settings?.scheduleSettings?.playoffTeamCount ?? 6
  const current = league.status?.currentMatchupPeriod ?? 1
  const lastScored = lastScoredWeek(schedule, current)
  const complete = teams.every((t) => (t.rankCalculatedFinal ?? 0) > 0) && lastScored >= playoffStart

  const users: SleeperUser[] = []
  const rosters: SleeperRoster[] = []
  for (const t of teams) {
    const owner = t.primaryOwner || t.owners?.[0] || `team-${year}-${t.id}`
    const member = members.get(owner)
    users.push({
      user_id: owner,
      display_name: personName(member, t.name || `Team ${t.id}`),
      avatar: t.logo ?? null,
      metadata: { team_name: t.name || t.abbrev || `Team ${t.id}` },
    })
    const entries = t.roster?.entries ?? []
    for (const e of entries) rememberPlayer(players, e.playerPoolEntry?.player, e.playerId)
    rosters.push({
      roster_id: t.id,
      owner_id: owner,
      players: entries.map((e) => String(e.playerId)),
      reserve: entries.filter((e) => e.lineupSlotId === 21).map((e) => String(e.playerId)),
      settings: {
        wins: 0, losses: 0, ties: 0,
        playoff_seed: t.playoffSeed ?? 0,
        final_rank: t.rankCalculatedFinal ?? 0,
      },
    })
  }

  const maxWeek = Math.max(lastScored, current, ...schedule.map((m) => m.matchupPeriodId), 0)
  const matchups: SleeperMatchup[][] = []
  for (let week = 1; week <= maxWeek; week++) {
    const row: SleeperMatchup[] = []
    let matchupId = 1
    for (const m of schedule.filter((x) => x.matchupPeriodId === week)) {
      const home = m.home
      const away = m.away
      if (home?.teamId == null) continue
      const homeBox = boxes[week] ? boxFromSide(home, week, players) : { starters: [], starters_points: [], players: [], players_points: {} }
      row.push({
        roster_id: home.teamId,
        matchup_id: away?.teamId != null ? matchupId : null,
        points: sidePoints(home, week),
        starters: homeBox.starters,
        starters_points: homeBox.starters_points,
        players: homeBox.players,
        players_points: homeBox.players_points,
      })
      if (away?.teamId != null) {
        const awayBox = boxes[week] ? boxFromSide(away, week, players) : { starters: [], starters_points: [], players: [], players_points: {} }
        row.push({
          roster_id: away.teamId,
          matchup_id: matchupId,
          points: sidePoints(away, week),
          starters: awayBox.starters,
          starters_points: awayBox.starters_points,
          players: awayBox.players,
          players_points: awayBox.players_points,
        })
        matchupId++
      }
    }
    matchups.push(row)
  }

  const picks: DraftPick[] = (league.draftDetail?.picks ?? []).map((p) => ({
    round: p.roundId,
    pick_no: p.overallPickNumber,
    roster_id: p.teamId,
    player_id: String(p.playerId),
    is_keeper: false,
  }))
  const rounds = picks.reduce((n, p) => Math.max(n, p.round), 0)
  fillPotentialPoints(rosters, matchups, players, rosterPositions(league), playoffStart, lastScored)

  return {
    league: {
      league_id: String(LEAGUE_ID),
      previous_league_id: null,
      season: String(year),
      status: complete ? 'complete' : 'in_season',
      name: league.settings?.name || 'Chicken Little',
      total_rosters: league.settings?.size ?? teams.length,
      roster_positions: rosterPositions(league),
      settings: {
        playoff_week_start: playoffStart,
        playoff_teams: playoffTeams,
        league_average_match: 0,
        last_scored_leg: lastScored,
      },
    },
    users,
    rosters,
    matchups,
    winnersBracket: [
      ...buildBracket(schedule, 'WINNERS_BRACKET', lastScored, playoffStart),
      ...buildBracket(schedule, 'WINNERS_CONSOLATION_LADDER', lastScored, playoffStart).map((m, i, all) => ({ ...m, m: 100 + i, p: all.length === 1 ? 3 : m.p })),
    ],
    losersBracket: buildBracket(schedule, 'LOSERS_CONSOLATION_LADDER', lastScored, playoffStart),
    lastScored,
    draft: picks.length ? { type: (league.settings?.draftSettings?.type || 'snake').toLowerCase(), rounds, picks } : null,
    transactions: convertTransactions(txns),
  }
}

export function absorbPlayers(players: PlayerMap, rows: PlayerRow[]) {
  for (const p of rows) {
    const id = String(p.id)
    if (players[id]?.[0] && players[id][0] !== id) continue
    const name = p.fullName || `${p.firstName ?? ''} ${p.lastName ?? ''}`.trim() || id
    players[id] = [name, POS[p.defaultPositionId ?? -1] ?? '?', NFL[p.proTeamId ?? 0] ?? 'FA']
  }
}

async function fillMissingNames(season: number, players: PlayerMap, ids: string[]) {
  const missing = ids.filter((id) => !players[id] || players[id][0] === id)
  for (let i = 0; i < missing.length; i += 40) {
    const chunk = missing.slice(i, i + 40).map(Number)
    const filter = JSON.stringify({ players: { filterIds: { value: chunk }, limit: chunk.length, sortPercOwned: { sortPriority: 1, sortAsc: false } } })
    try {
      const data = await getJson<{ players?: { player?: EspnPlayer; id?: number }[] }>(
        `${API}/seasons/${season}/segments/0/leaguedefaults/3?scoringPeriodId=0&view=kona_player_info`,
        { 'X-Fantasy-Filter': filter },
      )
      for (const row of data.players ?? []) rememberPlayer(players, row.player, row.player?.id ?? row.id ?? 0)
    } catch {
      // Names stay as ids if ESPN rejects the lookup.
    }
  }
}

/** Pull one season, with weekly box scores and transactions. Past seasons need an ESPN login. */
export async function fetchSeason(season: number, players: PlayerMap): Promise<RawSeason> {
  const league = await fetchPublicLeague(season)
  const last = Math.max(league.status?.finalScoringPeriod ?? 0, league.status?.latestScoringPeriod ?? 0, league.status?.currentMatchupPeriod ?? 1, 1)
  const boxes: Record<number, EspnLeague> = {}
  const txns: EspnTxn[] = []
  for (let week = 1; week <= last; week++) {
    boxes[week] = await fetchBox(season, week)
    const sample = boxes[week].schedule?.find((m) => m.matchupPeriodId === week)
    const roster = sample?.home?.rosterForCurrentScoringPeriod ?? sample?.home?.rosterForMatchupPeriod
    const scored = (sample?.home?.totalPoints ?? 0) > 0 || (sample?.away?.totalPoints ?? 0) > 0
    if (scored && !roster?.entries?.length) throw new Error(`${season} week ${week} box score came back without lineups`)
    txns.push(...await fetchTransactions(season, week))
  }
  try { absorbPlayers(players, await fetchPlayerList(season)) } catch { /* names can come from box scores */ }
  const converted = convertSeason(league, boxes, txns, players)
  const ids = new Set<string>()
  for (const p of converted.draft?.picks ?? []) ids.add(p.player_id)
  for (const t of converted.transactions) for (const id of [...Object.keys(t.adds ?? {}), ...Object.keys(t.drops ?? {})]) ids.add(id)
  await fillMissingNames(season, players, [...ids])
  return converted
}

/** Pull the public 2026 season, with weekly box scores and transactions. */
export async function fetchPublicSeason(players: PlayerMap): Promise<RawSeason> {
  return fetchSeason(PUBLIC_SEASON, players)
}

/**
 * Browser resync: refresh 2026 from ESPN and keep 2023-2025 from the previous snapshot.
 * Past seasons are private and cannot be re-read without an ESPN login.
 */
export async function fetchAll(prev?: RawData): Promise<RawData> {
  const players: PlayerMap = { ...(prev?.players ?? {}) }
  const current = await fetchPublicSeason(players)
  const kept = (prev?.seasons ?? []).filter((s) => Number(s.league.season) < PUBLIC_SEASON)
  if (kept.length < 3) throw new Error('Past seasons 2023-2025 are not in the saved snapshot, and ESPN will not return them without a login.')
  const seasons = [...kept, current].sort((a, b) => Number(a.league.season) - Number(b.league.season))
  const week = current.lastScored || 1
  return {
    syncedAt: new Date().toISOString(),
    nflState: { season: String(PUBLIC_SEASON), week, season_type: current.league.status === 'complete' ? 'off' : 'regular' },
    seasons,
    players,
    model: prev?.model,
    frozen: prev?.frozen,
    dataNote: 'Seasons 2023-2025 come from exported ESPN files and cannot be refreshed without an ESPN login. Resync updates 2026 only. Weekly player lineups and transactions are available for 2026. The 2023-2025 exports include scores, standings, rosters, and drafts, but not weekly box scores or transaction logs.',
  }
}

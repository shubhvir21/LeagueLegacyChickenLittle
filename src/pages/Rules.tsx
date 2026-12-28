import type { ReactNode } from 'react'

interface Rule { id: string; title: string; body: ReactNode }
interface Section { id: string; title: string; rules: Rule[] }

const List = ({ items }: { items: ReactNode[] }) => <ul className="rule-list">{items.map((x, i) => <li key={i}>{x}</li>)}</ul>
const KV = ({ rows }: { rows: [string, ReactNode][] }) => (
  <dl className="rule-kv">{rows.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
)

const RULES: Section[] = [
  {
    id: 's1', title: 'League',
    rules: [
      { id: '1.1', title: 'Settings', body: <KV rows={[['League', 'Chicken Little'], ['League ID', '1697893362'], ['Platform', 'ESPN'], ['Format', 'Redraft, head-to-head points'], ['Teams', '12'], ['Playoffs', '6 teams, weeks 15–17'], ['Seasons', '2023, 2024, 2025, 2026']]} /> },
      { id: '1.2', title: 'Scoring', body: <List items={['PPR: 1 point per reception', 'Passing yards: 0.04 per yard, passing touchdown: 4, interception: −2', 'Rushing and receiving yards: 0.1 per yard, touchdowns: 6', 'Fumble lost: −2', 'Kickers and team defenses use the league’s ESPN scoring, including distance bonuses for field goals']} /> },
      { id: '1.3', title: 'Roster', body: <KV rows={[['Starters', 'QB, RB, RB, WR, WR, TE, FLEX, D/ST, K'], ['Bench', '7'], ['IR', '1']]} /> },
    ],
  },
  {
    id: 's2', title: 'Season',
    rules: [
      { id: '2.1', title: 'Regular season', body: <List items={['14 regular-season weeks', 'No weekly median game', 'Playoff seeding uses record, then total points']} /> },
      { id: '2.2', title: 'Playoffs', body: <List items={['Six teams make the playoffs', 'The top two seeds receive a first-round bye', 'There is no toilet bowl', 'Teams that miss the playoffs are not separated by a consolation bracket for Elo']} /> },
      { id: '2.3', title: 'Elo finish', body: <List items={['Regular-season games still move Elo', 'Playoff teams are paid by how far they finish', 'Teams that miss the playoffs all receive the average finish bonus of places 7 through 12']} /> },
    ],
  },
  {
    id: 's3', title: 'Draft and moves',
    rules: [
      { id: '3.1', title: 'Draft', body: <List items={['Snake draft', '16 rounds', 'Every roster is redrafted each season']} /> },
      { id: '3.2', title: 'Waivers', body: <List items={['2026 uses a $100 acquisition budget', 'Earlier seasons used traditional waivers']} /> },
    ],
  },
]

export default function Rules() {
  return (
    <div className="page">
      <div>
        <div className="eyebrow">League rules</div>
        <h1>Chicken Little</h1>
      </div>
      <div className="rules-layout">
        <nav className="rules-toc" aria-label="Rules contents">
          {RULES.map((s, i) => (
            <div key={s.id}>
              <a href={`#${s.id}`} onClick={(e) => { e.preventDefault(); document.getElementById(s.id)?.scrollIntoView({ behavior: 'smooth', block: 'start' }) }}>
                <span className="toc-num">{i + 1}</span>{s.title}
              </a>
            </div>
          ))}
        </nav>
        <div className="rules-body">
          {RULES.map((s, i) => (
            <section key={s.id} id={s.id} className="card rule-section">
              <h2 className="rule-section-title"><span className="toc-num">{i + 1}</span>{s.title}</h2>
              {s.rules.map((r) => (
                <article key={r.id} className="rule">
                  <h3 className="rule-title"><span className="rule-id">{r.id}</span>{r.title}</h3>
                  {r.body}
                </article>
              ))}
            </section>
          ))}
        </div>
      </div>
    </div>
  )
}

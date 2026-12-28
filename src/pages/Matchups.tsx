import { HistoricalMatchupsSection } from './HistoricalMatchups'

export default function Matchups() {
  return (
    <div className="page">
      <h1>Matchups</h1>
      <p className="muted">Scores and results from the league schedule. Live win projections from sportsbook props are not available for this ESPN league.</p>
      <HistoricalMatchupsSection />
    </div>
  )
}

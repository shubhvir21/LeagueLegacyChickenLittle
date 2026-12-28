import type { PartialWeek } from './odds'

/** Live player-prop projections are not available for this ESPN league. */
export function usePartialWeek(_enabled: boolean): PartialWeek | null {
  return null
}

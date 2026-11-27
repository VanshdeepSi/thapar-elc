import { createContext } from 'react'
import type { ActiveCycle, Cycle } from '../../../utils/api'

/** Real page coordinates supplied by the layout's canonical SECTIONS order. */
export const PortalPageContext = createContext<{
  sheet: string
  section: string
  cycle: (Cycle & Pick<ActiveCycle, 'proposalsOpen'>) | null | undefined
  refreshWorkspace: () => void
} | null>(null)

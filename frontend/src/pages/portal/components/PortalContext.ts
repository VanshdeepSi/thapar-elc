import { createContext } from 'react'
import type { ActiveCycle } from '../../../utils/api'

/** Real page coordinates supplied by the layout's canonical SECTIONS order. */
export const PortalPageContext = createContext<{
  sheet: string
  section: string
  cycle: Pick<ActiveCycle, 'id' | 'name' | 'proposalsOpen'> | null | undefined
  refreshWorkspace: () => void
} | null>(null)

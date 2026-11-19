import { createContext } from 'react'

/** Real page coordinates supplied by the layout's canonical SECTIONS order. */
export const PortalPageContext = createContext<{ sheet: string; section: string } | null>(null)

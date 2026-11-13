import type { ReactNode } from 'react'

export default function SourceNote({ children }: { children?: ReactNode }) {
  return (
    <p className="centre-source">
      {children ??
        'Source: ELC centre brief supplied for this website. Figures and project milestones describe the documented programme.'}
    </p>
  )
}

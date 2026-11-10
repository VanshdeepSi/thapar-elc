import { useLocation } from 'react-router-dom'
import RotatingLogo from './RotatingLogo'

export default function HeaderBrand() {
  const { pathname } = useLocation()
  return (
    <RotatingLogo
      compact
      onHomeClick={(event) => {
        if (
          pathname === '/' &&
          event.button === 0 &&
          !event.metaKey &&
          !event.ctrlKey &&
          !event.shiftKey &&
          !event.altKey
        ) {
          window.scrollTo({ top: 0, behavior: 'instant' })
        }
      }}
    />
  )
}

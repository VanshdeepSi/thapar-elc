import type { ComponentProps } from 'react'
import { Link, useLocation } from 'react-router-dom'

/** Carry the current list and its filters through the detail and editing views. */
export default function OpeningListLink(props: ComponentProps<typeof Link>) {
  const { pathname, search } = useLocation()
  return <Link {...props} state={{ list: pathname + search }} />
}

export function openingListPath(list: unknown, fallback = '/portal/openings') {
  return typeof list === 'string' && /^\/portal\/openings(?:\/review)?(?:\?|$)/.test(list)
    ? list
    : fallback
}

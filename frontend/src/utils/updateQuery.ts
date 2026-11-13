import type { useSearchParams } from 'react-router-dom'

export default function updateQuery(
  name: string,
  value: string,
  setParameters: ReturnType<typeof useSearchParams>[1],
) {
  const next = new URLSearchParams(window.location.search)
  if (value) next.set(name, value)
  else next.delete(name)
  setParameters(next, { replace: true })
}

import { useCallback, useEffect, useState } from 'react'
import { api, ApiError } from '../utils/api'

interface ApiState<T> {
  data: T | null
  error: ApiError | null
  loading: boolean
  /** Fetches again, keeping the current data on screen until the new data arrives. */
  reload: () => void
}

/** Loads `path` from the portal API. Pass `null` to skip the request. */
export default function useApi<T>(path: string | null): ApiState<T> {
  const [state, setState] = useState<{
    data: T | null
    error: ApiError | null
    path: string | null
  }>({ data: null, error: null, path: null })
  const [version, setVersion] = useState(0)

  useEffect(() => {
    if (!path) {
      setState({ data: null, error: null, path: null })
      return
    }
    const controller = new AbortController()
    api<T>(path, { signal: controller.signal })
      .then((data) => {
        if (!controller.signal.aborted) setState({ data, error: null, path })
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return
        setState({
          data: null,
          error: error instanceof ApiError ? error : new ApiError(0, 'Something went wrong.'),
          path,
        })
      })
    return () => controller.abort()
  }, [path, version])

  const reload = useCallback(() => setVersion((current) => current + 1), [])
  // Results for a previous path must never be shown under a new one.
  const current = state.path === path
  return {
    data: current ? state.data : null,
    error: current ? state.error : null,
    loading: Boolean(path) && !current,
    reload,
  }
}

import { useMemo } from 'react'
import { useRouteContext } from '@tanstack/react-router'
import { createApiClient } from './index'
import type { ApiConfig } from './client'

export function useApi() {
  const context = useRouteContext({ from: '/_authenticated' })
  // Default to the live API so the admin is always wired to the same
  // ytci-go backend as the public site, even if the env var is unset.
  const baseUrl = import.meta.env.VITE_API_BASE_URL ?? 'https://ytci-go.onrender.com'
  const config: ApiConfig = { baseUrl, token: context.token ?? undefined }
  return useMemo(() => createApiClient(config), [config.token, config.baseUrl])
}

/**
 * Repository admin layout (ticket #80).
 *
 * The shared sidebar has one Repository entry. This layout owns only the
 * read-permission guard; the header, stat cards, tab navigation, and data
 * live on the child routes so every screen is deep-linkable.
 */
import { createFileRoute, Outlet, redirect } from '@tanstack/react-router'
import { requirePermission } from '#/lib/authz'

export const Route = createFileRoute('/_authenticated/repository')({
  beforeLoad: ({ context }) => {
    try {
      requirePermission({ user: { role: context.user?.role ?? '' } }, 'repository', ['read'])
    } catch {
      throw redirect({ to: '/no-access' })
    }
  },
  component: RepositoryLayout,
})

function RepositoryLayout() {
  return <Outlet />
}
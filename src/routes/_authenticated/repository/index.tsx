import { createFileRoute, redirect } from '@tanstack/react-router'

export const Route = createFileRoute('/_authenticated/repository/')({
  beforeLoad: () => {
    throw redirect({ to: '/repository/entries' })
  },
})
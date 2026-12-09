/**
 * County profile editor (ticket #67). Child route of /repository/counties,
 * opened as the same side-panel overlay over the mounted list.
 *
 * The admin GET endpoint 404s until a profile exists, so this route resolves
 * the county name from the counties list and falls back to create mode.
 * Saving in create mode POSTs the profile (Go forces status 'draft' and only
 * persists summary/body/highlights there), then PATCHes the remaining fields
 * so one Save click applies the whole form.
 */
import { useEffect, useState } from 'react'
import { createFileRoute, useNavigate, useRouteContext } from '@tanstack/react-router'
import { toast } from 'sonner'
import { useApi } from '#/lib/api/use-api'
import { ApiErrorResponse } from '#/lib/api/types'
import { ConfirmDialog } from '#/components/shared/ConfirmDialog'
import {
  CountyEditorPanel,
  countyProfileSlug,
  countyProfileToForm,
  emptyCountyProfileForm,
  parseHighlights,
  validateCountyProfileForm,
  type CountyProfileForm,
} from '#/components/repository/CountyEditorPanel'
import { PanelOverlay } from '#/components/repository/PanelOverlay'
import { notifyCountiesListRefresh } from '#/components/repository/use-counties-list'
import type { RepositoryCountyInput, RepositoryCountyProfile } from '#/lib/api/repository'

export const Route = createFileRoute('/_authenticated/repository/counties/$gid')({
  component: EditCountyProfilePage,
})

type LoadState = 'loading' | 'edit' | 'create' | 'missing'

function EditCountyProfilePage() {
  const { gid } = Route.useParams()
  const navigate = useNavigate()
  const api = useApi()
  const context = useRouteContext({ from: '/_authenticated' })

  const countyGid = Number(gid)
  const [loadState, setLoadState] = useState<LoadState>('loading')
  const [profile, setProfile] = useState<RepositoryCountyProfile | null>(null)
  const [countyName, setCountyName] = useState('')
  const [form, setForm] = useState<CountyProfileForm>(emptyCountyProfileForm())
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [saving, setSaving] = useState(false)
  const [acting, setActing] = useState(false)
  const [showDelete, setShowDelete] = useState(false)

  // Go blocks moderators from creating or deleting county profiles; mirror
  // that guard client-side so the controls are not offered at all.
  const role = context.user?.role
  const canCreate = role === 'super_admin' || role === 'administrator'
  const canDelete = canCreate

  const close = () => navigate({ to: '/repository/counties' })

  useEffect(() => {
    if (!Number.isInteger(countyGid) || countyGid <= 0) {
      setLoadState('missing')
      return
    }
    let cancelled = false
    const load = async () => {
      try {
        const fresh = await api.repository.counties.get(countyGid)
        if (cancelled) return
        setProfile(fresh)
        setCountyName(fresh.name)
        setForm(countyProfileToForm(fresh))
        setLoadState('edit')
      } catch (error) {
        if (cancelled) return
        if (error instanceof ApiErrorResponse && error.status === 404) {
          // No profile yet: resolve the county name from the list so create
          // mode can send the slug Go matches the county on.
          try {
            const counties = await api.repository.counties.list()
            if (cancelled) return
            const match = counties.find((county) => county.gid === countyGid)
            if (!match) {
              setLoadState('missing')
              return
            }
            setCountyName(match.name)
            setForm(emptyCountyProfileForm())
            setLoadState('create')
          } catch {
            if (!cancelled) setLoadState('missing')
          }
          return
        }
        if (!cancelled) setLoadState('missing')
      }
    }
    void load()
    return () => {
      cancelled = true
    }
  }, [api, countyGid])

  const buildInput = (): RepositoryCountyInput => ({
    summary: form.summary.trim(),
    bodyMd: form.bodyMd.trim(),
    highlights: parseHighlights(form.highlights),
    tourismNotes: form.tourismNotes.trim() || null,
    conservationNotes: form.conservationNotes.trim() || null,
    status: form.status,
    isDemo: form.isDemo,
    featured: form.featured,
    // The API overwrites hero_media_id on every PATCH, so echo the stored
    // value; this form does not edit the hero image itself.
    heroMediaId: profile?.heroMediaId ?? null,
  })

  const save = async () => {
    const nextErrors = validateCountyProfileForm(form)
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    setSaving(true)
    try {
      if (loadState === 'create') {
        // Go's create only persists slug/summary/body/highlights (status is
        // forced to 'draft'), so follow it with a PATCH for the rest.
        const created = await api.repository.counties.create({
          ...buildInput(),
          slug: countyProfileSlug(countyName),
        })
        const saved = await api.repository.counties.update(created.gid, buildInput())
        setProfile(saved)
        setForm(countyProfileToForm(saved))
        setLoadState('edit')
        toast.success('County profile created')
      } else if (profile) {
        const saved = await api.repository.counties.update(profile.gid, buildInput())
        setProfile(saved)
        setForm(countyProfileToForm(saved))
        toast.success('County profile saved')
      }
      notifyCountiesListRefresh()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to save county profile')
    } finally {
      setSaving(false)
    }
  }

  const remove = async () => {
    if (!profile) return
    setActing(true)
    try {
      await api.repository.counties.remove(profile.gid)
      toast.success('County profile deleted')
      setShowDelete(false)
      notifyCountiesListRefresh()
      close()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to delete county profile')
    } finally {
      setActing(false)
    }
  }

  if (loadState === 'missing') {
    return (
      <PanelOverlay kicker="County profile" title="County unavailable" onClose={close}>
        <p className="mt-5 text-sm text-muted-foreground">
          This county could not be loaded. It may not exist in the county table.
        </p>
      </PanelOverlay>
    )
  }

  if (loadState === 'loading') {
    return (
      <PanelOverlay kicker="County profile" title="County" onClose={close}>
        <p className="mt-5 text-sm text-muted-foreground">Loading county profile…</p>
      </PanelOverlay>
    )
  }

  if (loadState === 'create' && !canCreate) {
    return (
      <PanelOverlay kicker="County profile" title={countyName} onClose={close}>
        <p className="mt-5 text-sm text-muted-foreground">
          {countyName} does not have a profile yet, and your role cannot create one. Ask an
          administrator or super admin to author it.
        </p>
      </PanelOverlay>
    )
  }

  return (
    <>
      <PanelOverlay
        kicker={loadState === 'create' ? 'County profile' : 'Edit county profile'}
        title={countyName}
        onClose={close}
      >
        <CountyEditorPanel
          countyName={countyName}
          form={form}
          setForm={setForm}
          errors={errors}
          createMode={loadState === 'create'}
          saving={saving}
          acting={acting}
          canDelete={canDelete}
          onSave={() => void save()}
          onDelete={loadState === 'edit' ? () => setShowDelete(true) : undefined}
        />
      </PanelOverlay>

      <ConfirmDialog
        open={showDelete}
        onOpenChange={setShowDelete}
        title="Delete this county profile?"
        description="This permanently deletes the profile for this county. Published entries linked to the county are not affected. This cannot be undone."
        confirmLabel="Delete profile"
        loading={acting}
        onConfirm={() => void remove()}
      />
    </>
  )
}
/**
 * Repository settings (ticket #80). The old page's Refresh button reloaded
 * the entries list even on this tab; here it reloads the settings instead,
 * which is what the tab actually shows.
 */
import { useCallback, useEffect, useState } from 'react'
import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { toast } from 'sonner'
import { ArrowClockwise, Plus } from '@phosphor-icons/react'
import { useApi } from '#/lib/api/use-api'
import { Button } from '#/components/ui/button'
import { RepositoryShell } from '#/components/repository/RepositoryShell'
import { SettingsPanel } from '#/components/repository/SettingsPanel'
import type { RepositorySettings } from '#/lib/api/repository'

export const Route = createFileRoute('/_authenticated/repository/settings')({
  component: RepositorySettingsPage,
})

function RepositorySettingsPage() {
  const navigate = useNavigate()
  const api = useApi()
  const [settings, setSettings] = useState<RepositorySettings | null>(null)
  const [settingsSaving, setSettingsSaving] = useState(false)
  const [refreshing, setRefreshing] = useState(false)

  const loadSettings = useCallback(() => {
    setRefreshing(true)
    api.repository.settings
      .get()
      .then(setSettings)
      .catch(() => toast.error('Failed to load repository settings'))
      .finally(() => setRefreshing(false))
  }, [api])

  useEffect(() => {
    loadSettings()
  }, [loadSettings])

  const saveSettings = async () => {
    if (!settings) return
    setSettingsSaving(true)
    try {
      const saved = await api.repository.settings.update({
        submissionsOpen: settings.submissionsOpen,
        submissionIntro: settings.submissionIntro,
        termsVersion: settings.termsVersion,
        demoRecordsVisible: settings.demoRecordsVisible,
      })
      setSettings(saved)
      toast.success('Repository settings saved')
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to save settings')
    } finally {
      setSettingsSaving(false)
    }
  }

  return (
    <RepositoryShell
      activeTab="settings"
      // Stats stay at zero here: this route does not load the entries list.
      // The old single page only showed non-zero counts on this tab when the
      // list happened to still be mounted from a previous tab visit.
      stats={{ total: 0, pending: 0, published: 0, featured: 0 }}
      actions={
        <>
          <Button variant="outline" onClick={loadSettings} disabled={refreshing}>
            <ArrowClockwise className={refreshing ? 'animate-spin' : ''} />
            Refresh
          </Button>
          <Button onClick={() => navigate({ to: '/repository/entries/new' })}>
            <Plus />
            New entry
          </Button>
        </>
      }
    >
      <SettingsPanel
        settings={settings}
        onChange={setSettings}
        onSave={saveSettings}
        saving={settingsSaving}
      />
    </RepositoryShell>
  )
}
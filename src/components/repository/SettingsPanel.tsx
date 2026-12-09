import { FloppyDisk } from '@phosphor-icons/react'
import { FormInput, FormSwitch, FormTextarea } from '#/components/shared/FormField'
import { Button } from '#/components/ui/button'
import type { RepositorySettings } from '#/lib/api/repository'

/**
 * Repository settings form, extracted verbatim from the old single-file route
 * (ticket #80). Rendered by the /repository/settings route.
 */
export function SettingsPanel({
  settings,
  onChange,
  onSave,
  saving,
}: {
  settings: RepositorySettings | null
  onChange: (settings: RepositorySettings) => void
  onSave: () => void
  saving: boolean
}) {
  if (!settings) {
    return <p className="mt-6 text-sm text-muted-foreground">Loading settings…</p>
  }
  return (
    <div className="mt-6 max-w-2xl space-y-5 rounded-lg border border-border p-6">
      <FormSwitch
        label="Public submissions open"
        description="When off, the public form returns a closed message. Admin authoring still works."
        checked={settings.submissionsOpen}
        onChange={(value) => onChange({ ...settings, submissionsOpen: value })}
      />
      <FormTextarea
        label="Submission intro"
        description="Shown at the top of the public submission page."
        value={settings.submissionIntro ?? ''}
        onChange={(value) => onChange({ ...settings, submissionIntro: value })}
      />
      <FormInput
        label="Terms version"
        value={settings.termsVersion}
        onChange={(value) => onChange({ ...settings, termsVersion: value })}
      />
      <Button onClick={onSave} disabled={saving}>
        <FloppyDisk /> {saving ? 'Saving…' : 'Save settings'}
      </Button>
    </div>
  )
}
import { useRef, useState, type ChangeEvent } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Download,
  Flower2,
  Play,
  RotateCcw,
  Shield,
  Trash2,
  Upload,
} from 'lucide-react';
import { useHabits } from '../context/HabitContext';
import type { ThemeMode } from '../types/habit';
import { serializeWorkspace } from '../utils/storage';
import { ConfirmDialog } from '../components/ConfirmDialog';

export function SettingsView() {
  const {
    workspace,
    todayKey,
    isDemoMode,
    enterDemoMode,
    exitDemoMode,
    resetDemoData,
    updateSettings,
    importWorkspaceData,
    resetUserWorkspace,
    loadAlgeriaPack,
    resetDefaultAlgeriaSchedule,
    showToast,
  } = useHabits();

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [importFeedback, setImportFeedback] = useState<{
    ok: boolean;
    message: string;
    warnings?: string[];
  } | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const themeMode: ThemeMode = workspace.settings.themeMode ?? 'tactical';

  const totalRecords = Object.values(workspace.records).reduce(
    (acc, dayMap) => acc + Object.keys(dayMap).length,
    0
  );

  const handleExport = () => {
    const json = serializeWorkspace(workspace);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `cadence-${isDemoMode ? 'demo-' : ''}backup-${todayKey}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast('JSON backup downloaded.', 'emerald');
  };

  const handleImportFile = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      const result = importWorkspaceData(content);
      if (result.ok) {
        setImportFeedback({
          ok: true,
          message: 'Backup imported and verified into your personal workspace.',
          warnings: result.warnings,
        });
      } else {
        setImportFeedback({
          ok: false,
          message: result.error ?? 'Failed to import backup file.',
          warnings: result.warnings,
        });
      }
    };
    reader.onerror = () => {
      setImportFeedback({
        ok: false,
        message: 'Could not read the selected file.',
      });
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="max-w-3xl space-y-6">
      {/* Aesthetic Mode Selector */}
      <section className="card-surface rounded-[24px] p-6 space-y-4">
        <div>
          <h2 className="text-base font-semibold text-ink">Appearance & Mode</h2>
          <p className="text-xs text-ink-muted mt-1">
            Switch instantly between serious obsidian focus and a warm rose-silk aesthetic.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* Tactical Mode card */}
          <button
            type="button"
            onClick={() => updateSettings({ themeMode: 'tactical' })}
            aria-pressed={themeMode === 'tactical'}
            className="text-left rounded-[20px] p-4 border transition-all duration-200 flex flex-col gap-3.5"
            style={{
              backgroundColor: 'var(--bg-control)',
              borderColor:
                themeMode === 'tactical' ? '#10B981' : 'var(--border-subtle)',
              boxShadow:
                themeMode === 'tactical'
                  ? '0 0 0 1px rgba(16, 185, 129, 0.35)'
                  : undefined,
            }}
          >
            {/* Miniature visual preview */}
            <div
              className="w-full h-24 rounded-[14px] p-3 border flex flex-col justify-between overflow-hidden"
              style={{
                background: 'linear-gradient(145deg, #09090B 0%, #131318 100%)',
                borderColor: 'rgba(255,255,255,0.08)',
              }}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#10B981]" />
                  <span className="w-12 h-1.5 rounded-full bg-white/25" />
                </div>
                <span className="w-6 h-1.5 rounded-full bg-[#3B82F6]" />
              </div>
              <div className="flex items-end gap-1.5 h-10">
                <span className="flex-1 rounded-t-md bg-white/15 h-[42%]" />
                <span className="flex-1 rounded-t-md bg-[#3B82F6]/80 h-[68%]" />
                <span className="flex-1 rounded-t-md bg-[#3B82F6]/80 h-[55%]" />
                <span className="flex-1 rounded-t-md bg-[#10B981] h-[94%]" />
                <span className="flex-1 rounded-t-md bg-white/15 h-[60%]" />
              </div>
            </div>

            <div className="flex items-start justify-between gap-2">
              <div className="space-y-0.5">
                <div className="flex items-center gap-1.5 text-sm font-semibold text-ink">
                  <Shield className="w-3.5 h-3.5 text-[#10B981]" />
                  <span>Tactical Mode</span>
                </div>
                <p className="text-xs text-ink-muted leading-relaxed">
                  Deep obsidian dark canvas with emerald & electric blue precision.
                </p>
              </div>
              <span
                className="w-5 h-5 rounded-full flex items-center justify-center shrink-0 mt-0.5 border"
                style={
                  themeMode === 'tactical'
                    ? { backgroundColor: '#10B981', borderColor: '#10B981', color: '#09090B' }
                    : { borderColor: 'var(--border-strong)' }
                }
              >
                {themeMode === 'tactical' && <Check className="w-3 h-3" strokeWidth={3} />}
              </span>
            </div>
          </button>

          {/* Cozy Girly Mode card */}
          <button
            type="button"
            onClick={() => updateSettings({ themeMode: 'cozy' })}
            aria-pressed={themeMode === 'cozy'}
            className="text-left rounded-[20px] p-4 border transition-all duration-200 flex flex-col gap-3.5"
            style={{
              backgroundColor: 'var(--bg-control)',
              borderColor:
                themeMode === 'cozy' ? '#D16582' : 'var(--border-subtle)',
              boxShadow:
                themeMode === 'cozy'
                  ? '0 0 0 1px rgba(209, 101, 130, 0.35)'
                  : undefined,
            }}
          >
            {/* Miniature visual preview */}
            <div
              className="w-full h-24 rounded-[14px] p-3 border flex flex-col justify-between overflow-hidden"
              style={{
                background: 'linear-gradient(145deg, #FAF4F2 0%, #F4E6E8 100%)',
                borderColor: 'rgba(138, 86, 102, 0.16)',
              }}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#D16582]" />
                  <span className="w-12 h-1.5 rounded-full bg-[#38242C]/25" />
                </div>
                <span className="w-6 h-1.5 rounded-full bg-[#8C78B8]" />
              </div>
              <div className="flex items-end gap-1.5 h-10">
                <span className="flex-1 rounded-t-md bg-[#D16582]/25 h-[42%]" />
                <span className="flex-1 rounded-t-md bg-[#8C78B8]/75 h-[68%]" />
                <span className="flex-1 rounded-t-md bg-[#8C78B8]/75 h-[55%]" />
                <span className="flex-1 rounded-t-md bg-[#D16582] h-[94%]" />
                <span className="flex-1 rounded-t-md bg-[#D16582]/25 h-[60%]" />
              </div>
            </div>

            <div className="flex items-start justify-between gap-2">
              <div className="space-y-0.5">
                <div className="flex items-center gap-1.5 text-sm font-semibold text-ink">
                  <Flower2 className="w-3.5 h-3.5 text-[#D16582]" />
                  <span>Cozy Girly Mode</span>
                </div>
                <p className="text-xs text-ink-muted leading-relaxed">
                  Warm rose-silk pearl canvas with dusty rose & soft lavender tones.
                </p>
              </div>
              <span
                className="w-5 h-5 rounded-full flex items-center justify-center shrink-0 mt-0.5 border"
                style={
                  themeMode === 'cozy'
                    ? { backgroundColor: '#D16582', borderColor: '#D16582', color: '#FFFFFF' }
                    : { borderColor: 'var(--border-strong)' }
                }
              >
                {themeMode === 'cozy' && <Check className="w-3 h-3" strokeWidth={3} />}
              </span>
            </div>
          </button>
        </div>
      </section>

      {/* Preferences */}
      <section className="card-surface rounded-[24px] p-6 space-y-5">
        <h2 className="text-base font-semibold text-ink">Display & Schedule Preferences</h2>

        <div className="ui-divider">
          <div className="py-3.5 flex items-center justify-between gap-4">
            <div>
              <div className="text-sm font-medium text-ink">Week starts on</div>
              <div className="text-xs text-ink-muted mt-0.5">
                Used across the calendar, weekly comparison chart, and weekly goals.
              </div>
            </div>
            <div
              className="inline-flex items-center gap-0.5 p-0.5 rounded-lg border ui-line shrink-0"
              style={{ backgroundColor: 'var(--bg-control)' }}
            >
              {(
                [
                  { v: 1, label: 'Mon' },
                  { v: 0, label: 'Sun' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.v}
                  type="button"
                  onClick={() => updateSettings({ weekStartsOn: opt.v })}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                    workspace.settings.weekStartsOn === opt.v
                      ? 'ui-control-active'
                      : 'text-ink-muted hover:text-ink'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <ToggleRow
            title="Show motivational message"
            description="Display a quiet progress-based prompt on the Overview screen."
            checked={workspace.settings.showMotivationalNote}
            onChange={(val) => updateSettings({ showMotivationalNote: val })}
          />

          <ToggleRow
            title="Compact habit cards"
            description="Tighter spacing so more habits fit comfortably on smaller screens."
            checked={workspace.settings.compactCards}
            onChange={(val) => updateSettings({ compactCards: val })}
          />

          <ToggleRow
            title="Subtle completion glow"
            description="Celebration burst when finishing habits or reaching 100% today."
            checked={workspace.settings.enableCelebrations}
            onChange={(val) => updateSettings({ enableCelebrations: val })}
          />

          <ToggleRow
            title="Soft sound chimes"
            description="Delicate audio pop when checking off habits or switching modes."
            checked={workspace.settings.soundEffects ?? true}
            onChange={(val) => updateSettings({ soundEffects: val })}
          />

          <ToggleRow
            title="Haptic touch feedback"
            description="Gentle vibration response on supported mobile devices."
            checked={workspace.settings.haptics ?? true}
            onChange={(val) => updateSettings({ haptics: val })}
          />
        </div>
      </section>

      {/* Algeria Study & Lifestyle Habit Packs */}
      <section className="card-surface rounded-[24px] p-6 space-y-4">
        <div>
          <h2 className="text-base font-semibold text-ink">Algeria Study & Lifestyle Packs</h2>
          <p className="text-xs text-ink-muted mt-1 leading-relaxed max-w-xl">
            Add modifiable habits mapped to your handwritten Dimanche → Jeudi timetable (Arabe, Français, Anglais, Espagnol, Tamazight, Histoire/Géo, Philosophy, Math, Science Islamique) and everyday routines in Algeria. Existing habits are kept safe.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => loadAlgeriaPack('both')}
            className="px-4 py-2 rounded-xl border text-xs font-semibold transition-opacity hover:opacity-90"
            style={{
              backgroundColor: 'var(--accent-soft)',
              borderColor: 'color-mix(in srgb, var(--accent) 36%, transparent)',
              color: 'var(--accent)',
            }}
          >
            Load Study + Lifestyle
          </button>
          <button
            type="button"
            onClick={() => loadAlgeriaPack('study')}
            className="px-4 py-2 rounded-xl ui-control border ui-line text-ink text-xs font-medium transition-colors"
          >
            Study Habits Only
          </button>
          <button
            type="button"
            onClick={() => loadAlgeriaPack('lifestyle')}
            className="px-4 py-2 rounded-xl ui-control border ui-line text-ink text-xs font-medium transition-colors"
          >
            Everyday Life Only
          </button>
          <button
            type="button"
            onClick={resetDefaultAlgeriaSchedule}
            className="px-4 py-2 rounded-xl ui-control text-xs font-medium transition-colors"
          >
            Restore Timetable
          </button>
        </div>
      </section>

      {/* Demo mode isolation */}
      <section className="card-surface rounded-[24px] p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-ink">Demo Workspace</h2>
            <p className="text-xs text-ink-muted mt-1 leading-relaxed max-w-lg">
              Preview all analytics, streaks, heatmaps, and insights with 140 days of realistic sample habits. Demo data is stored completely separately from your personal records.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {isDemoMode ? (
              <>
                <button
                  type="button"
                  onClick={resetDemoData}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl ui-control text-xs font-medium text-ink transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Refresh Sample
                </button>
                <button
                  type="button"
                  onClick={exitDemoMode}
                  className="px-4 py-2 rounded-xl text-white text-xs font-semibold transition-opacity hover:opacity-90"
                  style={{ backgroundColor: 'var(--accent-secondary)' }}
                >
                  Exit Demo
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => enterDemoMode(false)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border text-xs font-semibold transition-opacity hover:opacity-90"
                style={{
                  backgroundColor: 'color-mix(in srgb, var(--accent-secondary) 14%, transparent)',
                  borderColor: 'color-mix(in srgb, var(--accent-secondary) 36%, transparent)',
                  color: 'var(--info)',
                }}
              >
                <Play className="w-3.5 h-3.5" />
                Enter Demo Mode
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Backup & restore */}
      <section className="card-surface rounded-[24px] p-6 space-y-5">
        <div>
          <h2 className="text-base font-semibold text-ink">Backup & Data Portability</h2>
          <p className="text-xs text-ink-muted mt-1 tabular-nums">
            Currently viewing {workspace.habits.length} habits · {workspace.categories.length} categories ·{' '}
            {totalRecords} recorded {totalRecords === 1 ? 'entry' : 'entries'}. Everything saves automatically offline.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl ui-control border ui-line text-sm font-medium text-ink transition-colors"
          >
            <Download className="w-4 h-4" style={{ color: 'var(--positive)' }} />
            Export JSON Backup
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl ui-control border ui-line text-sm font-medium text-ink transition-colors"
          >
            <Upload className="w-4 h-4" style={{ color: 'var(--info)' }} />
            Import Backup
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleImportFile}
            className="hidden"
          />
        </div>

        {importFeedback && (
          <div
            role="alert"
            className="p-4 rounded-xl border text-xs space-y-1.5"
            style={{
              backgroundColor: importFeedback.ok
                ? 'color-mix(in srgb, var(--positive) 10%, transparent)'
                : 'color-mix(in srgb, var(--danger) 10%, transparent)',
              borderColor: importFeedback.ok
                ? 'color-mix(in srgb, var(--positive) 28%, transparent)'
                : 'color-mix(in srgb, var(--danger) 28%, transparent)',
              color: importFeedback.ok ? 'var(--positive)' : 'var(--danger)',
            }}
          >
            <div className="flex items-center gap-2 font-medium">
              {importFeedback.ok ? (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              ) : (
                <AlertTriangle className="w-4 h-4 shrink-0" />
              )}
              <span>{importFeedback.message}</span>
            </div>
            {importFeedback.warnings && importFeedback.warnings.length > 0 && (
              <ul className="list-disc list-inside text-ink-muted pl-1">
                {importFeedback.warnings.map((w, i) => (
                  <li key={i}>{w}</li>
                ))}
              </ul>
            )}
          </div>
        )}
      </section>

      {/* Danger zone */}
      <section className="card-surface rounded-[24px] p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold text-ink">Reset Personal Workspace</h2>
          <p className="text-xs text-ink-muted mt-0.5">
            Permanently erase all personal habits and history stored in this browser.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setConfirmReset(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border text-xs font-semibold transition-opacity hover:opacity-90"
          style={{
            backgroundColor: 'color-mix(in srgb, var(--danger) 10%, transparent)',
            borderColor: 'color-mix(in srgb, var(--danger) 28%, transparent)',
            color: 'var(--danger)',
          }}
        >
          <Trash2 className="w-3.5 h-3.5" />
          Clear Personal Data
        </button>
      </section>

      <ConfirmDialog
        open={confirmReset}
        title="Clear all personal data?"
        description="This will remove all habits, categories, and historical records from your personal workspace. Export a JSON backup first if you want to restore later."
        confirmLabel="Clear Data"
        onConfirm={() => {
          resetUserWorkspace();
          setConfirmReset(false);
        }}
        onCancel={() => setConfirmReset(false)}
      />
    </div>
  );
}

function ToggleRow({
  title,
  description,
  checked,
  onChange,
}: {
  title: string;
  description: string;
  checked: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <div className="py-3.5 flex items-center justify-between gap-4">
      <div>
        <div className="text-sm font-medium text-ink">{title}</div>
        <div className="text-xs text-ink-muted mt-0.5">{description}</div>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={title}
        onClick={() => onChange(!checked)}
        className="relative w-11 h-6 rounded-full transition-colors shrink-0"
        style={{
          backgroundColor: checked ? 'var(--accent)' : 'var(--bg-control-hover)',
        }}
      >
        <span
          className={`absolute top-1 left-1 w-4 h-4 rounded-full bg-white shadow transition-transform duration-200 ${
            checked ? 'translate-x-5' : 'translate-x-0'
          }`}
        />
      </button>
    </div>
  );
}

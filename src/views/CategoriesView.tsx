import { useMemo, useState, type FormEvent } from 'react';
import { Pencil, Plus, Trash2, X } from 'lucide-react';
import { useHabits } from '../context/HabitContext';
import type { Category } from '../types/habit';
import { getCategoryBreakdown } from '../utils/analytics';
import { COLOR_PALETTE, getHabitIcon, ICON_OPTIONS } from '../utils/icons';
import { ConfirmDialog } from '../components/ConfirmDialog';

function getContrastInk(hex: string): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return '#FFFFFF';
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.62 ? '#09090B' : '#FFFFFF';
}

export function CategoriesView() {
  const { workspace, todayKey, addCategory, updateCategory, deleteCategory } = useHabits();
  const [editing, setEditing] = useState<Category | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState('');
  const [color, setColor] = useState<string>('#10B981');
  const [icon, setIcon] = useState<string>('target');
  const [deleteTarget, setDeleteTarget] = useState<Category | null>(null);

  const breakdownMap = useMemo(() => {
    const items = getCategoryBreakdown(
      workspace.habits,
      workspace.categories,
      workspace.records,
      todayKey,
      30
    );
    return new Map(items.map((i) => [i.categoryId, i]));
  }, [workspace.habits, workspace.categories, workspace.records, todayKey]);

  const openCreate = () => {
    setEditing(null);
    setName('');
    setColor('#10B981');
    setIcon('target');
    setShowForm(true);
  };

  const openEdit = (cat: Category) => {
    setEditing(cat);
    setName(cat.name);
    setColor(cat.color);
    setIcon(cat.icon);
    setShowForm(true);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    if (editing) {
      updateCategory(editing.id, { name: name.trim(), color, icon });
    } else {
      addCategory(name.trim(), color, icon);
    }
    setShowForm(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <p className="text-sm text-ink-muted">
          Organize habits into focused life areas to track balance across concentric rings and breakdowns.
        </p>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl ui-control border ui-line text-sm font-medium text-ink transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          New Category
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="card-surface rounded-[24px] p-6 space-y-5"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-ink">
              {editing ? 'Edit Category' : 'Create Category'}
            </h2>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              aria-label="Close category form"
              className="w-8 h-8 rounded-lg flex items-center justify-center text-ink-dim hover:text-ink hover:bg-surface-hover"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="cat-name" className="block text-xs font-medium text-ink-muted">
              Category name
            </label>
            <input
              id="cat-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Creativity, Finance, Recovery"
              maxLength={40}
              required
              autoFocus
              className="w-full sm:max-w-md px-4 py-2.5 rounded-xl ui-input text-sm"
            />
          </div>

          <div className="space-y-2">
            <span className="block text-xs font-medium text-ink-muted">Color</span>
            <div className="flex flex-wrap gap-2">
              {COLOR_PALETTE.map((c) => (
                <button
                  key={c.value}
                  type="button"
                  onClick={() => setColor(c.value)}
                  aria-label={`Color ${c.name}`}
                  className="w-7 h-7 rounded-full transition-transform"
                  style={{
                    backgroundColor: c.value,
                    transform: color === c.value ? 'scale(1.12)' : undefined,
                    boxShadow:
                      color === c.value
                        ? '0 0 0 2px var(--bg-panel), 0 0 0 4px var(--ink)'
                        : undefined,
                  }}
                />
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <span className="block text-xs font-medium text-ink-muted">Icon</span>
            <div className="flex flex-wrap gap-1.5">
              {ICON_OPTIONS.slice(0, 14).map((k) => {
                const IconComp = getHabitIcon(k);
                const selected = icon === k;
                return (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setIcon(k)}
                    aria-label={`Icon ${k}`}
                    className={`w-9 h-9 rounded-xl flex items-center justify-center transition-colors ${
                      selected ? '' : 'ui-control'
                    }`}
                    style={
                      selected
                        ? { backgroundColor: color, color: getContrastInk(color) }
                        : undefined
                    }
                  >
                    <IconComp className="w-4 h-4" />
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="px-4 py-2 rounded-xl text-sm text-ink-muted hover:text-ink hover:bg-surface-hover"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-accent hover:bg-accent-hover text-accent-fg text-sm font-semibold"
            >
              {editing ? 'Save Category' : 'Add Category'}
            </button>
          </div>
        </form>
      )}

      {/* Categories grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {workspace.categories.map((cat) => {
          const Icon = getHabitIcon(cat.icon);
          const habitCount = workspace.habits.filter(
            (h) => h.categoryId === cat.id && !h.archived
          ).length;
          const stat = breakdownMap.get(cat.id);
          const rate = stat?.rate ?? 0;

          return (
            <div key={cat.id} className="card-surface rounded-[22px] p-5 flex flex-col gap-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className="w-10 h-10 rounded-[14px] flex items-center justify-center shrink-0"
                    style={{ backgroundColor: `${cat.color}20`, color: cat.color }}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm font-semibold text-ink truncate">{cat.name}</h3>
                    <p className="text-xs text-ink-muted tabular-nums">
                      {habitCount} {habitCount === 1 ? 'habit' : 'habits'}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-0.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => openEdit(cat)}
                    aria-label={`Edit category "${cat.name}"`}
                    className="w-8 h-8 rounded-lg flex items-center justify-center text-ink-dim hover:text-ink hover:bg-surface-hover"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(cat)}
                    disabled={workspace.categories.length <= 1}
                    aria-label={`Delete category "${cat.name}"`}
                    className="w-8 h-8 rounded-lg flex items-center justify-center text-ink-dim hover:bg-surface-hover disabled:opacity-25 transition-colors"
                    onMouseEnter={(e) => {
                      e.currentTarget.style.color = 'var(--danger)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.color = '';
                    }}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs font-mono tabular-nums">
                  <span className="text-ink-dim font-sans">30-day rate</span>
                  <span className="text-ink font-medium">{stat ? `${rate}%` : '—'}</span>
                </div>
                <div
                  className="h-1.5 rounded-full overflow-hidden"
                  style={{ backgroundColor: 'var(--ring-track)' }}
                >
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{ width: `${rate}%`, backgroundColor: cat.color }}
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={`Delete "${deleteTarget?.name}"?`}
        description="Any habits assigned to this category will be reassigned automatically to another category so no history is lost."
        confirmLabel="Delete Category"
        onConfirm={() => {
          if (deleteTarget) deleteCategory(deleteTarget.id);
          setDeleteTarget(null);
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}

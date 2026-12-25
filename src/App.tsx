/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState } from 'react';
import { AnimatePresence, motion, MotionConfig } from 'framer-motion';
import { HabitProvider, useHabits } from './context/HabitContext';
import type { Habit } from './types/habit';
import { AppShell } from './components/AppShell';
import { HabitModal } from './components/HabitModal';
import { ConfirmDialog } from './components/ConfirmDialog';
import { DayDetailDrawer } from './components/DayDetailDrawer';
import { CompletionCelebration } from './components/CompletionCelebration';
import { OverviewView } from './views/OverviewView';
import { TodayView } from './views/TodayView';
import { StudyScheduleView } from './views/StudyScheduleView';
import { NineDayRecapView } from './views/NineDayRecapView';
import { LifestyleView } from './views/LifestyleView';
import { HabitsView } from './views/HabitsView';
import { AnalyticsView } from './views/AnalyticsView';
import { CalendarView } from './views/CalendarView';
import { CategoriesView } from './views/CategoriesView';
import { SettingsView } from './views/SettingsView';

function WorkspaceSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading workspace">
      <div className="h-[196px] rounded-[26px] skeleton-bar border ui-line" />
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 h-[280px] rounded-[24px] skeleton-bar border ui-line" />
        <div className="lg:col-span-5 h-[280px] rounded-[24px] skeleton-bar border ui-line" />
      </div>
    </div>
  );
}

function DashboardRouter() {
  const {
    workspace,
    activeRoute,
    isHydrating,
    dayCompletePulse,
    addHabit,
    updateHabit,
    deleteHabit,
  } = useHabits();

  const [modalOpen, setModalOpen] = useState(false);
  const [editingHabit, setEditingHabit] = useState<Habit | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Habit | null>(null);
  const [selectedDateKey, setSelectedDateKey] = useState<string | null>(null);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [activeRoute]);

  const openCreateModal = () => {
    setEditingHabit(null);
    setModalOpen(true);
  };

  const openEditModal = (habit: Habit) => {
    setEditingHabit(habit);
    setModalOpen(true);
  };

  const handleSaveHabit = (
    data: Omit<Habit, 'id' | 'order' | 'archived' | 'paused' | 'pausedRanges' | 'createdAt'> & {
      createdAt?: string;
    }
  ) => {
    if (editingHabit) {
      updateHabit(editingHabit.id, data);
    } else {
      addHabit(data);
    }
  };

  return (
    <AppShell onNewHabit={openCreateModal}>
      {isHydrating ? (
        <WorkspaceSkeleton />
      ) : (
        <AnimatePresence mode="wait">
          <motion.div
            key={activeRoute}
            initial={{ opacity: 0, y: 12, scale: 0.992 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.995 }}
            transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
          >
            {activeRoute === 'overview' && (
              <OverviewView
                onNewHabit={openCreateModal}
                onEditHabit={openEditModal}
                onRequestDelete={setDeleteTarget}
                onSelectDate={setSelectedDateKey}
              />
            )}
            {activeRoute === 'today' && (
              <TodayView
                onNewHabit={openCreateModal}
                onEditHabit={openEditModal}
                onRequestDelete={setDeleteTarget}
              />
            )}
            {activeRoute === 'schedule' && <StudyScheduleView />}
            {activeRoute === 'recap' && <NineDayRecapView />}
            {activeRoute === 'lifestyle' && (
              <LifestyleView
                onNewHabit={openCreateModal}
                onEditHabit={openEditModal}
                onRequestDelete={setDeleteTarget}
              />
            )}
            {activeRoute === 'habits' && (
              <HabitsView
                onNewHabit={openCreateModal}
                onEditHabit={openEditModal}
                onRequestDelete={setDeleteTarget}
              />
            )}
            {activeRoute === 'analytics' && (
              <AnalyticsView
                onNewHabit={openCreateModal}
                onSelectDate={setSelectedDateKey}
              />
            )}
            {activeRoute === 'calendar' && (
              <CalendarView onSelectDate={setSelectedDateKey} />
            )}
            {activeRoute === 'categories' && <CategoriesView />}
            {activeRoute === 'settings' && <SettingsView />}
          </motion.div>
        </AnimatePresence>
      )}

      <HabitModal
        open={modalOpen}
        editingHabit={editingHabit}
        categories={workspace.categories}
        onClose={() => setModalOpen(false)}
        onSave={handleSaveHabit}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={`Delete "${deleteTarget?.name}"?`}
        description="This permanently removes the habit and all of its completion history. Consider archiving or pausing it instead to keep historical charts intact."
        confirmLabel="Delete Habit"
        onConfirm={() => {
          if (deleteTarget) deleteHabit(deleteTarget.id);
          setDeleteTarget(null);
        }}
        onCancel={() => setDeleteTarget(null)}
      />

      <DayDetailDrawer
        dateKey={selectedDateKey}
        onClose={() => setSelectedDateKey(null)}
      />

      <CompletionCelebration
        pulseKey={dayCompletePulse}
        themeMode={workspace.settings.themeMode ?? 'tactical'}
      />
    </AppShell>
  );
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <HabitProvider>
        <DashboardRouter />
      </HabitProvider>
    </MotionConfig>
  );
}

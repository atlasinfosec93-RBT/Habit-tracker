import { useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles } from 'lucide-react';
import type { ThemeMode } from '../types/habit';

interface CompletionCelebrationProps {
  pulseKey: number;
  themeMode: ThemeMode;
}

const TACTICAL_COLORS = ['#10B981', '#34D399', '#3B82F6', '#60A5FA', '#E5E7EB'];
const COZY_COLORS = ['#D16582', '#E89AB0', '#8C78B8', '#B8A5DF', '#E6BE8A'];

export function CompletionCelebration({ pulseKey, themeMode }: CompletionCelebrationProps) {
  const palette = themeMode === 'cozy' ? COZY_COLORS : TACTICAL_COLORS;

  const particles = useMemo(() => {
    return Array.from({ length: 28 }, (_, i) => {
      const angle = (i / 28) * Math.PI * 2 + (i % 2 === 0 ? 0.08 : -0.06);
      const dist = 82 + ((i * 31) % 92);
      return {
        id: i,
        x: Math.cos(angle) * dist,
        y: Math.sin(angle) * dist - 58,
        size: 5 + ((i * 7) % 6),
        rotate: (i % 2 === 0 ? 1 : -1) * (110 + (i * 19) % 180),
        delay: (i % 8) * 0.028,
        color: palette[i % palette.length],
        round: i % 3 === 0,
      };
    });
  }, [palette]);

  return (
    <AnimatePresence>
      {pulseKey > 0 && (
        <motion.div
          key={pulseKey}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
          className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center p-4"
          aria-live="polite"
        >
          <div className="relative flex items-center justify-center">
            {/* Soft radial celebration aura */}
            <motion.span
              initial={{ scale: 0.4, opacity: 0 }}
              animate={{ scale: [0.4, 1.45, 1.7], opacity: [0, 0.38, 0] }}
              transition={{ duration: 1.35, ease: [0.22, 1, 0.36, 1] }}
              className="absolute w-56 h-56 rounded-full blur-3xl"
              style={{ backgroundColor: 'var(--accent)' }}
            />

            {/* Delicate floating particles */}
            {particles.map((p) => (
              <motion.span
                key={p.id}
                initial={{ x: 0, y: 0, scale: 0, opacity: 1, rotate: 0 }}
                animate={{
                  x: p.x,
                  y: p.y,
                  scale: [0, 1.2, 0.85, 0],
                  opacity: [1, 1, 0.8, 0],
                  rotate: p.rotate,
                }}
                transition={{
                  duration: 1.5,
                  delay: p.delay,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="absolute"
                style={{
                  width: p.size,
                  height: p.round ? p.size : p.size * 1.65,
                  borderRadius: p.round ? '999px' : '4px',
                  backgroundColor: p.color,
                }}
              />
            ))}

            {/* Refined frosted glass celebration badge with subtle satin sheen */}
            <motion.div
              initial={{ opacity: 0, scale: 0.78, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.92, y: -14 }}
              transition={{ type: 'spring', stiffness: 360, damping: 26 }}
              className="relative overflow-hidden flex items-center gap-2.5 px-6 py-3.5 rounded-2xl border shadow-2xl backdrop-blur-xl"
              style={{
                backgroundColor: 'color-mix(in srgb, var(--bg-panel) 92%, transparent)',
                borderColor: 'color-mix(in srgb, var(--accent) 48%, transparent)',
                boxShadow: '0 22px 60px -12px var(--accent-glow)',
              }}
            >
              <span
                aria-hidden="true"
                className="celebration-sheen pointer-events-none absolute inset-y-0 w-16"
                style={{
                  background:
                    'linear-gradient(90deg, transparent, rgba(255,255,255,0.28), transparent)',
                }}
              />
              <Sparkles className="w-4 h-4 shrink-0" style={{ color: 'var(--accent)' }} />
              <span className="text-sm font-semibold text-ink whitespace-nowrap">
                Perfect day — 100% completed
              </span>
            </motion.div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

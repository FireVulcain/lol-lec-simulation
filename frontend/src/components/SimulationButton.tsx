import { Play, Loader2, Sparkles } from 'lucide-react';

interface SimulationButtonProps {
  onClick: () => void;
  isRunning: boolean;
  disabled?: boolean;
}

export function SimulationButton({ onClick, isRunning, disabled }: SimulationButtonProps) {
  return (
    <button
      onClick={onClick}
      disabled={disabled || isRunning}
      className={`
        w-full py-5 rounded-xl font-display font-bold text-lg tracking-wider
        flex items-center justify-center gap-3
        transition-all duration-300 relative overflow-hidden
        ${isRunning
          ? 'bg-[var(--cyan-700)] cursor-wait'
          : disabled
            ? 'bg-[var(--bg-elevated)] border border-[var(--border-subtle)] cursor-not-allowed text-[var(--text-muted)]'
            : 'bg-gradient-to-r from-[var(--cyan-600)] via-[var(--cyan-500)] to-[var(--cyan-600)] text-[var(--bg-void)] border border-[var(--cyan-400)] hover:shadow-[0_0_40px_var(--cyan-glow)] active:scale-[0.98]'
        }
        ${!disabled && !isRunning ? 'animate-pulse-glow' : ''}
      `}
    >
      {/* Animated background gradient */}
      {!disabled && !isRunning && (
        <div
          className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-full animate-[shimmer_2s_infinite]"
          style={{ animationDuration: '2s' }}
        />
      )}

      {/* Content */}
      <span className="relative flex items-center gap-3">
        {isRunning ? (
          <>
            <Loader2 size={24} className="animate-spin" />
            <span>Processing Simulations...</span>
          </>
        ) : (
          <>
            {disabled ? (
              <Play size={24} />
            ) : (
              <Sparkles size={24} />
            )}
            <span>Run Simulation</span>
          </>
        )}
      </span>

      {/* Corner decorations */}
      {!disabled && !isRunning && (
        <>
          <div className="absolute top-0 left-0 w-4 h-4 border-t-2 border-l-2 border-[var(--cyan-300)]" />
          <div className="absolute top-0 right-0 w-4 h-4 border-t-2 border-r-2 border-[var(--cyan-300)]" />
          <div className="absolute bottom-0 left-0 w-4 h-4 border-b-2 border-l-2 border-[var(--cyan-300)]" />
          <div className="absolute bottom-0 right-0 w-4 h-4 border-b-2 border-r-2 border-[var(--cyan-300)]" />
        </>
      )}
    </button>
  );
}

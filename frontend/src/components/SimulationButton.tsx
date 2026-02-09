import { Play, Loader2 } from 'lucide-react';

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
        w-full py-4 rounded-xl font-semibold text-base
        flex items-center justify-center gap-3
        transition-all duration-200
        ${isRunning
          ? 'bg-[var(--accent)] opacity-80 cursor-wait text-white'
          : disabled
            ? 'bg-[var(--bg-surface)] border border-[var(--border)] cursor-not-allowed text-[var(--text-muted)]'
            : 'bg-[var(--accent)] text-white hover:bg-[var(--accent-hover)] active:scale-[0.99]'
        }
      `}
    >
      {isRunning ? (
        <>
          <Loader2 size={20} className="animate-spin" />
          <span>Processing Simulations...</span>
        </>
      ) : (
        <>
          <Play size={20} />
          <span>Run Simulation</span>
        </>
      )}
    </button>
  );
}

import { Clock } from "lucide-react";
import { QualificationChart } from "../charts/QualificationChart";
import type { SimulationResult } from "../types";

interface ResultsDisplayProps {
    result: SimulationResult;
    qualificationCutoff: number;
}

export function ResultsDisplay({ result, qualificationCutoff }: ResultsDisplayProps) {
    return (
        <div className="space-y-6">
            {/* Stats Bar */}
            <div className="card p-4">
                <div className="flex items-center gap-4 text-sm">
                    <div className="flex items-center gap-2">
                        <Clock size={14} className="text-[var(--text-muted)]" />
                        <span className="text-[var(--text-secondary)]">
                            Completed in <span className="font-semibold text-[var(--text-primary)]">{result.execution_time_ms.toFixed(0)}ms</span>
                        </span>
                    </div>
                    <span className="w-1 h-1 rounded-full bg-[var(--text-muted)]" />
                    <span className="text-[var(--text-secondary)]">Monte Carlo</span>
                    <div className="ml-auto">
                        <span className="badge badge-success">Complete</span>
                    </div>
                </div>
            </div>

            {/* Charts */}
            <QualificationChart result={result} qualificationCutoff={qualificationCutoff} />
        </div>
    );
}

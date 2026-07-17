import { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { PiggyBank, Coins, CalendarDays, Info } from 'lucide-react';
import { formatCOP } from '../data';

interface FinancialSummaryProps {
  monthlyBudget: number;
  setMonthlyBudget: (budget: number) => void;
  totalSpent: number;
  totalIncome?: number;
}

export default function FinancialSummary({
  monthlyBudget,
  setMonthlyBudget,
  totalSpent,
  totalIncome = 0,
}: FinancialSummaryProps) {
  const [localBudget, setLocalBudget] = useState(monthlyBudget);

  // Sync if monthlyBudget changes from outside (like loading or reset)
  useEffect(() => {
    setLocalBudget(monthlyBudget);
  }, [monthlyBudget]);

  // Debounce calling the parent's setMonthlyBudget
  useEffect(() => {
    if (localBudget === monthlyBudget) return;

    const handler = setTimeout(() => {
      setMonthlyBudget(localBudget);
    }, 400); // 400ms debounce
    
    return () => clearTimeout(handler);
  }, [localBudget, monthlyBudget, setMonthlyBudget]);

  const totalResource = localBudget + totalIncome;
  const availableBalance = totalResource - totalSpent;
  const isOverBudget = availableBalance < 0;
  
  // Percentage calculation
  const spentPercentage = totalResource <= 0 ? 100 : Math.min(100, Math.round((totalSpent / totalResource) * 100));
  const availablePercentage = Math.max(0, 100 - spentPercentage);

  // SVG parameters for circular indicator
  const radius = 55;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (spentPercentage / 100) * circumference;

  // Warning colors
  const progressColorClass =
    spentPercentage >= 90
      ? 'stroke-rose-500'
      : spentPercentage >= 75
      ? 'stroke-amber-500'
      : 'stroke-indigo-400';

  const progressBgClass =
    spentPercentage >= 90
      ? 'text-rose-400 bg-rose-500/10 border border-rose-500/20'
      : spentPercentage >= 75
      ? 'text-amber-400 bg-amber-500/10 border border-amber-500/20'
      : 'text-indigo-400 bg-indigo-500/10 border border-indigo-500/20';

  return (
    <div className="space-y-6">
      {/* Dynamic Main Gauge & Circular Summary */}
      <div className="bg-slate-900/50 rounded-3xl p-6 border border-slate-800 shadow-xl relative overflow-hidden">
        {/* Subtle decorative background gradient */}
        <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/5 rounded-full blur-2xl -mr-6 -mt-6 pointer-events-none" />
        
        <div className="flex flex-col sm:flex-row items-center justify-between gap-6 relative z-10">
          <div className="space-y-3 flex-1 w-full">
            <div className="flex items-center gap-2 text-slate-400">
              <CalendarDays className="w-5 h-5 text-indigo-400" />
              <span className="text-xs font-semibold tracking-wider uppercase text-slate-400">Control de Balance Junio 2026</span>
            </div>
            
            <div className="space-y-1">
              <span className="text-xs text-slate-500 font-medium">Saldo Disponible</span>
              <div className="flex items-baseline gap-2">
                <motion.span
                  key={availableBalance}
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={`text-3xl font-bold font-mono tracking-tight ${
                    isOverBudget ? 'text-rose-400' : 'text-emerald-400'
                  }`}
                >
                  {formatCOP(availableBalance)}
                </motion.span>
              </div>
              <p className="text-xs text-slate-400 leading-relaxed">
                {isOverBudget 
                  ? '⚠️ Has excedido tu presupuesto mensual. Considera reajustar tus prioridades.'
                  : `Te queda el ${availablePercentage}% de tu presupuesto mensual para terminar el mes.`}
              </p>
            </div>
            
            {/* Interactive Budget Adjustment Slider */}
            <div className="pt-2">
              <div className="flex items-center justify-between text-xs mb-1.5">
                <span className="text-slate-400 font-medium flex items-center gap-1">
                  Ajustar Presupuesto Mensual 
                  <span className="group relative inline-block cursor-pointer">
                    <Info className="w-3.5 h-3.5 text-slate-500 hover:text-slate-300" />
                    <span className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1 hidden group-hover:block w-48 bg-slate-950 text-slate-100 text-[10px] p-2 rounded-lg leading-normal z-50 text-center border border-slate-800 shadow-2xl">
                      Desliza para simular escenarios con presupuestos desde $1.5M hasta $5.0M COP.
                    </span>
                  </span>
                </span>
                <span className="font-semibold text-indigo-400 font-mono">
                  {formatCOP(localBudget)}
                </span>
              </div>
              <input
                id="budget-range-slider"
                type="range"
                min={1500000}
                max={5000000}
                step={100000}
                value={localBudget}
                onChange={(e) => setLocalBudget(Number(e.target.value))}
                className="w-full h-2 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-indigo-500"
              />
              <div className="flex justify-between text-[10px] text-slate-500 font-mono mt-1">
                <span>$1.5M COP</span>
                <span>$3.25M COP</span>
                <span>$5.0M COP</span>
              </div>
            </div>
          </div>

          {/* Visual Progress Gauge Circle */}
          <div className="flex flex-col items-center justify-center bg-slate-950/40 p-4 rounded-2xl border border-slate-800/60 min-w-[150px]">
            <div className="relative w-32 h-32 flex items-center justify-center">
              <svg className="w-full h-full transform -rotate-90">
                {/* Background Ring */}
                <circle
                  cx="64"
                  cy="64"
                  r={radius}
                  className="stroke-slate-800"
                  strokeWidth="8"
                  fill="transparent"
                />
                {/* Foreground Ring */}
                <motion.circle
                  cx="64"
                  cy="64"
                  r={radius}
                  className={progressColorClass}
                  strokeWidth="8"
                  fill="transparent"
                  strokeDasharray={circumference}
                  initial={{ strokeDashoffset: circumference }}
                  animate={{ strokeDashoffset }}
                  transition={{ duration: 0.5, ease: 'easeOut' }}
                  strokeLinecap="round"
                />
              </svg>
              <div className="absolute flex flex-col items-center justify-center text-center">
                <span className="text-2xl font-bold font-mono text-slate-100">
                  {spentPercentage}%
                </span>
                <span className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold">
                  Gastado
                </span>
              </div>
            </div>
            <div className="mt-3 text-center">
              <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-medium ${progressBgClass}`}>
                {spentPercentage >= 100 ? 'Límite alcanzado' : `${availablePercentage}% disponible`}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Mini Cards Grid: Presupuesto & Total Gastado */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {/* Card 1: Presupuesto */}
        <div className="bg-slate-900/50 rounded-2xl p-5 border border-slate-800 shadow-xl flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400 shrink-0">
            <PiggyBank className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs text-slate-500 font-medium block">Presupuesto Total</span>
            <span className="text-lg font-bold font-mono text-slate-100 block">
              {formatCOP(localBudget + totalIncome)}
            </span>
            <span className="text-[11px] text-slate-400">Base: {formatCOP(localBudget)} + Ingresos</span>
          </div>
        </div>

        {/* Card 2: Gastos */}
        <div className="bg-slate-900/50 rounded-2xl p-5 border border-slate-800 shadow-xl flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-center text-rose-400 shrink-0">
            <Coins className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs text-slate-500 font-medium block">Total Gastado</span>
            <span className="text-lg font-bold font-mono text-rose-400 block">
              {formatCOP(totalSpent)}
            </span>
            <span className="text-[11px] text-slate-400">Acumulado de {totalSpent > 0 ? '22' : '0'} gastos</span>
          </div>
        </div>
      </div>
    </div>
  );
}

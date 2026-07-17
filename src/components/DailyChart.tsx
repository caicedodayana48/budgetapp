import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { Calendar, HelpCircle } from 'lucide-react';
import { formatCOP } from '../data';
import { DailySpending } from '../types';

interface DailyChartProps {
  dailyData: DailySpending[];
  selectedDay: number | null;
  setSelectedDay: (day: number | null) => void;
}

export default function DailyChart({
  dailyData,
  selectedDay,
  setSelectedDay,
}: DailyChartProps) {
  
  // Enrich daily data with a theoretical standard budget limit line (smooth wave)
  const enrichedData = dailyData.map((d, idx) => {
    // Generate a gentle wave for the budget ceiling curve so it looks amazing
    const baseCeiling = 140000; 
    const wave = Math.sin(idx * 0.8) * 30000;
    return {
      ...d,
      limit: Math.max(80000, Math.round(baseCeiling + wave)),
    };
  });

  // Custom tooltip content
  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload as any;
      
      // Parse data.dateStr or format nicely
      const dateParts = data.dateStr.split('-');
      const formattedDate = dateParts.length === 3 
        ? `${parseInt(dateParts[2], 10)} de Junio, ${dateParts[0]}` 
        : `Día ${data.day} de Junio, 2026`;

      return (
        <div className="bg-[#0f1423] text-white p-4 rounded-2xl shadow-2xl border border-indigo-500/20 text-xs font-sans space-y-2 min-w-[200px] pointer-events-none">
          <div className="border-b border-slate-800/60 pb-1.5">
            <span className="text-[9px] text-slate-400 block uppercase tracking-wider font-bold">Fecha de Gasto</span>
            <span className="font-semibold text-slate-100 text-[13px]">{formattedDate}</span>
          </div>

          <div className="space-y-1.5">
            <div>
              <span className="text-[9px] text-indigo-400 block uppercase tracking-wider font-bold">Monto Gastado</span>
              <span className="text-sm font-bold text-indigo-300 font-mono block">
                {formatCOP(data.amount)}
              </span>
            </div>

            <div className="flex items-center justify-between gap-4 border-t border-slate-800/30 pt-1.5 mt-1">
              <span className="text-[9px] text-emerald-400 uppercase tracking-wider font-bold">Límite Sugerido</span>
              <span className="text-xs font-bold text-emerald-400 font-mono">
                {formatCOP(data.limit)}
              </span>
            </div>
          </div>

          <div className="bg-[#1a1f35] px-2.5 py-1 rounded-lg text-[10px] text-slate-400 flex items-center justify-between">
            <span>Transacciones</span>
            <span className="font-bold text-white font-mono">{data.transactionsCount}</span>
          </div>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="bg-[#111625] rounded-3xl p-6 border border-[#1d2438] shadow-xl space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-slate-400">
            <Calendar className="w-4 h-4 text-indigo-400" />
            <h3 className="text-sm font-semibold text-slate-100">Actividad Diaria</h3>
          </div>
          <p className="text-xs text-slate-500">
            Comportamiento de gastos vs presupuesto diario ideal en Junio. Haz clic para filtrar.
          </p>
        </div>

        {/* Selected Day Reset Badge */}
        {selectedDay !== null && (
          <button
            id="reset-day-filter-btn"
            onClick={() => setSelectedDay(null)}
            className="self-start sm:self-center bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 hover:bg-indigo-500/20 text-xs font-medium px-2.5 py-1 rounded-full transition-colors flex items-center gap-1.5 cursor-pointer"
          >
            <span>Día {selectedDay} seleccionado</span>
            <span className="font-bold text-[14px] leading-none">&times;</span>
          </button>
        )}
      </div>

      {/* Recharts Container */}
      <div className="h-[260px] w-full font-mono text-[10px]" id="expenses-daily-barchart">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart
            data={enrichedData}
            margin={{ top: 15, right: 10, left: -20, bottom: 40 }}
            onClick={(state: any) => {
              if (state && state.activePayload && state.activePayload.length > 0) {
                const clickedData = state.activePayload[0].payload as DailySpending;
                // Toggle filter
                if (selectedDay === clickedData.day) {
                  setSelectedDay(null);
                } else {
                  setSelectedDay(clickedData.day);
                }
              }
            }}
          >
            <defs>
              <linearGradient id="colorReal" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#6366f1" stopOpacity={0.35}/>
                <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
              </linearGradient>
              <linearGradient id="colorLimit" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#10b981" stopOpacity={0.15}/>
                <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#1b2234" />
            <XAxis
              dataKey="day"
              axisLine={false}
              tickLine={false}
              stroke="#94a3b8"
              tickFormatter={(val) => `Jun ${val}`}
              height={50}
              label={{ 
                value: 'Días del Mes (Junio 2026)', 
                position: 'insideBottom', 
                offset: 5, 
                fill: '#94a3b8', 
                fontSize: 10, 
                fontWeight: 600,
                letterSpacing: '0.05em' 
              }}
            />
            <YAxis
              axisLine={false}
              tickLine={false}
              stroke="#475569"
              tickFormatter={(val) => {
                if (val >= 100000) return `$${(val / 1000).toFixed(0)}k`;
                if (val > 0) return `$${val / 1000}k`;
                return '$0';
              }}
            />
            <Tooltip content={<CustomTooltip />} cursor={{ stroke: '#312e81', strokeWidth: 1 }} />
            
            {/* Limit Line (Green) */}
            <Area
              type="monotone"
              dataKey="limit"
              name="Límite Sugerido"
              stroke="#10b981"
              strokeWidth={2}
              fillOpacity={1}
              fill="url(#colorLimit)"
              activeDot={false}
            />

            {/* Real Spending Line (Indigo) */}
            <Area
              type="monotone"
              dataKey="amount"
              name="Gasto Real"
              stroke="#6366f1"
              strokeWidth={3}
              fillOpacity={1}
              fill="url(#colorReal)"
              dot={{ r: 4, fill: '#818cf8', stroke: '#080c14', strokeWidth: 1.5 }}
              activeDot={{ r: 7, fill: '#4f46e5', stroke: '#ffffff', strokeWidth: 2 }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between text-[11px] text-slate-500 border-t border-slate-800/60 pt-3 gap-2">
        <span className="flex items-center gap-1.5">
          <span className="inline-block w-2.5 h-2.5 rounded-full bg-indigo-500" />
          <span>Línea Violeta: Gasto Real diario</span>
          <span className="inline-block w-2.5 h-2.5 rounded-full bg-emerald-500 ml-2" />
          <span>Línea Verde: Margen de presupuesto</span>
        </span>
        <span className="text-slate-600">Haz clic en un punto para filtrar por día</span>
      </div>
    </div>
  );
}

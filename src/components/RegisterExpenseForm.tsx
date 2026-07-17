import { useState, useEffect } from 'react';
import { 
  Plus, Check, ChevronRight, X, AlertTriangle, 
  HelpCircle, Sparkles, Clock, Landmark 
} from 'lucide-react';
import { Transaction, ExpenseCategory } from '../types';
import { CATEGORY_CONFIGS, formatCOP } from '../data';

interface RegisterExpenseFormProps {
  onAddTransaction: (tx: Omit<Transaction, 'id'>) => void;
  onCancel: () => void;
}

export default function RegisterExpenseForm({ onAddTransaction, onCancel }: RegisterExpenseFormProps) {
  // Form values
  const [amountInput, setAmountInput] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<ExpenseCategory | ''>('');
  const [date, setDate] = useState('2026-06-30'); // Default June 2026

  // UI state for verification walkthrough
  const [isVerifying, setIsVerifying] = useState(false);
  const [verificationError, setVerificationError] = useState<string | null>(null);
  const [showSuccessScreen, setShowSuccessScreen] = useState(false);

  // Suggested quick amounts (COP)
  const quickAmounts = [15000, 25000, 45000, 80000, 120000];

  // Suggested quick descriptions based on categories
  const suggestionsMap: Record<ExpenseCategory, string[]> = {
    'Alimentación': ['Almuerzo Corrientazo', 'Café Juan Valdez', 'Mercado de Carulla', 'Cena Hamburguesa'],
    'Transporte': ['Trayecto Cabify', 'Recarga TransMilenio', 'Peaje Autopista', 'Carrera de Taxi'],
    'Servicios públicos': ['Recibo de Energía', 'Plan Claro Móvil', 'Recibo de Gas Vanti', 'Internet Fibra ETB'],
    'Ropa y compras personales': ['Zapatos Arturo Calle', 'Camisa de algodón', 'Gorra deportiva', 'Perfume'],
    'Entretenimiento y ocio': ['Boleta de CineColombia', 'Mensualidad Streaming', 'Entrada Concierto', 'Salida Bar'],
  };

  // 30-second stopwatch simulated state
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => {
      setElapsedSeconds(prev => (prev >= 30 ? 30 : prev + 1));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const handleAmountChange = (val: string) => {
    // Only allow positive numbers
    const clean = val.replace(/[^0-9]/g, '');
    setAmountInput(clean);
  };

  const selectQuickAmount = (amt: number) => {
    setAmountInput(amt.toString());
  };

  const handleSave = () => {
    setVerificationError(null);

    // Parse values
    const numericAmount = parseInt(amountInput, 10);

    // Real-time validations
    if (!amountInput || isNaN(numericAmount) || numericAmount <= 0) {
      setVerificationError('Por favor ingresa un monto válido mayor a $0 COP.');
      return;
    }

    if (!description.trim() || description.trim().length < 3) {
      setVerificationError('La descripción es obligatoria y debe tener al menos 3 caracteres.');
      return;
    }

    if (!category) {
      setVerificationError('Selecciona una categoría para clasificar tu gasto.');
      return;
    }

    if (!date) {
      setVerificationError('La fecha de la transacción es requerida.');
      return;
    }

    // Trigger verification sequence (Simulated 30-second fast flow validation check)
    setIsVerifying(true);

    setTimeout(() => {
      setIsVerifying(false);
      setShowSuccessScreen(true);
      
      // Save actually after success screens
      setTimeout(() => {
        onAddTransaction({
          amount: numericAmount,
          description: description.trim(),
          category: category as ExpenseCategory,
          date: date
        });
      }, 1500); // Wait for the checkmark animation to build delight
    }, 1200); // Simulated delay to review correctness
  };

  return (
    <div className="max-w-2xl mx-auto">
      
      {/* SUCCESS SCREEN OVERLAY */}
      {showSuccessScreen ? (
        <div className="bg-[#111625] border border-emerald-500/20 rounded-3xl p-8 text-center space-y-6 shadow-2xl relative overflow-hidden">
          <div className="absolute top-0 right-0 w-48 h-48 bg-emerald-500/5 rounded-full blur-3xl pointer-events-none" />
          
          {/* Animated checkmark circle */}
          <div className="w-20 h-20 bg-emerald-500/10 border border-emerald-500/30 rounded-full flex items-center justify-center mx-auto text-emerald-400 shadow-lg shadow-emerald-500/10">
            <Check className="w-10 h-10 animate-bounce" />
          </div>

          <div className="space-y-2">
            <h3 className="text-2xl font-bold text-white tracking-tight">¡Gasto Registrado con Éxito!</h3>
            <p className="text-xs text-slate-400 max-w-md mx-auto leading-relaxed">
              Tus datos han sido validados e insertados correctamente en el panel consolidado de Junio.
            </p>
          </div>

          <div className="bg-[#090d16] p-4 rounded-2xl border border-slate-800 text-xs font-mono max-w-sm mx-auto space-y-1.5 text-slate-300 text-left">
            <div className="flex justify-between">
              <span className="text-slate-500">Descripción:</span>
              <span className="font-bold text-white">{description}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Monto:</span>
              <span className="font-bold text-emerald-400">{formatCOP(parseInt(amountInput, 10))}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Categoría:</span>
              <span className="font-bold text-indigo-400">{category}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Fecha:</span>
              <span>{date}</span>
            </div>
          </div>

          <div className="text-[10px] text-slate-500 italic">
            Redireccionando al dashboard en unos segundos...
          </div>
        </div>
      ) : (
        /* STANDARD REGISTRATION FORM */
        <div className="bg-[#111625] border border-[#1d2438] rounded-3xl p-6 sm:p-8 shadow-2xl space-y-6">
          
          {/* Form Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#1b2234] pb-5">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Clock className="w-5 h-5 text-indigo-400 animate-pulse" />
                <span className="text-[10px] font-bold tracking-widest uppercase text-indigo-400 font-mono">
                  Registro Express en Caliente
                </span>
              </div>
              <h3 className="text-xl font-bold text-white tracking-tight">Ingresa los Datos de Pago</h3>
            </div>

            {/* Simulated 30-second stopwatch */}
            <div className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border font-mono text-xs ${
              elapsedSeconds >= 25 
                ? 'bg-rose-500/10 border-rose-500/30 text-rose-400' 
                : 'bg-[#181f35] border-[#222a46] text-indigo-400'
            }`}>
              <span className="inline-block w-2 h-2 rounded-full bg-indigo-500 animate-ping" />
              <span>Tiempo transcurrido: {elapsedSeconds}s / 30s</span>
            </div>
          </div>

          {/* Verification Error */}
          {verificationError && (
            <div className="bg-rose-500/10 border border-rose-500/20 rounded-2xl p-4 flex items-start gap-3 text-xs text-rose-300">
              <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0" />
              <div>
                <span className="font-bold block">Error de Verificación:</span>
                <span>{verificationError}</span>
              </div>
            </div>
          )}

          <div className="space-y-5">
            
            {/* Amount (COP) */}
            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">
                Monto en Pesos Colombianos (COP) *
              </label>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-lg font-bold text-slate-500 font-mono">
                  $
                </span>
                <input
                  type="text"
                  placeholder="0"
                  value={amountInput}
                  onChange={(e) => handleAmountChange(e.target.value)}
                  disabled={isVerifying}
                  className="w-full bg-[#080c14] border-2 border-[#1e273e] focus:border-indigo-500/50 rounded-2xl pl-9 pr-24 py-4 text-2xl font-bold font-mono text-white placeholder-slate-600 focus:outline-none transition-all"
                />
                <span className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-500 font-mono uppercase">
                  Pesos COP
                </span>
              </div>

              {/* Quick selectors */}
              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                <span className="text-[10px] text-slate-500 uppercase font-semibold mr-1">Rápidos:</span>
                {quickAmounts.map(amt => (
                  <button
                    key={amt}
                    type="button"
                    onClick={() => selectQuickAmount(amt)}
                    disabled={isVerifying}
                    className="bg-[#1b2138] hover:bg-[#252f4c] text-slate-300 font-mono text-xs px-2.5 py-1 rounded-lg border border-[#2d395c] transition-colors cursor-pointer"
                  >
                    +{amt.toLocaleString('es-CO')}
                  </button>
                ))}
              </div>
            </div>

            {/* Category Selection Grid */}
            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">
                Categoría *
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                {Object.keys(CATEGORY_CONFIGS).map((catName) => {
                  const cat = catName as ExpenseCategory;
                  const config = CATEGORY_CONFIGS[cat];
                  const isSelected = category === cat;

                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => {
                        setCategory(cat);
                        // Pre-fill suggestion if description is empty or generic
                        if (!description && suggestionsMap[cat]) {
                          setDescription(suggestionsMap[cat][0]);
                        }
                      }}
                      disabled={isVerifying}
                      className={`flex flex-col items-center justify-center p-3 rounded-2xl border transition-all text-center cursor-pointer ${
                        isSelected 
                          ? 'bg-indigo-500/10 border-indigo-500/40 text-indigo-300' 
                          : 'bg-[#080c14] border-[#1e273e] text-slate-400 hover:border-slate-800'
                      }`}
                    >
                      <span className="text-xl mb-1.5">{config.emoji}</span>
                      <span className="text-[9px] font-bold uppercase tracking-wider truncate w-full">
                        {cat}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Description & suggestions */}
            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">
                Descripción del gasto *
              </label>
              <input
                type="text"
                placeholder="Ej. Almuerzo con amigos"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                disabled={isVerifying}
                className="w-full bg-[#080c14] border border-[#1e273e] focus:border-indigo-500/50 rounded-2xl px-4 py-3.5 text-sm text-slate-200 placeholder-slate-600 focus:outline-none transition-all"
              />

              {/* Suggestions row based on selected category */}
              {category && suggestionsMap[category] && (
                <div className="flex flex-wrap items-center gap-1.5 pt-1">
                  <span className="text-[10px] text-slate-500 uppercase font-semibold mr-1">Sugeridos:</span>
                  {suggestionsMap[category].map((sug) => (
                    <button
                      key={sug}
                      type="button"
                      onClick={() => setDescription(sug)}
                      disabled={isVerifying}
                      className="bg-[#151c31] hover:bg-[#1a233d] text-indigo-400 text-[10px] px-2.5 py-1 rounded-lg border border-indigo-500/10 transition-colors cursor-pointer"
                    >
                      {sug}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Date Picker */}
            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">
                Fecha de Transacción
              </label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                disabled={isVerifying}
                className="w-full bg-[#080c14] border border-[#1e273e] focus:border-indigo-500/50 rounded-2xl px-4 py-3 text-sm text-slate-200 font-mono focus:outline-none transition-all"
              />
            </div>

          </div>

          {/* Action Row */}
          <div className="flex items-center gap-3 border-t border-[#1b2234] pt-5">
            <button
              type="button"
              onClick={onCancel}
              disabled={isVerifying}
              className="w-1/3 bg-[#080c14] hover:bg-[#151c30] border border-[#1e273e] text-slate-400 py-3.5 rounded-2xl text-xs font-bold transition-all text-center cursor-pointer"
            >
              Cancelar
            </button>

            <button
              type="button"
              onClick={handleSave}
              disabled={isVerifying}
              className="flex-1 bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700 text-white font-bold py-3.5 rounded-2xl text-xs shadow-lg shadow-indigo-600/15 transition-all text-center cursor-pointer flex items-center justify-center gap-2"
            >
              {isVerifying ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  <span>Verificando y Guardando...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4 text-white" />
                  <span>Verificar & Guardar Gasto</span>
                </>
              )}
            </button>
          </div>

          <div className="bg-[#1c223c]/40 border border-indigo-500/10 rounded-2xl p-4 flex items-start gap-3">
            <HelpCircle className="w-5 h-5 text-indigo-400 shrink-0 mt-0.5" />
            <div className="text-[11px] text-slate-400 leading-normal">
              <strong>Simulación en 30s</strong>: Este asistente verifica que el monto sea un valor mayor a $0 COP, pre-clasifica el gasto con una de las categorías financieras oficiales y calcula el impacto en tiempo real.
            </div>
          </div>

        </div>
      )}
    </div>
  );
}

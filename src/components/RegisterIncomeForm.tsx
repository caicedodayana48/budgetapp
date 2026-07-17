import { useState, useEffect } from 'react';
import { 
  Check, AlertTriangle, HelpCircle, Sparkles, Clock, Landmark, Coins, ArrowRight 
} from 'lucide-react';
import { Transaction, IncomeCategory } from '../types';
import { formatCOP } from '../data';
import { motion } from 'motion/react';

interface RegisterIncomeFormProps {
  onAddTransaction: (tx: Omit<Transaction, 'id'>) => void;
  onCancel: () => void;
}

export default function RegisterIncomeForm({ onAddTransaction, onCancel }: RegisterIncomeFormProps) {
  // Form states
  const [amountInput, setAmountInput] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<IncomeCategory | ''>('');
  const [date, setDate] = useState('2026-06-30'); // Current date in default June 2026
  const [paymentMethod, setPaymentMethod] = useState<string>('Nequi');
  const [observations, setObservations] = useState('');

  // UI status states
  const [isSaving, setIsSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showSuccess, setShowSuccess] = useState(false);

  // Suggested quick amounts for income (COP)
  const quickAmounts = [200000, 500000, 800000, 1500000, 2500000];

  // Suggested quick descriptions based on categories
  const descriptionSuggestions: Record<IncomeCategory, string[]> = {
    'Salario': ['Pago quincena', 'Salario mensual', 'Nómina principal'],
    'Trabajo independiente': ['Proyecto web freelance', 'Asesoría técnica', 'Diseño de logo'],
    'Negocio': ['Venta de mercancía', 'Ingresos del local', 'Servicio prestado'],
    'Inversiones': ['Dividendos acciones', 'Rendimiento CDT', 'Intereses ganados'],
    'Regalo': ['Regalo de cumpleaños', 'Apoyo familiar', 'Aguinaldo'],
    'Bonificación': ['Bono por rendimiento', 'Bonificación anual', 'Premio de ventas'],
    'Reembolso': ['Devolución de compra', 'Reembolso de gastos viaje', 'Pago de préstamo'],
    'Otro': ['Venta de celular usado', 'Venta de computador', 'Venta garage'],
  };

  const handleAmountChange = (val: string) => {
    // Only allow positive numbers
    const clean = val.replace(/[^0-9]/g, '');
    setAmountInput(clean);
  };

  const selectQuickAmount = (amt: number) => {
    setAmountInput(amt.toString());
  };

  const handleSave = () => {
    setErrorMsg(null);
    const numericAmount = parseInt(amountInput, 10);

    // Business Rules / Validations
    if (!amountInput || isNaN(numericAmount) || numericAmount <= 0) {
      setErrorMsg('El valor del ingreso debe ser mayor a cero ($0 COP).');
      return;
    }

    if (!description.trim() || description.trim().length < 3) {
      setErrorMsg('La descripción es obligatoria (mínimo 3 caracteres).');
      return;
    }

    if (!category) {
      setErrorMsg('Por favor selecciona una categoría para el ingreso.');
      return;
    }

    if (!date) {
      setErrorMsg('La fecha del ingreso es requerida.');
      return;
    }

    if (!paymentMethod) {
      setErrorMsg('Por favor selecciona el medio de pago.');
      return;
    }

    // Trigger saving sequence with elegant loader
    setIsSaving(true);

    setTimeout(() => {
      setIsSaving(false);
      setShowSuccess(true);
      
      // Save actually after success animations
      setTimeout(() => {
        onAddTransaction({
          amount: numericAmount,
          description: description.trim(),
          category: category as IncomeCategory,
          date: date,
          type: 'income',
          paymentMethod: paymentMethod,
          observations: observations.trim() || undefined
        });
      }, 1500); // 1.5s delay to enjoy success feedback
    }, 1000);
  };

  // Real-time live format for Colombian Pesos (COP)
  const liveCOP = amountInput 
    ? parseInt(amountInput, 10).toLocaleString('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 })
    : '$ 0';

  return (
    <div className="max-w-2xl mx-auto" id="register-income-view">
      
      {/* SUCCESS SCREEN OVERLAY */}
      {showSuccess ? (
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="bg-[#111625] border border-emerald-500/20 rounded-3xl p-8 text-center space-y-6 shadow-2xl relative overflow-hidden"
        >
          <div className="absolute top-0 right-0 w-48 h-48 bg-emerald-500/5 rounded-full blur-3xl pointer-events-none" />
          
          {/* Animated checkmark circle */}
          <div className="w-20 h-20 bg-emerald-500/10 border border-emerald-500/30 rounded-full flex items-center justify-center mx-auto text-emerald-400 shadow-lg shadow-emerald-500/10">
            <Check className="w-10 h-10 animate-bounce" />
          </div>

          <div className="space-y-2">
            <h3 className="text-2xl font-bold text-white tracking-tight">✅ Ingreso registrado correctamente.</h3>
            <p className="text-xs text-slate-400 max-w-md mx-auto leading-relaxed">
              El presupuesto disponible ha sido aumentado y los indicadores del dashboard se han recalculado en tiempo real.
            </p>
          </div>

          <div className="bg-[#090d16] p-5 rounded-2xl border border-slate-800 text-xs font-mono max-w-sm mx-auto space-y-2 text-slate-300 text-left">
            <div className="flex justify-between border-b border-slate-800/60 pb-1.5">
              <span className="text-slate-500">Ingreso:</span>
              <span className="font-bold text-white truncate max-w-[180px]">{description}</span>
            </div>
            <div className="flex justify-between border-b border-slate-800/60 pb-1.5">
              <span className="text-slate-500">Monto COP:</span>
              <span className="font-bold text-emerald-400">+{formatCOP(parseInt(amountInput, 10))}</span>
            </div>
            <div className="flex justify-between border-b border-slate-800/60 pb-1.5">
              <span className="text-slate-500">Categoría:</span>
              <span className="font-bold text-indigo-400">{category}</span>
            </div>
            <div className="flex justify-between border-b border-slate-800/60 pb-1.5">
              <span className="text-slate-500">Medio de Pago:</span>
              <span className="font-semibold text-slate-200">{paymentMethod}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Fecha:</span>
              <span>{date}</span>
            </div>
          </div>

          <div className="text-[10px] text-slate-500 italic">
            Regresando al Dashboard automáticamente...
          </div>
        </motion.div>
      ) : (
        /* STANDARD REGISTRATION FORM */
        <div className="bg-[#111625] border border-[#1d2438] rounded-3xl p-6 sm:p-8 shadow-2xl space-y-6">
          
          {/* Form Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#1b2234] pb-5">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Coins className="w-5 h-5 text-emerald-400 animate-pulse" />
                <span className="text-[10px] font-bold tracking-widest uppercase text-emerald-400 font-mono bg-emerald-500/10 px-2 py-0.5 rounded-lg border border-emerald-500/10">
                  Nuevo Abono Mensual
                </span>
              </div>
              <h3 className="text-xl font-bold text-white tracking-tight">Registrar Nuevo Ingreso</h3>
            </div>

            <p className="text-slate-500 text-xs text-right hidden sm:block">
              Junio 2026 &bull; COP
            </p>
          </div>

          {/* Validation Error Message */}
          {errorMsg && (
            <motion.div 
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-rose-500/10 border border-rose-500/20 rounded-2xl p-4 flex items-start gap-3 text-xs text-rose-300"
            >
              <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0" />
              <div>
                <span className="font-bold block">Por favor verifica los campos:</span>
                <span>{errorMsg}</span>
              </div>
            </motion.div>
          )}

          <div className="space-y-5">
            
            {/* Amount (COP) */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">
                  Valor del ingreso (COP) *
                </label>
                {amountInput && (
                  <span className="text-xs font-bold text-emerald-400 font-mono transition-all animate-pulse">
                    {liveCOP}
                  </span>
                )}
              </div>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-lg font-bold text-slate-500 font-mono">
                  $
                </span>
                <input
                  type="text"
                  placeholder="0"
                  value={amountInput}
                  onChange={(e) => handleAmountChange(e.target.value)}
                  disabled={isSaving}
                  className="w-full bg-[#080c14] border-2 border-[#1e273e] focus:border-[#5B3DF5] focus:ring-1 focus:ring-[#5B3DF5] rounded-2xl pl-9 pr-24 py-4 text-2xl font-bold font-mono text-white placeholder-slate-600 focus:outline-none transition-all"
                  autoFocus
                />
                <span className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-500 font-mono uppercase">
                  Pesos COP
                </span>
              </div>

              {/* Quick selectors */}
              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                <span className="text-[10px] text-slate-500 uppercase font-semibold mr-1">Sugeridos:</span>
                {quickAmounts.map(amt => (
                  <button
                    key={amt}
                    type="button"
                    onClick={() => selectQuickAmount(amt)}
                    disabled={isSaving}
                    className="bg-[#1b2138] hover:bg-[#252f4c] text-slate-300 font-mono text-[11px] px-2.5 py-1 rounded-lg border border-[#2d395c] transition-all cursor-pointer"
                  >
                    +{amt.toLocaleString('es-CO')}
                  </button>
                ))}
              </div>
            </div>

            {/* Category selection */}
            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">
                Categoría *
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {(['Salario', 'Trabajo independiente', 'Negocio', 'Inversiones', 'Regalo', 'Bonificación', 'Reembolso', 'Otro'] as IncomeCategory[]).map((catName) => {
                  const isSelected = category === catName;
                  
                  // Map emojis for income categories
                  const emojis: Record<IncomeCategory, string> = {
                    'Salario': '💼',
                    'Trabajo independiente': '💻',
                    'Negocio': '📈',
                    'Inversiones': '📊',
                    'Regalo': '🎁',
                    'Bonificación': '🏆',
                    'Reembolso': '🔄',
                    'Otro': '🪙',
                  };

                  return (
                    <button
                      key={catName}
                      type="button"
                      onClick={() => {
                        setCategory(catName);
                        // Autocomplete suggestion if description is empty
                        if (!description && descriptionSuggestions[catName]) {
                          setDescription(descriptionSuggestions[catName][0]);
                        }
                      }}
                      disabled={isSaving}
                      className={`flex flex-col items-center justify-center p-3 rounded-2xl border transition-all text-center cursor-pointer ${
                        isSelected 
                          ? 'bg-[#5B3DF5]/10 border-[#5B3DF5] text-indigo-300 shadow-md' 
                          : 'bg-[#080c14] border-[#1e273e] text-slate-400 hover:border-slate-800'
                      }`}
                    >
                      <span className="text-lg mb-1">{emojis[catName]}</span>
                      <span className="text-[10px] font-bold tracking-wide truncate w-full">
                        {catName}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Description */}
            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">
                Descripción *
              </label>
              <input
                type="text"
                placeholder="Ej. Salario quincena, freelance, venta celular..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                disabled={isSaving}
                className="w-full bg-[#080c14] border border-[#1e273e] focus:border-[#5B3DF5] rounded-2xl px-4 py-3.5 text-sm text-slate-200 placeholder-slate-600 focus:outline-none transition-all"
              />

              {/* Description suggestions based on chosen category */}
              {category && descriptionSuggestions[category] && (
                <div className="flex flex-wrap items-center gap-1.5 pt-1">
                  <span className="text-[10px] text-slate-500 uppercase font-semibold mr-1">Rápidos:</span>
                  {descriptionSuggestions[category].map((sug) => (
                    <button
                      key={sug}
                      type="button"
                      onClick={() => setDescription(sug)}
                      disabled={isSaving}
                      className="bg-[#151c31] hover:bg-[#1a233d] text-[#5B3DF5] text-[10px] px-2.5 py-1 rounded-lg border border-[#5B3DF5]/10 transition-colors cursor-pointer"
                    >
                      {sug}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Date & Payment Method Row */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              
              {/* Date */}
              <div className="space-y-2">
                <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">
                  Fecha del ingreso *
                </label>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  disabled={isSaving}
                  className="w-full bg-[#080c14] border border-[#1e273e] focus:border-[#5B3DF5] rounded-2xl px-4 py-3 text-sm text-slate-200 font-mono focus:outline-none transition-all"
                />
              </div>

              {/* Payment Method dropdown */}
              <div className="space-y-2">
                <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">
                  Medio de pago *
                </label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  disabled={isSaving}
                  className="w-full bg-[#080c14] border border-[#1e273e] focus:border-[#5B3DF5] rounded-2xl px-4 py-3 text-sm text-slate-200 focus:outline-none transition-all cursor-pointer"
                >
                  <option value="Efectivo">Efectivo</option>
                  <option value="Cuenta bancaria">Cuenta bancaria</option>
                  <option value="Nequi">Nequi</option>
                  <option value="Daviplata">Daviplata</option>
                  <option value="Tarjeta">Tarjeta</option>
                  <option value="Otro">Otro</option>
                </select>
              </div>

            </div>

            {/* Observations (Optional TextArea) */}
            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">
                Observaciones (Opcional)
              </label>
              <textarea
                rows={3}
                placeholder="Agrega anotaciones adicionales sobre este ingreso..."
                value={observations}
                onChange={(e) => setObservations(e.target.value)}
                disabled={isSaving}
                className="w-full bg-[#080c14] border border-[#1e273e] focus:border-[#5B3DF5] rounded-2xl p-4 text-xs text-slate-200 placeholder-slate-600 focus:outline-none transition-all resize-none"
              />
            </div>

          </div>

          {/* Buttons Row */}
          <div className="flex items-center gap-3 border-t border-[#1b2234] pt-5">
            {/* Cancel Button */}
            <button
              type="button"
              onClick={onCancel}
              disabled={isSaving}
              className="w-1/3 bg-[#1e243a] hover:bg-[#28304f] border border-[#2f395c] text-slate-300 py-3.5 rounded-2xl text-xs font-bold transition-all text-center cursor-pointer"
            >
              Cancelar
            </button>

            {/* Save Button */}
            <button
              type="button"
              onClick={handleSave}
              disabled={isSaving}
              className="flex-1 bg-[#5B3DF5] hover:bg-[#482ee2] text-white font-bold py-3.5 rounded-2xl text-xs shadow-lg shadow-[#5B3DF5]/20 transition-all text-center cursor-pointer flex items-center justify-center gap-2 border border-[#5B3DF5]/10"
            >
              {isSaving ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  <span>Procesando Ingreso...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4 text-white" />
                  <span>Guardar ingreso</span>
                </>
              )}
            </button>
          </div>

          {/* Help disclaimer */}
          <div className="bg-[#1c223c]/40 border border-emerald-500/10 rounded-2xl p-4 flex items-start gap-3">
            <HelpCircle className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
            <div className="text-[11px] text-slate-400 leading-normal">
              <strong>Impacto en Presupuesto</strong>: Registrar este ingreso incrementará inmediatamente el saldo disponible y agregará un registro positivo de tipo verde en el historial de transacciones.
            </div>
          </div>

        </div>
      )}
    </div>
  );
}

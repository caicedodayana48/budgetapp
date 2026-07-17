import { 
  ArrowLeft, Edit2, Calendar, ShieldCheck, CreditCard, 
  Receipt, Copy, Check, Trash2, Save, X 
} from 'lucide-react';
import { useState } from 'react';
import { Transaction, ExpenseCategory, IncomeCategory } from '../types';
import { CATEGORY_CONFIGS, formatCOP } from '../data';

interface TransactionDetailProps {
  transaction: Transaction | null;
  onBack: () => void;
  onEdit: (id: string, updatedTx: Partial<Transaction>) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}

export default function TransactionDetail({ 
  transaction, 
  onBack, 
  onEdit, 
  onDelete 
}: TransactionDetailProps) {
  const [copied, setCopied] = useState(false);
  
  // Edit states
  const [isEditing, setIsEditing] = useState(false);
  const [editAmount, setEditAmount] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editCategory, setEditCategory] = useState('');
  const [editDate, setEditDate] = useState('');
  const [editPaymentMethod, setEditPaymentMethod] = useState('');
  const [editObservations, setEditObservations] = useState('');
  
  // Deleting state for confirmation
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  if (!transaction) {
    return (
      <div className="bg-[#111625] rounded-3xl p-10 border border-[#1d2438] text-center space-y-4">
        <p className="text-slate-400">No hay ninguna transacción seleccionada.</p>
        <button
          onClick={onBack}
          className="px-5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-semibold transition-all"
        >
          Volver al Dashboard
        </button>
      </div>
    );
  }

  const isIncome = transaction.type === 'income';

  // Toggle edit mode and populate inputs
  const startEditing = () => {
    setEditAmount(String(transaction.amount));
    setEditDescription(transaction.description);
    setEditCategory(transaction.category);
    setEditDate(transaction.date);
    setEditPaymentMethod(transaction.paymentMethod || '');
    setEditObservations(transaction.observations || '');
    setIsEditing(true);
    setErrorMsg('');
  };

  const cancelEditing = () => {
    setIsEditing(false);
    setErrorMsg('');
  };

  const handleSave = async () => {
    setErrorMsg('');
    const numericAmount = parseInt(editAmount, 10);
    
    if (isNaN(numericAmount) || numericAmount <= 0) {
      setErrorMsg('Por favor ingresa un monto válido mayor a $0 COP.');
      return;
    }
    if (!editDescription.trim()) {
      setErrorMsg('La descripción es obligatoria.');
      return;
    }
    if (!editCategory) {
      setErrorMsg('Selecciona una categoría.');
      return;
    }
    if (!editDate) {
      setErrorMsg('La fecha es requerida.');
      return;
    }

    try {
      setIsSaving(true);
      await onEdit(transaction.id, {
        amount: numericAmount,
        description: editDescription.trim(),
        category: editCategory as any,
        date: editDate,
        paymentMethod: editPaymentMethod.trim() || undefined,
        observations: editObservations.trim() || undefined
      });
      setIsEditing(false);
    } catch (err: any) {
      setErrorMsg(err.message || 'Error al guardar cambios.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async () => {
    try {
      setIsDeleting(true);
      await onDelete(transaction.id);
      setShowDeleteConfirm(false);
    } catch (err: any) {
      setErrorMsg(err.message || 'Error al eliminar transacción.');
      setIsDeleting(false);
    }
  };

  const categoryInfo = isIncome
    ? {
        emoji: editCategory === 'Salario' ? '💼' : '💰',
        color: 'text-emerald-400',
        bgColor: 'bg-emerald-500/10',
        borderColor: 'border-emerald-500/20',
        description: 'Ingreso recibido bajo la categoría ' + editCategory
      }
    : CATEGORY_CONFIGS[transaction.category as ExpenseCategory];

  // Map category to simulated payment method & status
  const cardEnding = transaction.id.charCodeAt(transaction.id.length - 1) % 2 === 0 ? '1777' : '5644';
  const cardName = isIncome 
    ? (transaction.paymentMethod || 'Nequi')
    : (cardEnding === '1777' ? 'OnePay Premium' : 'Mastercard Standard');
  
  const isPending = !isIncome && transaction.amount > 180000; // Simulated
  const statusLabel = isIncome ? 'RECIBIDO' : (isPending ? 'PENDING' : 'PAID');
  const statusColorClass = isIncome || !isPending
    ? 'text-[#22c55e] bg-[#22c55e]/10 border border-[#22c55e]/20'
    : 'text-[#f59e0b] bg-[#f59e0b]/10 border border-[#f59e0b]/20';

  const copyIdToClipboard = () => {
    navigator.clipboard.writeText(transaction.id);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const expenseCategories: ExpenseCategory[] = [
    'Alimentación',
    'Transporte',
    'Servicios públicos',
    'Ropa y compras personales',
    'Entretenimiento y ocio'
  ];

  const incomeCategories: IncomeCategory[] = [
    'Salario',
    'Trabajo independiente',
    'Negocio',
    'Inversiones',
    'Regalo',
    'Bonificación',
    'Reembolso',
    'Otro'
  ];

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      
      {/* Action Bars & Navigation */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <button
          onClick={onBack}
          disabled={isSaving || isDeleting}
          className="flex items-center gap-2 text-xs font-bold text-slate-400 hover:text-white transition-colors py-2 px-3 bg-[#111625] border border-[#1d2438] rounded-xl self-start disabled:opacity-50"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Volver al listado</span>
        </button>

        <div className="flex items-center gap-2.5 self-end">
          {isEditing ? (
            <>
              <button
                onClick={handleSave}
                disabled={isSaving}
                className="flex items-center gap-1.5 text-xs font-bold text-emerald-400 hover:text-emerald-300 transition-colors py-2 px-3.5 bg-emerald-500/10 border border-emerald-500/20 rounded-xl cursor-pointer disabled:opacity-50"
              >
                <Save className="w-4 h-4" />
                <span>{isSaving ? 'Guardando...' : 'Guardar'}</span>
              </button>
              
              <button
                onClick={cancelEditing}
                disabled={isSaving}
                className="flex items-center gap-1.5 text-xs font-bold text-slate-400 hover:text-white transition-colors py-2 px-3 bg-[#111625] border border-[#1d2438] rounded-xl cursor-pointer disabled:opacity-50"
              >
                <X className="w-4 h-4" />
                <span>Cancelar</span>
              </button>
            </>
          ) : (
            <>
              <button
                onClick={startEditing}
                disabled={isSaving || isDeleting}
                className="flex items-center gap-1.5 text-xs font-bold text-indigo-400 hover:text-indigo-300 transition-colors py-2 px-3 bg-indigo-500/10 border border-indigo-500/20 rounded-xl cursor-pointer"
              >
                <Edit2 className="w-4 h-4" />
                <span>Editar {isIncome ? 'ingreso' : 'gasto'}</span>
              </button>

              <button
                onClick={() => setShowDeleteConfirm(true)}
                disabled={isSaving || isDeleting}
                className="flex items-center gap-1.5 text-xs font-bold text-rose-400 hover:text-rose-300 transition-colors py-2 px-3 bg-rose-500/10 border border-rose-500/20 rounded-xl cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
                <span>Eliminar</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Delete Confirmation Overlay Modal styled nicely with Tailwind */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm">
          <div className="bg-[#111625] border border-[#1d2438] rounded-3xl p-6 max-w-sm w-full space-y-5 shadow-2xl relative overflow-hidden">
            <div className="absolute top-0 inset-x-0 h-1 bg-rose-500" />
            <div className="w-12 h-12 rounded-2xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-center text-rose-400 mx-auto">
              <Trash2 className="w-5 h-5" />
            </div>
            <div className="text-center space-y-2">
              <h4 className="text-white font-bold text-base">¿Eliminar esta transacción?</h4>
              <p className="text-xs text-slate-400 leading-relaxed">
                Esta acción no se puede deshacer. Se eliminará permanentemente de tu presupuesto.
              </p>
            </div>
            <div className="flex gap-3">
              <button
                onClick={handleDelete}
                disabled={isDeleting}
                className="flex-1 py-3 bg-rose-600 hover:bg-rose-500 disabled:bg-rose-600/50 text-white font-bold text-xs rounded-xl cursor-pointer transition-colors"
              >
                {isDeleting ? 'Eliminando...' : 'Sí, eliminar'}
              </button>
              <button
                onClick={() => setShowDeleteConfirm(false)}
                disabled={isDeleting}
                className="flex-1 py-3 bg-[#161c2e] hover:bg-[#1f2740] text-slate-300 font-bold text-xs rounded-xl cursor-pointer border border-[#1d2438] transition-colors"
              >
                Cancelar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Error Message */}
      {errorMsg && (
        <div className="p-3.5 bg-rose-500/10 border border-rose-500/20 rounded-xl text-xs text-rose-400 font-medium">
          ⚠️ {errorMsg}
        </div>
      )}

      {/* Premium Digital Receipt style Container */}
      <div className="relative bg-[#111625] border border-[#1d2438] rounded-3xl shadow-2xl overflow-hidden p-8">
        {/* Top visual glow */}
        <div className="absolute top-0 inset-x-0 h-1.5 bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500" />
        
        {/* Background ambient light */}
        <div className="absolute right-0 bottom-0 w-48 h-48 bg-indigo-500/5 rounded-full blur-3xl pointer-events-none" />

        <div className="space-y-6">
          
          {/* Ticket Header */}
          <div className="flex justify-between items-start border-b border-dashed border-slate-800 pb-6">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Receipt className="w-5 h-5 text-indigo-400" />
                <span className="text-[10px] uppercase font-bold tracking-widest text-indigo-400 font-mono">Comprobante Digital</span>
              </div>
              <h3 className="text-lg font-bold text-white tracking-tight">
                {isIncome ? 'Detalle del Ingreso' : 'Detalle del Gasto'}
              </h3>
            </div>
            
            {/* Status Pill */}
            <span className={`px-3 py-1 rounded-full text-[10px] font-bold tracking-wider ${statusColorClass}`}>
              {statusLabel}
            </span>
          </div>

          {/* Large Amount Input or Text */}
          <div className="text-center py-6 space-y-1.5 bg-[#090d16]/60 rounded-2xl border border-slate-800/80">
            <span className="text-[11px] text-slate-500 font-medium uppercase tracking-wider block">Monto de la Transacción</span>
            
            {isEditing ? (
              <div className="max-w-[240px] mx-auto flex items-center bg-[#111625] border border-[#1d2438] rounded-xl px-3 py-1.5 focus-within:border-indigo-500/50">
                <span className="text-slate-400 font-bold text-lg mr-1.5">$</span>
                <input
                  type="text"
                  value={editAmount}
                  onChange={(e) => {
                    const clean = e.target.value.replace(/[^0-9]/g, '');
                    setEditAmount(clean);
                  }}
                  className="w-full bg-transparent text-xl font-bold font-mono text-white focus:outline-none"
                  placeholder="0"
                />
                <span className="text-slate-500 font-bold text-[10px] ml-1.5">COP</span>
              </div>
            ) : (
              <div className={`text-4xl font-extrabold font-mono tracking-tight select-all ${isIncome ? 'text-emerald-400' : 'text-white'}`}>
                {isIncome ? '+' : ''}{formatCOP(transaction.amount)}
              </div>
            )}

            <div className="text-[10px] text-slate-500">
              {isIncome ? 'Aumenta tu presupuesto mensual disponible' : 'Cargado a tu balance disponible'}
            </div>
          </div>

          {/* Metadata Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-5 gap-x-8 text-xs pt-2">
            
            {/* Description */}
            <div className="space-y-1.5">
              <span className="text-slate-500 uppercase tracking-wider font-semibold text-[10px] block">Descripción</span>
              {isEditing ? (
                <input
                  type="text"
                  value={editDescription}
                  onChange={(e) => setEditDescription(e.target.value)}
                  className="w-full bg-[#161c2e] p-2.5 rounded-xl border border-slate-800 text-slate-200 font-medium text-xs focus:outline-none focus:border-indigo-500/50"
                  placeholder="ej. Almuerzo o Salario"
                />
              ) : (
                <span className="text-slate-200 font-medium block text-sm bg-[#161c2e] p-2.5 rounded-xl border border-slate-800">
                  {transaction.description}
                </span>
              )}
            </div>

            {/* Category selection */}
            <div className="space-y-1.5">
              <span className="text-slate-500 uppercase tracking-wider font-semibold text-[10px] block">
                {isIncome ? 'Categoría de Ingreso' : 'Categoría de Gasto'}
              </span>
              {isEditing ? (
                <select
                  value={editCategory}
                  onChange={(e) => setEditCategory(e.target.value)}
                  className="w-full bg-[#161c2e] p-2.5 rounded-xl border border-slate-800 text-slate-200 font-medium text-xs focus:outline-none focus:border-indigo-500/50 cursor-pointer"
                >
                  <option value="">Seleccione una categoría</option>
                  {isIncome ? (
                    incomeCategories.map((cat) => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))
                  ) : (
                    expenseCategories.map((cat) => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))
                  )}
                </select>
              ) : (
                <div className="flex items-center gap-2 bg-[#161c2e] p-2.5 rounded-xl border border-slate-800">
                  <span className="text-lg">{categoryInfo?.emoji || '💰'}</span>
                  <div>
                    <span className="text-slate-200 font-medium block">{transaction.category}</span>
                    <span className="text-[9px] text-slate-500 block truncate max-w-[200px]">
                      {categoryInfo?.description || 'Categoría de transacción'}
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Date */}
            <div className="space-y-1.5">
              <span className="text-slate-500 uppercase tracking-wider font-semibold text-[10px] block">Fecha de Registro</span>
              {isEditing ? (
                <input
                  type="date"
                  value={editDate}
                  onChange={(e) => setEditDate(e.target.value)}
                  className="w-full bg-[#161c2e] p-2.5 rounded-xl border border-slate-800 text-slate-300 font-mono text-xs focus:outline-none focus:border-indigo-500/50"
                />
              ) : (
                <div className="flex items-center gap-2.5 bg-[#161c2e]/50 p-2.5 rounded-xl border border-slate-800/60 font-mono text-slate-300">
                  <Calendar className="w-4 h-4 text-slate-400" />
                  <span>{transaction.date}</span>
                </div>
              )}
            </div>

            {/* Payment Method */}
            <div className="space-y-1.5">
              <span className="text-slate-500 uppercase tracking-wider font-semibold text-[10px] block">
                {isIncome ? 'Medio de Recibo' : 'Método de Pago'}
              </span>
              {isEditing ? (
                <input
                  type="text"
                  value={editPaymentMethod}
                  onChange={(e) => setEditPaymentMethod(e.target.value)}
                  className="w-full bg-[#161c2e] p-2.5 rounded-xl border border-slate-800 text-slate-300 font-mono text-xs focus:outline-none focus:border-indigo-500/50"
                  placeholder="ej. Nequi, Mastercard"
                />
              ) : (
                <div className="flex items-center gap-2.5 bg-[#161c2e]/50 p-2.5 rounded-xl border border-slate-800/60 font-mono text-slate-300">
                  <CreditCard className="w-4 h-4 text-slate-400" />
                  <span className="truncate">
                    {transaction.paymentMethod || cardName}
                  </span>
                </div>
              )}
            </div>

            {/* Observations */}
            <div className="space-y-1.5 sm:col-span-2">
              <span className="text-slate-500 uppercase tracking-wider font-semibold text-[10px] block">Observaciones</span>
              {isEditing ? (
                <textarea
                  value={editObservations}
                  onChange={(e) => setEditObservations(e.target.value)}
                  rows={2}
                  className="w-full bg-[#161c2e] p-2.5 rounded-xl border border-slate-800 text-slate-300 text-xs focus:outline-none focus:border-indigo-500/50 whitespace-pre-wrap"
                  placeholder="Notas adicionales..."
                />
              ) : (
                transaction.observations && (
                  <span className="text-slate-300 block bg-[#161c2e]/40 p-3 rounded-xl border border-slate-800/80 whitespace-pre-wrap leading-relaxed">
                    {transaction.observations}
                  </span>
                )
              )}
            </div>

          </div>

          {/* Secure transaction token */}
          <div className="border-t border-slate-800/80 pt-6 flex flex-col sm:flex-row items-center justify-between text-[11px] gap-3">
            <div className="flex items-center gap-1.5 text-slate-500">
              <ShieldCheck className="w-4 h-4 text-emerald-500" />
              <span>Transacción verificada por OnePay Security</span>
            </div>
            
            <div className="flex items-center gap-1 bg-[#1a2033] border border-slate-800 rounded-lg px-2 py-1 text-[10px] font-mono text-slate-400 shrink-0">
              <span className="truncate max-w-[120px]">ID: {transaction.id}</span>
              <button 
                onClick={copyIdToClipboard}
                className="p-1 hover:text-white transition-colors cursor-pointer"
                title="Copiar ID de transacción"
              >
                {copied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
              </button>
            </div>
          </div>

        </div>

        {/* Decorative ticket side cuts */}
        <div className="absolute left-[-8px] top-1/2 -translate-y-1/2 w-4 h-8 bg-[#080c14] rounded-r-full border-r border-[#1d2438] pointer-events-none" />
        <div className="absolute right-[-8px] top-1/2 -translate-y-1/2 w-4 h-8 bg-[#080c14] rounded-l-full border-l border-[#1d2438] pointer-events-none" />
      </div>

      {/* Step prompt context card */}
      <div className="bg-indigo-500/5 border border-indigo-500/10 p-4 rounded-2xl flex items-center gap-3">
        <span className="text-lg font-bold text-indigo-400">⚡</span>
        <p className="text-[11px] text-slate-400 leading-normal">
          <strong>Persistencia en Tiempo Real</strong>: Los cambios que realices o la eliminación del registro se guardan instantáneamente en tu base de datos de Firestore.
        </p>
      </div>
    </div>
  );
}

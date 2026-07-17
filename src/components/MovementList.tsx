import { useState } from 'react';
import { Search, ArrowUpDown, MoreVertical, ChevronDown } from 'lucide-react';
import { Transaction, ExpenseCategory } from '../types';
import { CATEGORY_CONFIGS, formatCOP } from '../data';
import { motion, AnimatePresence } from 'motion/react';

interface MovementListProps {
  transactions: Transaction[];
  selectedCategory: ExpenseCategory | null;
  setSelectedCategory: (category: ExpenseCategory | null) => void;
  selectedDay: number | null;
  setSelectedDay: (day: number | null) => void;
  onSelectTransaction?: (tx: Transaction) => void;
  onViewAll?: () => void;
  initialShowAll?: boolean;
}

// Custom styles for Type badges to look EXACTLY like the mockup badges
const typeBadgeStyles: Record<
  ExpenseCategory,
  { text: string; bg: string }
> = {
  'Alimentación': { text: 'text-[#d97706]', bg: 'bg-[#ffb020]/10' },
  'Transporte': { text: 'text-[#38bdf8]', bg: 'bg-[#38bdf8]/10' },
  'Servicios públicos': { text: 'text-[#34d399]', bg: 'bg-[#10b981]/10' },
  'Ropa y compras personales': { text: 'text-[#a78bfa]', bg: 'bg-[#a78bfa]/10' },
  'Entretenimiento y ocio': { text: 'text-[#f472b6]', bg: 'bg-[#f472b6]/10' },
};

// Map each transaction to a person or business to generate realistic initials and initials avatar
const getTransactionMeta = (description: string, id: string) => {
  // Static map or deterministic generator
  const charCodeSum = id.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
  const avatars = [
    { initials: 'GW', name: 'Gloria White', status: 'Paid', statusColor: 'text-[#22c55e] bg-[#22c55e]/10 border border-[#22c55e]/20', avatarBg: 'from-amber-400 to-orange-500' },
    { initials: 'MR', name: 'Markus Reines', status: 'Pending', statusColor: 'text-[#f59e0b] bg-[#f59e0b]/10 border border-[#f59e0b]/20', avatarBg: 'from-indigo-400 to-indigo-600' },
    { initials: 'OR', name: 'Olesya R.', status: 'Paid', statusColor: 'text-[#22c55e] bg-[#22c55e]/10 border border-[#22c55e]/20', avatarBg: 'from-pink-400 to-rose-600' },
    { initials: 'AS', name: 'Anna Smith', status: 'Canceled', statusColor: 'text-[#94a3b8] bg-[#94a3b8]/10 border border-[#94a3b8]/20', avatarBg: 'from-sky-400 to-blue-600' },
    { initials: 'DC', name: 'Dayana Caicedo', status: 'Paid', statusColor: 'text-[#22c55e] bg-[#22c55e]/10 border border-[#22c55e]/20', avatarBg: 'from-teal-400 to-emerald-600' },
  ];
  return avatars[charCodeSum % avatars.length];
};

export default function MovementList({
  transactions,
  selectedCategory,
  setSelectedCategory,
  selectedDay,
  setSelectedDay,
  onSelectTransaction,
  onViewAll,
  initialShowAll,
}: MovementListProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [showAll, setShowAll] = useState(initialShowAll ?? false);

  // Filter based on search query, category, and selected day
  const filteredTransactions = transactions.filter((tx) => {
    const matchesSearch = tx.description.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = selectedCategory ? tx.category === selectedCategory : true;
    
    const txDay = new Date(tx.date).getDate();
    const matchesDay = selectedDay ? txDay === selectedDay : true;
    
    return matchesSearch && matchesCategory && matchesDay;
  });

  // Limit to 5 by default, unless "showAll" is toggled or there is an active filter/search
  const hasActiveFilter = searchTerm !== '' || selectedCategory !== null || selectedDay !== null;
  const displayTransactions = (showAll || hasActiveFilter) 
    ? filteredTransactions 
    : filteredTransactions.slice(0, 5);

  const totalFilteredAmount = filteredTransactions.reduce((acc, tx) => acc + tx.amount, 0);

  // Format date: DD/MM/YY
  const formatDateTable = (dateStr: string) => {
    const parts = dateStr.split('-');
    if (parts.length === 3) {
      // Return DD/MM/YY
      return `${parts[2]}/${parts[1]}/${parts[0].slice(2)}`;
    }
    return dateStr;
  };

  return (
    <div className="bg-[#111625] rounded-3xl p-6 border border-[#1d2438] shadow-xl space-y-5">
      
      {/* List Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h3 className="text-lg font-semibold text-slate-100 font-sans tracking-tight">
            Últimos Movimientos
          </h3>
          <p className="text-xs text-slate-500">
            Lista de transacciones de tu presupuesto mensual
          </p>
        </div>

        {/* Search Bar & Dropdown Menu */}
        <div className="flex items-center gap-3">
          <div className="relative w-48 sm:w-60">
            <Search className="absolute left-3 top-2.5 w-3.5 h-3.5 text-slate-500" />
            <input
              id="search-transactions-input"
              type="text"
              placeholder="Search..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-[#1a2035]/60 border border-[#1e273e] rounded-xl text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 transition-all"
            />
          </div>

          <div className="flex items-center gap-1.5 px-3 py-2 bg-[#1a2035]/60 border border-[#1e273e] rounded-xl text-xs text-slate-400 font-semibold cursor-pointer">
            <span>This week</span>
            <ChevronDown className="w-3.5 h-3.5 text-slate-500" />
          </div>
        </div>
      </div>

      {/* Active filters indicators */}
      {hasActiveFilter && (
        <div className="flex flex-wrap items-center gap-2 bg-[#151c30] p-3 rounded-xl border border-[#212c4b]">
          <span className="text-[10px] text-slate-500 uppercase tracking-wider font-bold mr-1">Filtros Activos:</span>
          {selectedCategory && (
            <button
              onClick={() => setSelectedCategory(null)}
              className="bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-400 border border-indigo-500/20 text-[10px] px-2.5 py-1 rounded-lg flex items-center gap-1 font-medium transition-colors cursor-pointer"
            >
              <span>{CATEGORY_CONFIGS[selectedCategory].emoji} {selectedCategory}</span>
              <span className="font-bold text-[11px]">&times;</span>
            </button>
          )}
          {selectedDay && (
            <button
              onClick={() => setSelectedDay(null)}
              className="bg-sky-500/10 hover:bg-sky-500/20 text-sky-400 border border-sky-500/20 text-[10px] px-2.5 py-1 rounded-lg flex items-center gap-1 font-medium transition-colors cursor-pointer"
            >
              <span>Día {selectedDay}</span>
              <span className="font-bold text-[11px]">&times;</span>
            </button>
          )}
          {searchTerm && (
            <button
              onClick={() => setSearchTerm('')}
              className="bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 text-[10px] px-2.5 py-1 rounded-lg flex items-center gap-1 font-medium transition-colors cursor-pointer"
            >
              <span>"{searchTerm}"</span>
              <span className="font-bold text-[11px]">&times;</span>
            </button>
          )}
          
          <div className="ml-auto text-xs font-mono font-bold text-slate-300">
            Filtrado: {formatCOP(totalFilteredAmount)}
          </div>
        </div>
      )}

      {/* High Fidelity Table exactly matching mockup layout */}
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse min-w-[600px]">
          <thead>
            <tr className="border-b border-[#1d2438] text-slate-500 text-[11px] uppercase tracking-wider font-semibold">
              <th className="py-3 px-4">Nombre</th>
              <th className="py-3 px-4">Monto</th>
              <th className="py-3 px-4">Fecha</th>
              <th className="py-3 px-4">Categoría</th>
              <th className="py-3 px-4 text-center">Estado</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#182033]/60 text-xs">
            <AnimatePresence initial={false}>
              {displayTransactions.length > 0 ? (
                displayTransactions.map((tx) => {
                  const isIncome = tx.type === 'income';
                  const meta = getTransactionMeta(tx.description, tx.id);
                  const badge = isIncome
                    ? { text: 'text-emerald-400 bg-emerald-500/10 border border-emerald-500/20', bg: 'bg-emerald-500/10' }
                    : (typeBadgeStyles[tx.category as ExpenseCategory] || { text: 'text-slate-400', bg: 'bg-slate-500/10' });
                  
                  const displayInitials = isIncome
                    ? (tx.category === 'Salario' ? '💵' : '💰')
                    : meta.initials;
                  
                  const displayAvatarBg = isIncome
                    ? 'from-emerald-500/20 to-teal-500/20 border border-emerald-500/30'
                    : `bg-gradient-to-tr ${meta.avatarBg}`;
                  
                  const displayAmountClass = isIncome
                    ? 'text-emerald-400 font-mono font-bold'
                    : 'text-slate-100 font-mono font-bold';
                  
                  const displayAmount = isIncome
                    ? `+ ${formatCOP(tx.amount)}`
                    : formatCOP(tx.amount);
                  
                  const displayStatus = isIncome ? 'Recibido' : meta.status;
                  const displayStatusColor = isIncome
                    ? 'text-emerald-400 bg-emerald-500/10 border border-emerald-500/20'
                    : meta.statusColor;

                  return (
                    <motion.tr
                      key={tx.id}
                      layoutId={tx.id}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.2 }}
                      onClick={() => onSelectTransaction?.(tx)}
                      className="hover:bg-[#1a2138]/60 transition-colors cursor-pointer group"
                      title="Haz clic para ver el detalle de la transacción"
                    >
                      {/* Name with Avatar */}
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <div className={`w-9 h-9 rounded-full ${isIncome ? 'bg-gradient-to-tr ' + displayAvatarBg : 'bg-gradient-to-tr ' + meta.avatarBg} flex items-center justify-center font-bold text-white text-[11px] shadow-sm shrink-0`}>
                            {displayInitials}
                          </div>
                          <div>
                            <span className="font-bold text-slate-200 block truncate max-w-[180px]">
                              {tx.description}
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* Amount */}
                      <td className={`py-3.5 px-4 ${displayAmountClass}`}>
                        {displayAmount}
                      </td>

                      {/* Date */}
                      <td className="py-3.5 px-4 font-mono text-slate-400">
                        {formatDateTable(tx.date)}
                      </td>

                      {/* Type Badge */}
                      <td className="py-3.5 px-4">
                        <span className={`inline-flex items-center px-2.5 py-1 rounded-lg text-[10px] font-bold tracking-wide uppercase ${isIncome ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : badge.bg + ' ' + badge.text}`}>
                          {tx.category}
                        </span>
                      </td>

                      {/* Status Badge */}
                      <td className="py-3.5 px-4 text-center">
                        <span className={`inline-flex items-center justify-center px-3 py-1 rounded-lg text-[10px] font-bold tracking-wider uppercase min-w-[75px] ${displayStatusColor}`}>
                          {displayStatus}
                        </span>
                      </td>
                    </motion.tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-slate-500 font-medium">
                    No se encontraron transacciones con los criterios seleccionados.
                  </td>
                </tr>
              )}
            </AnimatePresence>
          </tbody>
        </table>
      </div>

      {/* Show All Toggle button inside elegant layout */}
      {!hasActiveFilter && filteredTransactions.length > 5 && (
        <div className="pt-2 flex justify-center">
          <button
            onClick={() => {
              if (onViewAll) {
                onViewAll();
              } else {
                setShowAll(!showAll);
              }
            }}
            className="text-xs font-semibold bg-[#1a2035] hover:bg-[#202741] text-indigo-400 border border-[#252f4c] py-2 px-4 rounded-xl transition-all cursor-pointer flex items-center gap-1"
          >
            <span>
              {onViewAll 
                ? `Ver todo (${filteredTransactions.length})` 
                : (showAll ? 'Mostrar menos' : `Ver todo (${filteredTransactions.length})`)}
            </span>
            <ArrowUpDown className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}

import { PieChart, ListFilter } from 'lucide-react';
import { Transaction, ExpenseCategory, CategoryDetail } from '../types';
import { CATEGORY_CONFIGS, formatCOP } from '../data';

interface CategoryBreakdownProps {
  transactions: Transaction[];
  monthlyBudget: number;
  selectedCategory: ExpenseCategory | null;
  setSelectedCategory: (category: ExpenseCategory | null) => void;
}

const darkCategoryStyles: Record<
  ExpenseCategory,
  { text: string; bg: string; border: string }
> = {
  'Alimentación': { text: 'text-amber-400', bg: 'bg-amber-500/10', border: 'border-amber-500/20' },
  'Transporte': { text: 'text-sky-400', bg: 'bg-sky-500/10', border: 'border-sky-500/20' },
  'Servicios públicos': { text: 'text-emerald-400', bg: 'bg-emerald-500/10', border: 'border-emerald-500/20' },
  'Ropa y compras personales': { text: 'text-indigo-400', bg: 'bg-indigo-500/10', border: 'border-indigo-500/20' },
  'Entretenimiento y ocio': { text: 'text-rose-400', bg: 'bg-rose-500/10', border: 'border-rose-500/20' },
};

export default function CategoryBreakdown({
  transactions,
  monthlyBudget,
  selectedCategory,
  setSelectedCategory,
}: CategoryBreakdownProps) {
  
  // Calculate aggregate stats for each category
  const totalSpentAll = transactions.reduce((sum, tx) => sum + tx.amount, 0);

  const categories = Object.keys(CATEGORY_CONFIGS) as ExpenseCategory[];

  const categoryDetails: CategoryDetail[] = categories.map((cat) => {
    const config = CATEGORY_CONFIGS[cat];
    const categoryTx = transactions.filter((tx) => tx.category === cat);
    const totalSpent = categoryTx.reduce((sum, tx) => sum + tx.amount, 0);
    const percentageOfBudget = monthlyBudget > 0 ? (totalSpent / monthlyBudget) * 100 : 0;

    return {
      name: cat,
      emoji: config.emoji,
      color: config.color,
      bgColor: config.bgColor,
      borderColor: config.borderColor,
      totalSpent,
      percentageOfBudget,
    };
  });

  return (
    <div className="bg-slate-900/50 rounded-3xl p-6 border border-slate-800 shadow-xl space-y-4">
      <div className="space-y-1">
        <div className="flex items-center gap-2 text-slate-400">
          <PieChart className="w-4 h-4 text-indigo-400" />
          <h3 className="text-sm font-semibold text-slate-100 font-sans">Gastos por Categoría</h3>
        </div>
        <p className="text-xs text-slate-400">
          Haz clic en una categoría para filtrar todo el dashboard.
        </p>
      </div>

      {/* Grid of Categories */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-3" id="categories-breakdown-container">
        {categoryDetails.map((cat) => {
          const isSelected = selectedCategory === cat.name;
          const styles = darkCategoryStyles[cat.name];
          
          // Percentage of total expenditures, not budget
          const percentageOfTotal = totalSpentAll > 0 
            ? Math.round((cat.totalSpent / totalSpentAll) * 100) 
            : 0;
            
          return (
            <button
              id={`cat-filter-btn-${cat.name.replace(/\s+/g, '-').toLowerCase()}`}
              key={cat.name}
              onClick={() => {
                if (selectedCategory === cat.name) {
                  setSelectedCategory(null);
                } else {
                  setSelectedCategory(cat.name);
                }
              }}
              className={`w-full text-left p-4 rounded-2xl border transition-all duration-200 flex flex-col gap-2.5 cursor-pointer relative overflow-hidden group ${
                isSelected
                  ? `${styles.bg} ${styles.border} ring-2 ring-indigo-500/20 shadow-sm`
                  : 'bg-slate-950/40 border-slate-800/60 hover:bg-slate-900/60 hover:border-slate-700'
              }`}
            >
              <div className="flex items-center justify-between w-full">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className={`w-8 h-8 rounded-lg ${styles.bg} border ${styles.border} flex items-center justify-center text-md shrink-0`}>
                    {cat.emoji}
                  </span>
                  <span className="font-bold text-slate-200 text-xs truncate">
                    {cat.name}
                  </span>
                </div>
                <div className="text-right">
                  <span className="font-bold font-mono text-xs text-slate-100 block">
                    {formatCOP(cat.totalSpent)}
                  </span>
                  <span className="text-[9px] text-slate-500 font-semibold block">
                    {percentageOfTotal}% del total gastado
                  </span>
                </div>
              </div>

              {/* Progress bar */}
              <div className="space-y-1">
                <div className="flex justify-between items-center text-[10px]">
                  <span className="text-slate-500 font-medium">Uso del presupuesto asignado:</span>
                  <span className="font-semibold text-slate-400 font-mono">
                    {cat.percentageOfBudget.toFixed(1)}%
                  </span>
                </div>
                <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      cat.percentageOfBudget >= 25 
                        ? 'bg-amber-500' 
                        : 'bg-indigo-500'
                    }`}
                    style={{ width: `${Math.min(100, cat.percentageOfBudget)}%` }}
                  />
                </div>
              </div>

              {/* Reset indicator check */}
              {isSelected && (
                <span className="absolute top-2 right-2 bg-indigo-500 text-white p-0.5 rounded-full text-[8px] flex items-center justify-center w-4 h-4 shadow-sm font-bold">
                  &times;
                </span>
              )}
            </button>
          );
        })}
      </div>

      {selectedCategory && (
        <button
          id="remove-all-category-filters"
          onClick={() => setSelectedCategory(null)}
          className="w-full py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
        >
          <ListFilter className="w-3.5 h-3.5" />
          <span>Ver todas las categorías</span>
        </button>
      )}
    </div>
  );
}

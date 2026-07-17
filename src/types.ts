export interface Transaction {
  id: string;
  amount: number;
  category: ExpenseCategory | IncomeCategory;
  date: string; // ISO date format "YYYY-MM-DD"
  description: string;
  type?: 'expense' | 'income';
  paymentMethod?: string;
  observations?: string;
}

export type ExpenseCategory =
  | 'Alimentación'
  | 'Transporte'
  | 'Servicios públicos'
  | 'Ropa y compras personales'
  | 'Entretenimiento y ocio';

export type IncomeCategory =
  | 'Salario'
  | 'Trabajo independiente'
  | 'Negocio'
  | 'Inversiones'
  | 'Regalo'
  | 'Bonificación'
  | 'Reembolso'
  | 'Otro';

export interface CategoryDetail {
  name: ExpenseCategory;
  emoji: string;
  color: string; // Hex or Tailwind class for colors
  bgColor: string; // Tailwind background class
  borderColor: string; // Tailwind border class
  totalSpent: number;
  percentageOfBudget: number;
}

export interface DailySpending {
  day: number;
  dateStr: string;
  amount: number;
  transactionsCount: number;
}

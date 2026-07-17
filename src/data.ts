import { Transaction, ExpenseCategory, CategoryDetail, DailySpending } from './types';

// Category details with high-fidelity theme styling for a Colombian context
export const CATEGORY_CONFIGS: Record<
  ExpenseCategory,
  { emoji: string; color: string; bgColor: string; borderColor: string; description: string }
> = {
  'Alimentación': {
    emoji: '🍔',
    color: 'text-amber-600',
    bgColor: 'bg-amber-50',
    borderColor: 'border-amber-200',
    description: 'Comida, restaurantes, mercados y snacks',
  },
  'Transporte': {
    emoji: '🚌',
    color: 'text-sky-600',
    bgColor: 'bg-sky-50',
    borderColor: 'border-sky-200',
    description: 'Transporte público, taxis, plataformas y peajes',
  },
  'Servicios públicos': {
    emoji: '💡',
    color: 'text-emerald-600',
    bgColor: 'bg-emerald-50',
    borderColor: 'border-emerald-200',
    description: 'Agua, luz, gas, internet y telefonía',
  },
  'Ropa y compras personales': {
    emoji: '👕',
    color: 'text-indigo-600',
    bgColor: 'bg-indigo-50',
    borderColor: 'border-indigo-200',
    description: 'Vestuario, accesorios y compras personales',
  },
  'Entretenimiento y ocio': {
    emoji: '🎬',
    color: 'text-rose-600',
    bgColor: 'bg-rose-50',
    borderColor: 'border-rose-200',
    description: 'Cine, conciertos, streaming y planes divertidos',
  },
};

// 22 realistic transactions in Colombia for June 1 to June 23, 2026
export const MOCK_TRANSACTIONS: Transaction[] = [
  {
    id: 'tx-1',
    amount: 45000,
    category: 'Alimentación',
    date: '2026-06-23',
    description: 'Cena en Hamburguesas El Corral',
  },
  {
    id: 'tx-2',
    amount: 12500,
    category: 'Transporte',
    date: '2026-06-23',
    description: 'Trayecto de Cabify a casa',
  },
  {
    id: 'tx-3',
    amount: 68000,
    category: 'Entretenimiento y ocio',
    date: '2026-06-22',
    description: 'CineColombia (Boletas y Combo)',
  },
  {
    id: 'tx-4',
    amount: 189000,
    category: 'Ropa y compras personales',
    date: '2026-06-21',
    description: 'Camisa en Arturo Calle',
  },
  {
    id: 'tx-5',
    amount: 145000,
    category: 'Servicios públicos',
    date: '2026-06-20',
    description: 'Recibo de Gas Natural Vanti',
  },
  {
    id: 'tx-6',
    amount: 32000,
    category: 'Alimentación',
    date: '2026-06-19',
    description: 'Almuerzo Ejecutivo Premium',
  },
  {
    id: 'tx-7',
    amount: 10000,
    category: 'Transporte',
    date: '2026-06-18',
    description: 'Recarga tarjeta TuLlave (TransMilenio)',
  },
  {
    id: 'tx-8',
    amount: 210000,
    category: 'Servicios públicos',
    date: '2026-06-17',
    description: 'Recibo de Energía Codensa',
  },
  {
    id: 'tx-9',
    amount: 55000,
    category: 'Alimentación',
    date: '2026-06-16',
    description: 'Compra de víveres en Almacenes Éxito',
  },
  {
    id: 'tx-10',
    amount: 39900,
    category: 'Entretenimiento y ocio',
    date: '2026-06-15',
    description: 'Mensualidad Plataforma Streaming',
  },
  {
    id: 'tx-11',
    amount: 120000,
    category: 'Ropa y compras personales',
    date: '2026-06-14',
    description: 'Zapatos de descanso',
  },
  {
    id: 'tx-12',
    amount: 78000,
    category: 'Alimentación',
    date: '2026-06-13',
    description: 'Cena de cumpleaños en Usaquén',
  },
  {
    id: 'tx-13',
    amount: 15000,
    category: 'Transporte',
    date: '2026-06-12',
    description: 'Taxi por la tarde',
  },
  {
    id: 'tx-14',
    amount: 95000,
    category: 'Servicios públicos',
    date: '2026-06-10',
    description: 'Plan Móvil Pospago Claro',
  },
  {
    id: 'tx-15',
    amount: 42000,
    category: 'Alimentación',
    date: '2026-06-09',
    description: 'Café y repostería en Juan Valdez',
  },
  {
    id: 'tx-16',
    amount: 10000,
    category: 'Transporte',
    date: '2026-06-08',
    description: 'Recarga tarjeta TuLlave',
  },
  {
    id: 'tx-17',
    amount: 85000,
    category: 'Entretenimiento y ocio',
    date: '2026-06-07',
    description: 'Entrada a Teatro local',
  },
  {
    id: 'tx-18',
    amount: 65000,
    category: 'Ropa y compras personales',
    date: '2026-06-05',
    description: 'Gorra deportiva de entrenamiento',
  },
  {
    id: 'tx-19',
    amount: 110000,
    category: 'Alimentación',
    date: '2026-06-04',
    description: 'Mercado de frutas y verduras - Carulla',
  },
  {
    id: 'tx-20',
    amount: 24000,
    category: 'Transporte',
    date: '2026-06-03',
    description: 'Peaje Autopista Norte ida y vuelta',
  },
  {
    id: 'tx-21',
    amount: 120000,
    category: 'Servicios públicos',
    date: '2026-06-02',
    description: 'Servicio de Internet Fibra ETB',
  },
  {
    id: 'tx-22',
    amount: 28000,
    category: 'Alimentación',
    date: '2026-06-01',
    description: 'Desayuno de panadería Bagatelle',
  },
];

// Helper to format COP amounts elegantly
export function formatCOP(amount: number): string {
  return new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount) + ' COP';
}

// Generate daily spending overview for all 23 days in June up to today
export function getDailySpending(transactions: Transaction[]): DailySpending[] {
  const dailyMap: Record<number, { amount: number; count: number }> = {};
  
  // Initialize days from 1 to 23
  for (let d = 1; d <= 23; d++) {
    dailyMap[d] = { amount: 0, count: 0 };
  }

  // Aggregate
  transactions.forEach((tx) => {
    const day = new Date(tx.date).getDate();
    if (day >= 1 && day <= 23) {
      dailyMap[day].amount += tx.amount;
      dailyMap[day].count += 1;
    }
  });

  // Convert to sorted array
  return Object.keys(dailyMap)
    .map((dayStr) => {
      const day = parseInt(dayStr, 10);
      const dateStr = `2026-06-${day.toString().padStart(2, '0')}`;
      return {
        day,
        dateStr,
        amount: dailyMap[day].amount,
        transactionsCount: dailyMap[day].count,
      };
    })
    .sort((a, b) => a.day - b.day);
}

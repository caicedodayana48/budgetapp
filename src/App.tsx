import React, { useState, useMemo, useEffect } from 'react';
import { 
  Wallet, Scale, Landmark, RefreshCw, Search, 
  TrendingUp, TrendingDown, Menu, X, Plus, CalendarDays, ClipboardList, Sparkles, Coins, LogOut, Mail, Lock, Sparkle
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { MOCK_TRANSACTIONS, getDailySpending, formatCOP } from './data';
import { ExpenseCategory, Transaction, IncomeCategory } from './types';
import { 
  getTransactionsFromDB, 
  addTransactionToDB, 
  updateTransactionInDB, 
  deleteTransactionFromDB, 
  saveMonthlyBudgetToDB, 
  getMonthlyBudgetFromDB,
  clearAllTransactionsFromDB,
  resetDatabaseToMock
} from './services/db';
import { auth, googleProvider } from './firebase';
import { onAuthStateChanged, User, signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut, signInWithPopup } from 'firebase/auth';
import FinancialSummary from './components/FinancialSummary';
import DailyChart from './components/DailyChart';
import CategoryBreakdown from './components/CategoryBreakdown';
import MovementList from './components/MovementList';
import MyCards from './components/MyCards';
import TransactionDetail from './components/TransactionDetail';
import RegisterExpenseForm from './components/RegisterExpenseForm';
import RegisterIncomeForm from './components/RegisterIncomeForm';
import AssistantDrawer from './components/AssistantDrawer';

export default function App() {
  // Authentication States
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [isRegistering, setIsRegistering] = useState(false);
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authConfirmPassword, setAuthConfirmPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [isAuthSubmitting, setIsAuthSubmitting] = useState(false);

  // Global States
  const [monthlyBudget, setMonthlyBudget] = useState<number>(3500000); // Default fallback: $3.5M COP
  const [isEditingBudget, setIsEditingBudget] = useState(false);
  const [tempBudget, setTempBudget] = useState<string>('3500000');
  const [selectedCategory, setSelectedCategory] = useState<ExpenseCategory | null>(null);
  const [selectedDay, setSelectedDay] = useState<number | null>(null);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [isAssistantOpen, setIsAssistantOpen] = useState(false);

  // First time user configuration modal state
  const [showBudgetSetupModal, setShowBudgetSetupModal] = useState(false);
  const [setupBudgetVal, setSetupBudgetVal] = useState<string>('3000000');

  // 5-Screen View Router
  const [currentView, setCurrentView] = useState<'dashboard' | 'movements' | 'detail' | 'register' | 'register_income'>('dashboard');
  const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false);
  const [selectedTransaction, setSelectedTransaction] = useState<Transaction | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);

  // Listen to Auth state and load user-specific data from Firestore
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      setAuthError('');
      
      if (firebaseUser) {
        try {
          setIsLoading(true);
          const dbBudget = await getMonthlyBudgetFromDB(firebaseUser.uid);
          
          if (dbBudget !== null) {
            setMonthlyBudget(dbBudget);
            setTempBudget(String(dbBudget));
            setShowBudgetSetupModal(false);
          } else {
            // No budget in Firestore means first-time access. Prompt setup.
            setShowBudgetSetupModal(true);
          }

          const dbTxs = await getTransactionsFromDB(firebaseUser.uid);
          setTransactions(dbTxs);
        } catch (err) {
          console.error("Error loading user data from Firestore:", err);
        } finally {
          setIsLoading(false);
          setAuthLoading(false);
        }
      } else {
        // Logged out
        setTransactions([]);
        setMonthlyBudget(3500000);
        setTempBudget('3500000');
        setShowBudgetSetupModal(false);
        setAuthLoading(false);
      }
    });

    return () => unsubscribe();
  }, []);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setIsAuthSubmitting(true);

    try {
      if (isRegistering) {
        if (!authEmail || !authPassword) {
          throw new Error('Por favor completa todos los campos.');
        }
        if (authPassword !== authConfirmPassword) {
          throw new Error('Las contraseñas no coinciden.');
        }
        if (authPassword.length < 6) {
          throw new Error('La contraseña debe tener al menos 6 caracteres.');
        }
        await createUserWithEmailAndPassword(auth, authEmail, authPassword);
      } else {
        if (!authEmail || !authPassword) {
          throw new Error('Por favor ingresa tu correo y contraseña.');
        }
        await signInWithEmailAndPassword(auth, authEmail, authPassword);
      }
    } catch (err: any) {
      console.error("Auth error:", err);
      let friendlyMessage = err.message;
      if (err.code === 'auth/user-not-found') {
        friendlyMessage = 'Usuario no encontrado. Verifica tu correo electrónico.';
      } else if (err.code === 'auth/wrong-password') {
        friendlyMessage = 'Contraseña incorrecta. Inténtalo de nuevo.';
      } else if (err.code === 'auth/invalid-credential') {
        friendlyMessage = 'Credenciales inválidas. Verifica tu correo y contraseña.';
      } else if (err.code === 'auth/email-already-in-use') {
        friendlyMessage = 'Este correo electrónico ya está registrado.';
      } else if (err.code === 'auth/invalid-email') {
        friendlyMessage = 'El formato del correo electrónico no es válido.';
      } else if (err.code === 'auth/weak-password') {
        friendlyMessage = 'La contraseña es muy débil. Debe tener al menos 6 caracteres.';
      }
      setAuthError(friendlyMessage);
    } finally {
      setIsAuthSubmitting(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setAuthError('');
    setIsAuthSubmitting(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err: any) {
      console.error("Google sign in error:", err);
      setAuthError('Error al iniciar sesión con Google. Puedes abrir la aplicación en una pestaña nueva si tienes problemas.');
    } finally {
      setIsAuthSubmitting(false);
    }
  };

  const handleSaveInitialBudget = async () => {
    if (!user) return;
    const val = Number(setupBudgetVal);
    if (!isNaN(val) && val > 0) {
      try {
        setIsLoading(true);
        await saveMonthlyBudgetToDB(user.uid, val);
        setMonthlyBudget(val);
        setTempBudget(String(val));
        setShowBudgetSetupModal(false);
        setTransactions([]); // Start completely from scratch/empty state
      } catch (err) {
        console.error("Error saving initial budget:", err);
        setAuthError('Error al guardar el presupuesto inicial.');
      } finally {
        setIsLoading(false);
      }
    } else {
      setAuthError('Por favor ingresa un presupuesto válido mayor a cero.');
    }
  };

  // Compute stats based on dynamic transactions list
  const expenses = useMemo(() => {
    return transactions.filter((tx) => tx.type !== 'income');
  }, [transactions]);

  const hasExpenses = expenses.length > 0;

  const totalSpent = useMemo(() => {
    return expenses.reduce((sum, tx) => sum + tx.amount, 0);
  }, [expenses]);

  const totalIncome = useMemo(() => {
    return transactions
      .filter((tx) => tx.type === 'income')
      .reduce((sum, tx) => sum + tx.amount, 0);
  }, [transactions]);

  const totalBudget = useMemo(() => {
    return monthlyBudget + totalIncome;
  }, [monthlyBudget, totalIncome]);

  const availableBalance = useMemo(() => {
    return totalBudget - totalSpent;
  }, [totalBudget, totalSpent]);

  // Compute daily spending based on either all or filtered category transactions
  const dailySpendingData = useMemo(() => {
    const expenses = transactions.filter((tx) => tx.type !== 'income');
    const txForChart = selectedCategory
      ? expenses.filter((tx) => tx.category === selectedCategory)
      : expenses;
    return getDailySpending(txForChart);
  }, [selectedCategory, transactions]);

  // Reset all filters in one click
  const resetFilters = () => {
    setSelectedCategory(null);
    setSelectedDay(null);
    setSearchQuery('');
  };

  const handleAddTransaction = async (newTxData: Omit<Transaction, 'id'>) => {
    if (!user) return;
    // Optimistic Update: Create a temporary ID and add it immediately
    const tempId = `tx-temp-${Date.now()}`;
    const optimisticTx: Transaction = {
      id: tempId,
      ...newTxData,
    };

    setTransactions((prev) => [optimisticTx, ...prev]);
    setCurrentView('dashboard');

    try {
      setIsSyncing(true);
      const savedTx = await addTransactionToDB(user.uid, newTxData);
      // Replace the temporary optimistic transaction with the saved one
      setTransactions((prev) =>
        prev.map((tx) => (tx.id === tempId ? savedTx : tx))
      );
    } catch (err) {
      console.error("Error adding transaction:", err);
      // Rollback on failure
      setTransactions((prev) => prev.filter((tx) => tx.id !== tempId));
    } finally {
      setIsSyncing(false);
    }
  };

  const handleEditTransaction = async (id: string, updatedFields: Partial<Transaction>) => {
    if (!user) return;
    const previousTransactions = [...transactions];
    const previousSelected = selectedTransaction ? { ...selectedTransaction } : null;

    // Optimistic Update: Update UI immediately
    setTransactions((prev) =>
      prev.map((tx) => (tx.id === id ? { ...tx, ...updatedFields } : tx))
    );
    setSelectedTransaction((prev) =>
      prev && prev.id === id ? { ...prev, ...updatedFields } : prev
    );

    try {
      setIsSyncing(true);
      await updateTransactionInDB(user.uid, id, updatedFields);
    } catch (err) {
      console.error("Error editing transaction:", err);
      // Rollback on failure
      setTransactions(previousTransactions);
      setSelectedTransaction(previousSelected);
      throw err;
    } finally {
      setIsSyncing(false);
    }
  };

  const handleDeleteTransaction = async (id: string) => {
    if (!user) return;
    const previousTransactions = [...transactions];
    const previousSelected = selectedTransaction ? { ...selectedTransaction } : null;

    // Optimistic Update: Remove transaction immediately
    setTransactions((prev) => prev.filter((tx) => tx.id !== id));
    setSelectedTransaction(null);

    try {
      setIsSyncing(true);
      await deleteTransactionFromDB(user.uid, id);
    } catch (err) {
      console.error("Error deleting transaction:", err);
      // Rollback on failure
      setTransactions(previousTransactions);
      setSelectedTransaction(previousSelected);
      throw err;
    } finally {
      setIsSyncing(false);
    }
  };

  const handleSelectTransaction = (tx: Transaction) => {
    setSelectedTransaction(tx);
    setIsHistoryModalOpen(false);
    setCurrentView('dashboard');
  };

  const handleStartEditingBudget = () => {
    setTempBudget(String(monthlyBudget));
    setIsEditingBudget(true);
  };

  const handleSaveBudget = async () => {
    if (!user) return;
    const val = Number(tempBudget);
    if (!isNaN(val) && val >= 0) {
      const previousBudget = monthlyBudget;
      
      // Optimistic Update: Set budget and close editor instantly
      setMonthlyBudget(val);
      setIsEditingBudget(false);

      try {
        setIsSyncing(true);
        await saveMonthlyBudgetToDB(user.uid, val);
      } catch (err) {
        console.error("Error saving budget to Firestore:", err);
        // Rollback on failure
        setMonthlyBudget(previousBudget);
        setTempBudget(String(previousBudget));
      } finally {
        setIsSyncing(false);
      }
    } else {
      setIsEditingBudget(false);
    }
  };

  const spentPercentage = useMemo(() => {
    const totalResource = totalBudget;
    if (!totalResource || totalResource <= 0) return 100;
    return Math.min(100, Math.round((totalSpent / totalResource) * 100));
  }, [totalSpent, totalBudget]);

  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#080c14] text-slate-100 font-sans flex flex-col items-center justify-center relative">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400 animate-pulse">
            <Landmark className="w-6 h-6 animate-pulse" />
          </div>
          <div className="text-center space-y-1">
            <h2 className="text-sm font-bold tracking-wider uppercase text-slate-200">OnePay</h2>
            <span className="text-[10px] text-slate-500 font-mono block">Cargando sesión segura...</span>
          </div>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-[#080c14] text-slate-100 font-sans flex flex-col justify-center py-12 sm:px-6 lg:px-8 relative overflow-hidden">
        {/* Glow circles */}
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-indigo-500/5 rounded-full blur-3xl -translate-x-1/2 -translate-y-1/2 pointer-events-none" />
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-pink-500/5 rounded-full blur-3xl translate-x-1/2 translate-y-1/2 pointer-events-none" />

        <div className="sm:mx-auto sm:w-full sm:max-w-md relative z-10 text-center space-y-4">
          <div className="flex justify-center">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-indigo-500 to-pink-500 flex items-center justify-center text-white shadow-xl shadow-indigo-600/10">
              <Landmark className="w-7 h-7" />
            </div>
          </div>
          <div>
            <h1 className="text-3xl font-extrabold text-white tracking-tight">OnePay</h1>
            <p className="mt-2 text-sm text-slate-400">
              Controla tu presupuesto mensual de manera inteligente y aislada
            </p>
          </div>
        </div>

        <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md relative z-10">
          <div className="bg-[#111625]/95 border border-[#1d2438] py-8 px-4 shadow-2xl rounded-3xl sm:px-10 backdrop-blur-sm">
            {/* Swappable Tabs */}
            <div className="flex border-b border-[#1d2438] mb-6 p-1 bg-[#080c14]/60 rounded-xl">
              <button
                type="button"
                onClick={() => {
                  setIsRegistering(false);
                  setAuthError('');
                }}
                className={`flex-1 py-2 text-center text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                  !isRegistering 
                    ? 'bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 font-bold' 
                    : 'text-slate-400 hover:text-slate-200 border border-transparent'
                }`}
              >
                Iniciar Sesión
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsRegistering(true);
                  setAuthError('');
                }}
                className={`flex-1 py-2 text-center text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                  isRegistering 
                    ? 'bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 font-bold' 
                    : 'text-slate-400 hover:text-slate-200 border border-transparent'
                }`}
              >
                Crear Cuenta
              </button>
            </div>

            <form className="space-y-5" onSubmit={handleAuthSubmit}>
              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                  Correo Electrónico
                </label>
                <div className="relative rounded-xl shadow-sm">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                    <Mail className="h-4 w-4 text-slate-500" />
                  </div>
                  <input
                    type="email"
                    required
                    value={authEmail}
                    onChange={(e) => setAuthEmail(e.target.value)}
                    placeholder="ejemplo@correo.com"
                    className="block w-full pl-10 pr-4 py-2.5 bg-[#080c14] border border-[#1d2438] rounded-xl text-sm text-slate-200 placeholder-slate-600 focus:outline-none focus:border-indigo-500/50 focus:ring-1 focus:ring-indigo-500/30 transition-all"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                  Contraseña
                </label>
                <div className="relative rounded-xl shadow-sm">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                    <Lock className="h-4 w-4 text-slate-500" />
                  </div>
                  <input
                    type="password"
                    required
                    value={authPassword}
                    onChange={(e) => setAuthPassword(e.target.value)}
                    placeholder="••••••••"
                    className="block w-full pl-10 pr-4 py-2.5 bg-[#080c14] border border-[#1d2438] rounded-xl text-sm text-slate-200 placeholder-slate-600 focus:outline-none focus:border-indigo-500/50 focus:ring-1 focus:ring-indigo-500/30 transition-all"
                  />
                </div>
              </div>

              {isRegistering && (
                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                    Confirmar Contraseña
                  </label>
                  <div className="relative rounded-xl shadow-sm">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                      <Lock className="h-4 w-4 text-slate-500" />
                    </div>
                    <input
                      type="password"
                      required
                      value={authConfirmPassword}
                      onChange={(e) => setAuthConfirmPassword(e.target.value)}
                      placeholder="••••••••"
                      className="block w-full pl-10 pr-4 py-2.5 bg-[#080c14] border border-[#1d2438] rounded-xl text-sm text-slate-200 placeholder-slate-600 focus:outline-none focus:border-indigo-500/50 focus:ring-1 focus:ring-indigo-500/30 transition-all"
                    />
                  </div>
                </div>
              )}

              {authError && (
                <div className="p-3.5 bg-rose-500/10 border border-rose-500/20 rounded-xl text-rose-400 text-xs flex items-start gap-2 leading-relaxed">
                  <span className="font-bold">Error:</span>
                  <span>{authError}</span>
                </div>
              )}

              <div>
                <button
                  type="submit"
                  disabled={isAuthSubmitting}
                  className="w-full flex justify-center py-3 px-4 border border-transparent rounded-xl text-xs font-bold uppercase tracking-wider text-white bg-indigo-500 hover:bg-indigo-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 transition-all shadow-lg shadow-indigo-600/15 cursor-pointer disabled:opacity-50"
                >
                  {isAuthSubmitting ? (
                    <div className="w-4 h-4 rounded-full border-2 border-white/20 border-t-white animate-spin" />
                  ) : isRegistering ? (
                    'Crear Cuenta'
                  ) : (
                    'Iniciar Sesión'
                  )}
                </button>
              </div>
            </form>

            <div className="mt-6 relative">
              <div className="absolute inset-0 flex items-center" aria-hidden="true">
                <div className="w-full border-t border-[#1d2438]" />
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="px-3 bg-[#111625] text-slate-500 font-semibold tracking-wider text-[10px]">O CONTINUAR CON</span>
              </div>
            </div>

            <div className="mt-6">
              <button
                type="button"
                onClick={handleGoogleSignIn}
                disabled={isAuthSubmitting}
                className="w-full flex items-center justify-center gap-3 px-4 py-3 bg-[#080c14] hover:bg-[#111625] border border-[#1d2438] rounded-xl text-xs font-bold uppercase tracking-wider text-slate-300 hover:text-white transition-all shadow-sm cursor-pointer disabled:opacity-50"
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24">
                  <path
                    fill="currentColor"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  />
                  <path
                    fill="currentColor"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="currentColor"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                  />
                  <path
                    fill="currentColor"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                  />
                </svg>
                <span>Entrar Rápido con Google</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#080c14] text-slate-100 font-sans flex flex-col overflow-x-hidden selection:bg-indigo-500/30 selection:text-indigo-200 relative">
      
      {/* Budget Setup Modal for New Accounts */}
      {showBudgetSetupModal && (
        <div className="fixed inset-0 bg-slate-950/90 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="bg-[#111625] border border-indigo-500/20 max-w-md w-full rounded-3xl p-6 sm:p-8 shadow-2xl space-y-6 relative overflow-hidden">
            <div className="absolute -top-12 -right-12 w-32 h-32 bg-indigo-500/10 rounded-full blur-2xl pointer-events-none" />
            
            <div className="text-center space-y-2">
              <div className="w-12 h-12 bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 rounded-2xl flex items-center justify-center mx-auto mb-3">
                <Sparkles className="w-6 h-6 text-indigo-400" />
              </div>
              <h2 className="text-xl font-bold text-white">¡Bienvenido a OnePay!</h2>
              <p className="text-xs text-slate-400 leading-relaxed">
                Para iniciar tu cuenta desde cero, establece tu presupuesto mensual objetivo. Podrás ajustarlo libremente más adelante.
              </p>
            </div>

            <div className="space-y-4 pt-2">
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">
                  Presupuesto Mensual COP
                </label>
                <div className="relative rounded-xl shadow-sm">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                    <span className="text-sm text-slate-500 font-semibold">$</span>
                  </div>
                  <input
                    type="number"
                    min="1"
                    value={setupBudgetVal}
                    onChange={(e) => setSetupBudgetVal(e.target.value)}
                    placeholder="3000000"
                    className="block w-full pl-8 pr-4 py-3 bg-[#080c14] border border-[#1d2438] rounded-xl text-base font-bold font-mono text-white placeholder-slate-600 focus:outline-none focus:border-indigo-500/50 focus:ring-1 focus:ring-indigo-500/30 transition-all"
                  />
                </div>
              </div>

              {/* Presets */}
              <div className="grid grid-cols-3 gap-2">
                {[1500000, 3000000, 4500000].map((presetVal) => (
                  <button
                    key={presetVal}
                    type="button"
                    onClick={() => setSetupBudgetVal(String(presetVal))}
                    className="py-1.5 bg-[#080c14] hover:bg-slate-900 border border-[#1d2438] rounded-lg text-[10px] font-mono font-bold text-slate-400 hover:text-white transition-all cursor-pointer"
                  >
                    {formatCOP(presetVal)}
                  </button>
                ))}
              </div>

              {authError && (
                <div className="p-3 bg-rose-500/10 border border-rose-500/20 rounded-xl text-rose-400 text-xs leading-relaxed text-center">
                  {authError}
                </div>
              )}

              <button
                type="button"
                onClick={handleSaveInitialBudget}
                className="w-full py-3 bg-indigo-500 hover:bg-indigo-600 border border-transparent rounded-xl text-xs font-bold uppercase tracking-wider text-white transition-all shadow-lg shadow-indigo-600/15 cursor-pointer mt-4"
              >
                Guardar y Comenzar
              </button>
            </div>
          </div>
        </div>
      )}
      
      {/* Ambient Loading Overlay */}
      {isLoading && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-[2px] z-50 flex items-center justify-center transition-all duration-300">
          <div className="bg-[#111625]/95 border border-indigo-500/20 px-8 py-6 rounded-3xl flex flex-col items-center gap-4.5 shadow-2xl">
            <div className="w-10 h-10 rounded-full border-3 border-indigo-500/10 border-t-indigo-400 animate-spin" />
            <div className="text-center space-y-1">
              <span className="text-xs font-bold text-slate-200 tracking-wider uppercase block font-sans">Sincronizando...</span>
              <span className="text-[10px] text-slate-400 font-mono block">Conectando con Firestore</span>
            </div>
          </div>
        </div>
      )}

      {/* Top Navbar - Integrated branding and clean action items */}
      <header className="h-20 border-b border-[#141b2d] bg-[#080c14]/80 backdrop-blur-md sticky top-0 z-40 px-4 sm:px-8 flex items-center justify-between gap-4">
        <div className="flex items-center gap-6">
          {/* Brand Logo */}
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-500 to-pink-500 flex items-center justify-center text-white shadow-lg shadow-indigo-600/10 shrink-0">
              <Landmark className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base font-bold text-white tracking-tight leading-tight">OnePay</h1>
                {isSyncing && (
                  <span className="inline-flex items-center gap-1 bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 px-1.5 py-0.5 rounded text-[9px] font-mono font-bold animate-pulse shrink-0">
                    <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 animate-ping shrink-0" />
                    <span>Sincronizando</span>
                  </span>
                )}
              </div>
              <span className="text-[9px] uppercase font-bold tracking-widest text-indigo-400 block mt-0.5">Presupuesto</span>
            </div>
          </div>

          {/* Search bar inside header */}
          <div className="relative max-w-md hidden md:block">
            <Search className="absolute left-3.5 top-2.5 w-4 h-4 text-slate-500" />
            <input 
              type="text"
              placeholder="Buscar transacción..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-64 bg-[#111625] border border-[#1d2438] rounded-xl pl-10 pr-4 py-2 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-500/50 focus:ring-1 focus:ring-indigo-500/30 transition-all"
            />
          </div>
        </div>

        <div className="flex items-center gap-3">
          {/* Top right Formula Pill */}
          <div className="flex items-center gap-2 bg-[#111625] border border-[#1d2438] px-3.5 py-2 rounded-xl text-[11px] font-semibold text-indigo-400 shadow-sm">
            <Scale className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
            <span className="hidden sm:inline">Saldo = Presupuesto − Gastos</span>
            <span className="sm:hidden">Saldo COP</span>
          </div>

          {/* Reset Values Button */}
          <button 
            onClick={async () => {
              if (!user) return;
              try {
                setIsLoading(true);
                const txs = await resetDatabaseToMock(user.uid);
                setMonthlyBudget(3500000);
                setTempBudget('3500000');
                setTransactions(txs);
                resetFilters();
                setCurrentView('dashboard');
                setSelectedTransaction(null);
                setIsHistoryModalOpen(false);
              } catch (err) {
                console.error("Error resetting database:", err);
              } finally {
                setIsLoading(false);
              }
            }}
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-400 hover:text-rose-400 hover:bg-rose-500/5 border border-transparent hover:border-rose-500/10 transition-all cursor-pointer"
            title="Restablecer valores y transacciones de prueba"
          >
            <RefreshCw className="w-3.5 h-3.5 shrink-0" />
            <span className="hidden sm:inline">Restablecer</span>
          </button>

          {/* Vaciar Button for empty-state testing */}
          <button 
            onClick={async () => {
              if (!user) return;
              try {
                setIsLoading(true);
                await clearAllTransactionsFromDB(user.uid);
                setTransactions([]);
                setSelectedTransaction(null);
                resetFilters();
                setCurrentView('dashboard');
                setIsHistoryModalOpen(false);
              } catch (err) {
                console.error("Error clearing transactions:", err);
              } finally {
                setIsLoading(false);
              }
            }}
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-400 hover:text-amber-400 hover:bg-amber-500/5 border border-transparent hover:border-amber-500/10 transition-all cursor-pointer"
            title="Vaciar todos los gastos para ver los estados vacíos"
          >
            <X className="w-3.5 h-3.5 shrink-0 text-amber-500" />
            <span className="hidden sm:inline">Vaciar gastos</span>
          </button>

          {/* User Email & Logout Button */}
          {user && (
            <div className="flex items-center gap-2.5 bg-[#111625] border border-[#1d2438] pl-3.5 pr-2.5 py-1.5 rounded-xl text-xs text-slate-300">
              <span className="hidden lg:inline text-slate-400 font-mono text-[10px] max-w-[120px] truncate">{user.email || 'Usuario Google'}</span>
              <button 
                onClick={async () => {
                  try {
                    await signOut(auth);
                  } catch (err) {
                    console.error("Error signing out:", err);
                  }
                }}
                className="flex items-center gap-1 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/15 text-rose-400 px-2 py-1 rounded-lg text-[10px] font-bold transition-all cursor-pointer"
                title="Cerrar sesión"
              >
                <LogOut className="w-3 h-3" />
                <span>Salir</span>
              </button>
            </div>
          )}
        </div>
      </header>

      {/* Main Container */}
      <div className="flex-grow flex flex-col min-w-0">

        {/* Content Wrapper */}
        <main className="flex-grow p-4 sm:p-8 space-y-8 max-w-7xl w-full mx-auto">
          {currentView === 'dashboard' && (
            <>
              {/* Header section with title and description */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-[#1d2438]/80 pb-5 mb-6">
                <div className="space-y-1">
                  <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white font-sans">
                    Dashboard Consolidado
                  </h2>
                  <p className="text-slate-400 text-xs sm:text-sm">
                    Controla tu presupuesto, ingresos y gastos del mes en tiempo real con pesos COP.
                  </p>
                </div>
                <div className="mt-3 sm:mt-0 text-slate-500 text-xs font-mono bg-[#111625]/60 px-3.5 py-1.5 rounded-xl border border-slate-800/80 shrink-0 self-start sm:self-center">
                  Junio 2026 &bull; COP
                </div>
              </div>

              {/* Three Metric Cards - Full Width Grid */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                {/* Presupuesto */}
                <div className="bg-[#111625]/90 border border-[#1d2438] p-5 rounded-2xl flex items-center gap-4 min-w-0 shadow-sm">
                  <div className="w-11 h-11 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400 shrink-0">
                    <Wallet className="w-5 h-5" />
                  </div>
                  <div className="flex-grow min-w-0">
                    <span className="text-slate-500 text-[10px] uppercase tracking-wider block font-semibold">Presupuesto</span>
                    {isEditingBudget ? (
                      <div className="flex items-center gap-1.5 mt-1 w-full">
                        <span className="text-xs font-bold text-indigo-400 font-mono">$</span>
                        <input
                          type="number"
                          value={tempBudget}
                          onChange={(e) => setTempBudget(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              handleSaveBudget();
                            } else if (e.key === 'Escape') {
                              setIsEditingBudget(false);
                            }
                          }}
                          className="bg-slate-950/80 border border-indigo-500/30 rounded-lg px-2 py-1 text-sm font-bold font-mono text-white w-full focus:outline-none focus:border-indigo-500 transition-all"
                          autoFocus
                        />
                        <button
                          onClick={handleSaveBudget}
                          className="text-[10px] font-bold bg-indigo-600 hover:bg-indigo-500 text-white px-2.5 py-1.5 rounded-lg transition-all cursor-pointer shrink-0"
                        >
                          OK
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center justify-between group mt-0.5">
                        <span className="text-lg font-bold font-mono text-white truncate" title={`Base: ${formatCOP(monthlyBudget)} + Ingresos: ${formatCOP(totalIncome)}`}>
                          {formatCOP(totalBudget)}
                        </span>
                        <button
                          onClick={handleStartEditingBudget}
                          className="text-[10px] font-semibold text-indigo-400 hover:text-indigo-300 ml-2 border border-indigo-500/10 hover:border-indigo-500/30 px-2 py-0.5 rounded-lg bg-indigo-500/5 transition-all cursor-pointer shrink-0"
                        >
                          Editar
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {/* Total Gastado */}
                <div className="bg-[#111625]/90 border border-[#1d2438] p-5 rounded-2xl flex items-center gap-4 min-w-0 shadow-sm">
                  <div className="w-11 h-11 rounded-xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-center text-rose-400 shrink-0">
                    <TrendingDown className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="text-slate-500 text-[10px] uppercase tracking-wider block font-semibold">Total Gastado</span>
                    <span className="text-lg font-bold font-mono text-rose-400 block mt-0.5">
                      {formatCOP(totalSpent)}
                    </span>
                  </div>
                </div>

                {/* Saldo Disponible */}
                <div className={`p-5 rounded-2xl flex items-center gap-4 min-w-0 transition-all border-2 ${
                  availableBalance >= 0 
                    ? 'bg-[#111625]/90 border-emerald-500/20 shadow-lg shadow-emerald-500/5' 
                    : 'bg-[#1e111a]/90 border-rose-500/30 shadow-lg shadow-rose-500/10'
                }`}>
                  <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 border transition-all ${
                    availableBalance >= 0
                      ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'
                      : 'bg-rose-500/10 border-rose-500/20 text-rose-400'
                  }`}>
                    {availableBalance >= 0 ? (
                      <TrendingUp className="w-5 h-5" />
                    ) : (
                      <TrendingDown className="w-5 h-5" />
                    )}
                  </div>
                  <div className="flex-grow min-w-0">
                    <div className="flex items-center justify-between gap-1.5 flex-wrap">
                      <span className={`text-[10px] uppercase tracking-wider font-semibold ${
                        availableBalance >= 0 ? 'text-emerald-400' : 'text-rose-400'
                      }`}>
                        Saldo Disponible
                      </span>
                      <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider transition-all shrink-0 ${
                        availableBalance >= 0
                          ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                          : 'bg-rose-500/10 text-rose-400 border border-rose-500/20 animate-pulse'
                      }`}>
                        {availableBalance >= 0 ? 'Positivo' : 'Negativo'}
                      </span>
                    </div>
                    <span className={`text-lg font-bold font-mono block mt-0.5 ${
                      availableBalance >= 0 ? 'text-emerald-400' : 'text-rose-400'
                    }`}>
                      {formatCOP(availableBalance)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Acciones Rápidas Block (Centered, 28px margin) */}
              <div className="mt-7 mb-3 flex flex-col items-center justify-center w-full max-w-2xl mx-auto">
                <span className="text-[10px] font-bold tracking-widest text-slate-500 uppercase font-mono mb-3">
                  Acciones Rápidas
                </span>
                <div className="flex flex-col sm:flex-row gap-4 w-full">
                  <button
                    onClick={() => setCurrentView('register_income')}
                    className="w-full sm:w-1/2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs px-6 py-4 rounded-2xl shadow-xl shadow-emerald-600/10 hover:shadow-emerald-600/20 cursor-pointer transition-all flex items-center justify-center gap-2.5 border border-emerald-500/20 h-[50px]"
                  >
                    <Coins className="w-4 h-4 text-emerald-100" />
                    <span>Registrar ingreso</span>
                  </button>
                  <button
                    onClick={() => setCurrentView('register')}
                    className="w-full sm:w-1/2 bg-[#5B3DF5] hover:bg-[#482ee2] text-white font-bold text-xs px-6 py-4 rounded-2xl shadow-xl shadow-[#5B3DF5]/10 hover:shadow-[#5B3DF5]/20 cursor-pointer transition-all flex items-center justify-center gap-2.5 border border-[#5B3DF5]/20 h-[50px]"
                  >
                    <Plus className="w-4 h-4 text-white" />
                    <span>Registrar gasto</span>
                  </button>
                </div>
              </div>

              {/* Active Filters Info Banner */}
              {(selectedCategory !== null || selectedDay !== null) && (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between bg-indigo-500/5 border border-indigo-500/10 rounded-2xl p-4 gap-3">
                  <span className="text-xs text-indigo-300 font-medium">
                    Se ha aplicado un filtro interactivo en el panel. Haz clic en restablecer para ver el balance consolidado.
                  </span>
                  <button
                    onClick={resetFilters}
                    className="text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white px-3 py-1.5 rounded-xl transition-all flex items-center gap-1.5 cursor-pointer shrink-0"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Restablecer Filtros</span>
                  </button>
                </div>
              )}

              {/* Progress gauge banner */}
              <div className="bg-[#111625]/60 border border-[#1d2438] p-5 rounded-2xl">
                <div className="flex justify-between items-center mb-3">
                  <span className="text-slate-300 text-xs font-semibold uppercase tracking-wider">Uso del Presupuesto Mensual</span>
                  <span className="text-slate-400 text-xs font-mono">{spentPercentage}% utilizado</span>
                </div>
                <div className="w-full h-3.5 bg-[#080c14] rounded-full overflow-hidden p-0.5 border border-slate-800">
                  <div 
                    className="h-full bg-gradient-to-r from-indigo-500 to-rose-500 rounded-full transition-all duration-500" 
                    style={{ width: `${spentPercentage}%` }}
                  />
                </div>
              </div>

              {/* Main Grid: split 3 columns */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Left side: Daily Chart & Transactions List (Takes 2 Columns) */}
                <div className="lg:col-span-2 space-y-8">
                  {hasExpenses ? (
                    <>
                      {/* Daily spend chart */}
                      <DailyChart 
                        dailyData={dailySpendingData}
                        selectedDay={selectedDay}
                        setSelectedDay={setSelectedDay}
                      />

                      {/* Short list of the latest 5 movements on Dashboard */}
                      <MovementList 
                        transactions={transactions}
                        selectedCategory={selectedCategory}
                        setSelectedCategory={setSelectedCategory}
                        selectedDay={selectedDay}
                        setSelectedDay={setSelectedDay}
                        onSelectTransaction={handleSelectTransaction}
                        onViewAll={() => setIsHistoryModalOpen(true)}
                      />
                    </>
                  ) : (
                    <>
                      {/* Dashboard vacío */}
                      <div className="bg-[#111625]/90 border border-[#1d2438] p-10 rounded-3xl shadow-xl flex flex-col items-center justify-center text-center space-y-5 min-h-[300px] relative overflow-hidden">
                        {/* Decorative background glows */}
                        <div className="absolute -left-12 -bottom-12 w-48 h-48 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />
                        <div className="absolute -right-12 -top-12 w-48 h-48 bg-purple-500/10 rounded-full blur-3xl pointer-events-none" />
                        
                        <div className="w-14 h-14 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400">
                          <Sparkles className="w-7 h-7" />
                        </div>
                        
                        <div className="space-y-2 max-w-sm">
                          <h3 className="text-lg font-bold text-white tracking-tight">Aún no hay gastos este mes</h3>
                          <p className="text-xs text-slate-400 leading-relaxed">
                            Registra el primero y empieza a ver en qué se va la plata
                          </p>
                        </div>
                        
                        <button
                          onClick={() => setCurrentView('register')}
                          className="bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs px-6 py-4 rounded-2xl shadow-xl shadow-indigo-600/20 hover:shadow-indigo-600/35 cursor-pointer transition-all flex items-center justify-center gap-2 border border-indigo-400/20"
                        >
                          <Plus className="w-4 h-4 text-white" />
                          <span>Registrar tu primer gasto</span>
                        </button>
                      </div>

                      {/* Movimientos vacío */}
                      <div className="bg-[#111625]/90 border border-[#1d2438] p-10 rounded-3xl shadow-xl flex flex-col items-center justify-center text-center space-y-5 min-h-[250px] relative overflow-hidden">
                        <div className="w-14 h-14 rounded-2xl bg-[#5B3DF5]/10 border border-[#5B3DF5]/20 flex items-center justify-center text-[#5B3DF5]">
                          <ClipboardList className="w-7 h-7" />
                        </div>
                        
                        <div className="space-y-2 max-w-sm">
                          <h3 className="text-lg font-bold text-white tracking-tight">Tus gastos van a vivir aquí</h3>
                          <p className="text-xs text-slate-400 leading-relaxed">
                            cada vez  que pagues algo, lo registras y aparece en esta lista
                          </p>
                        </div>
                        
                        <button
                          onClick={() => setCurrentView('register')}
                          className="bg-[#5B3DF5] hover:bg-[#482ee2] text-white font-bold text-xs px-6 py-4 rounded-2xl shadow-xl shadow-[#5B3DF5]/10 hover:shadow-[#5B3DF5]/20 cursor-pointer transition-all flex items-center justify-center gap-2 border border-[#5B3DF5]/20"
                        >
                          <Plus className="w-4 h-4 text-white" />
                          <span>Registrar gasto</span>
                        </button>
                      </div>
                    </>
                  )}
                </div>

                {/* Right side: Financial Controls & Styled Visual Cards */}
                <div className="lg:col-span-1 space-y-8">
                  <div className="space-y-3">
                    <h4 className="text-xs font-bold text-slate-500 uppercase tracking-widest font-mono">Configuración & Balance</h4>
                    <FinancialSummary 
                      monthlyBudget={monthlyBudget}
                      setMonthlyBudget={setMonthlyBudget}
                      totalSpent={totalSpent}
                      totalIncome={totalIncome}
                    />
                  </div>

                  <MyCards />

                  <div className="space-y-3">
                    <h4 className="text-xs font-bold text-slate-500 uppercase tracking-widest font-mono">Categorías de Gasto</h4>
                    <CategoryBreakdown 
                      transactions={transactions}
                      monthlyBudget={totalBudget}
                      selectedCategory={selectedCategory}
                      setSelectedCategory={setSelectedCategory}
                    />
                  </div>

                  {/* Detalle block */}
                  <div className="space-y-3">
                    <h4 className="text-xs font-bold text-slate-500 uppercase tracking-widest font-mono">Detalle</h4>
                    {selectedTransaction ? (
                      <TransactionDetail 
                        transaction={selectedTransaction}
                        onBack={() => setSelectedTransaction(null)}
                        onEdit={handleEditTransaction}
                        onDelete={handleDeleteTransaction}
                      />
                    ) : (
                      <div className="bg-[#111625]/60 border border-[#1d2438] p-8 rounded-2xl text-center flex flex-col items-center justify-center min-h-[160px] relative overflow-hidden">
                        <div className="absolute -bottom-6 -right-6 w-24 h-24 bg-indigo-500/[0.02] rounded-full blur-xl pointer-events-none" />
                        <p className="text-slate-400 text-xs sm:text-sm leading-relaxed max-w-[200px] font-sans">
                          Selecciona un gasto en Movimientos para ver el detalle
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </>
          )}

          {currentView === 'register' && (
            <RegisterExpenseForm 
              onAddTransaction={handleAddTransaction}
              onCancel={() => setCurrentView('dashboard')}
            />
          )}

          {currentView === 'register_income' && (
            <RegisterIncomeForm 
              onAddTransaction={handleAddTransaction}
              onCancel={() => setCurrentView('dashboard')}
            />
          )}
        </main>

        {/* Minimal Footer */}
        <footer className="py-6 border-t border-[#141b2d] text-center text-[11px] text-slate-600 mt-12 bg-[#090d16]">
          <p className="font-semibold text-slate-500">Mi Presupuesto Mensual &bull; Demo de Alta Fidelidad</p>
          <p className="mt-1">Toda la información financiera se procesa localmente en Pesos Colombianos (COP).</p>
        </footer>
      </div>

      {/* Complete History Modal Window Overlay */}
      <AnimatePresence>
        {isHistoryModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-hidden">
            {/* Backdrop with elegant blur */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsHistoryModalOpen(false)}
              className="absolute inset-0 bg-slate-950/85 backdrop-blur-md"
            />

            {/* Modal Box */}
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              transition={{ type: 'spring', damping: 25, stiffness: 350 }}
              className="bg-[#0c101b] border border-[#1d2438] w-full max-w-5xl rounded-3xl shadow-2xl flex flex-col max-h-[85vh] overflow-hidden relative z-10"
            >
              {/* Header */}
              <div className="p-6 border-b border-[#141b2d] flex items-center justify-between bg-[#111625]/30">
                <div className="space-y-1">
                  <h3 className="text-xl font-bold text-white tracking-tight flex items-center gap-2">
                    <ClipboardList className="w-5 h-5 text-indigo-400" />
                    <span>Historial de Movimientos</span>
                  </h3>
                  <p className="text-xs text-slate-400">
                    Lista completa de movimientos del mes. Utiliza la barra de búsqueda y los filtros de categoría para encontrar transacciones.
                  </p>
                </div>
                
                {/* Close Button */}
                <button
                  onClick={() => setIsHistoryModalOpen(false)}
                  className="p-2 bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-white rounded-xl border border-slate-800 transition-all cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Scrollable Body */}
              <div className="p-6 overflow-y-auto space-y-4 flex-grow custom-scrollbar">
                <MovementList 
                  transactions={transactions}
                  selectedCategory={selectedCategory}
                  setSelectedCategory={setSelectedCategory}
                  selectedDay={selectedDay}
                  setSelectedDay={setSelectedDay}
                  onSelectTransaction={handleSelectTransaction}
                  initialShowAll={true}
                />
              </div>

              {/* Footer */}
              <div className="p-4 border-t border-[#141b2d] bg-[#111625]/20 flex justify-end">
                <button
                  onClick={() => setIsHistoryModalOpen(false)}
                  className="text-xs font-semibold bg-[#1a2035] hover:bg-[#202741] text-indigo-300 border border-[#252f4c] py-2 px-5 rounded-xl transition-all cursor-pointer"
                >
                  Cerrar Ventana
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Floating Assistant Trigger Button */}
      {user && (
        <div className="fixed bottom-6 right-6 z-40">
          <motion.button
            whileHover={{ scale: 1.08 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => setIsAssistantOpen(true)}
            className="flex items-center gap-2 bg-gradient-to-tr from-indigo-600 to-indigo-500 hover:from-indigo-500 hover:to-indigo-400 text-white font-bold px-4 py-3.5 rounded-full shadow-2xl border border-indigo-400/30 cursor-pointer transition-all"
          >
            <div className="relative">
              <Sparkles className="w-5 h-5 text-white animate-pulse" />
              <span className="absolute -top-1.5 -right-1.5 w-2 h-2 bg-rose-500 rounded-full animate-ping" />
            </div>
            <span className="text-xs tracking-wide pr-1">Asistente IA</span>
          </motion.button>
        </div>
      )}

      {/* Intelligent AI Assistant Drawer */}
      <AssistantDrawer
        currentBudget={availableBalance}
        userName={user?.displayName || user?.email?.split('@')[0] || 'Usuario'}
        onRegisterExpense={async (newTxData) => {
          await handleAddTransaction(newTxData);
        }}
        isOpen={isAssistantOpen}
        onClose={() => setIsAssistantOpen(false)}
      />

    </div>
  );
}

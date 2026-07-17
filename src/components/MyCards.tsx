import { Plus } from 'lucide-react';

export default function MyCards() {
  return (
    <div className="bg-[#111625] rounded-3xl p-6 border border-[#1d2438] shadow-xl space-y-5">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-slate-100 font-sans">My Card</h3>
        <button className="w-8 h-8 rounded-full bg-slate-800 hover:bg-slate-700 flex items-center justify-center text-slate-300 transition-colors">
          <Plus className="w-4 h-4" />
        </button>
      </div>

      <div className="space-y-4">
        {/* Card 1: Purple Premium Card */}
        <div className="relative overflow-hidden h-36 rounded-2xl bg-gradient-to-br from-[#6259ff] via-[#544af4] to-[#3b2fc4] p-5 flex flex-col justify-between shadow-lg shadow-indigo-600/10">
          {/* Subtle glow / light shape */}
          <div className="absolute -right-6 -bottom-6 w-24 h-24 bg-white/10 rounded-full blur-xl pointer-events-none" />
          
          <div className="flex items-center justify-between">
            <span className="text-sm font-bold text-white tracking-wide">Premium</span>
            <span className="text-[10px] uppercase tracking-widest text-indigo-200 font-bold">Active</span>
          </div>

          <div className="text-lg font-mono font-bold text-white tracking-widest mt-2">
            •••• •••• •••• 1777
          </div>

          <div className="flex justify-between items-end text-white/90">
            <div>
              <span className="text-[9px] uppercase tracking-wider text-indigo-200 block">Card Holder</span>
              <span className="text-xs font-semibold">Olga Bals</span>
            </div>
            <div className="text-right">
              <span className="text-[9px] uppercase tracking-wider text-indigo-200 block">Expires</span>
              <span className="text-xs font-semibold font-mono">07/26</span>
            </div>
          </div>
        </div>

        {/* Card 2: Green Mastercard */}
        <div className="relative overflow-hidden h-36 rounded-2xl bg-gradient-to-br from-[#0e7490] via-[#0d5c56] to-[#064e3b] p-5 flex flex-col justify-between shadow-lg shadow-emerald-600/5 border border-emerald-500/10">
          {/* Mastercard circles on top right */}
          <div className="absolute right-5 top-5 flex items-center -space-x-2.5">
            <div className="w-5 h-5 rounded-full bg-rose-500/90" />
            <div className="w-5 h-5 rounded-full bg-amber-500/80" />
          </div>

          <div className="flex items-center justify-between">
            <span className="text-sm font-bold text-white tracking-wide">Mastercard.</span>
          </div>

          <div className="text-lg font-mono font-bold text-white tracking-widest mt-2">
            •••• •••• •••• 5644
          </div>

          <div className="flex justify-between items-end text-white/90">
            <div>
              <span className="text-[9px] uppercase tracking-wider text-emerald-200 block">Card Holder</span>
              <span className="text-xs font-semibold">Olga Bals</span>
            </div>
            <div className="text-right">
              <span className="text-[9px] uppercase tracking-wider text-emerald-200 block">Expires</span>
              <span className="text-xs font-semibold font-mono">07/26</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

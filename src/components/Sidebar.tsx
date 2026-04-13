import React from 'react';
import { Home, Trophy, BarChart2, ShoppingBag, User, History as HistoryIcon, X, Activity, Sword, Shield, Users, LogOut, Target, Brain, Palette } from 'lucide-react';

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
  currentPage: string;
  setCurrentPage: (page: string) => void;
  onLogout: () => void;
}

const Sidebar: React.FC<SidebarProps> = ({ isOpen, onClose, currentPage, setCurrentPage, onLogout }) => {
  const menuItems = [
    { id: 'home', label: 'HOME [BATTLE_LOG]', icon: Home },
    { id: 'anatomy', label: 'ANATOMY_MASTERY', icon: Activity },
    { id: 'skills', label: 'NEURAL_SKILL_TREE', icon: Sword },
    { id: 'loadout', label: 'EQUIPMENT_LOADOUT', icon: Shield },
    { id: 'leaderboard', label: 'NEURAL_LEADERBOARD', icon: Users },
    { id: 'bounties', label: 'DAILY_BOUNTIES', icon: Target },
    { id: 'coach', label: 'NEURAL_COACH', icon: Brain },
    { id: 'themes', label: 'OS_THEMES', icon: Palette },
    { id: 'feats', label: 'FEATS [ACHIEVEMENTS]', icon: Trophy },
    { id: 'ranks', label: 'RANKS [ROADMAP]', icon: BarChart2 },
    { id: 'gear', label: 'GEAR_SHOP', icon: ShoppingBag },
    { id: 'history', label: 'BATTLE_ARCHIVES', icon: HistoryIcon },
    { id: 'account', label: 'ACCOUNT_PROFILE', icon: User },
  ];

  return (
    <>
      {/* Overlay */}
      {isOpen && (
        <div 
          className="fixed inset-0 bg-black/80 z-40 md:hidden"
          onClick={onClose}
        />
      )}

      {/* Sidebar */}
      <div className={`
        fixed top-0 left-0 h-full w-72 bg-zinc-950 border-r border-zinc-900 z-50 transition-transform duration-300
        ${isOpen ? 'translate-x-0' : '-translate-x-full'} md:translate-x-0
      `}>
        <div className="flex flex-col h-full">
          <div className="p-6 border-b border-zinc-900 flex justify-between items-center">
            <h1 className="text-xl font-bold tracking-tighter text-theme font-mono">IRONLOG OS v2.0</h1>
            <button onClick={onClose} className="md:hidden text-zinc-500 hover:text-white">
              <X size={24} />
            </button>
          </div>

          <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
            {menuItems.map((item) => (
              <button
                key={item.id}
                onClick={() => {
                  setCurrentPage(item.id);
                  if (window.innerWidth < 768) onClose();
                }}
                className={`
                  w-full flex items-center gap-3 px-4 py-3 rounded-md font-mono text-sm transition-all
                  ${currentPage === item.id 
                    ? 'bg-theme-soft text-theme border border-theme shadow-[0_0_10px_rgba(var(--theme-primary),0.1)]' 
                    : 'text-zinc-500 hover:bg-zinc-900 hover:text-zinc-300'}
                `}
              >
                <item.icon size={18} />
                {item.label}
              </button>
            ))}
          </nav>

          <div className="p-6 border-t border-zinc-900 space-y-4">
            <button 
              onClick={onLogout}
              className="w-full flex items-center gap-3 px-4 py-2 text-zinc-500 hover:text-red-500 font-mono text-xs transition-colors"
            >
              <LogOut size={14} />
              TERMINATE_SESSION
            </button>
            <div className="text-[10px] text-zinc-600 font-mono uppercase tracking-widest">
              System Status: Optimal
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default Sidebar;

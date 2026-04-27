import React from 'react';
import { useAuth } from './AuthProvider';
import { LayoutDashboard, ClipboardList, PlusCircle, CheckSquare, Bell, User as UserIcon, LogOut, Package, Users, FileBarChart } from 'lucide-react';
import { cn } from '../lib/utils';
import { UserRole } from '../types';

interface SidebarItemProps {
  icon: React.ReactNode;
  label: string;
  active?: boolean;
  onClick: () => void;
  visible?: boolean;
}

const SidebarItem: React.FC<SidebarItemProps> = ({ icon, label, active, onClick, visible = true }) => {
  if (!visible) return null;
  return (
    <button
      onClick={onClick}
      className={cn(
        "flex items-center gap-3 px-4 py-3 w-full transition-all duration-200 rounded-xl",
        active 
          ? "bg-indigo-600 text-white shadow-lg shadow-indigo-200" 
          : "text-slate-600 hover:bg-slate-100"
      )}
    >
      {icon}
      <span className="font-medium">{label}</span>
    </button>
  );
};

export const Sidebar: React.FC<{ activeTab: string; setActiveTab: (tab: string) => void }> = ({ activeTab, setActiveTab }) => {
  const { profile, logout } = useAuth();
  const role = profile?.role;

  return (
    <aside className="w-72 h-screen border-r border-slate-200 bg-white p-6 flex flex-col fixed left-0 top-0 overflow-y-auto">
      <div className="flex items-center gap-3 px-2 mb-10">
        <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center shadow-lg shadow-indigo-100/50">
          <Package className="text-white w-6 h-6" />
        </div>
        <div>
          <h1 className="text-xl font-black text-slate-900 tracking-tighter leading-none">
            PACKLY <span className="text-indigo-600 font-medium text-xs tracking-normal">CRM</span>
          </h1>
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">Creative Suite</p>
        </div>
      </div>

      <nav className="flex-1 space-y-2">
        <SidebarItem 
          icon={<LayoutDashboard className="w-5 h-5" />} 
          label="Dashboard" 
          active={activeTab === 'dashboard'} 
          onClick={() => setActiveTab('dashboard')} 
        />
        <SidebarItem 
          icon={<ClipboardList className="w-5 h-5" />} 
          label="All Tasks" 
          active={activeTab === 'tasks'} 
          onClick={() => setActiveTab('tasks')} 
        />
        <SidebarItem 
          icon={<PlusCircle className="w-5 h-5" />} 
          label="New Request" 
          active={activeTab === 'new-task'} 
          onClick={() => setActiveTab('new-task')} 
          visible={role === 'unit_admin' || role === 'admin'}
        />
        <SidebarItem 
          icon={<CheckSquare className="w-5 h-5" />} 
          label="Approvals" 
          active={activeTab === 'approvals'} 
          onClick={() => setActiveTab('approvals')} 
          visible={role === 'admin' || role === 'moderator'}
        />
        <SidebarItem 
          icon={<Users className="w-5 h-5" />} 
          label="Team" 
          active={activeTab === 'team'} 
          onClick={() => setActiveTab('team')} 
          visible={role === 'admin' || role === 'design_lead'}
        />
        <SidebarItem 
          icon={<FileBarChart className="w-5 h-5" />} 
          label="Reporting" 
          active={activeTab === 'reporting'} 
          onClick={() => setActiveTab('reporting')} 
          visible={role === 'admin' || role === 'moderator'}
        />
      </nav>

      <div className="pt-6 border-t border-slate-100 space-y-2">
         <div className="px-4 py-3 flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-slate-200 flex items-center justify-center">
              <UserIcon className="w-4 h-4 text-slate-500" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-bold text-slate-800 truncate">{profile?.displayName}</p>
              <div className="flex items-center gap-1.5 mt-0.5">
                <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                <span className="text-[10px] font-extrabold text-indigo-600 bg-indigo-50 px-1.5 py-0.5 rounded-md uppercase tracking-wider leading-none">
                  {profile?.role?.replace('_', ' ')}
                </span>
              </div>
            </div>
         </div>
        <button
          onClick={logout}
          className="flex items-center gap-3 px-4 py-3 w-full text-rose-600 hover:bg-rose-50 transition-colors rounded-xl font-medium"
        >
          <LogOut className="w-5 h-5" />
          <span>Logout</span>
        </button>
      </div>
    </aside>
  );
};

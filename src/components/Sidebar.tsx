import React from 'react';
import { ModuleKey, User } from '../types';
import {
  LayoutDashboard,
  Users,
  Award,
  History,
  UserCog,
  Building2,
  BookOpen,
  GraduationCap,
  CalendarDays,
  Sliders,
  FileSpreadsheet,
  ChevronRight,
  Calculator,
  Briefcase,
  UserCheck,
} from 'lucide-react';

interface SidebarProps {
  activeModule: ModuleKey;
  onSelectModule: (moduleKey: ModuleKey) => void;
  currentUser: User;
  counts?: {
    teachers?: number;
    requirements?: number;
    waived?: number;
    schools?: number;
    subjects?: number;
    classes?: number;
    vacancies?: number;
  };
  isCollapsed?: boolean;
  onToggleSidebar?: () => void;
}

interface NavItem {
  key: ModuleKey;
  label: string;
  icon: React.ElementType;
  badge?: number;
  badgeColor?: string;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeModule,
  onSelectModule,
  currentUser,
  counts = { teachers: 0, requirements: 0, waived: 0, schools: 0, subjects: 0, classes: 0, vacancies: 0 },
  isCollapsed = false,
  onToggleSidebar,
}) => {
  const navItems: NavItem[] = [
    { key: 'dashboard', label: 'Bosh sahifa', icon: LayoutDashboard },
    { key: 'teacher_portal', label: 'Oʻqituvchi Kabineti', icon: UserCheck, badgeColor: 'bg-emerald-500/20 text-emerald-300' },
    { key: 'teachers', label: 'Hodimlar', icon: Users, badge: counts.teachers },
    { key: 'requirements', label: '3271 Talablari', icon: Award, badge: counts.requirements },
    { key: 'waived', label: 'Voz kechilgan soatlar', icon: History, badge: counts.waived, badgeColor: 'bg-amber-500/20 text-amber-300' },
    { key: 'users', label: 'Foydalanuvchilar', icon: UserCog },
    { key: 'schools', label: 'Maktablar', icon: Building2, badge: counts.schools },
    { key: 'subjects', label: 'Fanlar', icon: BookOpen, badge: counts.subjects },
    { key: 'classes', label: 'Sinflar', icon: GraduationCap, badge: counts.classes },
    { key: 'curriculum', label: 'Oʻquv reja', icon: CalendarDays },
    { key: 'distribution', label: 'Taqsimotlar', icon: Sliders, badgeColor: 'bg-blue-500/20 text-blue-300' },
    { key: 'vacancies', label: 'Vakansiyalar', icon: Briefcase, badge: counts.vacancies, badgeColor: 'bg-rose-500/20 text-rose-300' },
    { key: 'reports', label: 'Hisobotlar', icon: FileSpreadsheet },
    { key: 'ustama823', label: '823 Ustama Hisoblagich', icon: Calculator, badgeColor: 'bg-emerald-500/20 text-emerald-300' },
  ];

  // Filter based on user permission if restricted
  const allowedItems = navItems.filter((item) =>
    currentUser.permissions.includes(item.key)
  );

  return (
    <aside
      className={`${
        isCollapsed ? 'w-16 p-1.5' : 'w-64'
      } bg-black border-r border-slate-800 shrink-0 flex flex-col justify-between h-[calc(100vh-4rem)] sticky top-16 select-none transition-all duration-300 z-20 print:hidden`}
    >
      <div className="py-3 px-2 overflow-y-auto space-y-1">
        {!isCollapsed && (
          <div className="px-3 pb-2 text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center justify-between">
            <span>Boʻlimlar va Modullar</span>
            {onToggleSidebar && (
              <button
                onClick={onToggleSidebar}
                className="text-slate-500 hover:text-slate-300 text-[10px] underline cursor-pointer"
                title="Yashirish"
              >
                Yashirish
              </button>
            )}
          </div>
        )}

        {allowedItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeModule === item.key;

          return (
            <button
              key={item.key}
              onClick={() => onSelectModule(item.key)}
              title={isCollapsed ? item.label : undefined}
              className={`w-full flex items-center ${
                isCollapsed ? 'justify-center py-3 px-0' : 'justify-between px-3.5 py-2.5'
              } rounded-lg text-xs font-medium transition duration-150 cursor-pointer ${
                isActive
                  ? 'bg-blue-600 text-white font-bold shadow-md shadow-blue-900/40'
                  : 'text-slate-300 hover:text-white hover:bg-slate-900'
              }`}
            >
              <div className="flex items-center space-x-3 truncate">
                <Icon
                  className={`w-4 h-4 shrink-0 ${
                    isActive ? 'text-white' : 'text-slate-300'
                  }`}
                />
                {!isCollapsed && <span className="truncate">{item.label}</span>}
              </div>

              {!isCollapsed && (
                <div className="flex items-center space-x-1.5">
                  {item.badge !== undefined && item.badge > 0 && (
                    <span
                      className={`text-[10px] font-mono font-bold px-1.5 py-0.5 rounded ${
                        item.badgeColor || 'bg-slate-800 text-slate-200'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                  {isActive && <ChevronRight className="w-3.5 h-3.5 text-white/90" />}
                </div>
              )}
            </button>
          );
        })}
      </div>

      {/* Footer Info Box */}
      {!isCollapsed && (
        <div className="p-3 border-t border-slate-800 bg-black">
          <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-3 text-[11px] text-slate-300">
            <div className="font-bold text-white flex items-center gap-1.5 mb-1">
              <Award className="w-3.5 h-3.5 text-amber-400" />
              PQ-3271 Qarori Standarti
            </div>
            <p className="text-[10px] text-slate-400 leading-relaxed">
              Dars soatlari oʻqituvchilar erishgan ballari va malaka koʻrsatkichlari boʻyicha taqsimlanadi.
            </p>
          </div>
        </div>
      )}
    </aside>
  );
};

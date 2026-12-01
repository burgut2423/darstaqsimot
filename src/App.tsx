import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  ModuleKey,
  School,
  Teacher,
  SchoolClass,
  Subject,
  Requirement3271,
  WaivedHoursLog,
  User,
  CurriculumPlanItem,
  WorkloadAllocation,
  DistributionSettings,
  Vacancy,
} from './types';
import {
  initialSchools,
  initialSubjects,
  initialRequirements3271,
  initialClasses,
  initialWaivedHours,
  initialUsers,
  initialCurriculumPlan,
  initialSettings,
  initialVacancies,
} from './data/initialData';
import { Header, ThemeId } from './components/Header';
import { Sidebar } from './components/Sidebar';
import { DashboardModule } from './components/modules/DashboardModule';
import { TeacherPortalModule } from './components/modules/TeacherPortalModule';
import { TeachersModule } from './components/modules/TeachersModule';
import { Requirements3271Module } from './components/modules/Requirements3271Module';
import { WaivedHoursModule } from './components/modules/WaivedHoursModule';
import { UsersModule } from './components/modules/UsersModule';
import { SchoolsModule } from './components/modules/SchoolsModule';
import { SubjectsModule } from './components/modules/SubjectsModule';
import { ClassesModule } from './components/modules/ClassesModule';
import { CurriculumModule } from './components/modules/CurriculumModule';
import { DistributionModule } from './components/modules/DistributionModule';
import { ReportsModule } from './components/modules/ReportsModule';
import { Ustama823Module } from './components/modules/Ustama823Module';
import { VacanciesModule } from './components/modules/VacanciesModule';
import { LoginModal } from './components/LoginModal';
import {
  autoDistributeWorkload,
  evaluateAllocationsSnapshot,
  applyWaivedHourRedistribution,
} from './utils/distributionEngine';
import { generate50SampleTeachers } from './utils/sampleTeachersGenerator';
import { syncTeacherUserAccounts, generateTeacherPassword } from './utils/teacherAccountsSync';
import { clearAllMediaFiles } from './utils/waiveMediaStore';
import { CheckCircle2, Info, AlertTriangle, X } from 'lucide-react';

const STORAGE_KEY = 'maktab_pq3271_state_v2';

interface PersistedState {
  schools: School[];
  subjects: Subject[];
  requirements: Requirement3271[];
  classes: SchoolClass[];
  teachers: Teacher[];
  waivedHours: WaivedHoursLog[];
  users: User[];
  vacancies: Vacancy[];
  curriculumPlan: CurriculumPlanItem[];
  allocations: WorkloadAllocation[];
  settings: Record<string, DistributionSettings>;
  currentTheme?: ThemeId;
}

interface ToastState {
  msg: string;
  type: 'success' | 'info' | 'warning';
}

interface ConfirmState {
  title: string;
  message: string;
  confirmLabel?: string;
  danger?: boolean;
  onConfirm: () => void;
}

function buildInitialAppState(): PersistedState {
  const seededTeachers: Teacher[] = [
    ...generate50SampleTeachers('school-1', initialSubjects, initialRequirements3271),
    ...generate50SampleTeachers('school-2', initialSubjects, initialRequirements3271),
    ...generate50SampleTeachers('school-3', initialSubjects, initialRequirements3271),
  ];

  // Auto-provision personal cabinet login & password for ALL teachers
  const { users: provisionedUsers } = syncTeacherUserAccounts(
    seededTeachers,
    initialUsers,
    initialSchools
  );

  // Auto-distribute each seeded school once so reports, teacher portal & waived redistribution work out of the box
  let seededAllocations: WorkloadAllocation[] = [];
  for (const sch of initialSchools) {
    const schSettings: DistributionSettings = initialSettings[sch.id] || {
      schoolId: sch.id,
      allow30HoursOverload: false,
      primaryMaxHours: 18,
      upperMaxHours: 20,
      customMaxHours: 30,
      autoPrioritizeScore: true,
    };
    const res = autoDistributeWorkload(
      sch.id,
      initialClasses,
      initialSubjects,
      seededTeachers,
      initialCurriculumPlan,
      schSettings,
      []
    );
    seededAllocations = [...seededAllocations, ...res.allocations];
  }

  // Sync any already-redistributed initial waived logs into allocations so everything matches live
  const syncedWaivedLogs: WaivedHoursLog[] = initialWaivedHours.map((log) => {
    if (log.status === 'qayta_taqsimlangan' && log.reassignedTeacherId) {
      const applied = applyWaivedHourRedistribution(
        log,
        log.reassignedTeacherId,
        log.redistributionMethod || 'avtomatik_3271',
        log.redistributionReason || log.notes || 'PQ-3271 nizomi asosida qayta taqsimlandi.',
        seededAllocations
      );
      seededAllocations = applied.updatedAllocations;
      return applied.updatedLog;
    }
    return log;
  });

  return {
    schools: initialSchools,
    subjects: initialSubjects,
    requirements: initialRequirements3271,
    classes: initialClasses,
    teachers: seededTeachers,
    waivedHours: syncedWaivedLogs,
    users: provisionedUsers,
    vacancies: initialVacancies,
    curriculumPlan: initialCurriculumPlan,
    allocations: seededAllocations,
    settings: initialSettings,
    currentTheme: 'academic',
  };
}

function loadInitialState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedState>;
      if (
        Array.isArray(parsed.schools) &&
        parsed.schools.length > 0 &&
        Array.isArray(parsed.subjects) &&
        Array.isArray(parsed.users) &&
        parsed.users.length > 0
      ) {
        const loadedTeachers = Array.isArray(parsed.teachers) ? parsed.teachers : [];
        // Always ensure every existing teacher has an auto-generated login & password even when loading older localStorage data
        const { users: syncedUsers } = syncTeacherUserAccounts(
          loadedTeachers,
          parsed.users,
          parsed.schools
        );
        return {
          schools: parsed.schools,
          subjects: parsed.subjects,
          requirements:
            Array.isArray(parsed.requirements) && parsed.requirements.length > 0
              ? parsed.requirements
              : initialRequirements3271,
          classes: Array.isArray(parsed.classes) ? parsed.classes : initialClasses,
          teachers: loadedTeachers,
          waivedHours: Array.isArray(parsed.waivedHours) ? parsed.waivedHours : [],
          users: syncedUsers,
          vacancies: Array.isArray(parsed.vacancies) ? parsed.vacancies : [],
          curriculumPlan:
            Array.isArray(parsed.curriculumPlan) && parsed.curriculumPlan.length > 0
              ? parsed.curriculumPlan
              : initialCurriculumPlan,
          allocations: Array.isArray(parsed.allocations) ? parsed.allocations : [],
          settings: parsed.settings || initialSettings,
          currentTheme: parsed.currentTheme || 'academic',
        };
      }
    }
  } catch {
    // Fall back to fresh seeded state if storage is corrupt or unavailable
  }
  return buildInitialAppState();
}

export default function App() {
  const initialBoot = useMemo(() => loadInitialState(), []);

  // Auth & UI State
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(true);
  const [currentTheme, setCurrentTheme] = useState<ThemeId>(initialBoot.currentTheme || 'academic');
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState<boolean>(false);

  // Domain State
  const [schools, setSchools] = useState<School[]>(initialBoot.schools);
  const [activeSchoolId, setActiveSchoolId] = useState<string>(initialBoot.schools[0].id);
  const [subjects, setSubjects] = useState<Subject[]>(initialBoot.subjects);
  const [requirements, setRequirements] = useState<Requirement3271[]>(initialBoot.requirements);
  const [classes, setClasses] = useState<SchoolClass[]>(initialBoot.classes);
  const [teachers, setTeachers] = useState<Teacher[]>(initialBoot.teachers);
  const [waivedHours, setWaivedHours] = useState<WaivedHoursLog[]>(initialBoot.waivedHours);
  const [users, setUsers] = useState<User[]>(initialBoot.users);
  const [currentUser, setCurrentUser] = useState<User>(initialBoot.users[0]);
  const [vacancies, setVacancies] = useState<Vacancy[]>(initialBoot.vacancies);
  const [curriculumPlan, setCurriculumPlan] = useState<CurriculumPlanItem[]>(initialBoot.curriculumPlan);
  const [allocations, setAllocations] = useState<WorkloadAllocation[]>(initialBoot.allocations);
  const [settings, setSettings] = useState<Record<string, DistributionSettings>>(initialBoot.settings);
  const [activeModule, setActiveModule] = useState<ModuleKey>('dashboard');

  // Global Toast & In-app Confirm Modal (zero window.alert / window.confirm)
  const [toast, setToast] = useState<ToastState | null>(null);
  const [confirmState, setConfirmState] = useState<ConfirmState | null>(null);

  const notify = useCallback((msg: string, type: 'success' | 'info' | 'warning' = 'success') => {
    setToast({ msg, type });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 4200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  // Apply visual theme to document HTML element
  useEffect(() => {
    const root = document.documentElement;
    root.classList.remove(
      'dark',
      'theme-academic',
      'theme-white',
      'theme-bright',
      'theme-metro',
      'theme-emerald',
      'theme-ruby',
      'theme-dark',
      'theme-indigo'
    );
    root.classList.add(`theme-${currentTheme}`);
    if (currentTheme === 'dark') {
      root.classList.add('dark');
    }
  }, [currentTheme]);

  // Persist app state to localStorage
  useEffect(() => {
    try {
      const payload: PersistedState = {
        schools,
        subjects,
        requirements,
        classes,
        teachers,
        waivedHours,
        users,
        vacancies,
        curriculumPlan,
        allocations,
        settings,
        currentTheme,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore quota errors
    }
  }, [
    schools,
    subjects,
    requirements,
    classes,
    teachers,
    waivedHours,
    users,
    vacancies,
    curriculumPlan,
    allocations,
    settings,
    currentTheme,
  ]);

  const activeSchool = schools.find((s) => s.id === activeSchoolId) || schools[0];
  const activeSetting: DistributionSettings = useMemo(
    () =>
      settings[activeSchoolId] || {
        schoolId: activeSchoolId,
        allow30HoursOverload: false,
        primaryMaxHours: 18,
        upperMaxHours: 20,
        customMaxHours: 30,
        autoPrioritizeScore: true,
      },
    [settings, activeSchoolId]
  );

  // Live non-mutating snapshot for sidebar counters & TeachersModule workload columns
  const activeSnapshot = useMemo(
    () =>
      evaluateAllocationsSnapshot(
        activeSchoolId,
        classes,
        subjects,
        teachers,
        curriculumPlan,
        activeSetting,
        allocations
      ),
    [activeSchoolId, classes, subjects, teachers, curriculumPlan, activeSetting, allocations]
  );

  // Route & school sync helper on login or user switch
  const applyUserSession = useCallback(
    (user: User) => {
      setCurrentUser(user);
      if (user.role !== 'super_admin' && user.role !== 'viewer' && user.schoolId) {
        setActiveSchoolId(user.schoolId);
      }
      if (user.role === 'teacher') {
        setActiveModule('teacher_portal');
      } else if (!user.permissions.includes(activeModule)) {
        setActiveModule(user.permissions[0] || 'dashboard');
      }
    },
    [activeModule]
  );

  const handleLoginSuccess = (user: User) => {
    setIsAuthenticated(true);
    applyUserSession(user);
    notify(`Xush kelibsiz, ${user.fullName}!`, 'info');
  };

  const handleSelectUser = (user: User) => {
    applyUserSession(user);
    notify(`Faol foydalanuvchi: ${user.fullName} (@${user.username})`, 'info');
  };

  const handleLogout = () => {
    setIsAuthenticated(false);
  };

  // Sample data reset / clear (via in-app ConfirmModal)
  const handleResetDemoData = () => {
    setConfirmState({
      title: 'Namuna Maʻlumotlarni Tiklash',
      message:
        'Barcha 3 ta maktab, 150 nafar namuna oʻqituvchi (avtomatik login/parollari bilan), sinflar, dars taqsimotlari va voz kechilgan soatlar boshlangʻich holatga qaytariladi. Davom etasizmi?',
      confirmLabel: 'Tiklash',
      danger: false,
      onConfirm: () => {
        clearAllMediaFiles().catch(() => {});
        const fresh = buildInitialAppState();
        setSchools(fresh.schools);
        setActiveSchoolId(fresh.schools[0].id);
        setSubjects(fresh.subjects);
        setRequirements(fresh.requirements);
        setClasses(fresh.classes);
        setTeachers(fresh.teachers);
        setWaivedHours(fresh.waivedHours);
        setUsers(fresh.users);
        setVacancies(fresh.vacancies);
        setCurriculumPlan(fresh.curriculumPlan);
        setAllocations(fresh.allocations);
        setSettings(fresh.settings);
        setConfirmState(null);
        notify('Barcha namuna maʻlumotlar va oʻqituvchi login/parollari tiklandi.', 'success');
      },
    });
  };

  const handleClearAllSampleData = () => {
    setConfirmState({
      title: 'Maʻlumotlarni Tozalash',
      message:
        'Diqqat! Barcha oʻqituvchilar, sinflar, voz kechilgan soatlar, vakansiyalar va dars taqsimotlari oʻchiriladi. Toza bazadan boshlashni tasdiqlaysizmi?',
      confirmLabel: 'Ha, Tozalash',
      danger: true,
      onConfirm: () => {
        clearAllMediaFiles().catch(() => {});
        setTeachers([]);
        setClasses([]);
        setWaivedHours([]);
        setAllocations([]);
        setVacancies([]);
        setUsers((prev) => prev.filter((u) => u.role !== 'teacher'));
        setConfirmState(null);
        notify('Barcha namuna maʻlumotlar tozalandi. Endi oʻz maʻlumotlaringizni kiritishingiz mumkin.', 'info');
      },
    });
  };

  // Password update & auto-account provisioning
  const handleUpdatePassword = (userId: string, newPass: string) => {
    setUsers((prev) => prev.map((u) => (u.id === userId ? { ...u, password: newPass } : u)));
    if (currentUser.id === userId) {
      setCurrentUser((prev) => ({ ...prev, password: newPass }));
    }
  };

  const handleSyncAllTeacherAccounts = () => {
    const result = syncTeacherUserAccounts(teachers, users, schools);
    setUsers(result.users);
    if (result.createdCount > 0) {
      notify(
        `${result.createdCount} nafar oʻqituvchiga avtomatik login va parol yaratildi.`,
        'success'
      );
    } else {
      notify('Barcha oʻqituvchilarning shaxsiy kabinet login/parollari allaqachon faol.', 'info');
    }
  };

  const handleResetTeacherPassword = (userId: string) => {
    const targetUser = users.find((u) => u.id === userId);
    const linkedTeacher = teachers.find((t) => t.id === targetUser?.teacherId);
    if (!targetUser || !linkedTeacher) return;

    const newPass = generateTeacherPassword(linkedTeacher, schools, String(Date.now()));
    handleUpdatePassword(userId, newPass);
    notify(`${targetUser.fullName} (@${targetUser.username}) uchun yangi parol: ${newPass}`, 'success');
  };

  // Teachers CRUD & sample helpers (with automatic personal account sync)
  const handleGenerateSampleTeachers = () => {
    const newSamples = generate50SampleTeachers(activeSchoolId, subjects, requirements);
    const nextTeachers = [
      ...teachers.filter((t) => t.schoolId !== activeSchoolId),
      ...newSamples,
    ];
    const { users: syncedUsers } = syncTeacherUserAccounts(nextTeachers, users, schools);
    setTeachers(nextTeachers);
    setUsers(syncedUsers);
    notify(
      `${activeSchool.name} uchun 50 nafar namuna oʻqituvchi va ularning avtomatik login/parollari yaratildi.`,
      'success'
    );
  };

  const handleClearSampleTeachers = () => {
    setConfirmState({
      title: 'Maktab Oʻqituvchilarini Tozalash',
      message: `${activeSchool.name} dagi barcha oʻqituvchilar va ularning shaxsiy kabinet hisoblarini oʻchirishni tasdiqlaysizmi?`,
      confirmLabel: 'Oʻchirish',
      danger: true,
      onConfirm: () => {
        const nextTeachers = teachers.filter((t) => t.schoolId !== activeSchoolId);
        const { users: syncedUsers } = syncTeacherUserAccounts(nextTeachers, users, schools);
        setTeachers(nextTeachers);
        setUsers(syncedUsers);
        setAllocations((prev) =>
          prev.map((a) => (a.schoolId === activeSchoolId ? { ...a, teacherId: null } : a))
        );
        setConfirmState(null);
        notify('Maktab oʻqituvchilari tozalandi.', 'info');
      },
    });
  };

  const handleSaveTeacher = (teacher: Teacher) => {
    const idx = teachers.findIndex((t) => t.id === teacher.id);
    const nextTeachers =
      idx >= 0
        ? teachers.map((t) => (t.id === teacher.id ? teacher : t))
        : [...teachers, teacher];
    const { users: syncedUsers, createdCount } = syncTeacherUserAccounts(nextTeachers, users, schools);
    setTeachers(nextTeachers);
    setUsers(syncedUsers);

    if (createdCount > 0) {
      const createdAcc = syncedUsers.find((u) => u.teacherId === teacher.id);
      if (createdAcc) {
        notify(
          `Xodim saqlandi va shaxsiy kabinet ochildi: Login @${createdAcc.username} · Parol: ${createdAcc.password}`,
          'success'
        );
      }
    }
  };

  const handleDeleteTeacher = (id: string) => {
    const target = teachers.find((t) => t.id === id);
    setConfirmState({
      title: 'Xodimni Oʻchirish',
      message: `${
        target ? `${target.lastName} ${target.firstName}` : 'Ushbu xodim'
      } ni tizimdan oʻchirishni tasdiqlaysizmi? Uning biriktirilgan dars soatlari vakant holatga oʻtadi.`,
      confirmLabel: 'Oʻchirish',
      danger: true,
      onConfirm: () => {
        const nextTeachers = teachers.filter((t) => t.id !== id);
        const { users: syncedUsers } = syncTeacherUserAccounts(nextTeachers, users, schools);
        setTeachers(nextTeachers);
        setUsers(syncedUsers);
        setAllocations((prev) =>
          prev.map((a) => (a.teacherId === id ? { ...a, teacherId: null, isLocked: false } : a))
        );
        setConfirmState(null);
        notify('Xodim va uning kabinet hisobi oʻchirildi.', 'info');
      },
    });
  };

  // PQ-3271 Requirements CRUD
  const handleSaveRequirement = (req: Requirement3271) => {
    setRequirements((prev) => {
      const idx = prev.findIndex((r) => r.id === req.id);
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = req;
        return copy;
      }
      return [...prev, req];
    });

    setTeachers((prevTeachers) =>
      prevTeachers.map((t) => {
        const updatedScores = t.scores.map((s) =>
          s.requirementId === req.id ? { ...s, points: Math.min(s.points, req.maxPoints) } : s
        );
        const newTotal = updatedScores.reduce((sum, s) => sum + (Number(s.points) || 0), 0);
        return { ...t, scores: updatedScores, totalScore: newTotal };
      })
    );
    notify('PQ-3271 talabi saqlandi va oʻqituvchilar ballari yangilandi.', 'success');
  };

  const handleDeleteRequirement = (id: string) => {
    setRequirements((prev) => prev.filter((r) => r.id !== id));
    setTeachers((prevTeachers) =>
      prevTeachers.map((t) => {
        const updatedScores = t.scores.filter((s) => s.requirementId !== id);
        const newTotal = updatedScores.reduce((sum, s) => sum + (Number(s.points) || 0), 0);
        return { ...t, scores: updatedScores, totalScore: newTotal };
      })
    );
    notify('PQ-3271 talabi oʻchirildi.', 'info');
  };

  const handleResetRequirementsToDefault = () => {
    setRequirements(initialRequirements3271);
    notify('PQ-3271 talablari standart holatga qaytarildi.', 'success');
  };

  // Waived Hours & Automatic PQ-3271 Redistribution
  const handleAddWaivedLog = (log: WaivedHoursLog) => {
    setWaivedHours((prev) => [log, ...prev]);
  };

  // Instant self-service teacher waiving: inserts already-redistributed logs + updates allocations atomically
  const handleSubmitInstantWaive = (
    newLogs: WaivedHoursLog[],
    updatedAllocations: WorkloadAllocation[]
  ) => {
    setWaivedHours((prev) => [...newLogs, ...prev]);
    setAllocations(updatedAllocations);
  };

  const handleApplyWaivedRedistribution = (
    updatedLog: WaivedHoursLog,
    updatedAllocations: WorkloadAllocation[]
  ) => {
    setWaivedHours((prev) => prev.map((w) => (w.id === updatedLog.id ? updatedLog : w)));
    setAllocations(updatedAllocations);
  };

  const handleBatchApplyWaivedRedistribution = (
    updatedLogs: WaivedHoursLog[],
    updatedAllocations: WorkloadAllocation[]
  ) => {
    const mapById = new Map(updatedLogs.map((l) => [l.id, l]));
    setWaivedHours((prev) => prev.map((w) => mapById.get(w.id) || w));
    setAllocations(updatedAllocations);
  };

  const handleDeleteWaivedLog = (id: string) => {
    setConfirmState({
      title: 'Voz Kechish Qaydini Oʻchirish',
      message: 'Ushbu voz kechilgan soat yozuvini roʻyxatdan oʻchirishni tasdiqlaysizmi?',
      confirmLabel: 'Oʻchirish',
      danger: true,
      onConfirm: () => {
        setWaivedHours((prev) => prev.filter((w) => w.id !== id));
        setConfirmState(null);
        notify('Voz kechish qaydi oʻchirildi.', 'info');
      },
    });
  };

  // Users CRUD
  const handleSaveUser = (u: User) => {
    setUsers((prev) => {
      const idx = prev.findIndex((user) => user.id === u.id);
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = u;
        return copy;
      }
      return [...prev, u];
    });
    if (currentUser.id === u.id) {
      setCurrentUser(u);
    }
  };

  const handleDeleteUser = (id: string) => {
    if (id === currentUser.id) {
      notify('Joriy tizimga kirgan foydalanuvchini oʻchirib boʻlmaydi.', 'warning');
      return;
    }
    setConfirmState({
      title: 'Foydalanuvchini Oʻchirish',
      message: 'Ushbu foydalanuvchi hisobini oʻchirishni tasdiqlaysizmi?',
      confirmLabel: 'Oʻchirish',
      danger: true,
      onConfirm: () => {
        setUsers((prev) => prev.filter((u) => u.id !== id));
        setConfirmState(null);
        notify('Foydalanuvchi oʻchirildi.', 'info');
      },
    });
  };

  // Schools CRUD
  const handleSaveSchool = (s: School) => {
    setSchools((prev) => {
      const idx = prev.findIndex((sch) => sch.id === s.id);
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = s;
        return copy;
      }
      return [...prev, s];
    });
  };

  const handleDeleteSchool = (id: string) => {
    if (schools.length <= 1) {
      notify('Tizimda kamida bitta maktab boʻlishi shart.', 'warning');
      return;
    }
    setConfirmState({
      title: 'Maktabni Oʻchirish',
      message:
        'Ushbu maktabni va unga tegishli sinf, oʻqituvchi hamda taqsimot maʻlumotlarini oʻchirishni tasdiqlaysizmi?',
      confirmLabel: 'Ha, Oʻchirish',
      danger: true,
      onConfirm: () => {
        const remaining = schools.filter((s) => s.id !== id);
        const nextTeachers = teachers.filter((t) => t.schoolId !== id);
        const { users: syncedUsers } = syncTeacherUserAccounts(nextTeachers, users, remaining);
        setSchools(remaining);
        setClasses((prev) => prev.filter((c) => c.schoolId !== id));
        setTeachers(nextTeachers);
        setUsers(syncedUsers);
        setAllocations((prev) => prev.filter((a) => a.schoolId !== id));
        setWaivedHours((prev) => prev.filter((w) => w.schoolId !== id));
        if (activeSchoolId === id && remaining.length > 0) {
          setActiveSchoolId(remaining[0].id);
        }
        setConfirmState(null);
        notify('Maktab oʻchirildi.', 'info');
      },
    });
  };

  // Subjects CRUD
  const handleSaveSubject = (subj: Subject) => {
    setSubjects((prev) => {
      const idx = prev.findIndex((s) => s.id === subj.id);
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = subj;
        return copy;
      }
      return [...prev, subj];
    });
  };

  const handleDeleteSubject = (id: string) => {
    setConfirmState({
      title: 'Fanni Oʻchirish',
      message: 'Ushbu fanni roʻyxatdan oʻchirishni tasdiqlaysizmi?',
      confirmLabel: 'Oʻchirish',
      danger: true,
      onConfirm: () => {
        setSubjects((prev) => prev.filter((s) => s.id !== id));
        setConfirmState(null);
        notify('Fan oʻchirildi.', 'info');
      },
    });
  };

  // Classes CRUD
  const handleSaveClass = (cls: SchoolClass) => {
    setClasses((prev) => {
      const idx = prev.findIndex((c) => c.id === cls.id);
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = cls;
        return copy;
      }
      return [...prev, cls];
    });
  };

  const handleBatchCreateClasses = (newClasses: SchoolClass[]) => {
    setClasses((prev) => [...prev, ...newClasses]);
  };

  const handleDeleteClass = (id: string) => {
    setConfirmState({
      title: 'Sinfni Oʻchirish',
      message: 'Ushbu sinfni va uning biriktirilgan dars taqsimotlarini oʻchirishni tasdiqlaysizmi?',
      confirmLabel: 'Oʻchirish',
      danger: true,
      onConfirm: () => {
        setClasses((prev) => prev.filter((c) => c.id !== id));
        setAllocations((prev) => prev.filter((a) => a.classId !== id));
        setConfirmState(null);
        notify('Sinf oʻchirildi.', 'info');
      },
    });
  };

  // Vacancies Upsert & Delete
  const handleSaveVacancy = (vacancy: Vacancy) => {
    setVacancies((prev) => {
      const idx = prev.findIndex((v) => v.id === vacancy.id);
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = vacancy;
        return copy;
      }
      return [vacancy, ...prev];
    });
  };

  const handleDeleteVacancy = (id: string) => {
    setVacancies((prev) => prev.filter((v) => v.id !== id));
  };

  // Settings update
  const handleUpdateSettings = (newSetting: DistributionSettings) => {
    setSettings((prev) => ({
      ...prev,
      [activeSchoolId]: newSetting,
    }));
  };

  // Sidebar live counts
  const activeUnassignedSubjectCount = useMemo(
    () => new Set(activeSnapshot.unassignedItems.map((i) => i.subjectId)).size,
    [activeSnapshot.unassignedItems]
  );

  const counts = {
    teachers: teachers.filter((t) => t.schoolId === activeSchoolId).length,
    requirements: requirements.length,
    waived: waivedHours.filter(
      (w) => w.schoolId === activeSchoolId && (w.status === 'kutilmoqda' || !w.reassignedTeacherId)
    ).length,
    schools: schools.length,
    subjects: subjects.length,
    classes: classes.filter((c) => c.schoolId === activeSchoolId).length,
    vacancies: activeUnassignedSubjectCount,
  };

  if (!isAuthenticated) {
    return (
      <LoginModal
        users={users}
        schools={schools}
        onLoginSuccess={handleLoginSuccess}
      />
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-sans antialiased flex flex-col transition-colors duration-200">
      {/* Top Header */}
      <Header
        schools={schools}
        activeSchoolId={activeSchoolId}
        onSelectSchool={setActiveSchoolId}
        currentUser={currentUser}
        users={users}
        onSelectUser={handleSelectUser}
        activeModule={activeModule}
        currentTheme={currentTheme}
        onChangeTheme={setCurrentTheme}
        onUpdatePassword={handleUpdatePassword}
        onClearAllData={handleClearAllSampleData}
        onResetDemoData={handleResetDemoData}
        onLogout={handleLogout}
        isSidebarCollapsed={isSidebarCollapsed}
        onToggleSidebar={() => setIsSidebarCollapsed((prev) => !prev)}
        onNotify={notify}
      />

      <div className="flex flex-1 w-full">
        {/* Left Navigation Sidebar */}
        <Sidebar
          activeModule={activeModule}
          onSelectModule={setActiveModule}
          currentUser={currentUser}
          counts={counts}
          isCollapsed={isSidebarCollapsed}
          onToggleSidebar={() => setIsSidebarCollapsed((prev) => !prev)}
        />

        {/* Main Content Workspace Area */}
        <main className="flex-1 p-4 sm:p-6 overflow-y-auto print:p-0">
          {activeModule === 'dashboard' && (
            <DashboardModule
              school={activeSchool}
              teachers={teachers}
              classes={classes}
              subjects={subjects}
              curriculumPlan={curriculumPlan}
              allocations={allocations}
              waivedHours={waivedHours}
              settings={activeSetting}
              onNavigate={setActiveModule}
              onToggle30Hours={(val) =>
                handleUpdateSettings({ ...activeSetting, allow30HoursOverload: val })
              }
            />
          )}

          {activeModule === 'teacher_portal' && (
            <TeacherPortalModule
              school={activeSchool}
              teachers={teachers}
              users={users}
              classes={classes}
              subjects={subjects}
              curriculumPlan={curriculumPlan}
              allocations={allocations}
              settings={activeSetting}
              requirements={requirements}
              waivedHours={waivedHours}
              currentUser={currentUser}
              onSubmitInstantWaive={handleSubmitInstantWaive}
              onNotify={notify}
            />
          )}

          {activeModule === 'teachers' && (
            <TeachersModule
              school={activeSchool}
              teachers={teachers}
              users={users}
              subjects={subjects}
              requirements={requirements}
              teacherSummary={activeSnapshot.teacherSummary}
              currentUser={currentUser}
              onSaveTeacher={handleSaveTeacher}
              onDeleteTeacher={handleDeleteTeacher}
              onGenerateSampleTeachers={handleGenerateSampleTeachers}
              onClearSampleTeachers={handleClearSampleTeachers}
              onSyncTeacherAccounts={handleSyncAllTeacherAccounts}
              onResetTeacherPassword={handleResetTeacherPassword}
              onNotify={notify}
            />
          )}

          {activeModule === 'requirements' && (
            <Requirements3271Module
              requirements={requirements}
              subjects={subjects}
              onSaveRequirement={handleSaveRequirement}
              onDeleteRequirement={handleDeleteRequirement}
              onResetRequirements={handleResetRequirementsToDefault}
            />
          )}

          {activeModule === 'waived' && (
            <WaivedHoursModule
              waivedHours={waivedHours}
              teachers={teachers}
              subjects={subjects}
              classes={classes}
              allocations={allocations}
              settings={activeSetting}
              schoolId={activeSchool.id}
              schoolName={activeSchool.name}
              currentUser={currentUser}
              onAddLog={handleAddWaivedLog}
              onApplyRedistribution={handleApplyWaivedRedistribution}
              onBatchApplyRedistribution={handleBatchApplyWaivedRedistribution}
              onDeleteLog={handleDeleteWaivedLog}
              onNotify={notify}
            />
          )}

          {activeModule === 'users' && (
            <UsersModule
              users={users}
              schools={schools}
              teachers={teachers}
              subjects={subjects}
              onSaveUser={handleSaveUser}
              onDeleteUser={handleDeleteUser}
              onSyncTeacherAccounts={handleSyncAllTeacherAccounts}
              onNotify={notify}
            />
          )}

          {activeModule === 'schools' && (
            <SchoolsModule
              schools={schools}
              activeSchoolId={activeSchoolId}
              teachers={teachers}
              classes={classes}
              subjects={subjects}
              curriculumPlan={curriculumPlan}
              allocations={allocations}
              settingsMap={settings}
              onSelectActiveSchool={(id) => {
                setActiveSchoolId(id);
                notify('Faol maktab almashtirildi.', 'info');
              }}
              onSaveSchool={handleSaveSchool}
              onDeleteSchool={handleDeleteSchool}
              onNotify={notify}
            />
          )}

          {activeModule === 'subjects' && (
            <SubjectsModule
              subjects={subjects}
              onSaveSubject={handleSaveSubject}
              onDeleteSubject={handleDeleteSubject}
              onNotify={notify}
            />
          )}

          {activeModule === 'classes' && (
            <ClassesModule
              school={activeSchool}
              classes={classes}
              onSaveClass={handleSaveClass}
              onBatchCreateClasses={handleBatchCreateClasses}
              onDeleteClass={handleDeleteClass}
              onNotify={notify}
            />
          )}

          {activeModule === 'curriculum' && (
            <CurriculumModule
              curriculumPlan={curriculumPlan}
              onSaveCurriculumPlan={setCurriculumPlan}
              onNotify={notify}
            />
          )}

          {activeModule === 'distribution' && (
            <DistributionModule
              schoolId={activeSchool.id}
              schoolName={activeSchool.name}
              classes={classes}
              subjects={subjects}
              teachers={teachers}
              curriculumPlan={curriculumPlan}
              currentAllocations={allocations}
              waivedHours={waivedHours}
              settings={activeSetting}
              currentUser={currentUser}
              onUpdateSettings={handleUpdateSettings}
              onSaveAllocations={setAllocations}
              onNotify={notify}
            />
          )}

          {activeModule === 'reports' && (
            <ReportsModule
              schools={schools}
              activeSchoolId={activeSchoolId}
              teachers={teachers}
              classes={classes}
              subjects={subjects}
              curriculumPlan={curriculumPlan}
              allocations={allocations}
              waivedHours={waivedHours}
              settingsMap={settings}
              currentUser={currentUser}
            />
          )}

          {activeModule === 'ustama823' && (
            <Ustama823Module
              school={activeSchool}
              teachers={teachers}
              subjects={subjects}
              onSaveTeacherScore={(teacherId, score) => {
                // Save VMQ-823 ustama score separately — NEVER overwrite PQ-3271 totalScore!
                setTeachers((prev) =>
                  prev.map((t) =>
                    t.id === teacherId ? { ...t, ustama823Score: score } : t
                  )
                );
              }}
              onNotify={notify}
            />
          )}

          {activeModule === 'vacancies' && (
            <VacanciesModule
              vacancies={vacancies}
              schools={schools}
              subjects={subjects}
              classes={classes}
              teachers={teachers}
              curriculum={curriculumPlan}
              allocations={allocations}
              settings={settings}
              activeSchoolId={activeSchoolId}
              currentUser={currentUser}
              onSaveVacancy={handleSaveVacancy}
              onDeleteVacancy={handleDeleteVacancy}
              onNavigateToDistribution={() => setActiveModule('distribution')}
              onNotify={notify}
            />
          )}
        </main>
      </div>

      {/* Global Toast Notification */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 max-w-md print:hidden">
          <div
            className={`flex items-center gap-3 px-4 py-3 rounded-xl shadow-xl border text-xs font-semibold ${
              toast.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                : toast.type === 'warning'
                ? 'bg-amber-50 border-amber-200 text-amber-900'
                : 'bg-blue-50 border-blue-200 text-blue-900'
            }`}
          >
            {toast.type === 'success' && <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />}
            {toast.type === 'warning' && <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />}
            {toast.type === 'info' && <Info className="w-4 h-4 text-blue-600 shrink-0" />}
            <span className="flex-1">{toast.msg}</span>
            <button
              onClick={() => setToast(null)}
              className="p-0.5 rounded hover:bg-black/5 text-slate-500 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Global In-App Confirm Dialog */}
      {confirmState && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 print:hidden">
          <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-md p-6 shadow-2xl space-y-4 text-slate-900">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div
                  className={`p-2 rounded-xl ${
                    confirmState.danger
                      ? 'bg-rose-50 text-rose-600 border border-rose-200'
                      : 'bg-blue-50 text-blue-600 border border-blue-200'
                  }`}
                >
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <h3 className="text-sm font-bold text-slate-900">{confirmState.title}</h3>
              </div>
              <button
                onClick={() => setConfirmState(null)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">{confirmState.message}</p>
            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                onClick={() => setConfirmState(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-100 text-slate-700 hover:bg-slate-200 cursor-pointer"
              >
                Bekor qilish
              </button>
              <button
                onClick={confirmState.onConfirm}
                className={`px-4 py-2 rounded-xl text-xs font-bold text-white shadow-xs cursor-pointer ${
                  confirmState.danger
                    ? 'bg-rose-600 hover:bg-rose-700'
                    : 'bg-blue-600 hover:bg-blue-700'
                }`}
              >
                {confirmState.confirmLabel || 'Tasdiqlash'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

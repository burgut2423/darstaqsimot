import React, { useState, useEffect } from 'react';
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
  initialTeachers,
  initialWaivedHours,
  initialUsers,
  initialCurriculumPlan,
  initialSettings,
  initialVacancies,
} from './data/initialData';
import { Header, ThemeId } from './components/Header';
import { Sidebar } from './components/Sidebar';
import { DashboardModule } from './components/modules/DashboardModule';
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
import { autoDistributeWorkload } from './utils/distributionEngine';
import { generate50SampleTeachers } from './utils/sampleTeachersGenerator';

export default function App() {
  // Global State
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(true);
  const [currentTheme, setCurrentTheme] = useState<ThemeId>('academic');
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState<boolean>(false);
  const [schools, setSchools] = useState<School[]>(initialSchools);
  const [activeSchoolId, setActiveSchoolId] = useState<string>(initialSchools[0].id);

  // Apply visual theme to document HTML element
  useEffect(() => {
    const root = document.documentElement;
    root.classList.remove('dark', 'theme-academic', 'theme-white', 'theme-bright', 'theme-metro', 'theme-emerald', 'theme-ruby', 'theme-dark', 'theme-indigo');
    root.classList.add(`theme-${currentTheme}`);
    if (currentTheme === 'dark') {
      root.classList.add('dark');
    }
  }, [currentTheme]);

  const [subjects, setSubjects] = useState<Subject[]>(initialSubjects);
  const [requirements, setRequirements] = useState<Requirement3271[]>(initialRequirements3271);
  const [classes, setClasses] = useState<SchoolClass[]>(initialClasses);
  const [teachers, setTeachers] = useState<Teacher[]>(() =>
    generate50SampleTeachers('school-1', initialSubjects, initialRequirements3271)
  );
  const [waivedHours, setWaivedHours] = useState<WaivedHoursLog[]>(initialWaivedHours);
  const [users, setUsers] = useState<User[]>(initialUsers);
  const [currentUser, setCurrentUser] = useState<User>(initialUsers[0]);
  const [vacancies, setVacancies] = useState<Vacancy[]>(initialVacancies);

  const handleGenerateSampleTeachers = () => {
    const newSamples = generate50SampleTeachers(activeSchoolId, subjects, requirements);
    setTeachers((prev) => [
      ...prev.filter((t) => t.schoolId !== activeSchoolId),
      ...newSamples,
    ]);
  };

  const handleClearSampleTeachers = () => {
    setTeachers((prev) => prev.filter((t) => t.schoolId !== activeSchoolId));
  };

  const handleAddVacancy = (newVac: Vacancy) => {
    setVacancies((prev) => [newVac, ...prev]);
  };

  const handleUpdateVacancy = (updatedVac: Vacancy) => {
    setVacancies((prev) => prev.map((v) => (v.id === updatedVac.id ? updatedVac : v)));
  };

  const handleDeleteVacancy = (id: string) => {
    setVacancies((prev) => prev.filter((v) => v.id !== id));
  };

  const handleLoginSuccess = (user: User) => {
    setCurrentUser(user);
    setIsAuthenticated(true);
    if (user.role === 'school_admin' && user.schoolId) {
      setActiveSchoolId(user.schoolId);
    }
  };

  const handleLogout = () => {
    setIsAuthenticated(false);
  };

  const handleSelectUser = (user: User) => {
    setCurrentUser(user);
    if (user.role === 'school_admin' && user.schoolId) {
      setActiveSchoolId(user.schoolId);
    }
  };
  const [curriculumPlan, setCurriculumPlan] = useState<CurriculumPlanItem[]>(initialCurriculumPlan);
  const [allocations, setAllocations] = useState<WorkloadAllocation[]>([]);
  const [settings, setSettings] = useState<Record<string, DistributionSettings>>(initialSettings);

  const [activeModule, setActiveModule] = useState<ModuleKey>('dashboard');

  const activeSchool = schools.find((s) => s.id === activeSchoolId) || schools[0];
  const activeSetting = settings[activeSchoolId] || {
    schoolId: activeSchoolId,
    allow30HoursOverload: false,
    primaryMaxHours: 18,
    upperMaxHours: 20,
    customMaxHours: 30,
    autoPrioritizeScore: true,
  };

  // Auto-seed requirements if empty
  const handleEnsureRequirements = () => {
    if (requirements.length === 0) {
      setRequirements(initialRequirements3271);
      return initialRequirements3271;
    }
    return requirements;
  };

  // Clear all sample data for clean custom data input
  const handleClearAllSampleData = () => {
    if (
      confirm(
        "Diqqat! Barcha namuna ma'lumotlarini (o'qituvchilar, sinflar, voz kechilgan soatlar va taqsimotlar) tozalab, toza tizimdan boshlashni tasdiqlaysizmi?"
      )
    ) {
      setTeachers([]);
      setClasses([]);
      setWaivedHours([]);
      setAllocations([]);
      alert("Barcha namuna ma'lumotlar tozalandi! Endi o'zingizning haqiqiy ma'lumotlaringizni kiritishingiz mumkin.");
    }
  };

  // Update User Password
  const handleUpdatePassword = (userId: string, newPass: string) => {
    setUsers((prev) =>
      prev.map((u) => (u.id === userId ? { ...u, password: newPass } : u))
    );
    if (currentUser.id === userId) {
      setCurrentUser((prev) => ({ ...prev, password: newPass }));
    }
  };

  // Handlers for Teachers
  const handleSaveTeacher = (teacher: Teacher) => {
    setTeachers((prev) => {
      const idx = prev.findIndex((t) => t.id === teacher.id);
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = teacher;
        return copy;
      }
      return [...prev, teacher];
    });
  };

  const handleDeleteTeacher = (id: string) => {
    if (confirm("Ushbu xodimni o'chirishni tasdiqlaysizmi?")) {
      setTeachers((prev) => prev.filter((t) => t.id !== id));
    }
  };

  // Handlers for Requirements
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

    // Sync with teachers: clamp points to new maxPoints and recalculate totalScore
    setTeachers((prevTeachers) =>
      prevTeachers.map((t) => {
        const updatedScores = t.scores.map((s) => {
          if (s.requirementId === req.id) {
            return { ...s, points: Math.min(s.points, req.maxPoints) };
          }
          return s;
        });
        const newTotal = updatedScores.reduce((sum, s) => sum + (Number(s.points) || 0), 0);
        return { ...t, scores: updatedScores, totalScore: newTotal };
      })
    );
  };

  const handleDeleteRequirement = (id: string) => {
    setRequirements((prev) => prev.filter((r) => r.id !== id));

    // Sync with teachers: remove deleted requirement score and recalculate totalScore
    setTeachers((prevTeachers) =>
      prevTeachers.map((t) => {
        const updatedScores = t.scores.filter((s) => s.requirementId !== id);
        const newTotal = updatedScores.reduce((sum, s) => sum + (Number(s.points) || 0), 0);
        return { ...t, scores: updatedScores, totalScore: newTotal };
      })
    );
  };

  const handleResetRequirementsToDefault = () => {
    setRequirements(initialRequirements3271);
  };

  // Handlers for Waived Hours
  const handleAddWaivedLog = (log: WaivedHoursLog) => {
    setWaivedHours((prev) => [log, ...prev]);
  };

  const handleDeleteWaivedLog = (id: string) => {
    setWaivedHours((prev) => prev.filter((w) => w.id !== id));
  };

  const handleUpdateWaivedLog = (log: WaivedHoursLog) => {
    setWaivedHours((prev) => prev.map((w) => (w.id === log.id ? log : w)));
  };

  // Handlers for Users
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
  };

  const handleDeleteUser = (id: string) => {
    if (confirm("Foydalanuvchini o'chirishni tasdiqlaysizmi?")) {
      setUsers((prev) => prev.filter((u) => u.id !== id));
    }
  };

  // Handlers for Schools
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
      alert("Tizimda kamida bitta maktab bo'lishi lozim!");
      return;
    }
    if (confirm("Maktabni va uning ma'lumotlarini o'chirishni tasdiqlaysizmi?")) {
      setSchools((prev) => prev.filter((s) => s.id !== id));
      if (activeSchoolId === id) {
        const remaining = schools.filter((s) => s.id !== id);
        setActiveSchoolId(remaining[0].id);
      }
    }
  };

  // Handlers for Subjects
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
    if (confirm("Fanni o'chirishni tasdiqlaysizmi?")) {
      setSubjects((prev) => prev.filter((s) => s.id !== id));
    }
  };

  // Handlers for Classes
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
    if (confirm("Sinfni o'chirishni tasdiqlaysizmi?")) {
      setClasses((prev) => prev.filter((c) => c.id !== id));
    }
  };

  // Handlers for Distribution & Settings
  const handleSaveAllocations = (newAllocations: WorkloadAllocation[]) => {
    setAllocations((prev) => [
      ...prev.filter((a) => a.schoolId !== activeSchoolId),
      ...newAllocations,
    ]);
  };

  const handleUpdateSettings = (newSetting: DistributionSettings) => {
    setSettings((prev) => ({
      ...prev,
      [activeSchoolId]: newSetting,
    }));
  };

  const activeSchoolSettings = settings[activeSchoolId] || {
    schoolId: activeSchoolId,
    allow30HoursOverload: false,
    primaryMaxHours: 18,
    upperMaxHours: 20,
    customMaxHours: 30,
    autoPrioritizeScore: true,
  };

  const activeDistResult = autoDistributeWorkload(
    activeSchoolId,
    classes,
    subjects,
    teachers,
    curriculumPlan,
    activeSchoolSettings,
    allocations
  );

  const activeUnassignedSubjectIds = new Set(
    activeDistResult.unassignedItems.map((i) => i.subjectId)
  );

  const counts = {
    teachers: teachers.filter((t) => t.schoolId === activeSchoolId).length,
    requirements: requirements.length,
    waived: waivedHours.filter((w) => w.schoolId === activeSchoolId).length,
    schools: schools.length,
    subjects: subjects.length,
    classes: classes.filter((c) => c.schoolId === activeSchoolId).length,
    vacancies: activeUnassignedSubjectIds.size,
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
        onLogout={handleLogout}
        isSidebarCollapsed={isSidebarCollapsed}
        onToggleSidebar={() => setIsSidebarCollapsed((prev) => !prev)}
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
        <main className="flex-1 p-6 overflow-y-auto">
          {activeModule === 'dashboard' && (
            <DashboardModule
              school={activeSchool}
              teachers={teachers}
              classes={classes}
              subjects={subjects}
              curriculumPlan={curriculumPlan}
              waivedHours={waivedHours}
              allocations={allocations}
              onNavigate={setActiveModule}
              allow30HoursOverload={activeSetting.allow30HoursOverload}
              onToggle30Hours={(val) =>
                handleUpdateSettings({ ...activeSetting, allow30HoursOverload: val })
              }
            />
          )}

          {activeModule === 'teachers' && (
            <TeachersModule
              school={activeSchool}
              teachers={teachers}
              subjects={subjects}
              requirements={requirements}
              currentUser={currentUser}
              onSaveTeacher={handleSaveTeacher}
              onDeleteTeacher={handleDeleteTeacher}
              onGenerateSampleTeachers={handleGenerateSampleTeachers}
              onClearSampleTeachers={handleClearSampleTeachers}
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
              school={activeSchool}
              teachers={teachers}
              subjects={subjects}
              classes={classes}
              waivedHours={waivedHours}
              onAddWaivedLog={handleAddWaivedLog}
              onDeleteWaivedLog={handleDeleteWaivedLog}
              onUpdateWaivedLog={handleUpdateWaivedLog}
            />
          )}

          {activeModule === 'users' && (
            <UsersModule
              users={users}
              schools={schools}
              onSaveUser={handleSaveUser}
              onDeleteUser={handleDeleteUser}
            />
          )}

          {activeModule === 'schools' && (
            <SchoolsModule
              schools={schools}
              activeSchoolId={activeSchoolId}
              onSelectActiveSchool={setActiveSchoolId}
              onSaveSchool={handleSaveSchool}
              onDeleteSchool={handleDeleteSchool}
            />
          )}

          {activeModule === 'subjects' && (
            <SubjectsModule
              subjects={subjects}
              onSaveSubject={handleSaveSubject}
              onDeleteSubject={handleDeleteSubject}
            />
          )}

          {activeModule === 'classes' && (
            <ClassesModule
              school={activeSchool}
              classes={classes}
              onSaveClass={handleSaveClass}
              onBatchCreateClasses={handleBatchCreateClasses}
              onDeleteClass={handleDeleteClass}
            />
          )}

          {activeModule === 'curriculum' && (
            <CurriculumModule
              curriculumPlan={curriculumPlan}
              onSaveCurriculumPlan={setCurriculumPlan}
            />
          )}

          {activeModule === 'distribution' && (
            <DistributionModule
              school={activeSchool}
              teachers={teachers}
              classes={classes}
              subjects={subjects}
              curriculumPlan={curriculumPlan}
              allocations={allocations}
              settings={activeSetting}
              requirements={requirements}
              onEnsureRequirements={handleEnsureRequirements}
              onSaveAllocations={handleSaveAllocations}
              onUpdateSettings={handleUpdateSettings}
            />
          )}

          {activeModule === 'reports' && (
            <ReportsModule
              school={activeSchool}
              allSchools={schools}
              teachers={teachers}
              classes={classes}
              subjects={subjects}
              curriculumPlan={curriculumPlan}
              allocations={allocations}
            />
          )}

          {activeModule === 'ustama823' && (
            <Ustama823Module
              school={activeSchool}
              teachers={teachers}
              subjects={subjects}
              onSaveTeacherScore={(teacherId, score) => {
                setTeachers((prev) =>
                  prev.map((t) => (t.id === teacherId ? { ...t, totalScore: score } : t))
                );
              }}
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
              onAddVacancy={handleAddVacancy}
              onUpdateVacancy={handleUpdateVacancy}
              onDeleteVacancy={handleDeleteVacancy}
              onNavigateToDistribution={() => setActiveModule('distribution')}
            />
          )}
        </main>
      </div>
    </div>
  );
}

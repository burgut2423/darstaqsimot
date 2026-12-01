import React, { useState } from 'react';
import * as XLSX from 'xlsx';
import { School, Teacher, Subject } from '../../types';
import {
  Award,
  CheckCircle2,
  XCircle,
  Save,
  BookOpen,
  UserCheck,
  ExternalLink,
  Sparkles,
  FileText,
  GraduationCap,
  Users,
  ShieldCheck,
  Building2,
  Library,
  HeartPulse,
  FileDown,
  Search,
  Filter,
  TrendingUp,
  Edit3,
  Check,
  X,
  ListFilter,
  PieChart,
  UserX,
} from 'lucide-react';

interface Ustama823ModuleProps {
  school: School;
  teachers: Teacher[];
  subjects: Subject[];
  onSaveTeacherScore?: (teacherId: string, score: number) => void;
  onNotify?: (msg: string, type?: 'success' | 'info' | 'warning') => void;
}

export const Ustama823Module: React.FC<Ustama823ModuleProps> = ({
  school,
  teachers,
  subjects,
  onSaveTeacherScore,
  onNotify,
}) => {
  const schoolTeachers = teachers.filter((t) => t.schoolId === school.id);
  const activeTeachers = schoolTeachers.length > 0 ? schoolTeachers : teachers;

  // Navigation state
  const [mainView, setMainView] = useState<'calculator' | 'staff_results'>('staff_results');
  const [activeTab, setActiveTab] = useState<'pedagog' | 'kutubxona' | 'psixolog'>('pedagog');

  // Local state to store saved scores map if teacher object doesn't update immediately
  const [savedScoresMap, setSavedScoresMap] = useState<Record<string, number>>({});

  // Staff Results View Filters
  const [filterEligibility, setFilterEligibility] = useState<'all' | 'loyiq' | 'olmaydigan'>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState<'all' | 'boshlangich' | 'yuqori'>('all');

  // ---------- PEDAGOG CALCULATOR STATE ----------
  const [selectedTeacherId, setSelectedTeacherId] = useState<string>(
    activeTeachers[0]?.id || ''
  );
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>(
    subjects[0]?.id || ''
  );
  const [pSubjectType, setPSubjectType] = useState<'normal' | 'murakkab'>('normal');
  const [pClassType, setPClassType] = useState<'yuqori' | 'boshlang'>('yuqori');
  const [pToifa, setPToifa] = useState<number>(10); // 0, 5, 10, 20
  const [pStaj, setPStaj] = useState<number>(7); // 0, 4, 7, 10

  const [pSifat, setPSifat] = useState<number>(4);
  const [pOlimp, setPOlimp] = useState<number>(10);
  const [pBoshlang, setPBoshlang] = useState<number>(10);
  const [pOmmal, setPOmmal] = useState<number>(8);
  const [pSinf, setPSinf] = useState<number>(5);
  const [pKurs, setPKurs] = useState<number>(10);
  const [pTashqari, setPTashqari] = useState<number>(5);

  // ---------- KUTUBXONACHI STATE ----------
  const [kName, setKName] = useState('Nazarova Zebo (Kutubxonachi)');
  const [kEdu, setKEdu] = useState(10);
  const [kKurs, setKKurs] = useState(10);
  const [kStaj, setKStaj] = useState(10);
  const [kDars, setKDars] = useState(20);
  const [kJalb, setKJalb] = useState(20);

  // ---------- PSIXOLOG STATE ----------
  const [psName, setPsName] = useState('Ismoilova Nargiza (Psixolog)');
  const [psEdu, setPsEdu] = useState(10);
  const [psKurs, setPsKurs] = useState(10);
  const [psDars, setPsDars] = useState(30);
  const [psIjod, setPsIjod] = useState(10);
  const [psKeng1, setPsKeng1] = useState(5);
  const [psKeng2, setPsKeng2] = useState(5);
  const [psUq, setPsUq] = useState(5);

  // Calculate Pedagog Total
  const currentOlimpOrBoshlang = pClassType === 'yuqori' ? pOlimp : pBoshlang;
  const pTotalScore =
    pSifat +
    currentOlimpOrBoshlang +
    pOmmal +
    pStaj +
    pSinf +
    pKurs +
    pTashqari +
    pToifa;

  const getPedUstamaPct = (score: number) => {
    if (score >= 96) return 40;
    if (score >= 91) return 35;
    if (score >= 86) return 30;
    if (score >= 81) return 25;
    if (score >= 76) return 20;
    if (score >= 71) return 15;
    if (score >= 65) return 10;
    return 0;
  };

  const pUstamaPct = getPedUstamaPct(pTotalScore);

  // Calculate Kutubxonachi Total
  const kTotalScore = kEdu + kKurs + kStaj + kDars + kJalb;
  const getKutUstamaPct = (score: number) => {
    if (score >= 86) return 20;
    if (score >= 76) return 15;
    if (score >= 65) return 10;
    return 0;
  };
  const kUstamaPct = getKutUstamaPct(kTotalScore);

  // Calculate Psixolog Total
  const psTotalScore = psEdu + psKurs + psDars + psIjod + psKeng1 + psKeng2 + psUq;
  const getPsUstamaPct = (score: number) => {
    if (score >= 86) return 20;
    if (score >= 76) return 15;
    if (score >= 65) return 10;
    return 0;
  };
  const psUstamaPct = getPsUstamaPct(psTotalScore);

  // Helper to get teacher effective VMQ-823 score (separate from PQ-3271 score)
  const getTeacherScore = (t: Teacher) => {
    if (savedScoresMap[t.id] !== undefined) {
      return savedScoresMap[t.id];
    }
    return t.ustama823Score ?? t.totalScore ?? 0;
  };

  // Handle Save Pedagog Ustama
  const handleSavePedagog = () => {
    const selectedTeacher = activeTeachers.find((t) => t.id === selectedTeacherId);
    const name = selectedTeacher
      ? `${selectedTeacher.lastName} ${selectedTeacher.firstName}`
      : 'Oʻqituvchi';

    if (selectedTeacher) {
      setSavedScoresMap((prev) => ({ ...prev, [selectedTeacher.id]: pTotalScore }));
      if (onSaveTeacherScore) {
        onSaveTeacherScore(selectedTeacher.id, pTotalScore);
      }
    }

    onNotify?.(
      `${name}: VMQ-823 natijasi saqlandi — ${pTotalScore}/100 ball (${pUstamaPct}% ustama). PQ-3271 balli oʻzgarmadi.`,
      pUstamaPct > 0 ? 'success' : 'info'
    );
  };

  // Select teacher for calculation
  const handleSelectTeacherForCalc = (teacherId: string) => {
    setSelectedTeacherId(teacherId);
    const tch = activeTeachers.find((t) => t.id === teacherId);
    if (tch) {
      if (tch.subjectIds.length > 0) {
        setSelectedSubjectId(tch.subjectIds[0]);
      }
      setPClassType(tch.type === 'boshlangich' ? 'boshlang' : 'yuqori');
      // Set toifa base
      const currentScore = getTeacherScore(tch);
      if (currentScore > 0) {
        setPSifat(Math.min(5, Math.floor(currentScore / 15)));
        setPOlimp(Math.min(25, Math.floor(currentScore / 4)));
        setPBoshlang(Math.min(25, Math.floor(currentScore / 4)));
      }
    }
    setActiveTab('pedagog');
    setMainView('calculator');
  };

  // Staff Statistics Calculation
  const staffStats = activeTeachers.map((t) => {
    const score = getTeacherScore(t);
    const pct = getPedUstamaPct(score);
    const isEligible = score >= 65;
    return {
      teacher: t,
      score,
      pct,
      isEligible,
    };
  });

  const totalStaffCount = staffStats.length;
  const eligibleStaff = staffStats.filter((s) => s.isEligible);
  const nonEligibleStaff = staffStats.filter((s) => !s.isEligible);
  const eligibleCount = eligibleStaff.length;
  const nonEligibleCount = nonEligibleStaff.length;
  const avgUstamaPct =
    totalStaffCount > 0
      ? (staffStats.reduce((acc, curr) => acc + curr.pct, 0) / totalStaffCount).toFixed(1)
      : '0.0';

  // Filter staff list
  const filteredStaff = staffStats.filter((item) => {
    const { teacher, score, isEligible } = item;
    const nameMatch = `${teacher.lastName} ${teacher.firstName} ${teacher.middleName}`
      .toLowerCase()
      .includes(searchTerm.toLowerCase());
    const subjectMatch = teacher.subjectIds.some((sId) => {
      const s = subjects.find((sub) => sub.id === sId);
      return s?.name.toLowerCase().includes(searchTerm.toLowerCase());
    });

    if (!nameMatch && !subjectMatch) return false;

    if (filterType !== 'all' && teacher.type !== filterType) return false;

    if (filterEligibility === 'loyiq' && !isEligible) return false;
    if (filterEligibility === 'olmaydigan' && isEligible) return false;

    return true;
  });

  // Export excel function
  const handleExportExcel = () => {
    const workbook = XLSX.utils.book_new();
    const data = staffStats.map((item, idx) => {
      const t = item.teacher;
      const tSubjects = t.subjectIds
        .map((sId) => subjects.find((s) => s.id === sId)?.name)
        .filter(Boolean)
        .join(', ');

      return {
        'T/r': idx + 1,
        'Oʻqituvchi F.I.Sh.': `${t.lastName} ${t.firstName} ${t.middleName}`,
        'Toifasi/Yoʻnalishi': t.type === 'boshlangich' ? 'Boshlangʻich (1-4)' : 'Yuqori sinf (5-11)',
        'Biriktirilgan Fanlar': tSubjects || 'Fan ko\'rsatilmagan',
        '823-Qaror Jami Balli': item.score,
        'Belgilangan Ustama Foizi': `${item.pct}%`,
        'Holati (Natija)': item.isEligible
          ? `Ustamaga loyiq (${item.pct}%)`
          : 'Ustama olmaydi (0%)',
      };
    });

    const ws = XLSX.utils.json_to_sheet(data);
    XLSX.utils.book_append_sheet(workbook, ws, '823 Ustama Natijalari');
    XLSX.writeFile(workbook, `${school.number}_Maktab_823_Ustama_Xodimlar.xlsx`);
  };

  return (
    <div className="space-y-6">
      {/* Top Header Card */}
      <div className="bg-white border border-slate-200 p-6 rounded-2xl shadow-xs space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center space-x-3">
            <div className="w-12 h-12 bg-blue-600 rounded-xl text-white flex items-center justify-center shrink-0 shadow-md shadow-blue-500/20">
              <Award className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-bold text-blue-600 uppercase tracking-widest font-mono">
                  VMQ № 823 — 30.09.2019
                </span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 border border-emerald-200">
                  Tizimda Saqlash Yoqilgan
                </span>
              </div>
              <h1 className="text-xl font-black text-slate-900 tracking-tight">
                823-sonli Qaror Ustama Tizimi va Xodimlarni Baholash
              </h1>
              <p className="text-xs text-slate-500">
                Pedagog xodimlarni 823-sonli qaror mezonlari bo'yicha baholash, ustamaga loyiqlarni aniqlash va saqlash
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={handleExportExcel}
              className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-3.5 py-2 rounded-xl text-xs flex items-center gap-1.5 transition shadow-xs cursor-pointer"
              title="823-sonli qaror ustamalarini Excel formatida yuklab olish"
            >
              <FileDown className="w-4 h-4" />
              <span>Excel Ustama Roʻyxati (.xlsx)</span>
            </button>

            <span className="text-xs font-semibold px-3 py-2 rounded-xl bg-slate-100 text-slate-700 border border-slate-200 flex items-center gap-1.5">
              <Building2 className="w-4 h-4 text-blue-600" />
              <span>{school.name}</span>
            </span>
          </div>
        </div>

        {/* Main View Mode Navigation Switcher */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-3 border-t border-slate-100">
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <button
              onClick={() => setMainView('staff_results')}
              className={`flex-1 sm:flex-none px-4 py-2.5 rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 ${
                mainView === 'staff_results'
                  ? 'bg-blue-600 text-white shadow-sm shadow-blue-500/20'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-200'
              }`}
            >
              <Users className="w-4 h-4" />
              <span>Xodimlar Kesimida Natijalar</span>
              <span className="ml-1 px-1.5 py-0.5 rounded-full text-[10px] font-mono bg-white/20">
                {totalStaffCount}
              </span>
            </button>

            <button
              onClick={() => setMainView('calculator')}
              className={`flex-1 sm:flex-none px-4 py-2.5 rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 ${
                mainView === 'calculator'
                  ? 'bg-blue-600 text-white shadow-sm shadow-blue-500/20'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-200'
              }`}
            >
              <Award className="w-4 h-4" />
              <span>823 Ustama Hisoblagichi</span>
            </button>
          </div>

          {mainView === 'calculator' && (
            <div className="flex items-center space-x-2 w-full sm:w-auto overflow-x-auto">
              <button
                onClick={() => setActiveTab('pedagog')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 ${
                  activeTab === 'pedagog'
                    ? 'bg-blue-100 text-blue-900 border border-blue-300 font-extrabold'
                    : 'bg-slate-50 text-slate-600 hover:bg-slate-100 border border-slate-200'
                }`}
              >
                <GraduationCap className="w-3.5 h-3.5" />
                <span>Oʻqituvchi</span>
              </button>

              <button
                onClick={() => setActiveTab('kutubxona')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 ${
                  activeTab === 'kutubxona'
                    ? 'bg-blue-100 text-blue-900 border border-blue-300 font-extrabold'
                    : 'bg-slate-50 text-slate-600 hover:bg-slate-100 border border-slate-200'
                }`}
              >
                <Library className="w-3.5 h-3.5" />
                <span>Kutubxonachi</span>
              </button>

              <button
                onClick={() => setActiveTab('psixolog')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 ${
                  activeTab === 'psixolog'
                    ? 'bg-blue-100 text-blue-900 border border-blue-300 font-extrabold'
                    : 'bg-slate-50 text-slate-600 hover:bg-slate-100 border border-slate-200'
                }`}
              >
                <HeartPulse className="w-3.5 h-3.5" />
                <span>Psixolog</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* VIEW 1: XODIMLAR KESIMIDA USTAMA NATIJALARI */}
      {mainView === 'staff_results' && (
        <div className="space-y-6">
          {/* Summary Metric KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Total Staff */}
            <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs flex items-center justify-between">
              <div>
                <div className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                  Jami Xodimlar
                </div>
                <div className="text-2xl font-black text-slate-900 font-mono mt-0.5">
                  {totalStaffCount} <span className="text-xs text-slate-400 font-sans">nafar</span>
                </div>
                <div className="text-[11px] text-slate-500 mt-1">Maktab pedagoglar tarkibi</div>
              </div>
              <div className="w-10 h-10 bg-slate-100 rounded-xl flex items-center justify-center text-slate-700">
                <Users className="w-5 h-5" />
              </div>
            </div>

            {/* Eligible for Ustama */}
            <div className="bg-emerald-50/80 border border-emerald-200 rounded-2xl p-4 shadow-xs flex items-center justify-between">
              <div>
                <div className="text-xs font-bold text-emerald-800 uppercase tracking-wider">
                  Ustamaga Loyiqlar
                </div>
                <div className="text-2xl font-black text-emerald-700 font-mono mt-0.5">
                  {eligibleCount} <span className="text-xs text-emerald-600 font-sans">nafar</span>
                </div>
                <div className="text-[11px] text-emerald-700 font-semibold mt-1">
                  65–100 ball ({totalStaffCount > 0 ? Math.round((eligibleCount / totalStaffCount) * 100) : 0}%)
                </div>
              </div>
              <div className="w-10 h-10 bg-emerald-600 rounded-xl flex items-center justify-center text-white shadow-sm shadow-emerald-500/20">
                <CheckCircle2 className="w-5 h-5" />
              </div>
            </div>

            {/* Ineligible for Ustama */}
            <div className="bg-rose-50/80 border border-rose-200 rounded-2xl p-4 shadow-xs flex items-center justify-between">
              <div>
                <div className="text-xs font-bold text-rose-800 uppercase tracking-wider">
                  Ustama Olmaydiganlar
                </div>
                <div className="text-2xl font-black text-rose-700 font-mono mt-0.5">
                  {nonEligibleCount} <span className="text-xs text-rose-600 font-sans">nafar</span>
                </div>
                <div className="text-[11px] text-rose-700 font-semibold mt-1">
                  &lt;65 ball ({totalStaffCount > 0 ? Math.round((nonEligibleCount / totalStaffCount) * 100) : 0}%)
                </div>
              </div>
              <div className="w-10 h-10 bg-rose-600 rounded-xl flex items-center justify-center text-white shadow-sm shadow-rose-500/20">
                <XCircle className="w-5 h-5" />
              </div>
            </div>

            {/* Average Ustama Percent */}
            <div className="bg-blue-50/80 border border-blue-200 rounded-2xl p-4 shadow-xs flex items-center justify-between">
              <div>
                <div className="text-xs font-bold text-blue-800 uppercase tracking-wider">
                  Oʻrtacha Ustama
                </div>
                <div className="text-2xl font-black text-blue-700 font-mono mt-0.5">
                  {avgUstamaPct}%
                </div>
                <div className="text-[11px] text-blue-700 font-semibold mt-1">Maktab boʻyicha ustama ko'rsatkichi</div>
              </div>
              <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center text-white shadow-sm shadow-blue-500/20">
                <TrendingUp className="w-5 h-5" />
              </div>
            </div>
          </div>

          {/* Table Container & Filter Toolbar */}
          <div className="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden space-y-4 p-5">
            {/* Filter Buttons & Search Input */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-3 border-b border-slate-100">
              {/* Eligibility Filter Tabs */}
              <div className="flex items-center space-x-1.5 overflow-x-auto">
                <button
                  onClick={() => setFilterEligibility('all')}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
                    filterEligibility === 'all'
                      ? 'bg-slate-900 text-white shadow-xs'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-200'
                  }`}
                >
                  <ListFilter className="w-3.5 h-3.5" />
                  <span>Barcha Xodimlar</span>
                  <span className="px-1.5 py-0.2 rounded text-[10px] bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-200 font-mono">
                    {totalStaffCount}
                  </span>
                </button>

                <button
                  onClick={() => setFilterEligibility('loyiq')}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
                    filterEligibility === 'loyiq'
                      ? 'bg-emerald-600 text-white shadow-xs shadow-emerald-500/20'
                      : 'bg-emerald-50 text-emerald-800 hover:bg-emerald-100 border border-emerald-200'
                  }`}
                >
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-300" />
                  <span>Ustamaga Loyiqlar (65+ ball)</span>
                  <span className="px-1.5 py-0.2 rounded text-[10px] bg-emerald-200 text-emerald-900 font-mono">
                    {eligibleCount}
                  </span>
                </button>

                <button
                  onClick={() => setFilterEligibility('olmaydigan')}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
                    filterEligibility === 'olmaydigan'
                      ? 'bg-rose-600 text-white shadow-xs shadow-rose-500/20'
                      : 'bg-rose-50 text-rose-800 hover:bg-rose-100 border border-rose-200'
                  }`}
                >
                  <XCircle className="w-3.5 h-3.5 text-rose-600 dark:text-rose-300" />
                  <span>Ustama Olmaydiganlar (&lt;65 ball)</span>
                  <span className="px-1.5 py-0.2 rounded text-[10px] bg-rose-200 text-rose-900 font-mono">
                    {nonEligibleCount}
                  </span>
                </button>
              </div>

              {/* Search & Category Filter */}
              <div className="flex items-center gap-2 w-full lg:w-auto">
                <div className="relative flex-1 sm:w-64">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="F.I.Sh. yoki Fan bo'yicha..."
                    className="w-full pl-9 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 font-medium focus:outline-none focus:border-blue-600 focus:bg-white"
                  />
                </div>

                <select
                  value={filterType}
                  onChange={(e) => setFilterType(e.target.value as any)}
                  className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs text-slate-900 font-bold focus:outline-none focus:border-blue-600"
                >
                  <option value="all">Barcha toifalar</option>
                  <option value="boshlangich">Boshlangʻich (1–4)</option>
                  <option value="yuqori">Yuqori (5–11)</option>
                </select>
              </div>
            </div>

            {/* Staff Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-900 text-white text-xs font-bold uppercase tracking-wider">
                    <th className="py-3 px-3 w-12 text-center">T/r</th>
                    <th className="py-3 px-4">Xodim F.I.SH. va Fanlari</th>
                    <th className="py-3 px-4">Toifasi / Lavozimi</th>
                    <th className="py-3 px-4 text-center">823-Qaror Balli</th>
                    <th className="py-3 px-4 text-center">Belgilangan Ustama</th>
                    <th className="py-3 px-4 text-center">Holati</th>
                    <th className="py-3 px-4 text-right">Amallar</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-xs">
                  {filteredStaff.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-8 text-center text-slate-500">
                        <UserX className="w-8 h-8 text-slate-400 mx-auto mb-2" />
                        Tanlangan mezonlarga mos xodim topilmadi
                      </td>
                    </tr>
                  ) : (
                    filteredStaff.map((item, index) => {
                      const t = item.teacher;
                      const teacherSubjects = t.subjectIds
                        .map((sId) => subjects.find((s) => s.id === sId)?.name)
                        .filter(Boolean)
                        .join(', ');

                      return (
                        <tr key={t.id} className="hover:bg-slate-50 transition">
                          <td className="py-3 px-3 text-center font-mono font-bold text-slate-500">
                            {index + 1}
                          </td>
                          <td className="py-3 px-4">
                            <div className="font-bold text-slate-900 text-sm">
                              {t.lastName} {t.firstName} {t.middleName}
                            </div>
                            <div className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5">
                              <BookOpen className="w-3 h-3 text-blue-600" />
                              <span>{teacherSubjects || "Fan biriktirilmagan"}</span>
                            </div>
                          </td>
                          <td className="py-3 px-4">
                            <span
                              className={`px-2 py-0.5 rounded text-[11px] font-bold ${
                                t.type === 'boshlangich'
                                  ? 'bg-blue-100 text-blue-900 border border-blue-200'
                                  : 'bg-indigo-100 text-indigo-900 border border-indigo-200'
                              }`}
                            >
                              {t.type === 'boshlangich' ? 'Boshlangʻich (1-4)' : 'Yuqori sinf (5-11)'}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-center">
                            <div className="font-mono font-black text-sm text-slate-900">
                              {item.score} <span className="text-[10px] text-slate-400">/ 100</span>
                            </div>
                            <div className="w-20 mx-auto bg-slate-200 rounded-full h-1.5 mt-1 overflow-hidden">
                              <div
                                className={`h-full rounded-full ${
                                  item.isEligible ? 'bg-emerald-500' : 'bg-slate-400'
                                }`}
                                style={{ width: `${Math.min(100, item.score)}%` }}
                              />
                            </div>
                          </td>
                          <td className="py-3 px-4 text-center">
                            <span
                              className={`px-3 py-1 rounded-xl text-xs font-black font-mono inline-block ${
                                item.pct > 0
                                  ? 'bg-emerald-600 text-white shadow-xs'
                                  : 'bg-slate-200 text-slate-700'
                              }`}
                            >
                              {item.pct}% Ustama
                            </span>
                          </td>
                          <td className="py-3 px-4 text-center">
                            {item.isEligible ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-extrabold bg-emerald-100 text-emerald-800 border border-emerald-300">
                                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                                Ustamaga loyiq
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-slate-100 text-slate-600 border border-slate-300">
                                <XCircle className="w-3.5 h-3.5 text-slate-400" />
                                Ustama olmaydi
                              </span>
                            )}
                          </td>
                          <td className="py-3 px-4 text-right">
                            <button
                              onClick={() => handleSelectTeacherForCalc(t.id)}
                              className="bg-blue-600 hover:bg-blue-700 text-white font-bold px-3 py-1.5 rounded-xl text-xs inline-flex items-center gap-1 transition shadow-xs cursor-pointer"
                              title="Ushbu xodim uchun 823 ustama mezonlarini hisoblash va tahrirlash"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                              <span>Hisoblash / Tahrirlash</span>
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* VIEW 2: 823 USTAMA HISOBLAGICHI */}
      {mainView === 'calculator' && (
        <div className="space-y-6">
          {/* TAB 1: PEDAGOG */}
          {activeTab === 'pedagog' && (
            <div className="space-y-6">
              {/* Section 1: User & Subject Selection */}
              <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-4">
                <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2 border-b border-slate-100 pb-3">
                  <UserCheck className="w-4 h-4 text-blue-600" />
                  <span>Umumiy maʻlumotlar va Xodimni Tanlash</span>
                </h2>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Tizimdagi Xodim (Oʻqituvchi) F.I.SH
                    </label>
                    <select
                      value={selectedTeacherId}
                      onChange={(e) => handleSelectTeacherForCalc(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-xs font-semibold text-slate-900 focus:outline-none focus:border-blue-600 focus:bg-white"
                    >
                      {activeTeachers.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.lastName} {t.firstName} {t.middleName} ({t.type === 'boshlangich' ? 'Boshlangʻich' : 'Yuqori sinf'}) — {getTeacherScore(t)} ball
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Oʻqitadigan Fan
                    </label>
                    <select
                      value={selectedSubjectId}
                      onChange={(e) => setSelectedSubjectId(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-xs font-semibold text-slate-900 focus:outline-none focus:border-blue-600 focus:bg-white"
                    >
                      {subjects.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name} ({s.category})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Fan turi</label>
                    <select
                      value={pSubjectType}
                      onChange={(e) => setPSubjectType(e.target.value as any)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-xs font-semibold text-slate-900 focus:outline-none focus:border-blue-600 focus:bg-white"
                    >
                      <option value="normal">Oddiy fan</option>
                      <option value="murakkab">
                        Murakkab fan (ona tili, rus tili, chet tili, matematika, fizika, kimyo, biologiya)
                      </option>
                    </select>
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Sinf turi</label>
                      <select
                        value={pClassType}
                        onChange={(e) => setPClassType(e.target.value as any)}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-2 text-xs font-semibold text-slate-900 focus:outline-none focus:border-blue-600 focus:bg-white"
                      >
                        <option value="yuqori">Yuqori (5–11)</option>
                        <option value="boshlang">Boshlangʻich (1–4)</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Toifasi</label>
                      <select
                        value={pToifa}
                        onChange={(e) => setPToifa(Number(e.target.value))}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-2 text-xs font-semibold text-slate-900 focus:outline-none focus:border-blue-600 focus:bg-white"
                      >
                        <option value={0}>Mutaxassis (0b)</option>
                        <option value={5}>2-toifa (5b)</option>
                        <option value={10}>1-toifa (10b)</option>
                        <option value={20}>Oliy toifa (20b)</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Staji</label>
                      <select
                        value={pStaj}
                        onChange={(e) => setPStaj(Number(e.target.value))}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-2 text-xs font-semibold text-slate-900 focus:outline-none focus:border-blue-600 focus:bg-white"
                      >
                        <option value={0}>&lt; 1 yil (0b)</option>
                        <option value={4}>1–5 yil (4b)</option>
                        <option value={7}>5–10 yil (7b)</option>
                        <option value={10}>10+ yil (10b)</option>
                      </select>
                    </div>
                  </div>
                </div>
              </div>

              {/* Section 2: Baholash Mezonlari (1-ilova) */}
              <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-4">
                <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2 border-b border-slate-100 pb-3">
                  <Award className="w-4 h-4 text-amber-500" />
                  <span>Baholash Mezonlari (823-son qaror 1-ilova)</span>
                </h2>

                <div className="space-y-3.5">
                  {/* Criterion 1 */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 bg-slate-50 rounded-xl border border-slate-100">
                    <div className="flex-1">
                      <label className="block text-xs font-bold text-slate-800">
                        1. Oʻquvchilar choraklik baholarining sifat koʻrsatkichi
                      </label>
                      <select
                        value={pSifat}
                        onChange={(e) => setPSifat(Number(e.target.value))}
                        className="mt-1 w-full bg-white border border-slate-200 rounded-lg px-3 py-1.5 text-xs text-slate-800 font-medium"
                      >
                        <option value={0}>55% dan past — 0 ball</option>
                        <option value={3}>Oddiy: 56–70% / Murakkab: 56–65% — 3 ball</option>
                        <option value={4}>Oddiy: 71–85% / Murakkab: 66–80% — 4 ball</option>
                        <option value={5}>Oddiy: 86%+ / Murakkab: 81%+ — 5 ball</option>
                      </select>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="text-lg font-black text-blue-600 font-mono">{pSifat}</span>
                      <span className="text-xs text-slate-400 font-mono"> / 5 ball</span>
                    </div>
                  </div>

                  {/* Criterion 2 / 3 depending on class type */}
                  {pClassType === 'yuqori' ? (
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 bg-slate-50 rounded-xl border border-slate-100">
                      <div className="flex-1">
                        <label className="block text-xs font-bold text-slate-800">
                          2. Olimpiada/musobaqada oʻquvchi ishtiroki (5–11 sinf)
                        </label>
                        <select
                          value={pOlimp}
                          onChange={(e) => setPOlimp(Number(e.target.value))}
                          className="mt-1 w-full bg-white border border-slate-200 rounded-lg px-3 py-1.5 text-xs text-slate-800 font-medium"
                        >
                          <option value={0}>Ishtirok yoʻq — 0 ball</option>
                          <option value={5}>Eng quyi gʻolib koʻrsatkichning 55%+ natijasi — 5 ball</option>
                          <option value={10}>70%+ natija koʻrsatgan — 10 ball</option>
                          <option value={25}>1–3 oʻrin yoki xalqaro olimpiadada sovrin — 25 ball</option>
                        </select>
                      </div>
                      <div className="text-right shrink-0">
                        <span className="text-lg font-black text-blue-600 font-mono">{pOlimp}</span>
                        <span className="text-xs text-slate-400 font-mono"> / 25 ball</span>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 bg-slate-50 rounded-xl border border-slate-100">
                      <div className="flex-1">
                        <label className="block text-xs font-bold text-slate-800">
                          3. Tanlov va tadbirlarda boshlangʻich sinf oʻquvchilari ishtiroki (1–4 sinf)
                        </label>
                        <select
                          value={pBoshlang}
                          onChange={(e) => setPBoshlang(Number(e.target.value))}
                          className="mt-1 w-full bg-white border border-slate-200 rounded-lg px-3 py-1.5 text-xs text-slate-800 font-medium"
                        >
                          <option value={0}>Ishtirok yoʻq — 0 ball</option>
                          <option value={5}>Maksimal ballning 55–70% — 5 ball</option>
                          <option value={10}>Maksimal ballning 71–85% — 10 ball</option>
                          <option value={25}>Maksimal ballning 86–100% — 25 ball</option>
                        </select>
                      </div>
                      <div className="text-right shrink-0">
                        <span className="text-lg font-black text-blue-600 font-mono">{pBoshlang}</span>
                        <span className="text-xs text-slate-400 font-mono"> / 25 ball</span>
                      </div>
                    </div>
                  )}

                  {/* Criterion 4 */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 bg-slate-50 rounded-xl border border-slate-100">
                    <div className="flex-1">
                      <label className="block text-xs font-bold text-slate-800">
                        4. Oʻqituvchi ish tajribasining ommalashtirilganlik darajasi (soʻnggi 3 yil)
                      </label>
                      <select
                        value={pOmmal}
                        onChange={(e) => setPOmmal(Number(e.target.value))}
                        className="mt-1 w-full bg-white border border-slate-200 rounded-lg px-3 py-1.5 text-xs text-slate-800 font-medium"
                      >
                        <option value={0}>Ommalashtirish yoʻq — 0 ball</option>
                        <option value={5}>Maktab miqyosida — 5 ball</option>
                        <option value={8}>Tuman (shahar) miqyosida — 8 ball</option>
                        <option value={10}>Viloyat miqyosida — 10 ball</option>
                        <option value={15}>Respublika miqyosida — 15 ball</option>
                      </select>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="text-lg font-black text-blue-600 font-mono">{pOmmal}</span>
                      <span className="text-xs text-slate-400 font-mono"> / 15 ball</span>
                    </div>
                  </div>

                  {/* Criterion 5: Ish staji */}
                  <div className="flex items-center justify-between p-3 bg-slate-50 rounded-xl border border-slate-100">
                    <div>
                      <div className="text-xs font-bold text-slate-800">5. Pedagogik ish staji</div>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        {pStaj === 0 && '1 yildan kam (0 ball)'}
                        {pStaj === 4 && '1 yildan 5 yilgacha (4 ball)'}
                        {pStaj === 7 && '5 yildan 10 yilgacha (7 ball)'}
                        {pStaj === 10 && '10 yil va undan yuqori (10 ball)'}
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="text-lg font-black text-blue-600 font-mono">{pStaj}</span>
                      <span className="text-xs text-slate-400 font-mono"> / 10 ball</span>
                    </div>
                  </div>

                  {/* Criterion 6 */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 bg-slate-50 rounded-xl border border-slate-100">
                    <div className="flex-1">
                      <label className="block text-xs font-bold text-slate-800">
                        6. Sinf rahbarligi yuklatilganligi
                      </label>
                      <select
                        value={pSinf}
                        onChange={(e) => setPSinf(Number(e.target.value))}
                        className="mt-1 w-full bg-white border border-slate-200 rounded-lg px-3 py-1.5 text-xs text-slate-800 font-medium"
                      >
                        <option value={0}>Yuklatilmagan — 0 ball</option>
                        <option value={5}>Yuklatilgan — 5 ball</option>
                      </select>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="text-lg font-black text-blue-600 font-mono">{pSinf}</span>
                      <span className="text-xs text-slate-400 font-mono"> / 5 ball</span>
                    </div>
                  </div>

                  {/* Criterion 7 */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 bg-slate-50 rounded-xl border border-slate-100">
                    <div className="flex-1">
                      <label className="block text-xs font-bold text-slate-800">
                        7. Malaka oshirish kurslaridan oʻtganlik
                      </label>
                      <select
                        value={pKurs}
                        onChange={(e) => setPKurs(Number(e.target.value))}
                        className="mt-1 w-full bg-white border border-slate-200 rounded-lg px-3 py-1.5 text-xs text-slate-800 font-medium"
                      >
                        <option value={0}>Oʻtmagan yoki sertifikatsiz — 0 ball</option>
                        <option value={10}>Oʻtgan va sertifikatga ega — 10 ball</option>
                      </select>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="text-lg font-black text-blue-600 font-mono">{pKurs}</span>
                      <span className="text-xs text-slate-400 font-mono"> / 10 ball</span>
                    </div>
                  </div>

                  {/* Criterion 8 */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 bg-slate-50 rounded-xl border border-slate-100">
                    <div className="flex-1">
                      <label className="block text-xs font-bold text-slate-800">
                        8. Sinfdan tashqari ishlar
                      </label>
                      <select
                        value={pTashqari}
                        onChange={(e) => setPTashqari(Number(e.target.value))}
                        className="mt-1 w-full bg-white border border-slate-200 rounded-lg px-3 py-1.5 text-xs text-slate-800 font-medium"
                      >
                        <option value={0}>Yoʻq — 0 ball</option>
                        <option value={3}>Kreativ tadbirlar (koʻrgazma, musiqa, teatr va boshq.) — 3 ball</option>
                        <option value={5}>Mustaqil fikr rivojlantiruvchi loyihalar — 5 ball</option>
                        <option value={10}>Qoʻshimcha mashgʻulotlar (iqtidorli va boʻsh oʻquvchilar) — 10 ball</option>
                      </select>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="text-lg font-black text-blue-600 font-mono">{pTashqari}</span>
                      <span className="text-xs text-slate-400 font-mono"> / 10 ball</span>
                    </div>
                  </div>

                  {/* Criterion 9: Malaka toifasi */}
                  <div className="flex items-center justify-between p-3 bg-slate-50 rounded-xl border border-slate-100">
                    <div>
                      <div className="text-xs font-bold text-slate-800">9. Malaka toifasi balli</div>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        {pToifa === 0 && 'Mutaxassis (0 ball)'}
                        {pToifa === 5 && '2-toifa (5 ball)'}
                        {pToifa === 10 && '1-toifa (10 ball)'}
                        {pToifa === 20 && 'Oliy toifa (20 ball)'}
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="text-lg font-black text-blue-600 font-mono">{pToifa}</span>
                      <span className="text-xs text-slate-400 font-mono"> / 20 ball</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Result Card & Save */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-3 md:col-span-1">
                  <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                    Ustamalar Jadvali (21-band)
                  </h3>
                  <div className="divide-y divide-slate-100 text-xs">
                    {[
                      { range: '65 — 70', pct: '10%' },
                      { range: '71 — 75', pct: '15%' },
                      { range: '76 — 80', pct: '20%' },
                      { range: '81 — 85', pct: '25%' },
                      { range: '86 — 90', pct: '30%' },
                      { range: '91 — 95', pct: '35%' },
                      { range: '96 — 100', pct: '40%' },
                    ].map((item, idx) => {
                      const active =
                        (idx === 0 && pTotalScore >= 65 && pTotalScore <= 70) ||
                        (idx === 1 && pTotalScore >= 71 && pTotalScore <= 75) ||
                        (idx === 2 && pTotalScore >= 76 && pTotalScore <= 80) ||
                        (idx === 3 && pTotalScore >= 81 && pTotalScore <= 85) ||
                        (idx === 4 && pTotalScore >= 86 && pTotalScore <= 90) ||
                        (idx === 5 && pTotalScore >= 91 && pTotalScore <= 95) ||
                        (idx === 6 && pTotalScore >= 96);

                      return (
                        <div
                          key={idx}
                          className={`flex items-center justify-between py-2 px-2.5 rounded-lg transition ${
                            active
                              ? 'bg-emerald-50 text-emerald-900 font-bold border border-emerald-200'
                              : 'text-slate-600'
                          }`}
                        >
                          <span>{item.range} ball</span>
                          <span className={`px-2 py-0.5 rounded text-[11px] font-bold ${active ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-700'}`}>
                            {item.pct}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Total Metric Box */}
                <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs flex flex-col justify-between space-y-4 md:col-span-2">
                  <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 text-center">
                        <div className="text-xs font-semibold text-slate-500">Umumiy Ball</div>
                        <div className="text-3xl font-black text-blue-600 font-mono mt-1">
                          {pTotalScore} <span className="text-xs text-slate-400 font-normal">/ 100</span>
                        </div>
                      </div>

                      <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 text-center">
                        <div className="text-xs font-semibold text-slate-500">Belgilangan Ustama</div>
                        <div
                          className={`text-3xl font-black font-mono mt-1 ${
                            pUstamaPct > 0 ? 'text-emerald-600' : 'text-rose-600'
                          }`}
                        >
                          {pUstamaPct}%
                        </div>
                      </div>
                    </div>

                    {/* Progress bar */}
                    <div className="w-full bg-slate-100 rounded-full h-3 overflow-hidden p-0.5 border border-slate-200">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          pUstamaPct > 0 ? 'bg-emerald-500' : 'bg-rose-500'
                        }`}
                        style={{ width: `${Math.min(100, pTotalScore)}%` }}
                      />
                    </div>

                    {/* Result box alert */}
                    <div
                      className={`p-4 rounded-xl border flex items-center space-x-3 ${
                        pUstamaPct > 0
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                          : 'bg-rose-50 border-rose-200 text-rose-900'
                      }`}
                    >
                      {pUstamaPct > 0 ? (
                        <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0" />
                      ) : (
                        <XCircle className="w-6 h-6 text-rose-600 shrink-0" />
                      )}
                      <div>
                        <div className="text-xs font-bold">
                          {pUstamaPct > 0
                            ? `Ustama tayinlandi — ${pUstamaPct}% ustama olishga haqli!`
                            : 'Ustama tayinlanmaydi — kamida 65 ball zarur!'}
                        </div>
                        <div className="text-[11px] opacity-80 mt-0.5">
                          Umumiy to'plangan ball: {pTotalScore}/100.
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Action Buttons */}
                  <div className="flex flex-col sm:flex-row items-center gap-3">
                    <button
                      onClick={handleSavePedagog}
                      className="flex-1 w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 px-4 rounded-xl text-xs flex items-center justify-center space-x-2 transition shadow-md shadow-blue-500/20 cursor-pointer"
                    >
                      <Save className="w-4 h-4" />
                      <span>Natijani Saqlash va Tizimga Kiritish</span>
                    </button>

                    <button
                      onClick={() => setMainView('staff_results')}
                      className="w-full sm:w-auto bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold py-3 px-4 rounded-xl text-xs flex items-center justify-center space-x-1.5 transition border border-slate-300 cursor-pointer"
                    >
                      <Users className="w-4 h-4" />
                      <span>Xodimlar Roʻyxati</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: KUTUBXONACHI */}
          {activeTab === 'kutubxona' && (
            <div className="space-y-6">
              <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-4">
                <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2 border-b border-slate-100 pb-3">
                  <Library className="w-4 h-4 text-blue-600" />
                  <span>Kutubxona Xodimi — Baholash Mezonlari (22-band)</span>
                </h2>

                <div className="space-y-3.5">
                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                    <label className="block text-xs font-bold text-slate-800">
                      Xodim F.I.Sh. (Kutubxonachi)
                    </label>
                    <input
                      type="text"
                      value={kName}
                      onChange={(e) => setKName(e.target.value)}
                      className="mt-1 w-full bg-white border border-slate-200 rounded-lg px-3 py-1.5 text-xs text-slate-800 font-medium"
                    />
                  </div>

                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 flex items-center justify-between">
                    <div className="flex-1 pr-4">
                      <label className="block text-xs font-bold text-slate-800">
                        1. Kutubxona boʻyicha mutaxassislik maʻlumotiga ega boʻlishi
                      </label>
                      <select
                        value={kEdu}
                        onChange={(e) => setKEdu(Number(e.target.value))}
                        className="mt-1 w-full bg-white border border-slate-200 rounded-lg px-3 py-1.5 text-xs text-slate-800 font-medium"
                      >
                        <option value={0}>Nomutaxassis — 0 ball</option>
                        <option value={10}>Oʻrta maxsus yoki oliy taʻlimli mutaxassis — 10 ball</option>
                      </select>
                    </div>
                    <span className="text-base font-black text-blue-600 font-mono">{kEdu}/10</span>
                  </div>

                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 flex items-center justify-between">
                    <div className="flex-1 pr-4">
                      <label className="block text-xs font-bold text-slate-800">
                        2. Malaka oshirishdan oʻtganlik
                      </label>
                      <select
                        value={kKurs}
                        onChange={(e) => setKKurs(Number(e.target.value))}
                        className="mt-1 w-full bg-white border border-slate-200 rounded-lg px-3 py-1.5 text-xs text-slate-800 font-medium"
                      >
                        <option value={0}>Qatnashmagan — 0 ball</option>
                        <option value={2}>Qatnashgan, lekin sertifikatsiz — 2 ball</option>
                        <option value={10}>Sertifikatga ega — 10 ball</option>
                      </select>
                    </div>
                    <span className="text-base font-black text-blue-600 font-mono">{kKurs}/10</span>
                  </div>

                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 flex items-center justify-between">
                    <div className="flex-1 pr-4">
                      <label className="block text-xs font-bold text-slate-800">
                        3. Kutubxonachi lavozimidagi ish staji
                      </label>
                      <select
                        value={kStaj}
                        onChange={(e) => setKStaj(Number(e.target.value))}
                        className="mt-1 w-full bg-white border border-slate-200 rounded-lg px-3 py-1.5 text-xs text-slate-800 font-medium"
                      >
                        <option value={0}>1 yildan kam — 0 ball</option>
                        <option value={5}>1 yildan 5 yilgacha — 5 ball</option>
                        <option value={10}>5 yildan 10 yilgacha — 10 ball</option>
                        <option value={20}>10 yil va undan yuqori — 20 ball</option>
                      </select>
                    </div>
                    <span className="text-base font-black text-blue-600 font-mono">{kStaj}/20</span>
                  </div>

                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 flex items-center justify-between">
                    <div className="flex-1 pr-4">
                      <label className="block text-xs font-bold text-slate-800">
                        4. Darsliklar boʻyicha buyurtmalarning toʻgʻri shakllantirilganligi
                      </label>
                      <select
                        value={kDars}
                        onChange={(e) => setKDars(Number(e.target.value))}
                        className="mt-1 w-full bg-white border border-slate-200 rounded-lg px-3 py-1.5 text-xs text-slate-800 font-medium"
                      >
                        <option value={0}>10%+ xato, taʻminlanganlik 80% dan past — 0 ball</option>
                        <option value={10}>10% gacha xato, taʻminlanganlik 80–89% — 10 ball</option>
                        <option value={20}>5% gacha xato, taʻminlanganlik 90–95% — 20 ball</option>
                        <option value={30}>Buyurtmalar toʻgʻri, taʻminlanganlik 96–100% — 30 ball</option>
                      </select>
                    </div>
                    <span className="text-base font-black text-blue-600 font-mono">{kDars}/30</span>
                  </div>

                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 flex items-center justify-between">
                    <div className="flex-1 pr-4">
                      <label className="block text-xs font-bold text-slate-800">
                        5. Oʻquvchilarning kutubxonaga jalb qilinishi (har oyda)
                      </label>
                      <select
                        value={kJalb}
                        onChange={(e) => setKJalb(Number(e.target.value))}
                        className="mt-1 w-full bg-white border border-slate-200 rounded-lg px-3 py-1.5 text-xs text-slate-800 font-medium"
                      >
                        <option value={0}>Jalb qilinmagan — 0 ball</option>
                        <option value={10}>Umumiy oʻquvchilarning 1–30% — 10 ball</option>
                        <option value={20}>30–50% — 20 ball</option>
                        <option value={30}>50% va undan yuqori — 30 ball</option>
                      </select>
                    </div>
                    <span className="text-base font-black text-blue-600 font-mono">{kJalb}/30</span>
                  </div>
                </div>

                {/* Total Result */}
                <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-4">
                  <div className="text-xs">
                    <span className="text-slate-500">Kutubxonachi Balli: </span>
                    <span className="font-bold font-mono text-slate-900 text-base">{kTotalScore}/100</span>
                    <span className="ml-3 text-slate-500">Ustama: </span>
                    <span className="font-bold font-mono text-emerald-600 text-base">{kUstamaPct}%</span>
                  </div>

                  <button
                    onClick={() =>
                      onNotify?.(
                        `Kutubxonachi ${kName}: ${kTotalScore} ball (${kUstamaPct}% ustama) saqlandi.`,
                        'success'
                      )
                    }
                    className="bg-blue-600 hover:bg-blue-700 text-white font-bold px-4 py-2 rounded-xl text-xs flex items-center gap-2 cursor-pointer"
                  >
                    <Save className="w-4 h-4" />
                    <span>Natijani Saqlash</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: PSIXOLOG */}
          {activeTab === 'psixolog' && (
            <div className="space-y-6">
              <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-4">
                <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2 border-b border-slate-100 pb-3">
                  <HeartPulse className="w-4 h-4 text-blue-600" />
                  <span>Psixolog Xodimi — Baholash Mezonlari (23-band)</span>
                </h2>

                <div className="space-y-3.5">
                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                    <label className="block text-xs font-bold text-slate-800">Xodim F.I.Sh. (Psixolog)</label>
                    <input
                      type="text"
                      value={psName}
                      onChange={(e) => setPsName(e.target.value)}
                      className="mt-1 w-full bg-white border border-slate-200 rounded-lg px-3 py-1.5 text-xs text-slate-800 font-medium"
                    />
                  </div>

                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 flex items-center justify-between">
                    <div className="flex-1 pr-4">
                      <label className="block text-xs font-bold text-slate-800">
                        1. Psixologiya boʻyicha mutaxassislik maʻlumoti va ish staji
                      </label>
                      <select
                        value={psEdu}
                        onChange={(e) => setPsEdu(Number(e.target.value))}
                        className="mt-1 w-full bg-white border border-slate-200 rounded-lg px-3 py-1.5 text-xs text-slate-800 font-medium"
                      >
                        <option value={0}>Mutaxassis emas — 0 ball</option>
                        <option value={5}>Oliy maʻlumotli (yoki qayta tayyorlangan), staj 1–5 yil — 5 ball</option>
                        <option value={10}>Oliy maʻlumotli (yoki qayta tayyorlangan), staj 5 yil va yuqori — 10 ball</option>
                      </select>
                    </div>
                    <span className="text-base font-black text-blue-600 font-mono">{psEdu}/10</span>
                  </div>

                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 flex items-center justify-between">
                    <div className="flex-1 pr-4">
                      <label className="block text-xs font-bold text-slate-800">2. Malaka oshirishdan oʻtganlik</label>
                      <select
                        value={psKurs}
                        onChange={(e) => setPsKurs(Number(e.target.value))}
                        className="mt-1 w-full bg-white border border-slate-200 rounded-lg px-3 py-1.5 text-xs text-slate-800 font-medium"
                      >
                        <option value={0}>Qatnashmagan — 0 ball</option>
                        <option value={10}>Sertifikat (hujjat)ga ega — 10 ball</option>
                      </select>
                    </div>
                    <span className="text-base font-black text-blue-600 font-mono">{psKurs}/10</span>
                  </div>

                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 flex items-center justify-between">
                    <div className="flex-1 pr-4">
                      <label className="block text-xs font-bold text-slate-800">
                        3. Sinfdan tashqari profilaktika, korreksion va rivojlantiruvchi mashgʻulotlar
                      </label>
                      <select
                        value={psDars}
                        onChange={(e) => setPsDars(Number(e.target.value))}
                        className="mt-1 w-full bg-white border border-slate-200 rounded-lg px-3 py-1.5 text-xs text-slate-800 font-medium"
                      >
                        <option value={0}>Amalga oshirilmagan — 0 ball</option>
                        <option value={15}>Asosiy koʻrsatkichlar bajarildi (7-sinfdan soʻrovnomalar) — 15 ball</option>
                        <option value={30}>Seminar-treninglar, kasb yoʻnaltirish oʻtkazildi — 30 ball</option>
                        <option value={45}>Toʻliq amalga oshirildi (deviant xulq yoʻq) — 45 ball</option>
                      </select>
                    </div>
                    <span className="text-base font-black text-blue-600 font-mono">{psDars}/45</span>
                  </div>

                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 flex items-center justify-between">
                    <div className="flex-1 pr-4">
                      <label className="block text-xs font-bold text-slate-800">4. Ijodiy ishlar</label>
                      <select
                        value={psIjod}
                        onChange={(e) => setPsIjod(Number(e.target.value))}
                        className="mt-1 w-full bg-white border border-slate-200 rounded-lg px-3 py-1.5 text-xs text-slate-800 font-medium"
                      >
                        <option value={0}>Yoʻq — 0 ball</option>
                        <option value={10}>Konferensiya yoki seminarda maʻruza/tezis — 10 ball</option>
                        <option value={20}>Ilmiy maqola yoki metodik qoʻllanma — 20 ball</option>
                      </select>
                    </div>
                    <span className="text-base font-black text-blue-600 font-mono">{psIjod}/20</span>
                  </div>
                </div>

                {/* Total Result */}
                <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-4">
                  <div className="text-xs">
                    <span className="text-slate-500">Psixolog Balli: </span>
                    <span className="font-bold font-mono text-slate-900 text-base">{psTotalScore}/100</span>
                    <span className="ml-3 text-slate-500">Ustama: </span>
                    <span className="font-bold font-mono text-emerald-600 text-base">{psUstamaPct}%</span>
                  </div>

                  <button
                    onClick={() =>
                      onNotify?.(
                        `Psixolog ${psName}: ${psTotalScore} ball (${psUstamaPct}% ustama) saqlandi.`,
                        'success'
                      )
                    }
                    className="bg-blue-600 hover:bg-blue-700 text-white font-bold px-4 py-2 rounded-xl text-xs flex items-center gap-2 cursor-pointer"
                  >
                    <Save className="w-4 h-4" />
                    <span>Natijani Saqlash</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

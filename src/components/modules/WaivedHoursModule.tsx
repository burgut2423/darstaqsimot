import React, { useState, useMemo } from 'react';
import {
  WaivedHoursLog,
  Teacher,
  Subject,
  SchoolClass,
  WorkloadAllocation,
  DistributionSettings,
  User,
} from '../../types';
import {
  evaluateWaivedHourCandidates,
  applyWaivedHourRedistribution,
  getTeacherCategoryLabel,
} from '../../utils/distributionEngine';
import { exportWaivedHoursToExcel } from '../../utils/excelExporter';
import { WaivedProofViewerModal } from '../WaivedProofViewerModal';
import {
  Plus,
  CheckCircle2,
  XCircle,
  Clock,
  FileDown,
  Zap,
  Users,
  AlertTriangle,
  ArrowRight,
  GraduationCap,
  Layers,
  ShieldCheck,
  Sparkles,
  Trash2,
  X,
  FileText,
  Video,
  Eye,
} from 'lucide-react';

interface WaivedHoursModuleProps {
  waivedHours: WaivedHoursLog[];
  teachers: Teacher[];
  subjects: Subject[];
  classes: SchoolClass[];
  allocations: WorkloadAllocation[];
  settings: DistributionSettings;
  schoolId: string;
  schoolName: string;
  currentUser: User;
  onAddLog: (log: WaivedHoursLog) => void;
  onApplyRedistribution: (updatedLog: WaivedHoursLog, updatedAllocations: WorkloadAllocation[]) => void;
  onBatchApplyRedistribution: (updatedLogs: WaivedHoursLog[], updatedAllocations: WorkloadAllocation[]) => void;
  onDeleteLog: (id: string) => void;
  onNotify?: (msg: string, type?: 'success' | 'info' | 'warning') => void;
}

export const WaivedHoursModule: React.FC<WaivedHoursModuleProps> = ({
  waivedHours,
  teachers,
  subjects,
  classes,
  allocations,
  settings,
  schoolId,
  schoolName,
  currentUser,
  onAddLog,
  onApplyRedistribution,
  onBatchApplyRedistribution,
  onDeleteLog,
  onNotify,
}) => {
  const canEdit = currentUser.role !== 'viewer';

  const schoolLogs = useMemo(
    () =>
      waivedHours
        .filter((w) => w.schoolId === schoolId)
        .sort((a, b) => {
          if (a.status === 'kutilmoqda' && b.status !== 'kutilmoqda') return -1;
          if (a.status !== 'kutilmoqda' && b.status === 'kutilmoqda') return 1;
          return b.date.localeCompare(a.date);
        }),
    [waivedHours, schoolId]
  );

  const schoolTeachers = useMemo(
    () => teachers.filter((t) => t.schoolId === schoolId),
    [teachers, schoolId]
  );

  const schoolClasses = useMemo(
    () =>
      classes
        .filter((c) => c.schoolId === schoolId)
        .sort((a, b) => (a.grade !== b.grade ? a.grade - b.grade : a.letter.localeCompare(b.letter))),
    [classes, schoolId]
  );

  const schoolAllocations = useMemo(
    () => allocations.filter((a) => a.schoolId === schoolId),
    [allocations, schoolId]
  );

  // Filters
  const [levelFilter, setLevelFilter] = useState<'all' | '1-4' | '5-11'>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'kutilmoqda' | 'qayta_taqsimlangan' | 'vakansiya'>('all');

  // Expanded candidate review card
  const [expandedLogId, setExpandedLogId] = useState<string | null>(null);
  const [manualCandidateMap, setManualCandidateMap] = useState<Record<string, string>>({});
  const [viewingProofLog, setViewingProofLog] = useState<WaivedHoursLog | null>(null);

  // Create Modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [teacherId, setTeacherId] = useState('');
  const [selectedAllocId, setSelectedAllocId] = useState('');
  const [subjectId, setSubjectId] = useState('');
  const [classId, setClassId] = useState('');
  const [groupIndex, setGroupIndex] = useState(0);
  const [hoursCount, setHoursCount] = useState(2);
  const [reason, setReason] = useState('Salomatlik holati sababli');
  const [notes, setNotes] = useState('');

  // Teacher's currently assigned allocations (for quick accurate selection in modal)
  const selectedTeacherAllocs = useMemo(() => {
    if (!teacherId) return [];
    return schoolAllocations.filter((a) => a.teacherId === teacherId && a.hours > 0);
  }, [schoolAllocations, teacherId]);

  const classGradeMap = useMemo(() => {
    const map = new Map<string, number>();
    schoolClasses.forEach((c) => map.set(c.id, c.grade));
    return map;
  }, [schoolClasses]);

  const filteredLogs = useMemo(() => {
    return schoolLogs.filter((log) => {
      const grade = classGradeMap.get(log.classId) ?? 5;
      if (levelFilter === '1-4' && grade > 4) return false;
      if (levelFilter === '5-11' && grade <= 4) return false;
      if (statusFilter !== 'all' && log.status !== statusFilter) return false;
      return true;
    });
  }, [schoolLogs, levelFilter, statusFilter, classGradeMap]);

  // Stats
  const stats = useMemo(() => {
    const pending = schoolLogs.filter((l) => l.status === 'kutilmoqda');
    const redistributed = schoolLogs.filter((l) => l.status === 'qayta_taqsimlangan');
    const vacancy = schoolLogs.filter((l) => l.status === 'vakansiya');
    const primaryHours = schoolLogs
      .filter((l) => (classGradeMap.get(l.classId) ?? 5) <= 4)
      .reduce((s, l) => s + l.hoursCount, 0);
    const upperHours = schoolLogs
      .filter((l) => (classGradeMap.get(l.classId) ?? 5) >= 5)
      .reduce((s, l) => s + l.hoursCount, 0);

    return {
      totalCount: schoolLogs.length,
      totalHours: primaryHours + upperHours,
      primaryHours,
      upperHours,
      pendingCount: pending.length,
      pendingHours: pending.reduce((s, l) => s + l.hoursCount, 0),
      redistributedCount: redistributed.length,
      redistributedHours: redistributed.reduce((s, l) => s + l.hoursCount, 0),
      vacancyCount: vacancy.length,
    };
  }, [schoolLogs, classGradeMap]);

  const openCreateModal = () => {
    const firstTeacher = schoolTeachers[0];
    const firstTeacherId = firstTeacher?.id || '';
    setTeacherId(firstTeacherId);

    const tAllocs = schoolAllocations.filter((a) => a.teacherId === firstTeacherId);
    if (tAllocs.length > 0) {
      setSelectedAllocId(tAllocs[0].id);
      setClassId(tAllocs[0].classId);
      setSubjectId(tAllocs[0].subjectId);
      setGroupIndex(tAllocs[0].groupIndex);
      setHoursCount(tAllocs[0].hours);
    } else {
      setSelectedAllocId('custom');
      setClassId(schoolClasses[0]?.id || '');
      setSubjectId(subjects[0]?.id || '');
      setGroupIndex(0);
      setHoursCount(2);
    }

    setReason('Salomatlik holati sababli');
    setNotes('');
    setIsModalOpen(true);
  };

  const handleTeacherChangeInModal = (newTeacherId: string) => {
    setTeacherId(newTeacherId);
    const tAllocs = schoolAllocations.filter((a) => a.teacherId === newTeacherId);
    if (tAllocs.length > 0) {
      setSelectedAllocId(tAllocs[0].id);
      setClassId(tAllocs[0].classId);
      setSubjectId(tAllocs[0].subjectId);
      setGroupIndex(tAllocs[0].groupIndex);
      setHoursCount(tAllocs[0].hours);
    } else {
      setSelectedAllocId('custom');
    }
  };

  const handleAllocSelectInModal = (allocId: string) => {
    setSelectedAllocId(allocId);
    if (allocId === 'custom') return;
    const found = schoolAllocations.find((a) => a.id === allocId);
    if (found) {
      setClassId(found.classId);
      setSubjectId(found.subjectId);
      setGroupIndex(found.groupIndex);
      setHoursCount(found.hours);
    }
  };

  const handleSaveLog = (e: React.FormEvent) => {
    e.preventDefault();
    if (!teacherId || !subjectId || !classId) {
      onNotify?.('Oʻqituvchi, sinf va fanni tanlang!', 'warning');
      return;
    }

    const newLog: WaivedHoursLog = {
      id: `waived-${Date.now()}`,
      schoolId,
      teacherId,
      subjectId,
      classId,
      groupIndex,
      hoursCount,
      reason: reason.trim() || 'Shaxsiy ariza',
      date: new Date().toISOString().split('T')[0],
      status: 'kutilmoqda',
      notes: notes.trim() || 'PQ-3271 nizomi boʻyicha qayta taqsimot kutilmoqda',
    };

    onAddLog(newLog);
    setIsModalOpen(false);
    setExpandedLogId(newLog.id);
    onNotify?.('Voz kechilgan soat qoʻshildi. PQ-3271 avtomatik taqsimotga tayyor!', 'success');
  };

  // Single Automatic PQ-3271 Redistribution
  const handleAutoRedistributeOne = (log: WaivedHoursLog) => {
    const candidates = evaluateWaivedHourCandidates(
      log,
      teachers,
      classes,
      subjects,
      allocations,
      settings
    );
    const best = candidates.find((c) => c.isEligible);

    if (best) {
      const { updatedAllocations, updatedLog } = applyWaivedHourRedistribution(
        log,
        best.teacher.id,
        'avtomatik_3271',
        `PQ-3271 Nizomi (#1 ustuvor nomzod): ${best.reason}`,
        allocations
      );
      onApplyRedistribution(updatedLog, updatedAllocations);
      onNotify?.(
        `${log.hoursCount} soat avtomatik ravishda ${best.teacher.lastName} ${best.teacher.firstName} (${best.teacher.totalScore} ball)ga oʻtkazildi!`,
        'success'
      );
    } else {
      const { updatedAllocations, updatedLog } = applyWaivedHourRedistribution(
        log,
        null,
        'vakansiya',
        'PQ-3271 meʼyorlari (1.5 stavka limiti va mutaxassislik) boʻyicha munosib boʻsh oʻqituvchi topilmadi — Vakansiyaga oʻtkazildi',
        allocations
      );
      onApplyRedistribution(updatedLog, updatedAllocations);
      onNotify?.(
        'Munosib boʻsh nomzod topilmadi — dars soati Vakansiya roʻyxatiga oʻtkazildi.',
        'warning'
      );
    }
  };

  // Manual Redistribution to Chosen Candidate
  const handleManualRedistribute = (log: WaivedHoursLog, targetTeacherId: string) => {
    const candidates = evaluateWaivedHourCandidates(
      log,
      teachers,
      classes,
      subjects,
      allocations,
      settings
    );
    const chosen = candidates.find((c) => c.teacher.id === targetTeacherId);
    const targetTch = teachers.find((t) => t.id === targetTeacherId);
    if (!targetTch) return;

    const reasonText = chosen
      ? `Qoʻlda tanlangan (#${chosen.priorityRank} oʻrin): ${chosen.reason}`
      : `Maʼmuriyat tomonidan qoʻlda biriktirildi: ${targetTch.lastName} ${targetTch.firstName}`;

    const { updatedAllocations, updatedLog } = applyWaivedHourRedistribution(
      log,
      targetTeacherId,
      'qolda',
      reasonText,
      allocations
    );
    onApplyRedistribution(updatedLog, updatedAllocations);
    onNotify?.(
      `${log.hoursCount} soat ${targetTch.lastName} ${targetTch.firstName}ga muvaffaqiyatli biriktirildi!`,
      'success'
    );
  };

  // Send directly to Vacancy
  const handleMoveToVacancy = (log: WaivedHoursLog) => {
    const { updatedAllocations, updatedLog } = applyWaivedHourRedistribution(
      log,
      null,
      'vakansiya',
      'Maʼmuriyat qarori bilan ochiq vakansiya sifatida belgilandi',
      allocations
    );
    onApplyRedistribution(updatedLog, updatedAllocations);
    onNotify?.('Dars soati ochiq vakansiyaga oʻtkazildi.', 'info');
  };

  // Batch Auto-Redistribute ALL Pending Logs sequentially (so hours accumulate accurately!)
  const handleAutoRedistributeAllPending = () => {
    const pendingLogs = schoolLogs.filter((l) => l.status === 'kutilmoqda');
    if (pendingLogs.length === 0) {
      onNotify?.('Kutilayotgan voz kechilgan soatlar mavjud emas.', 'info');
      return;
    }

    let runningAllocations = [...allocations];
    const updatedLogs: WaivedHoursLog[] = [];
    let assignedCount = 0;
    let vacancyCount = 0;

    pendingLogs.forEach((log) => {
      const candidates = evaluateWaivedHourCandidates(
        log,
        teachers,
        classes,
        subjects,
        runningAllocations,
        settings
      );
      const best = candidates.find((c) => c.isEligible);

      if (best) {
        const res = applyWaivedHourRedistribution(
          log,
          best.teacher.id,
          'avtomatik_3271',
          `PQ-3271 Avto-Taqsimot (#1 nomzod): ${best.reason}`,
          runningAllocations
        );
        runningAllocations = res.updatedAllocations;
        updatedLogs.push(res.updatedLog);
        assignedCount += 1;
      } else {
        const res = applyWaivedHourRedistribution(
          log,
          null,
          'vakansiya',
          'PQ-3271 meʼyori boʻyicha boʻsh limitli mutaxassis topilmadi — Vakansiyaga oʻtkazildi',
          runningAllocations
        );
        runningAllocations = res.updatedAllocations;
        updatedLogs.push(res.updatedLog);
        vacancyCount += 1;
      }
    });

    onBatchApplyRedistribution(updatedLogs, runningAllocations);
    onNotify?.(
      `Yakunlandi! ${assignedCount} ta ariza PQ-3271 boʻyicha oʻqituvchilarga taqsimlandi${
        vacancyCount > 0 ? `, ${vacancyCount} tasi vakansiyaga oʻtkazildi` : ''
      }.`,
      'success'
    );
  };

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
        <div>
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <Zap className="w-5 h-5 text-amber-500" />
            <span>Voz Kechilgan Soatlar &amp; PQ-3271 Avtomatik Qayta Taqsimot</span>
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Oʻqituvchi voz kechgan dars soatlarini PQ-3271 nizomi (ball, toifa sanasi, 1-4/5-11 mutaxassislik va stavka limiti) boʻyicha avtomatik qayta biriktirish
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() =>
              exportWaivedHoursToExcel(schoolName, filteredLogs, schoolTeachers, subjects, schoolClasses)
            }
            className="bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-200 font-bold px-3.5 py-2 rounded-xl text-xs flex items-center gap-1.5 transition cursor-pointer"
          >
            <FileDown className="w-4 h-4 text-emerald-600" />
            <span>Excel Hisobot</span>
          </button>

          {canEdit && stats.pendingCount > 0 && (
            <button
              onClick={handleAutoRedistributeAllPending}
              className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-4 py-2 rounded-xl text-xs flex items-center gap-1.5 transition cursor-pointer shadow-xs"
            >
              <Sparkles className="w-4 h-4" />
              <span>Barchasini PQ-3271 Avto-Taqsimlash ({stats.pendingCount})</span>
            </button>
          )}

          {canEdit && (
            <button
              onClick={openCreateModal}
              className="bg-blue-600 hover:bg-blue-700 text-white font-bold px-4 py-2 rounded-xl text-xs flex items-center gap-1.5 transition cursor-pointer shadow-xs"
            >
              <Plus className="w-4 h-4" />
              <span>Voz Kechish Qayd Etish</span>
            </button>
          )}
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-amber-200 rounded-2xl p-4 shadow-xs">
          <div className="flex items-center justify-between text-[11px] font-bold text-amber-700 uppercase">
            <span>Kutilayotgan Arizalar</span>
            <Clock className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-2xl font-black font-mono text-amber-700 mt-1">
            {stats.pendingCount} ta{' '}
            <span className="text-xs font-sans text-slate-500">({stats.pendingHours} soat)</span>
          </div>
          <div className="text-[11px] text-slate-500 mt-1">PQ-3271 avtomatik taqsimot kutmoqda</div>
        </div>

        <div className="bg-white border border-emerald-200 rounded-2xl p-4 shadow-xs">
          <div className="flex items-center justify-between text-[11px] font-bold text-emerald-700 uppercase">
            <span>Qayta Taqsimlangan</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-black font-mono text-emerald-700 mt-1">
            {stats.redistributedCount} ta{' '}
            <span className="text-xs font-sans text-slate-500">({stats.redistributedHours} soat)</span>
          </div>
          <div className="text-[11px] text-slate-500 mt-1">Tarifikatsiyaga avtomatik qulflangan</div>
        </div>

        <div className="bg-white border border-sky-200 rounded-2xl p-4 shadow-xs">
          <div className="flex items-center justify-between text-[11px] font-bold text-sky-700 uppercase">
            <span>1-4 va 5-11 Kesimida</span>
            <GraduationCap className="w-4 h-4 text-sky-600" />
          </div>
          <div className="flex items-center gap-3 mt-1">
            <span className="text-sm font-black font-mono text-sky-700">1-4: {stats.primaryHours}h</span>
            <span className="text-slate-300">|</span>
            <span className="text-sm font-black font-mono text-indigo-700">5-11: {stats.upperHours}h</span>
          </div>
          <div className="text-[11px] text-slate-500 mt-1.5">Jami qayd etilgan: {stats.totalHours} soat</div>
        </div>

        <div className="bg-white border border-rose-200 rounded-2xl p-4 shadow-xs">
          <div className="flex items-center justify-between text-[11px] font-bold text-rose-700 uppercase">
            <span>Vakansiyaga Oʻtgan</span>
            <AlertTriangle className="w-4 h-4 text-rose-500" />
          </div>
          <div className="text-2xl font-black font-mono text-rose-700 mt-1">{stats.vacancyCount} ta</div>
          <div className="text-[11px] text-slate-500 mt-1">Boʻsh mutaxassis topilmagan holatlar</div>
        </div>
      </div>

      {/* Nizom Rule Info Banner + Filters */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-blue-50/70 border border-blue-200 rounded-2xl p-4">
        <div className="flex items-start gap-2.5 text-xs text-blue-900">
          <ShieldCheck className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
          <span>
            <strong>PQ-3271 Nizom Algoritmi:</strong> Oʻqituvchi shaxsiy kabinetidan voz kechish uchun soatlarini
            tanlab, <strong>yozma hujjat va video-rolik</strong> yuklagach, soatlar darhol avtomatik qayta taqsimlanadi.
            1–4 va 5–11 fanlari boʻyicha <strong>barcha malakali oʻqituvchilar orasidan eng yuqori PQ-3271 balliga</strong> va
            boʻsh stavka sigʻimiga (18–27h / 20–30h) ega pedagogga biriktiriladi; nomzod topilmasa — Vakansiyaga oʻtadi.
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div className="inline-flex bg-white border border-slate-200 rounded-xl p-0.5 text-xs font-semibold">
            {(['all', '1-4', '5-11'] as const).map((lvl) => (
              <button
                key={lvl}
                onClick={() => setLevelFilter(lvl)}
                className={`px-3 py-1 rounded-lg transition cursor-pointer ${
                  levelFilter === lvl
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                {lvl === 'all' ? 'Barchasi' : lvl === '1-4' ? '1-4 Sinf' : '5-11 Sinf'}
              </button>
            ))}
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as any)}
            className="bg-white border border-slate-200 text-slate-700 text-xs font-semibold px-3 py-1.5 rounded-xl focus:outline-none focus:border-blue-500"
          >
            <option value="all">Barcha holatlar</option>
            <option value="kutilmoqda">Kutilmoqda</option>
            <option value="qayta_taqsimlangan">Qayta taqsimlangan</option>
            <option value="vakansiya">Vakansiya</option>
          </select>
        </div>
      </div>

      {/* Waived Hours Cards List */}
      <div className="space-y-4">
        {filteredLogs.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center text-slate-400 text-sm">
            Tanlangan filtr boʻyicha voz kechilgan soatlar topilmadi.
          </div>
        ) : (
          filteredLogs.map((log) => {
            const fromTeacher = teachers.find((t) => t.id === log.teacherId);
            const toTeacher = teachers.find((t) => t.id === log.reassignedTeacherId);
            const subject = subjects.find((s) => s.id === log.subjectId);
            const cls = classes.find((c) => c.id === log.classId);
            const isPrimary = (cls?.grade ?? 5) <= 4;
            const isPending = log.status === 'kutilmoqda';
            const isExpanded = expandedLogId === log.id || isPending;

            const candidates = isPending
              ? evaluateWaivedHourCandidates(log, teachers, classes, subjects, allocations, settings)
              : [];
            const topEligible = candidates.find((c) => c.isEligible);
            const selectedManualId = manualCandidateMap[log.id] || topEligible?.teacher.id || '';

            return (
              <div
                key={log.id}
                className={`bg-white border rounded-2xl p-5 shadow-xs transition ${
                  isPending
                    ? 'border-amber-300 ring-1 ring-amber-200/70'
                    : log.status === 'qayta_taqsimlangan'
                    ? 'border-emerald-200'
                    : 'border-rose-200'
                }`}
              >
                {/* Top Summary Row */}
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${
                          isPrimary
                            ? 'bg-sky-50 text-sky-700 border-sky-200'
                            : 'bg-indigo-50 text-indigo-700 border-indigo-200'
                        }`}
                      >
                        {isPrimary ? '1-4 Boshlangʻich' : '5-11 Yuqori'}
                      </span>

                      <span className="font-mono font-black text-sm text-blue-700 bg-blue-50 px-2.5 py-0.5 rounded-lg border border-blue-200">
                        {cls?.name || 'Sinf'}
                      </span>

                      <span className="font-bold text-slate-900 text-sm">
                        {subject?.name || 'Fan'}
                        {log.groupIndex ? ` (${log.groupIndex}-guruh)` : ''}
                      </span>

                      <span className="font-mono font-black text-xs bg-amber-100 text-amber-800 px-2.5 py-0.5 rounded-lg">
                        {log.hoursCount} soat/hafta
                      </span>

                      <span className="text-[11px] font-mono text-slate-400">{log.date}</span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
                      <span>
                        Voz kechgan:{' '}
                        <strong className="text-slate-900">
                          {fromTeacher
                            ? `${fromTeacher.lastName} ${fromTeacher.firstName} (${fromTeacher.totalScore} ball)`
                            : 'Nomaʻlum'}
                        </strong>
                      </span>
                      <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
                      {toTeacher ? (
                        <span className="text-emerald-700 font-bold">
                          Qayta biriktirildi: {toTeacher.lastName} {toTeacher.firstName} ({toTeacher.totalScore} ball)
                        </span>
                      ) : log.status === 'vakansiya' ? (
                        <span className="text-rose-700 font-bold">Vakansiyaga oʻtkazildi</span>
                      ) : topEligible ? (
                        <span className="text-blue-700 font-semibold">
                          PQ-3271 Tavsiya (#1): {topEligible.teacher.lastName} {topEligible.teacher.firstName} (
                          {topEligible.teacher.totalScore} ball, {topEligible.currentTotalHours}→
                          {topEligible.newTotalHours}h)
                        </span>
                      ) : (
                        <span className="text-rose-600 font-semibold">
                          Munosib boʻsh nomzod yoʻq (Vakansiyaga tavsiya etiladi)
                        </span>
                      )}
                    </div>

                    <div className="text-[11px] text-slate-500 space-y-1">
                      <div>
                        <strong>Sabab:</strong> {log.reason}
                      </div>
                      {log.redistributionReason && (
                        <div className="text-emerald-700">
                          <strong>Asosnoma:</strong> {log.redistributionReason}
                        </div>
                      )}
                      {(log.writtenDocument || log.videoProof) && (
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-0.5 text-slate-600">
                          <span className="inline-flex items-center gap-1">
                            <FileText className="w-3.5 h-3.5 text-blue-600" />
                            <span>
                              Yozma hujjat:{' '}
                              <strong className="text-slate-800">
                                {log.writtenDocument ? log.writtenDocument.fileName : 'Yuklanmagan'}
                              </strong>
                            </span>
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-1">
                            <Video className="w-3.5 h-3.5 text-emerald-600" />
                            <span>
                              Video-rolik:{' '}
                              <strong className="text-slate-800">
                                {log.videoProof ? log.videoProof.fileName : 'Yuklanmagan'}
                              </strong>
                            </span>
                          </span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Right Status & Action Controls */}
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {isPending && canEdit && (
                      <>
                        <button
                          onClick={() => handleAutoRedistributeOne(log)}
                          className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-3.5 py-2 rounded-xl text-xs flex items-center gap-1.5 transition cursor-pointer shadow-xs"
                        >
                          <Sparkles className="w-3.5 h-3.5" />
                          <span>
                            {topEligible ? 'PQ-3271 Avto-Taqsimlash' : 'Vakansiyaga Oʻtkazish'}
                          </span>
                        </button>
                        <button
                          onClick={() =>
                            setExpandedLogId(expandedLogId === log.id ? null : log.id)
                          }
                          className="bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold px-3 py-2 rounded-xl text-xs flex items-center gap-1 transition cursor-pointer"
                        >
                          <Users className="w-3.5 h-3.5" />
                          <span>Nomzodlar ({candidates.length})</span>
                        </button>
                      </>
                    )}

                    {!isPending && (
                      <span
                        className={`text-xs font-bold px-3 py-1.5 rounded-xl flex items-center gap-1.5 border ${
                          log.status === 'qayta_taqsimlangan'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : 'bg-rose-50 text-rose-700 border-rose-200'
                        }`}
                      >
                        {log.status === 'qayta_taqsimlangan' ? (
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        ) : (
                          <XCircle className="w-3.5 h-3.5" />
                        )}
                        <span>
                          {log.status === 'qayta_taqsimlangan'
                            ? log.redistributionMethod === 'avtomatik_3271'
                              ? 'Avtomatik (PQ-3271)'
                              : 'Qoʻlda biriktirilgan'
                            : 'Vakansiya'}
                        </span>
                      </span>
                    )}

                    {(log.writtenDocument || log.videoProof) && (
                      <button
                        type="button"
                        onClick={() => setViewingProofLog(log)}
                        className="bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 font-bold px-3 py-1.5 rounded-xl text-xs flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Hujjat va Video</span>
                      </button>
                    )}

                    {canEdit && (
                      <button
                        onClick={() => onDeleteLog(log.id)}
                        title="Yozuvni o'chirish"
                        className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Live PQ-3271 Ranked Candidate Panel for Pending Logs */}
                {isPending && isExpanded && (
                  <div className="mt-4 pt-4 border-t border-slate-200 space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <h4 className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                        <Layers className="w-4 h-4 text-blue-600" />
                        <span>
                          PQ-3271 Nizomi Boʻyicha Saralangan Nomzod Oʻqituvchilar ({candidates.length} nafar)
                        </span>
                      </h4>

                      {canEdit && candidates.length > 0 && (
                        <div className="flex items-center gap-2">
                          <select
                            value={selectedManualId}
                            onChange={(e) =>
                              setManualCandidateMap((prev) => ({
                                ...prev,
                                [log.id]: e.target.value,
                              }))
                            }
                            className="bg-slate-50 border border-slate-200 text-slate-800 text-xs rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-blue-500"
                          >
                            {candidates.map((c) => (
                              <option key={c.teacher.id} value={c.teacher.id}>
                                #{c.priorityRank} {c.teacher.lastName} {c.teacher.firstName} ({c.teacher.totalScore}b •{' '}
                                {c.currentTotalHours}→{c.newTotalHours}h)
                              </option>
                            ))}
                          </select>
                          <button
                            onClick={() => selectedManualId && handleManualRedistribute(log, selectedManualId)}
                            className="bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold px-3 py-1.5 rounded-lg transition cursor-pointer"
                          >
                            Tanlanganga Berish
                          </button>
                          <button
                            onClick={() => handleMoveToVacancy(log)}
                            className="bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold px-2.5 py-1.5 rounded-lg transition cursor-pointer"
                          >
                            Vakansiya
                          </button>
                        </div>
                      )}
                    </div>

                    {candidates.length === 0 ? (
                      <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 flex items-center justify-between">
                        <span>
                          Ushbu fan va sinf bosqichi ({isPrimary ? '1-4' : '5-11'}) boʻyicha maktabda boshqa faol
                          mutaxassis topilmadi.
                        </span>
                        {canEdit && (
                          <button
                            onClick={() => handleMoveToVacancy(log)}
                            className="bg-rose-600 hover:bg-rose-700 text-white font-bold px-3 py-1.5 rounded-lg text-xs cursor-pointer"
                          >
                            Vakansiyaga oʻtkazish
                          </button>
                        )}
                      </div>
                    ) : (
                      <div className="overflow-x-auto border border-slate-200 rounded-xl">
                        <table className="w-full text-left border-collapse text-xs">
                          <thead>
                            <tr className="bg-slate-50 text-slate-500 uppercase text-[10px] font-bold border-b border-slate-200">
                              <th className="py-2 px-3">Ustuvorlik</th>
                              <th className="py-2 px-3">Nomzod Oʻqituvchi</th>
                              <th className="py-2 px-3">Toifa / Ball</th>
                              <th className="py-2 px-3 text-center">Joriy (1-4 / 5-11)</th>
                              <th className="py-2 px-3 text-center">Yangi Yuklama</th>
                              <th className="py-2 px-3">Nizom Xulosasi</th>
                              {canEdit && <th className="py-2 px-3 text-right">Tanlash</th>}
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {candidates.slice(0, 6).map((c) => (
                              <tr
                                key={c.teacher.id}
                                className={
                                  c.priorityRank === 1 && c.isEligible
                                    ? 'bg-emerald-50/70'
                                    : !c.isEligible
                                    ? 'bg-slate-50/70 opacity-65'
                                    : 'hover:bg-slate-50'
                                }
                              >
                                <td className="py-2 px-3 font-mono font-black">
                                  <span
                                    className={`inline-flex items-center justify-center w-6 h-6 rounded-lg text-[11px] ${
                                      c.priorityRank === 1 && c.isEligible
                                        ? 'bg-emerald-600 text-white'
                                        : 'bg-slate-200 text-slate-700'
                                    }`}
                                  >
                                    #{c.priorityRank}
                                  </span>
                                </td>
                                <td className="py-2 px-3">
                                  <div className="font-bold text-slate-900">
                                    {c.teacher.lastName} {c.teacher.firstName}
                                  </div>
                                  <div className="text-[10px] text-slate-500">
                                    {c.matchType === 'asosiy_fan'
                                      ? 'Asosiy fan mutaxassisi'
                                      : c.matchType === 'boshlangich_asosiy'
                                      ? 'Boshlangʻich (1-4)'
                                      : 'Ikkinchi mutaxassislik'}
                                  </div>
                                </td>
                                <td className="py-2 px-3">
                                  <span className="font-mono font-black text-blue-700">
                                    {c.teacher.totalScore} ball
                                  </span>
                                  <div className="text-[10px] text-slate-500">
                                    {getTeacherCategoryLabel(c.teacher)}
                                    {c.teacher.categoryDate ? ` (${c.teacher.categoryDate})` : ''}
                                  </div>
                                </td>
                                <td className="py-2 px-3 text-center font-mono">
                                  <span className="text-sky-700">{c.currentPrimaryHours}h</span> /{' '}
                                  <span className="text-indigo-700">{c.currentUpperHours}h</span>
                                  <div className="text-[10px] text-slate-500">Jami: {c.currentTotalHours}h</div>
                                </td>
                                <td className="py-2 px-3 text-center font-mono font-bold">
                                  <span
                                    className={
                                      c.fitsStandard
                                        ? 'text-emerald-700'
                                        : c.fitsOverload
                                        ? 'text-amber-700'
                                        : 'text-rose-600'
                                    }
                                  >
                                    {c.newTotalHours} / {c.maxOverloadLimit}h
                                  </span>
                                </td>
                                <td className="py-2 px-3">
                                  {c.fitsStandard ? (
                                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-100 text-emerald-800">
                                      1.0 stavka meʼyorida mos
                                    </span>
                                  ) : c.fitsOverload ? (
                                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-100 text-amber-800">
                                      1.5 stavkagacha ({c.maxOverloadLimit}h) mos
                                    </span>
                                  ) : (
                                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-rose-100 text-rose-700">
                                      Limitdan oshib ketadi
                                    </span>
                                  )}
                                </td>
                                {canEdit && (
                                  <td className="py-2 px-3 text-right">
                                    <button
                                      disabled={!c.isEligible}
                                      onClick={() => handleManualRedistribute(log, c.teacher.id)}
                                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition ${
                                        c.isEligible
                                          ? 'bg-blue-600 hover:bg-blue-700 text-white cursor-pointer'
                                          : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                                      }`}
                                    >
                                      Biriktirish
                                    </button>
                                  </td>
                                )}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Create Waived Hours Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-lg p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Zap className="w-5 h-5 text-amber-500" />
                <span>Voz Kechilgan Dars Soatini Qayd Etish</span>
              </h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveLog} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Voz kechayotgan oʻqituvchi *
                </label>
                <select
                  required
                  value={teacherId}
                  onChange={(e) => handleTeacherChangeInModal(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 focus:outline-none focus:border-blue-500"
                >
                  {schoolTeachers.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.lastName} {t.firstName} ({t.type === 'boshlangich' ? '1-4' : '5-11'} • {t.totalScore} ball)
                    </option>
                  ))}
                </select>
              </div>

              {selectedTeacherAllocs.length > 0 && (
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Oʻqituvchining joriy biriktirilgan darsidan tanlash
                  </label>
                  <select
                    value={selectedAllocId}
                    onChange={(e) => handleAllocSelectInModal(e.target.value)}
                    className="w-full bg-blue-50 border border-blue-200 rounded-xl px-3 py-2 text-blue-900 font-semibold focus:outline-none focus:border-blue-500"
                  >
                    {selectedTeacherAllocs.map((a) => {
                      const c = classes.find((cl) => cl.id === a.classId);
                      const s = subjects.find((sb) => sb.id === a.subjectId);
                      return (
                        <option key={a.id} value={a.id}>
                          {c?.name} — {s?.name}
                          {a.groupIndex ? ` (${a.groupIndex}-guruh)` : ''} [{a.hours} soat]
                        </option>
                      );
                    })}
                    <option value="custom">— Qoʻlda sinf va fan tanlash —</option>
                  </select>
                </div>
              )}

              {(selectedAllocId === 'custom' || selectedTeacherAllocs.length === 0) && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Sinf *</label>
                    <select
                      required
                      value={classId}
                      onChange={(e) => setClassId(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 focus:outline-none focus:border-blue-500"
                    >
                      {schoolClasses.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name} ({c.grade <= 4 ? '1-4' : '5-11'})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Fan *</label>
                    <select
                      required
                      value={subjectId}
                      onChange={(e) => setSubjectId(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 focus:outline-none focus:border-blue-500"
                    >
                      {subjects.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Soat hajmi *</label>
                  <input
                    type="number"
                    required
                    min={1}
                    max={20}
                    value={hoursCount}
                    onChange={(e) => setHoursCount(parseInt(e.target.value, 10) || 1)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 font-mono font-bold text-slate-900 focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block font-semibold text-slate-700 mb-1">Voz kechish sababi *</label>
                  <input
                    type="text"
                    required
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    placeholder="Masalan: Salomatlik sababli / Malaka oshirish"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Qoʻshimcha izoh</label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Ariza sanasi, buyruq raqami yoki izoh..."
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-slate-900 focus:outline-none focus:border-blue-500"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-xl font-semibold bg-slate-100 text-slate-700 hover:bg-slate-200 cursor-pointer"
                >
                  Bekor qilish
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl font-bold bg-blue-600 hover:bg-blue-700 text-white cursor-pointer"
                >
                  Saqlash va Nomzodlarni Koʻrish
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Proof Viewer Modal (Written Document + Video Clip) */}
      <WaivedProofViewerModal
        log={viewingProofLog}
        teachers={teachers}
        subjects={subjects}
        classes={classes}
        onClose={() => setViewingProofLog(null)}
      />
    </div>
  );
};

import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  School,
  Teacher,
  SchoolClass,
  Subject,
  WorkloadAllocation,
  Requirement3271,
  WaivedHoursLog,
  WaivedProofAttachment,
  DistributionSettings,
  CurriculumPlanItem,
  User,
} from '../../types';
import {
  evaluateAllocationsSnapshot,
  getTeacherCategoryLabel,
  redistributeWaivedLogsInstantly,
  InstantRedistributionOutcome,
} from '../../utils/distributionEngine';
import { exportSingleTeacherWorkloadToExcel } from '../../utils/excelExporter';
import { saveMediaFile, formatFileSize } from '../../utils/waiveMediaStore';
import { WaivedProofViewerModal } from '../WaivedProofViewerModal';
import {
  UserCheck,
  Award,
  Clock,
  BookOpen,
  FileDown,
  Printer,
  History,
  CheckCircle2,
  AlertTriangle,
  GraduationCap,
  Send,
  X,
  TrendingUp,
  Layers,
  Upload,
  FileText,
  Video,
  Camera,
  Square,
  Eye,
  KeyRound,
  CheckSquare,
  Square as SquareIcon,
  ArrowRight,
  Trash2,
} from 'lucide-react';

interface TeacherPortalModuleProps {
  school: School;
  teachers: Teacher[];
  users: User[];
  classes: SchoolClass[];
  subjects: Subject[];
  curriculumPlan: CurriculumPlanItem[];
  allocations: WorkloadAllocation[];
  settings: DistributionSettings;
  requirements: Requirement3271[];
  waivedHours: WaivedHoursLog[];
  currentUser: User;
  onSubmitInstantWaive: (
    newLogs: WaivedHoursLog[],
    updatedAllocations: WorkloadAllocation[]
  ) => void;
  onNotify?: (msg: string, type?: 'success' | 'info' | 'warning') => void;
}

const MAX_DOC_BYTES = 15 * 1024 * 1024; // 15 MB
const MAX_VIDEO_BYTES = 50 * 1024 * 1024; // 50 MB

const WAIVE_REASON_PRESETS = [
  'Salomatlik holatiga koʻra dars soatidan voz kechish',
  'Oilaviy sharoit sababli dars yuklamasini qisqartirish',
  'Malaka oshirish / ilmiy ish bilan bandlik sababli',
  'Oʻz xohishiga koʻra qoʻshimcha soatlardan voz kechish',
];

export const TeacherPortalModule: React.FC<TeacherPortalModuleProps> = ({
  school,
  teachers,
  users,
  classes,
  subjects,
  curriculumPlan,
  allocations,
  settings,
  requirements,
  waivedHours,
  currentUser,
  onSubmitInstantWaive,
  onNotify,
}) => {
  const schoolTeachers = useMemo(
    () => teachers.filter((t) => t.schoolId === school.id),
    [teachers, school.id]
  );
  const schoolClasses = useMemo(
    () => classes.filter((c) => c.schoolId === school.id),
    [classes, school.id]
  );

  // Lock to logged-in teacher if role === 'teacher'; otherwise allow admin/methodist preview
  const initialTeacherId =
    currentUser.role === 'teacher' && currentUser.teacherId
      ? currentUser.teacherId
      : schoolTeachers[0]?.id || '';

  const [selectedTeacherId, setSelectedTeacherId] = useState<string>(initialTeacherId);

  const effectiveTeacherId =
    currentUser.role === 'teacher' && currentUser.teacherId
      ? currentUser.teacherId
      : schoolTeachers.some((t) => t.id === selectedTeacherId)
      ? selectedTeacherId
      : schoolTeachers[0]?.id || '';

  const teacher = schoolTeachers.find((t) => t.id === effectiveTeacherId);
  const linkedAccount = useMemo(
    () => users.find((u) => u.role === 'teacher' && u.teacherId === teacher?.id),
    [users, teacher?.id]
  );

  // Multi-select allocation IDs for waiving
  const [selectedAllocIds, setSelectedAllocIds] = useState<string[]>([]);

  // Reset selection when switching previewed teacher
  useEffect(() => {
    setSelectedAllocIds([]);
  }, [effectiveTeacherId]);

  // Waive submission modal state
  const [isWaiveModalOpen, setIsWaiveModalOpen] = useState(false);
  const [waiveReason, setWaiveReason] = useState(WAIVE_REASON_PRESETS[0]);
  const [waiveNotes, setWaiveNotes] = useState('');
  const [docFile, setDocFile] = useState<File | null>(null);
  const [docPreviewUrl, setDocPreviewUrl] = useState<string | null>(null);
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [videoPreviewUrl, setVideoPreviewUrl] = useState<string | null>(null);
  const [formError, setFormError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Optional webcam recorder inside modal
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [cameraError, setCameraError] = useState('');
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);
  const liveVideoRef = useRef<HTMLVideoElement | null>(null);
  const recordTimerRef = useRef<number | null>(null);

  // Latest instant redistribution receipt banner
  const [lastReceipt, setLastReceipt] = useState<{
    timestamp: string;
    outcomes: InstantRedistributionOutcome[];
  } | null>(null);

  // Proof viewer modal
  const [viewingProofLog, setViewingProofLog] = useState<WaivedHoursLog | null>(null);

  // Cleanup preview object URLs & camera on unmount
  useEffect(() => {
    return () => {
      if (docPreviewUrl) URL.revokeObjectURL(docPreviewUrl);
      if (videoPreviewUrl) URL.revokeObjectURL(videoPreviewUrl);
      stopCameraStream();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const stopCameraStream = () => {
    if (recordTimerRef.current) {
      window.clearInterval(recordTimerRef.current);
      recordTimerRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      try {
        mediaRecorderRef.current.stop();
      } catch {
        // ignore
      }
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((tr) => tr.stop());
      mediaStreamRef.current = null;
    }
    setIsRecording(false);
  };

  const distSnapshot = useMemo(
    () =>
      evaluateAllocationsSnapshot(
        school.id,
        classes,
        subjects,
        teachers,
        curriculumPlan,
        settings,
        allocations
      ),
    [school.id, classes, subjects, teachers, curriculumPlan, settings, allocations]
  );

  if (!teacher) {
    return (
      <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center space-y-3 shadow-xs">
        <UserCheck className="w-12 h-12 text-slate-300 mx-auto" />
        <h2 className="text-lg font-bold text-slate-900">Oʻqituvchi profili topilmadi</h2>
        <p className="text-xs text-slate-500">
          Ushbu maktabda pedagog xodimlar roʻyxati boʻsh yoki hisobga oʻqituvchi biriktirilmagan.
        </p>
      </div>
    );
  }

  const summary = distSnapshot.teacherSummary.find((ts) => ts.teacher.id === teacher.id)!;
  const myAllocations = distSnapshot.allocations.filter((a) => a.teacherId === teacher.id);

  const classMap = new Map<string, SchoolClass>();
  schoolClasses.forEach((c) => classMap.set(c.id, c));

  const primaryAllocations = myAllocations.filter((a) => (classMap.get(a.classId)?.grade ?? 5) <= 4);
  const upperAllocations = myAllocations.filter((a) => (classMap.get(a.classId)?.grade ?? 5) >= 5);

  const validSelectedIds = selectedAllocIds.filter((id) => myAllocations.some((a) => a.id === id));
  const selectedAllocs = myAllocations.filter((a) => validSelectedIds.includes(a.id));
  const selectedTotalHours = selectedAllocs.reduce((sum, a) => sum + a.hours, 0);
  const selectedPrimaryHours = selectedAllocs
    .filter((a) => (classMap.get(a.classId)?.grade ?? 5) <= 4)
    .reduce((sum, a) => sum + a.hours, 0);
  const selectedUpperHours = selectedTotalHours - selectedPrimaryHours;
  const remainingHoursAfterWaive = Math.max(0, summary.assignedHours - selectedTotalHours);

  const myWaivedLogs = waivedHours
    .filter(
      (w) =>
        w.schoolId === school.id &&
        (w.teacherId === teacher.id || w.reassignedTeacherId === teacher.id)
    )
    .sort((a, b) => b.date.localeCompare(a.date));

  // VMQ-823 Ustama calculation
  const score823 = teacher.ustama823Score ?? teacher.totalScore;
  const getUstamaPct = (s: number) => {
    if (s >= 96) return 40;
    if (s >= 91) return 35;
    if (s >= 86) return 30;
    if (s >= 81) return 25;
    if (s >= 76) return 20;
    if (s >= 71) return 15;
    if (s >= 65) return 10;
    return 0;
  };
  const ustamaPct = getUstamaPct(score823);

  const toggleAllocSelect = (allocId: string) => {
    setSelectedAllocIds((prev) =>
      prev.includes(allocId) ? prev.filter((id) => id !== allocId) : [...prev, allocId]
    );
  };

  const toggleSectionSelectAll = (sectionAllocs: WorkloadAllocation[]) => {
    const sectionIds = sectionAllocs.map((a) => a.id);
    const allSelected = sectionIds.length > 0 && sectionIds.every((id) => validSelectedIds.includes(id));
    if (allSelected) {
      setSelectedAllocIds((prev) => prev.filter((id) => !sectionIds.includes(id)));
    } else {
      setSelectedAllocIds((prev) => Array.from(new Set([...prev, ...sectionIds])));
    }
  };

  const openWaiveModalFor = (allocIds: string[]) => {
    if (allocIds.length === 0) return;
    setSelectedAllocIds(allocIds);
    setWaiveReason(WAIVE_REASON_PRESETS[0]);
    setWaiveNotes('');
    setFormError('');
    setCameraError('');
    setIsWaiveModalOpen(true);
  };

  const closeWaiveModal = () => {
    stopCameraStream();
    if (docPreviewUrl) URL.revokeObjectURL(docPreviewUrl);
    if (videoPreviewUrl) URL.revokeObjectURL(videoPreviewUrl);
    setDocFile(null);
    setDocPreviewUrl(null);
    setVideoFile(null);
    setVideoPreviewUrl(null);
    setFormError('');
    setCameraError('');
    setIsWaiveModalOpen(false);
  };

  const handleDocFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormError('');
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > MAX_DOC_BYTES) {
      setFormError(`Yozma hujjat hajmi 15 MB dan oshmasligi kerak (tanlangan: ${formatFileSize(file.size)}).`);
      return;
    }
    if (docPreviewUrl) URL.revokeObjectURL(docPreviewUrl);
    setDocFile(file);
    setDocPreviewUrl(URL.createObjectURL(file));
  };

  const handleVideoFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormError('');
    setCameraError('');
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('video/')) {
      setFormError('Iltimos, faqat video fayl (MP4, WebM, MOV) yuklang.');
      return;
    }
    if (file.size > MAX_VIDEO_BYTES) {
      setFormError(`Video-rolik hajmi 50 MB dan oshmasligi kerak (tanlangan: ${formatFileSize(file.size)}).`);
      return;
    }
    stopCameraStream();
    if (videoPreviewUrl) URL.revokeObjectURL(videoPreviewUrl);
    setVideoFile(file);
    setVideoPreviewUrl(URL.createObjectURL(file));
  };

  const handleStartWebcamRecording = async () => {
    setCameraError('');
    setFormError('');
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraError('Ushbu brauzerda kamera orqali yozish qoʻllab-quvvatlanmaydi. Video faylni qurilmadan yuklang.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      mediaStreamRef.current = stream;
      if (liveVideoRef.current) {
        liveVideoRef.current.srcObject = stream;
      }

      const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp8,opus')
        ? 'video/webm;codecs=vp8,opus'
        : MediaRecorder.isTypeSupported('video/webm')
        ? 'video/webm'
        : '';

      const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
      recordedChunksRef.current = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          recordedChunksRef.current.push(ev.data);
        }
      };
      recorder.onstop = () => {
        const blob = new Blob(recordedChunksRef.current, { type: recorder.mimeType || 'video/webm' });
        const recordedFile = new File(
          [blob],
          `tasdiqlash_video_${teacher.lastName.toLowerCase()}_${Date.now()}.webm`,
          { type: blob.type || 'video/webm' }
        );
        if (videoPreviewUrl) URL.revokeObjectURL(videoPreviewUrl);
        setVideoFile(recordedFile);
        setVideoPreviewUrl(URL.createObjectURL(recordedFile));
        if (mediaStreamRef.current) {
          mediaStreamRef.current.getTracks().forEach((t) => t.stop());
          mediaStreamRef.current = null;
        }
        setIsRecording(false);
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setRecordingSeconds(0);
      setIsRecording(true);
      recordTimerRef.current = window.setInterval(() => {
        setRecordingSeconds((sec) => sec + 1);
      }, 1000);
    } catch {
      setCameraError('Kameraga ruxsat berilmadi yoki kamera topilmadi. Video-rolikni fayl sifatida yuklang.');
      stopCameraStream();
    }
  };

  const handleStopWebcamRecording = () => {
    if (recordTimerRef.current) {
      window.clearInterval(recordTimerRef.current);
      recordTimerRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
  };

  const handleConfirmInstantWaive = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (selectedAllocs.length === 0) {
      setFormError('Voz kechish uchun kamida bitta dars soatini tanlang.');
      return;
    }
    if (!waiveReason.trim()) {
      setFormError('Voz kechish sababini kiriting.');
      return;
    }
    if (!docFile) {
      setFormError('Tasdiqlash uchun yozma ariza / hujjat faylini yuklash majburiy.');
      return;
    }
    if (!videoFile) {
      setFormError('Tasdiqlash uchun qisqa video-rolik yuklash (yoki kameradan yozish) majburiy.');
      return;
    }

    setIsSubmitting(true);
    try {
      const nowIso = new Date().toISOString();
      const todayStr = nowIso.split('T')[0];
      const batchId = `batch-${Date.now()}`;
      const docMediaId = `doc-${batchId}`;
      const videoMediaId = `vid-${batchId}`;

      await saveMediaFile(docMediaId, docFile);
      await saveMediaFile(videoMediaId, videoFile);

      const writtenDocument: WaivedProofAttachment = {
        mediaId: docMediaId,
        fileName: docFile.name,
        mimeType: docFile.type || 'application/octet-stream',
        sizeBytes: docFile.size,
        uploadedAt: nowIso,
      };

      const videoProof: WaivedProofAttachment = {
        mediaId: videoMediaId,
        fileName: videoFile.name,
        mimeType: videoFile.type || 'video/mp4',
        sizeBytes: videoFile.size,
        uploadedAt: nowIso,
      };

      const draftLogs: WaivedHoursLog[] = selectedAllocs.map((alloc, idx) => ({
        id: `waived-${Date.now()}-${idx}`,
        schoolId: school.id,
        teacherId: teacher.id,
        subjectId: alloc.subjectId,
        classId: alloc.classId,
        groupIndex: alloc.groupIndex,
        hoursCount: alloc.hours,
        reason: waiveReason.trim(),
        date: todayStr,
        status: 'kutilmoqda',
        notes: waiveNotes.trim() || undefined,
        writtenDocument,
        videoProof,
        submittedByRole: 'teacher',
        batchId,
      }));

      // INSTANT automatic PQ-3271 redistribution across all qualified teachers!
      const { updatedAllocations, processedLogs, outcomes } = redistributeWaivedLogsInstantly(
        draftLogs,
        teachers,
        classes,
        subjects,
        allocations,
        settings
      );

      onSubmitInstantWaive(processedLogs, updatedAllocations);

      const reassignedCnt = outcomes.filter((o) => o.assignedTeacher !== null).length;
      const vacCnt = outcomes.length - reassignedCnt;

      setLastReceipt({
        timestamp: new Date().toLocaleTimeString('uz-UZ', { hour: '2-digit', minute: '2-digit' }),
        outcomes,
      });

      setSelectedAllocIds([]);
      closeWaiveModal();

      onNotify?.(
        `${selectedTotalHours} soatdan voz kechildi va darhol qayta taqsimlandi: ${reassignedCnt} ta dars malakali oʻqituvchiga oʻtdi${
          vacCnt > 0 ? `, ${vacCnt} ta Vakansiyaga oʻtkazildi` : ''
        }.`,
        'success'
      );
    } catch {
      setFormError('Hujjat yoki video faylni saqlashda xatolik yuz berdi. Qayta urinib koʻring.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const renderAllocationRows = (
    list: WorkloadAllocation[],
    emptyText: string
  ) => {
    if (list.length === 0) {
      return (
        <div className="p-6 text-center text-xs text-slate-400 bg-slate-50/70 rounded-xl border border-dashed border-slate-200">
          {emptyText}
        </div>
      );
    }

    const allChecked = list.length > 0 && list.every((a) => validSelectedIds.includes(a.id));

    return (
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200 text-[11px]">
              <th className="py-2.5 px-3 w-9 print:hidden">
                <button
                  type="button"
                  onClick={() => toggleSectionSelectAll(list)}
                  title={allChecked ? 'Tanlovni bekor qilish' : 'Boʻlimdagilarni tanlash'}
                  className="text-slate-500 hover:text-blue-600 cursor-pointer flex items-center"
                >
                  {allChecked ? (
                    <CheckSquare className="w-4 h-4 text-blue-600" />
                  ) : (
                    <SquareIcon className="w-4 h-4" />
                  )}
                </button>
              </th>
              <th className="py-2.5 px-3">Sinf</th>
              <th className="py-2.5 px-3">Fan nomi</th>
              <th className="py-2.5 px-3 text-center">Guruh</th>
              <th className="py-2.5 px-3 text-right">Haftalik soat</th>
              <th className="py-2.5 px-3 text-right print:hidden">Amal</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-slate-800">
            {list.map((a) => {
              const cls = classMap.get(a.classId);
              const subj = subjects.find((s) => s.id === a.subjectId);
              const isChecked = validSelectedIds.includes(a.id);

              return (
                <tr
                  key={a.id}
                  onClick={() => toggleAllocSelect(a.id)}
                  className={`transition cursor-pointer ${
                    isChecked ? 'bg-amber-50/70' : 'hover:bg-slate-50/80'
                  }`}
                >
                  <td
                    className="py-2.5 px-3 print:hidden"
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleAllocSelect(a.id);
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={() => toggleAllocSelect(a.id)}
                      className="w-4 h-4 accent-amber-600 rounded cursor-pointer"
                    />
                  </td>
                  <td className="py-2.5 px-3 font-mono font-bold text-blue-700 tabular-nums">
                    {cls?.name || a.classId}
                  </td>
                  <td className="py-2.5 px-3 font-semibold text-slate-900">
                    <div>{subj?.name || a.subjectId}</div>
                    <div className="text-[11px] font-normal text-slate-500">
                      {a.isLocked ? 'Tasdiqlangan' : 'PQ-3271 Avto'}
                    </div>
                  </td>
                  <td className="py-2.5 px-3 text-center text-slate-600 tabular-nums">
                    {a.groupIndex === 0 ? 'Butun sinf' : `${a.groupIndex}-guruh`}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono font-bold text-emerald-700 tabular-nums">
                    {a.hours} soat
                  </td>
                  <td
                    className="py-2.5 px-3 text-right print:hidden"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      type="button"
                      onClick={() => openWaiveModalFor([a.id])}
                      className="text-[11px] font-semibold text-amber-800 bg-amber-50 hover:bg-amber-100 border border-amber-200 px-2.5 py-1 rounded-lg transition cursor-pointer whitespace-nowrap"
                    >
                      Voz kechish
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Top Profile Header */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center space-x-4">
            <div className="w-14 h-14 rounded-2xl bg-blue-600 text-white font-black text-xl flex items-center justify-center shrink-0">
              {teacher.lastName.charAt(0)}
              {teacher.firstName.charAt(0)}
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900">
                {teacher.lastName} {teacher.firstName} {teacher.middleName}
              </h1>
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 mt-1">
                <span className="font-semibold text-slate-700">{school.name}</span>
                <span aria-hidden="true">·</span>
                <span>
                  {teacher.type === 'boshlangich' ? 'Boshlangʻich sinf (1–4)' : 'Yuqori sinf (5–11)'}
                </span>
                <span aria-hidden="true">·</span>
                <span>{getTeacherCategoryLabel(teacher)}</span>
                {teacher.categoryDate && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">Toifa: {teacher.categoryDate}</span>
                  </>
                )}
                {linkedAccount && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1 font-mono text-blue-700 font-semibold">
                      <KeyRound className="w-3 h-3" />@{linkedAccount.username}
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 print:hidden">
            {currentUser.role !== 'teacher' && (
              <select
                value={effectiveTeacherId}
                onChange={(e) => setSelectedTeacherId(e.target.value)}
                className="bg-slate-50 border border-slate-200 text-slate-800 text-xs font-semibold px-3 py-2 rounded-xl focus:outline-none focus:border-blue-500"
              >
                {schoolTeachers.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.lastName} {t.firstName} ({t.type === 'boshlangich' ? '1-4' : '5-11'})
                  </option>
                ))}
              </select>
            )}

            <button
              onClick={() =>
                exportSingleTeacherWorkloadToExcel(
                  school,
                  teacher,
                  summary,
                  myAllocations,
                  classes,
                  subjects,
                  requirements
                )
              }
              className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-3.5 py-2 rounded-xl text-xs flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap"
            >
              <FileDown className="w-4 h-4" />
              <span>Shaxsiy Excel</span>
            </button>

            <button
              onClick={() => window.print()}
              className="bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold px-3.5 py-2 rounded-xl text-xs flex items-center gap-1.5 border border-slate-200 transition cursor-pointer whitespace-nowrap"
            >
              <Printer className="w-4 h-4" />
              <span>Chop Etish</span>
            </button>
          </div>
        </div>
      </div>

      {/* Instant Redistribution Receipt Banner (shown right after teacher waives hours) */}
      {lastReceipt && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-5 space-y-3 print:hidden">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
              <div>
                <h3 className="text-sm font-bold text-emerald-900">
                  Voz kechish tasdiqlandi va soatlar darhol PQ-3271 boʻyicha qayta taqsimlandi
                </h3>
                <p className="text-xs text-emerald-800 mt-0.5 tabular-nums">
                  Vaqt: {lastReceipt.timestamp} · Yozma hujjat va video-rolik tizim arxiviga saqlandi.
                </p>
              </div>
            </div>
            <button
              onClick={() => setLastReceipt(null)}
              className="p-1 text-emerald-700 hover:bg-emerald-100 rounded-lg cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="divide-y divide-emerald-200/70 bg-white border border-emerald-200 rounded-xl overflow-hidden">
            {lastReceipt.outcomes.map((item) => {
              const cls = classMap.get(item.log.classId);
              const subj = subjects.find((s) => s.id === item.log.subjectId);
              return (
                <div
                  key={item.log.id}
                  className="px-4 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono font-bold text-blue-700">{cls?.name}</span>
                    <span className="font-semibold text-slate-900">{subj?.name}</span>
                    <span className="font-mono text-amber-700 font-bold tabular-nums">
                      {item.log.hoursCount} soat
                    </span>
                    <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
                    {item.assignedTeacher ? (
                      <span className="font-bold text-emerald-700">
                        {item.assignedTeacher.lastName} {item.assignedTeacher.firstName} (
                        {item.assignedTeacher.totalScore} ball)
                      </span>
                    ) : (
                      <span className="font-bold text-rose-700">Vakansiyaga oʻtkazildi</span>
                    )}
                  </div>
                  <button
                    onClick={() => setViewingProofLog(item.log)}
                    className="text-blue-700 hover:text-blue-800 font-semibold inline-flex items-center gap-1 cursor-pointer shrink-0"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>Hujjat va video</span>
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 4 KPI Cards: 1-4 Hours, 5-11 Hours, Total & Stavka, PQ-3271 & 823 Score */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>1–4 sinf soatlari</span>
            <GraduationCap className="w-4 h-4 text-sky-600" />
          </div>
          <div className="text-2xl font-bold font-mono text-slate-900 mt-1 tabular-nums">
            {summary.primaryHours} <span className="text-xs font-sans text-slate-400">soat</span>
          </div>
          <div className="text-xs text-slate-500 mt-1 tabular-nums">
            Stavka (18h): <strong className="text-sky-700 font-mono">{summary.primaryStavka}</strong> ·{' '}
            {summary.primaryClassesCount} ta sinf
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>5–11 sinf soatlari</span>
            <Layers className="w-4 h-4 text-indigo-600" />
          </div>
          <div className="text-2xl font-bold font-mono text-slate-900 mt-1 tabular-nums">
            {summary.upperHours} <span className="text-xs font-sans text-slate-400">soat</span>
          </div>
          <div className="text-xs text-slate-500 mt-1 tabular-nums">
            Stavka (20h): <strong className="text-indigo-700 font-mono">{summary.upperStavka}</strong> ·{' '}
            {summary.upperClassesCount} ta sinf
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>Jami yuklama</span>
            <Clock className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-bold font-mono text-emerald-700 mt-1 tabular-nums">
            {summary.assignedHours}{' '}
            <span className="text-xs font-sans text-slate-400">/ {summary.maxHours} soat</span>
          </div>
          <div className="text-xs text-slate-500 mt-1 tabular-nums">
            Umumiy stavka: <strong className="text-emerald-700 font-mono">{summary.totalStavka}</strong> ·{' '}
            {summary.assignedClassesCount} ta sinf
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>PQ-3271 va 823 ustama</span>
            <Award className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-2xl font-bold font-mono text-slate-900 mt-1 tabular-nums">
            {teacher.totalScore} <span className="text-xs font-sans text-slate-400">ball</span>
          </div>
          <div className="text-xs text-slate-500 mt-1 flex items-center gap-1.5 tabular-nums">
            <TrendingUp className="w-3.5 h-3.5 text-emerald-600" />
            <span>
              823 Ustama: <strong className="text-emerald-700">{ustamaPct}%</strong> ({score823} ball)
            </span>
          </div>
        </div>
      </div>

      {/* Multi-Select Waive Action Toolbar */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-3 print:hidden">
        <div className="space-y-0.5 text-xs">
          <div className="font-bold text-slate-900">
            Oʻzingizdagi dars soatlaridan mustaqil voz kechish
          </div>
          {selectedAllocs.length === 0 ? (
            <p className="text-slate-500">
              Quyidagi 1–4 yoki 5–11 jadvallardan voz kechmoqchi boʻlgan sinf/soatlarni belgilang, yozma hujjat va video-rolik yuklab tasdiqlang.
            </p>
          ) : (
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-slate-700 tabular-nums">
              <span>
                Tanlangan: <strong className="text-amber-700">{selectedAllocs.length} ta dars ({selectedTotalHours} soat)</strong>
              </span>
              <span aria-hidden="true">·</span>
              <span>
                Joriy yuklama: <strong className="font-mono">{summary.assignedHours}h</strong> → Qoladigan:{' '}
                <strong className="font-mono text-emerald-700">{remainingHoursAfterWaive}h</strong>
              </span>
              {selectedPrimaryHours > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-sky-700 font-mono">1-4: -{selectedPrimaryHours}h</span>
                </>
              )}
              {selectedUpperHours > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-indigo-700 font-mono">5-11: -{selectedUpperHours}h</span>
                </>
              )}
            </div>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {selectedAllocs.length > 0 && (
            <button
              type="button"
              onClick={() => setSelectedAllocIds([])}
              className="px-3 py-2 rounded-xl text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 transition cursor-pointer whitespace-nowrap"
            >
              Tanlovni tozalash
            </button>
          )}
          <button
            type="button"
            disabled={selectedAllocs.length === 0}
            onClick={() => openWaiveModalFor(validSelectedIds)}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition whitespace-nowrap ${
              selectedAllocs.length > 0
                ? 'bg-amber-600 hover:bg-amber-700 text-white cursor-pointer'
                : 'bg-slate-100 text-slate-400 cursor-not-allowed'
            }`}
          >
            <Upload className="w-4 h-4" />
            <span>
              Voz Kechish va Hujjat Yuklash
              {selectedAllocs.length > 0 ? ` (${selectedTotalHours} soat)` : ''}
            </span>
          </button>
        </div>
      </div>

      {/* Separate 1-4 and 5-11 Assigned Hours Sections */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* 1-4 Sinflar */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <GraduationCap className="w-4 h-4 text-sky-600" />
                <span>1–4 Sinflarda (Boshlangʻich) Mavjud Soatlar</span>
              </h3>
              <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                1.0 stavka = 18 soat · Jami: {summary.primaryHours} soat ({summary.primaryStavka} st.)
              </p>
            </div>
          </div>
          {renderAllocationRows(primaryAllocations, '1–4 sinflarda dars soati biriktirilmagan.')}
        </div>

        {/* 5-11 Sinflar */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-indigo-600" />
                <span>5–11 Sinflarda (Yuqori) Mavjud Soatlar</span>
              </h3>
              <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                1.0 stavka = 20 soat · Jami: {summary.upperHours} soat ({summary.upperStavka} st.)
              </p>
            </div>
          </div>
          {renderAllocationRows(upperAllocations, '5–11 sinflarda dars soati biriktirilmagan.')}
        </div>
      </div>

      {/* Bottom Grid: PQ-3271 Breakdown & My Waived Hours History */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* PQ-3271 Criteria Breakdown */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Award className="w-4 h-4 text-amber-500" />
              <span>PQ-3271 Baholash Mezonlari</span>
            </h3>
            <span className="font-mono font-bold text-xs text-blue-700 tabular-nums">
              Jami: {teacher.totalScore} ball
            </span>
          </div>
          <div className="divide-y divide-slate-100">
            {requirements.map((req) => {
              const sc = teacher.scores.find((s) => s.requirementId === req.id);
              const pts = sc?.points || 0;
              const pct = req.maxPoints > 0 ? Math.min(100, Math.round((pts / req.maxPoints) * 100)) : 0;
              return (
                <div key={req.id} className="py-2.5 space-y-1.5">
                  <div className="flex items-center justify-between text-xs gap-2">
                    <span className="font-semibold text-slate-800">{req.title}</span>
                    <span className="font-mono font-bold text-blue-700 tabular-nums shrink-0">
                      {pts} / {req.maxPoints} ball
                    </span>
                  </div>
                  <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                    <div className="h-full bg-blue-600 rounded-full" style={{ width: `${pct}%` }} />
                  </div>
                  {sc?.note && <div className="text-[11px] text-slate-500">{sc.note}</div>}
                </div>
              );
            })}
          </div>
        </div>

        {/* My Waived Hours & Received Hours Log */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <History className="w-4 h-4 text-amber-600" />
              <span>Voz Kechilgan va Menga Oʻtkazilgan Soatlar</span>
            </h3>
            <span className="text-xs font-mono text-slate-500 tabular-nums">
              {myWaivedLogs.length} ta yozuv
            </span>
          </div>

          {myWaivedLogs.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-400 bg-slate-50 rounded-xl border border-dashed border-slate-200">
              Voz kechilgan yoki qayta taqsimlangan soatlar boʻyicha yozuvlar mavjud emas.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {myWaivedLogs.map((log) => {
                const cls = classMap.get(log.classId);
                const subj = subjects.find((s) => s.id === log.subjectId);
                const isReceiver = log.reassignedTeacherId === teacher.id;
                const otherTeacher = teachers.find(
                  (t) => t.id === (isReceiver ? log.teacherId : log.reassignedTeacherId)
                );
                const hasProof = Boolean(log.writtenDocument || log.videoProof);

                return (
                  <div key={log.id} className="py-3 text-xs space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-slate-900">
                        {isReceiver ? 'Menga oʻtkazildi: ' : 'Voz kechdim: '}
                        <span className="font-mono text-blue-700">{cls?.name}</span> · {subj?.name} (
                        <span className="font-mono tabular-nums">{log.hoursCount} soat</span>)
                      </span>
                      <span className="font-mono text-[11px] text-slate-500 tabular-nums shrink-0">
                        {log.date}
                      </span>
                    </div>

                    <div className="text-slate-600">Sabab: {log.reason}</div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5 text-[11px]">
                      <div className="flex flex-wrap items-center gap-2 text-slate-500">
                        <span>
                          {isReceiver
                            ? `Avvalgi oʻqituvchi: ${
                                otherTeacher ? `${otherTeacher.lastName} ${otherTeacher.firstName}` : '-'
                              }`
                            : otherTeacher
                            ? `Qayta biriktirildi: ${otherTeacher.lastName} ${otherTeacher.firstName} (${otherTeacher.totalScore} ball)`
                            : log.status === 'vakansiya'
                            ? 'Vakansiyaga oʻtkazildi'
                            : 'Kutilmoqda'}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span
                          className={`font-semibold ${
                            log.status === 'qayta_taqsimlangan'
                              ? 'text-emerald-700'
                              : log.status === 'vakansiya'
                              ? 'text-rose-700'
                              : 'text-amber-700'
                          }`}
                        >
                          {log.status === 'qayta_taqsimlangan'
                            ? 'Qayta taqsimlangan'
                            : log.status === 'vakansiya'
                            ? 'Vakansiya'
                            : 'Kutilmoqda'}
                        </span>
                      </div>

                      {hasProof && (
                        <button
                          type="button"
                          onClick={() => setViewingProofLog(log)}
                          className="text-blue-700 hover:text-blue-800 font-semibold inline-flex items-center gap-1 cursor-pointer print:hidden"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Hujjat va video</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Self-Service Waive Modal with Written Document + Video Proof Upload & Instant PQ-3271 Redistribution */}
      {isWaiveModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto print:hidden">
          <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-2xl shadow-2xl overflow-hidden my-auto">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-50/80">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Dars Soatlaridan Voz Kechish va Tasdiqlash
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Yozma ariza hujjati va tasdiqlovchi video-rolik yuklangach, soatlar darhol PQ-3271 balli boʻyicha qayta taqsimlanadi.
                </p>
              </div>
              <button
                type="button"
                onClick={closeWaiveModal}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-200/70 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleConfirmInstantWaive} className="p-6 space-y-5 max-h-[82vh] overflow-y-auto">
              {/* Selected Hours Summary */}
              <div className="border border-slate-200 rounded-xl p-4 bg-slate-50/70 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-bold text-slate-900">
                    Voz kechish uchun tanlangan soatlar ({selectedAllocs.length} ta)
                  </span>
                  <span className="font-mono font-bold text-amber-700 tabular-nums">
                    Jami: -{selectedTotalHours} soat · Qoladi: {remainingHoursAfterWaive} soat
                  </span>
                </div>

                <div className="divide-y divide-slate-200/70 bg-white border border-slate-200 rounded-lg max-h-36 overflow-y-auto">
                  {selectedAllocs.map((a) => {
                    const cls = classMap.get(a.classId);
                    const subj = subjects.find((s) => s.id === a.subjectId);
                    const isPrimary = (cls?.grade ?? 5) <= 4;
                    return (
                      <div
                        key={a.id}
                        className="px-3 py-2 flex items-center justify-between text-xs gap-2"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="font-mono font-bold text-blue-700">{cls?.name}</span>
                          <span className="font-semibold text-slate-900 truncate">{subj?.name}</span>
                          <span className="text-[11px] text-slate-500">
                            · {isPrimary ? '1-4 sinf' : '5-11 sinf'}
                            {a.groupIndex > 0 ? ` · ${a.groupIndex}-guruh` : ''}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className="font-mono font-bold text-amber-700 tabular-nums">
                            {a.hours} soat
                          </span>
                          {selectedAllocs.length > 1 && (
                            <button
                              type="button"
                              onClick={() => toggleAllocSelect(a.id)}
                              className="text-slate-400 hover:text-rose-600 cursor-pointer"
                              title="Roʻyxatdan olib tashlash"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {formError && (
                <div className="bg-rose-50 border border-rose-200 text-rose-700 text-xs px-3.5 py-2.5 rounded-xl flex items-center gap-2 font-medium">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              {/* Reason + Optional Notes */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Voz kechish sababi *
                  </label>
                  <select
                    value={WAIVE_REASON_PRESETS.includes(waiveReason) ? waiveReason : 'custom'}
                    onChange={(e) => {
                      if (e.target.value !== 'custom') setWaiveReason(e.target.value);
                      else setWaiveReason('');
                    }}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-blue-500 focus:bg-white mb-2"
                  >
                    {WAIVE_REASON_PRESETS.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                    <option value="custom">Boshqa sabab (qoʻlda yozish)...</option>
                  </select>
                  <input
                    type="text"
                    required
                    value={waiveReason}
                    onChange={(e) => setWaiveReason(e.target.value)}
                    placeholder="Aniq sababni kiriting..."
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-blue-500 focus:bg-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Qoʻshimcha izoh (ixtiyoriy)
                  </label>
                  <textarea
                    rows={3}
                    value={waiveNotes}
                    onChange={(e) => setWaiveNotes(e.target.value)}
                    placeholder="Yozma ariza raqami yoki qoʻshimcha izoh..."
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-xs text-slate-900 focus:outline-none focus:border-blue-500 focus:bg-white"
                  />
                </div>
              </div>

              {/* Dual Mandatory Proof Upload: Written Document + Video Clip */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* 1. Written Application Document */}
                <div className="border border-slate-200 rounded-xl p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
                      <FileText className="w-4 h-4 text-blue-600" />
                      <span>1. Yozma Ariza Hujjati *</span>
                    </div>
                    <span className="text-[11px] text-slate-400">PDF / JPG / PNG / DOC</span>
                  </div>

                  {!docFile ? (
                    <label className="block border border-dashed border-slate-300 hover:border-blue-500 rounded-xl p-5 text-center cursor-pointer transition bg-slate-50/50 hover:bg-blue-50/30">
                      <Upload className="w-6 h-6 text-slate-400 mx-auto mb-1.5" />
                      <div className="text-xs font-semibold text-slate-700">
                        Yozma hujjatni tanlang
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        Imzolangan ariza rasmi yoki PDF (maks. 15 MB)
                      </div>
                      <input
                        type="file"
                        accept=".pdf,.jpg,.jpeg,.png,.webp,.doc,.docx"
                        onChange={handleDocFileChange}
                        className="hidden"
                      />
                    </label>
                  ) : (
                    <div className="space-y-2">
                      {docFile.type.startsWith('image/') && docPreviewUrl && (
                        <img
                          src={docPreviewUrl}
                          alt={docFile.name}
                          className="w-full h-32 object-cover rounded-lg border border-slate-200"
                        />
                      )}
                      <div className="flex items-center justify-between gap-2 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2 text-xs">
                        <div className="min-w-0">
                          <div className="font-semibold text-emerald-900 truncate">{docFile.name}</div>
                          <div className="text-[11px] text-emerald-700 tabular-nums">
                            {formatFileSize(docFile.size)}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            if (docPreviewUrl) URL.revokeObjectURL(docPreviewUrl);
                            setDocFile(null);
                            setDocPreviewUrl(null);
                          }}
                          className="p-1 text-emerald-700 hover:text-rose-600 cursor-pointer shrink-0"
                          title="Olib tashlash"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {/* 2. Verification Video Clip */}
                <div className="border border-slate-200 rounded-xl p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
                      <Video className="w-4 h-4 text-emerald-600" />
                      <span>2. Tasdiqlovchi Video-Rolik *</span>
                    </div>
                    <span className="text-[11px] text-slate-400">MP4 / WebM / MOV</span>
                  </div>

                  {cameraError && (
                    <div className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5">
                      {cameraError}
                    </div>
                  )}

                  {isRecording ? (
                    <div className="space-y-2">
                      <video
                        ref={liveVideoRef}
                        autoPlay
                        muted
                        playsInline
                        className="w-full h-32 object-cover rounded-lg bg-black"
                      />
                      <button
                        type="button"
                        onClick={handleStopWebcamRecording}
                        className="w-full py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer tabular-nums"
                      >
                        <Square className="w-3.5 h-3.5" />
                        <span>Yozishni Toʻxtatish ({recordingSeconds} soniya)</span>
                      </button>
                    </div>
                  ) : !videoFile ? (
                    <div className="space-y-2">
                      <label className="block border border-dashed border-slate-300 hover:border-emerald-500 rounded-xl p-4 text-center cursor-pointer transition bg-slate-50/50 hover:bg-emerald-50/30">
                        <Video className="w-6 h-6 text-slate-400 mx-auto mb-1" />
                        <div className="text-xs font-semibold text-slate-700">
                          Video-rolik faylini yuklang
                        </div>
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          Qisqa tasdiqlovchi video (maks. 50 MB)
                        </div>
                        <input
                          type="file"
                          accept="video/mp4,video/webm,video/quicktime,.mp4,.webm,.mov"
                          onChange={handleVideoFileChange}
                          className="hidden"
                        />
                      </label>

                      <button
                        type="button"
                        onClick={handleStartWebcamRecording}
                        className="w-full py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Camera className="w-3.5 h-3.5" />
                        <span>Yoki kameradan yozib olish</span>
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {videoPreviewUrl && (
                        <video
                          src={videoPreviewUrl}
                          controls
                          className="w-full h-32 rounded-lg bg-black"
                        />
                      )}
                      <div className="flex items-center justify-between gap-2 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2 text-xs">
                        <div className="min-w-0">
                          <div className="font-semibold text-emerald-900 truncate">{videoFile.name}</div>
                          <div className="text-[11px] text-emerald-700 tabular-nums">
                            {formatFileSize(videoFile.size)}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            if (videoPreviewUrl) URL.revokeObjectURL(videoPreviewUrl);
                            setVideoFile(null);
                            setVideoPreviewUrl(null);
                          }}
                          className="p-1 text-emerald-700 hover:text-rose-600 cursor-pointer shrink-0"
                          title="Olib tashlash"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <div className="text-[11px] text-slate-600 bg-blue-50/70 border border-blue-200 rounded-xl p-3">
                <strong>Avtomatik PQ-3271 qoidasi:</strong> Tasdiqlash tugmasi bosilishi bilan tanlangan soatlar
                sizning yuklamangizdan yechilib, darhol ushbu fan boʻyicha barcha malakali oʻqituvchilar orasidan
                eng yuqori PQ-3271 balliga va boʻsh stavka sigʻimiga ega pedagogga biriktiriladi.
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={closeWaiveModal}
                  className="px-4 py-2 rounded-lg text-xs font-semibold bg-slate-100 text-slate-700 hover:bg-slate-200 cursor-pointer"
                >
                  Bekor qilish
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting || isRecording}
                  className="px-4 py-2 rounded-lg text-xs font-bold bg-amber-600 hover:bg-amber-700 disabled:opacity-50 text-white flex items-center gap-1.5 cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>
                    {isSubmitting
                      ? 'Saqlanmoqda...'
                      : `Tasdiqlash va Darhol Qayta Taqsimlash (${selectedTotalHours} soat)`}
                  </span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Proof Viewer Modal */}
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

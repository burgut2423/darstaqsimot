import React, { useState } from 'react';
import { WaivedHoursLog, School, Teacher, Subject, SchoolClass } from '../../types';
import { History, Plus, FileText, CheckCircle2, Clock, Trash2, X, FileDown } from 'lucide-react';
import { exportWaivedHoursToExcel } from '../../utils/excelExporter';

interface WaivedHoursModuleProps {
  school: School;
  teachers: Teacher[];
  subjects: Subject[];
  classes: SchoolClass[];
  waivedHours: WaivedHoursLog[];
  onAddWaivedLog: (log: WaivedHoursLog) => void;
  onDeleteWaivedLog: (id: string) => void;
  onUpdateWaivedLog: (log: WaivedHoursLog) => void;
}

export const WaivedHoursModule: React.FC<WaivedHoursModuleProps> = ({
  school,
  teachers,
  subjects,
  classes,
  waivedHours,
  onAddWaivedLog,
  onDeleteWaivedLog,
  onUpdateWaivedLog,
}) => {
  const schoolTeachers = teachers.filter((t) => t.schoolId === school.id);
  const schoolClasses = classes.filter((c) => c.schoolId === school.id);
  const schoolWaivedLogs = waivedHours.filter((w) => w.schoolId === school.id);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedTeacherId, setSelectedTeacherId] = useState('');
  const [selectedSubjectId, setSelectedSubjectId] = useState('');
  const [selectedClassId, setSelectedClassId] = useState('');
  const [hoursCount, setHoursCount] = useState(2);
  const [reason, setReason] = useState('');
  const [notes, setNotes] = useState('');

  const openCreateModal = () => {
    setSelectedTeacherId(schoolTeachers[0]?.id || '');
    setSelectedSubjectId(subjects[0]?.id || '');
    setSelectedClassId(schoolClasses[0]?.id || '');
    setHoursCount(2);
    setReason('Salomatlik holatiga koʻra voz kechdi');
    setNotes('');
    setIsModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTeacherId || !selectedSubjectId || !selectedClassId) {
      alert('Iltimos, barcha zarur maydonlarni toʻldiring!');
      return;
    }

    const newLog: WaivedHoursLog = {
      id: `waived-${Date.now()}`,
      schoolId: school.id,
      teacherId: selectedTeacherId,
      subjectId: selectedSubjectId,
      classId: selectedClassId,
      hoursCount: Number(hoursCount) || 1,
      reason,
      date: new Date().toISOString().split('T')[0],
      status: 'kutilmoqda',
      notes,
    };

    onAddWaivedLog(newLog);
    setIsModalOpen(false);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white border border-slate-200 p-5 rounded-xl shadow-sm">
        <div>
          <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <History className="w-6 h-6 text-amber-600" />
            Voz Kechilgan Soatlar Logi
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            {school.name} boʻyicha oʻqituvchilar tomonidan voz kechilgan dars soatlari hisobi va tarixiy jurnali
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={() => exportWaivedHoursToExcel(school.name, schoolWaivedLogs, teachers, subjects)}
            className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-3.5 py-2.5 rounded-lg text-xs flex items-center space-x-1.5 transition shadow-xs cursor-pointer"
            title="Voz kechilgan soat jurnali excel shaklida yuklash"
          >
            <FileDown className="w-4 h-4" />
            <span>Excel Eksport</span>
          </button>

          <button
            onClick={openCreateModal}
            className="bg-amber-600 hover:bg-amber-700 text-white font-bold px-4 py-2.5 rounded-lg text-xs flex items-center space-x-2 transition shadow-xs cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Voz Kechilgan Soat Kirish</span>
          </button>
        </div>
      </div>

      {/* Waived Logs Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200 uppercase tracking-wider text-[10px]">
                <th className="py-3.5 px-4">Sana</th>
                <th className="py-3.5 px-4">Oʻqituvchi F.I.Sh.</th>
                <th className="py-3.5 px-4">Fan va Sinf</th>
                <th className="py-3.5 px-4 text-center">Soat soni</th>
                <th className="py-3.5 px-4">Voz Kechish Sababi</th>
                <th className="py-3.5 px-4">Holati</th>
                <th className="py-3.5 px-4 text-right">Amallar</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-800">
              {schoolWaivedLogs.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-400">
                    Hali voz kechilgan dars soatlari mavjud emas.
                  </td>
                </tr>
              ) : (
                schoolWaivedLogs.map((log) => {
                  const teacher = teachers.find((t) => t.id === log.teacherId);
                  const subject = subjects.find((s) => s.id === log.subjectId);
                  const cls = classes.find((c) => c.id === log.classId);

                  return (
                    <tr key={log.id} className="hover:bg-slate-50/80 transition">
                      <td className="py-3 px-4 font-mono text-slate-500">{log.date}</td>
                      <td className="py-3 px-4 font-bold text-slate-900">
                        {teacher
                          ? `${teacher.lastName} ${teacher.firstName}`
                          : 'Oʻqituvchi topilmadi'}
                      </td>
                      <td className="py-3 px-4">
                        <span className="text-slate-900 font-medium">
                          {subject?.name || 'Fan'}
                        </span>{' '}
                        <span className="text-blue-700 font-bold font-mono">
                          ({cls?.name || 'Sinf'})
                        </span>
                      </td>
                      <td className="py-3 px-4 text-center">
                        <span className="bg-amber-50 text-amber-700 font-mono font-bold px-2 py-0.5 rounded border border-amber-200">
                          {log.hoursCount} soat
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <div className="text-slate-800">{log.reason}</div>
                        {log.notes && (
                          <div className="text-[10px] text-slate-500 italic">{log.notes}</div>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        {log.status === 'tasdiqlangan' ? (
                          <span className="inline-flex items-center gap-1 bg-emerald-50 text-emerald-700 text-[10px] px-2 py-0.5 rounded border border-emerald-200 font-semibold">
                            <CheckCircle2 className="w-3 h-3" /> Qayta taqsimlangan
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 bg-amber-50 text-amber-700 text-[10px] px-2 py-0.5 rounded border border-amber-200 font-semibold">
                            <Clock className="w-3 h-3" /> Tasdiqlash kutilmoqda
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end space-x-2">
                          {log.status === 'kutilmoqda' && (
                            <button
                              onClick={() =>
                                onUpdateWaivedLog({
                                  ...log,
                                  status: 'tasdiqlangan',
                                  notes: "Soat 3271 tartibi bo'yicha qayta taqsimotga yuborildi",
                                })
                              }
                              className="text-[10px] bg-blue-600 hover:bg-blue-700 text-white px-2 py-1 rounded font-bold transition shadow-xs"
                            >
                              Tasdiqlash
                            </button>
                          )}
                          <button
                            onClick={() => onDeleteWaivedLog(log.id)}
                            className="p-1 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded transition"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-lg p-6 text-slate-900 space-y-5 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-amber-700 flex items-center gap-2">
                <History className="w-5 h-5 text-amber-600" />
                Voz Kechilgan Dars Soati Kiritish
              </h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Oʻqituvchini Tanlang *
                </label>
                <select
                  value={selectedTeacherId}
                  onChange={(e) => setSelectedTeacherId(e.target.value)}
                  className="w-full bg-slate-50 text-slate-900 text-xs px-3 py-2 rounded-lg border border-slate-200 focus:outline-none focus:border-blue-500 focus:bg-white"
                >
                  {schoolTeachers.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.lastName} {t.firstName} {t.middleName} ({t.totalScore} ball)
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Fanni Tanlang *
                  </label>
                  <select
                    value={selectedSubjectId}
                    onChange={(e) => setSelectedSubjectId(e.target.value)}
                    className="w-full bg-slate-50 text-slate-900 text-xs px-3 py-2 rounded-lg border border-slate-200 focus:outline-none focus:border-blue-500 focus:bg-white"
                  >
                    {subjects.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Sinfni Tanlang *
                  </label>
                  <select
                    value={selectedClassId}
                    onChange={(e) => setSelectedClassId(e.target.value)}
                    className="w-full bg-slate-50 text-slate-900 text-xs px-3 py-2 rounded-lg border border-slate-200 focus:outline-none focus:border-blue-500 focus:bg-white"
                  >
                    {schoolClasses.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} sinfi
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Voz kechilgan soat miqdori (haftalik)
                </label>
                <input
                  type="number"
                  min={1}
                  max={30}
                  value={hoursCount}
                  onChange={(e) => setHoursCount(Number(e.target.value))}
                  className="w-full bg-slate-50 text-amber-700 font-mono font-bold text-xs px-3 py-2 rounded-lg border border-slate-200 focus:outline-none focus:border-blue-500 focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Voz kechish sababi *
                </label>
                <input
                  type="text"
                  required
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Masalan: Salomatlik, o'quv mashg'uloti, shaxsiy ariza..."
                  className="w-full bg-slate-50 text-slate-900 text-xs px-3 py-2 rounded-lg border border-slate-200 focus:outline-none focus:border-blue-500 focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Qoʻshimcha izoh
                </label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full bg-slate-50 text-slate-900 text-xs p-3 rounded-lg border border-slate-200 focus:outline-none focus:border-blue-500 focus:bg-white"
                />
              </div>

              <div className="flex items-center justify-end space-x-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-lg text-xs font-semibold bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-200 transition"
                >
                  Bekor qilish
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-lg text-xs font-bold bg-amber-600 text-white hover:bg-amber-700 transition shadow-xs"
                >
                  Logga Kirish
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

import React, { useState } from 'react';
import { Requirement3271, Subject } from '../../types';
import {
  Award,
  Plus,
  Edit,
  Trash2,
  BookOpen,
  CheckCircle2,
  X,
  RotateCcw,
  AlertTriangle,
  Sparkles,
  Info,
} from 'lucide-react';

interface Requirements3271ModuleProps {
  requirements: Requirement3271[];
  subjects: Subject[];
  onSaveRequirement: (req: Requirement3271) => void;
  onDeleteRequirement: (id: string) => void;
  onResetRequirements?: () => void;
}

export const Requirements3271Module: React.FC<Requirements3271ModuleProps> = ({
  requirements,
  subjects,
  onSaveRequirement,
  onDeleteRequirement,
  onResetRequirements,
}) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingReq, setEditingReq] = useState<Requirement3271 | null>(null);
  const [deletingReqId, setDeletingReqId] = useState<string | null>(null);

  const [title, setTitle] = useState('');
  const [code, setCode] = useState('');
  const [description, setDescription] = useState('');
  const [maxPoints, setMaxPoints] = useState(20);
  const [category, setCategory] = useState<Requirement3271['category']>('Toifa va Sertifikat');
  const [applicableSubjectId, setApplicableSubjectId] = useState<string>('');
  const [formError, setFormError] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 4000);
  };

  const openCreateModal = () => {
    setEditingReq(null);
    setTitle('');
    setCode(`3271-T-0${requirements.length + 1}`);
    setDescription('');
    setMaxPoints(20);
    setCategory('Toifa va Sertifikat');
    setApplicableSubjectId('');
    setFormError(null);
    setIsModalOpen(true);
  };

  const openEditModal = (req: Requirement3271) => {
    setEditingReq(req);
    setTitle(req.title);
    setCode(req.code);
    setDescription(req.description || '');
    setMaxPoints(req.maxPoints);
    setCategory(req.category);
    setApplicableSubjectId(req.applicableSubjectId || '');
    setFormError(null);
    setIsModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !code.trim()) {
      setFormError('Iltimos, talab nomi va kodini toʻliq kiriting!');
      return;
    }

    if (maxPoints <= 0) {
      setFormError('Maksimal ball 0 dan katta boʻlishi lozim!');
      return;
    }

    const reqId = editingReq ? editingReq.id : `req-${Date.now()}`;

    const newReq: Requirement3271 = {
      id: reqId,
      code: code.trim(),
      title: title.trim(),
      description: description.trim(),
      maxPoints: Number(maxPoints) || 10,
      category,
      applicableSubjectId: applicableSubjectId || null,
    };

    onSaveRequirement(newReq);
    setIsModalOpen(false);
    showToast(
      editingReq
        ? `"${newReq.title}" talabi muvaffaqiyatli tahrirlandi!`
        : `Yangi 3271 talabi ("${newReq.title}") qoʻshildi!`
    );
  };

  const confirmDelete = () => {
    if (!deletingReqId) return;
    const req = requirements.find((r) => r.id === deletingReqId);
    onDeleteRequirement(deletingReqId);
    setDeletingReqId(null);
    showToast(req ? `"${req.title}" talabi tizimdan oʻchirildi.` : "3271 talabi oʻchirildi.");
  };

  return (
    <div className="space-y-6">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-5 right-5 z-50 bg-slate-900 text-white px-4 py-3 rounded-xl shadow-2xl border border-slate-700 flex items-center gap-3 animate-bounce">
          <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
          <span className="text-xs font-semibold">{toastMessage}</span>
          <button
            onClick={() => setToastMessage(null)}
            className="text-slate-400 hover:text-white ml-2 text-xs"
          >
            ✕
          </button>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white border border-slate-200 p-5 rounded-xl shadow-sm">
        <div>
          <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <Award className="w-6 h-6 text-amber-500" />
            PQ-3271 Qarori Talablari va Baholash Mezonlari
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Xodimlarni baholash va dars soatlarini taqsimlashda ustuvorlik beruvchi PQ-3271 talablari va fanga biriktirish mezonlari
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {onResetRequirements && (
            <button
              onClick={() => {
                onResetRequirements();
                showToast("Standart PQ-3271 talablari va mezonlari qayta tiklandi.");
              }}
              className="bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold px-3 py-2 rounded-lg text-xs flex items-center space-x-1.5 transition cursor-pointer border border-slate-200"
              title="Standart PQ-3271 mezonlarini qayta tiklash"
            >
              <RotateCcw className="w-3.5 h-3.5 text-slate-600" />
              <span>Standart Mezonlarni Tiklash</span>
            </button>
          )}

          <button
            onClick={openCreateModal}
            className="bg-blue-600 hover:bg-blue-700 text-white font-bold px-4 py-2 rounded-lg text-xs flex items-center space-x-1.5 transition shadow-xs shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Yangi 3271 Talabi Qoʻshish</span>
          </button>
        </div>
      </div>

      {/* Grid of Requirements */}
      {requirements.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center space-y-4 shadow-sm">
          <div className="w-12 h-12 bg-amber-50 rounded-full flex items-center justify-center mx-auto text-amber-600 border border-amber-200">
            <Award className="w-6 h-6" />
          </div>
          <h3 className="text-base font-bold text-slate-800">PQ-3271 talablari mavjud emas</h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Ayni vaqtda tizimda hech qanday 3271 talabi topilmadi. Yangi talab qo'shishingiz yoki standart mezonlarni qayta tiklashingiz mumkin.
          </p>
          <div className="flex items-center justify-center gap-3 pt-2">
            {onResetRequirements && (
              <button
                onClick={() => {
                  onResetRequirements();
                  showToast("Standart PQ-3271 talablari qayta tiklandi!");
                }}
                className="bg-slate-800 hover:bg-slate-900 text-white font-bold px-4 py-2 rounded-lg text-xs transition flex items-center gap-1.5"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Standart Mezonlarni Tiklash</span>
              </button>
            )}
            <button
              onClick={openCreateModal}
              className="bg-blue-600 hover:bg-blue-700 text-white font-bold px-4 py-2 rounded-lg text-xs transition flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              <span>Yangi Talab Qo'shish</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {requirements.map((req) => {
            const matchedSubject = subjects.find((s) => s.id === req.applicableSubjectId);

            return (
              <div
                key={req.id}
                className="bg-white border border-slate-200 hover:border-blue-300 rounded-xl p-5 transition space-y-4 flex flex-col justify-between shadow-sm group"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="bg-blue-50 text-blue-700 text-[11px] font-mono font-bold px-2.5 py-1 rounded-md border border-blue-200">
                      {req.code}
                    </span>
                    <span className="text-amber-800 font-mono font-black text-xs bg-amber-50 px-3 py-1 rounded-lg border border-amber-200">
                      Maksimum: {req.maxPoints} ball
                    </span>
                  </div>

                  <h3 className="text-sm font-bold text-slate-900 group-hover:text-blue-600 transition">
                    {req.title}
                  </h3>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {req.description || "Izoh kiritilmagan."}
                  </p>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                  <div className="flex items-center space-x-2 flex-wrap gap-y-1">
                    <span className="text-[10px] bg-slate-100 text-slate-700 px-2 py-0.5 rounded font-medium border border-slate-200">
                      {req.category}
                    </span>
                    {matchedSubject ? (
                      <span className="text-[10px] bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded border border-indigo-200 font-medium">
                        Fan: {matchedSubject.name}
                      </span>
                    ) : (
                      <span className="text-[10px] bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded border border-emerald-200 font-medium">
                        Barcha fanlar uchun
                      </span>
                    )}
                  </div>

                  <div className="flex items-center space-x-1 shrink-0">
                    <button
                      onClick={() => openEditModal(req)}
                      className="p-1.5 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition cursor-pointer"
                      title="Tahrirlash"
                    >
                      <Edit className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => setDeletingReqId(req.id)}
                      className="p-1.5 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition cursor-pointer"
                      title="O'chirish"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deletingReqId && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-md p-6 text-slate-900 space-y-4 shadow-2xl animate-in fade-in zoom-in duration-150">
            <div className="flex items-center gap-3 text-rose-600">
              <div className="p-2.5 bg-rose-100 rounded-xl">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">3271 Talabini Oʻchirish</h3>
                <p className="text-xs text-slate-500">Ushbu amalni ortga qaytarib boʻlmaydi</p>
              </div>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed bg-slate-50 p-3 rounded-lg border border-slate-200">
              Rostdan ham ushbu 3271 mezonini oʻchirishni xohlaysizmi? Oʻchirilgandan soʻng, barcha xodimlarning mos baholash ballari avtomatik ravishda qayta hisoblanadi.
            </p>

            <div className="flex items-center justify-end space-x-2 pt-2">
              <button
                onClick={() => setDeletingReqId(null)}
                className="px-4 py-2 rounded-lg text-xs font-semibold bg-slate-100 text-slate-700 hover:bg-slate-200 transition cursor-pointer"
              >
                Bekor qilish
              </button>
              <button
                onClick={confirmDelete}
                className="px-4 py-2 rounded-lg text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white transition shadow-xs cursor-pointer flex items-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Ha, Oʻchirish</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Create / Edit Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-lg p-6 text-slate-900 space-y-5 shadow-2xl animate-in fade-in zoom-in duration-150">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-amber-700 flex items-center gap-2">
                <Award className="w-5 h-5 text-amber-600" />
                {editingReq ? '3271 Talabini Tahrirlash' : 'Yangi 3271 Talabi Kiritish'}
              </h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {formError && (
              <div className="bg-rose-50 border border-rose-200 text-rose-700 text-xs p-3 rounded-xl flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Talab Kodi *
                  </label>
                  <input
                    type="text"
                    required
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    placeholder="Masalan: 3271-T-01"
                    className="w-full bg-slate-50 text-slate-900 text-xs px-3 py-2 rounded-lg border border-slate-200 focus:outline-none focus:border-blue-500 focus:bg-white font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Maksimal Ball *
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={100}
                    required
                    value={maxPoints}
                    onChange={(e) => setMaxPoints(Number(e.target.value))}
                    className="w-full bg-slate-50 text-blue-700 font-mono font-bold text-xs px-3 py-2 rounded-lg border border-slate-200 focus:outline-none focus:border-blue-500 focus:bg-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Talab / Mezon Nomi *
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Masalan: Oliy toifa va pedagogik unvonlar"
                  className="w-full bg-slate-50 text-slate-900 text-xs px-3 py-2 rounded-lg border border-slate-200 focus:outline-none focus:border-blue-500 focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Kategoriya
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as any)}
                  className="w-full bg-slate-50 text-slate-900 text-xs px-3 py-2 rounded-lg border border-slate-200 focus:outline-none focus:border-blue-500 focus:bg-white"
                >
                  <option value="Toifa va Sertifikat">Toifa va Sertifikat</option>
                  <option value="Olimpiada va Yutuqlar">Olimpiada va Yutuqlar</option>
                  <option value="OTJ va Natijalar">OTJ va Natijalar</option>
                  <option value="Kasbiy Mahorat">Kasbiy Mahorat</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Beriladigan Fani (Muayyan bir fanga tegishli boʻlsa)
                </label>
                <select
                  value={applicableSubjectId}
                  onChange={(e) => setApplicableSubjectId(e.target.value)}
                  className="w-full bg-slate-50 text-slate-900 text-xs px-3 py-2 rounded-lg border border-slate-200 focus:outline-none focus:border-blue-500 focus:bg-white"
                >
                  <option value="">Barcha fanlar uchun umumiy</option>
                  {subjects.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.code})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Tavsif va Izoh
                </label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Talab bo'yicha ball berish tartibi va shartlari..."
                  className="w-full bg-slate-50 text-slate-900 text-xs p-3 rounded-lg border border-slate-200 focus:outline-none focus:border-blue-500 focus:bg-white"
                />
              </div>

              <div className="flex items-center justify-end space-x-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-lg text-xs font-semibold bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-200 transition cursor-pointer"
                >
                  Bekor qilish
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-lg text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white transition shadow-xs cursor-pointer"
                >
                  {editingReq ? 'Oʻzgarishlarni Saqlash' : 'Yangi Talabni Saqlash'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

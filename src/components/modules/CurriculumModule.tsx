import React, { useState, useEffect } from 'react';
import { CurriculumPlanItem } from '../../types';
import { initialCurriculumPlan } from '../../data/initialData';
import { exportCurriculumToExcel } from '../../utils/excelExporter';
import { CalendarDays, Save, RotateCcw, CheckCircle2, FileDown } from 'lucide-react';

interface CurriculumModuleProps {
  curriculumPlan: CurriculumPlanItem[];
  onSaveCurriculumPlan: (plan: CurriculumPlanItem[]) => void;
  onNotify?: (msg: string, type?: 'success' | 'info' | 'warning') => void;
}

const CATEGORIES: Array<CurriculumPlanItem['category']> = [
  'Filologiya',
  'Ijtimoiy',
  'Aniq',
  'Tabiiy',
  'Sanat_Sport',
];

const CATEGORY_LABELS: Record<CurriculumPlanItem['category'], string> = {
  Filologiya: 'I. Filologiya fanlari',
  Ijtimoiy: 'II. Ijtimoiy fanlar',
  Aniq: 'III. Aniq fanlar',
  Tabiiy: 'IV. Tabiiy va iqtisodiy fanlar',
  Sanat_Sport: 'V. Sanʻat, Texnologiya va Sport fanlari',
};

export const CurriculumModule: React.FC<CurriculumModuleProps> = ({
  curriculumPlan,
  onSaveCurriculumPlan,
  onNotify,
}) => {
  const [planItems, setPlanItems] = useState<CurriculumPlanItem[]>(curriculumPlan);
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    setPlanItems(curriculumPlan);
  }, [curriculumPlan]);

  const handleCellChange = (itemId: string, grade: number, val: number) => {
    setPlanItems((prev) =>
      prev.map((item) => {
        if (item.id !== itemId) return item;
        const updatedHours = {
          ...item.weeklyHoursByGrade,
          [grade]: Math.max(0, val),
        };
        const totalWeeklyHours = Object.values(updatedHours).reduce(
          (a: number, b: number) => a + b,
          0
        );
        return {
          ...item,
          weeklyHoursByGrade: updatedHours,
          totalWeeklyHours,
        };
      })
    );
  };

  const handleSaveAll = () => {
    onSaveCurriculumPlan(planItems);
    onNotify?.('Tayanch oʻquv reja muvaffaqiyatli saqlandi! Taqsimot soatlari yangilandi.', 'success');
  };

  const handleResetToStandard = () => {
    setPlanItems(initialCurriculumPlan);
    onSaveCurriculumPlan(initialCurriculumPlan);
    setConfirmReset(false);
    onNotify?.('Oʻquv reja davlat standartiga qaytarildi.', 'info');
  };

  const getCategoryGradeTotal = (cat: CurriculumPlanItem['category'], grade: number) =>
    planItems
      .filter((i) => i.category === cat)
      .reduce((sum, item) => sum + (item.weeklyHoursByGrade[grade] || 0), 0);

  const getCategoryTotalHours = (cat: CurriculumPlanItem['category']) =>
    planItems
      .filter((i) => i.category === cat)
      .reduce((sum, item) => sum + item.totalWeeklyHours, 0);

  const getOverallGradeTotal = (grade: number) =>
    planItems.reduce((sum, item) => sum + (item.weeklyHoursByGrade[grade] || 0), 0);

  const getOverallPrimaryTotal = () =>
    [1, 2, 3, 4].reduce((s, g) => s + getOverallGradeTotal(g), 0);

  const getOverallUpperTotal = () =>
    [5, 6, 7, 8, 9, 10, 11].reduce((s, g) => s + getOverallGradeTotal(g), 0);

  const getOverallGrandTotal = () =>
    planItems.reduce((sum, item) => sum + item.totalWeeklyHours, 0);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-white border border-slate-200 p-5 rounded-2xl shadow-xs">
        <div>
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <CalendarDays className="w-5 h-5 text-blue-600" />
            <span>Tayanch Oʻquv Reja (1–4 Boshlangʻich va 5–11 Yuqori Sinflar)</span>
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            1-4 sinflar jami: <strong className="text-sky-700 font-mono">{getOverallPrimaryTotal()}h</strong> •
            5-11 sinflar jami: <strong className="text-indigo-700 font-mono">{getOverallUpperTotal()}h</strong> •
            Umumiy: <strong className="text-emerald-700 font-mono">{getOverallGrandTotal()}h</strong>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            onClick={() => exportCurriculumToExcel(planItems)}
            className="bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-200 font-bold px-3.5 py-2 rounded-xl text-xs flex items-center gap-1.5 transition cursor-pointer"
          >
            <FileDown className="w-4 h-4 text-emerald-600" />
            <span>Excel (.xlsx)</span>
          </button>

          <button
            onClick={() => setConfirmReset(true)}
            className="bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 font-semibold px-3.5 py-2 rounded-xl text-xs flex items-center gap-1.5 transition cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Standartga Qaytarish</span>
          </button>

          <button
            onClick={handleSaveAll}
            className="bg-blue-600 hover:bg-blue-700 text-white font-bold px-4 py-2 rounded-xl text-xs flex items-center gap-1.5 transition shadow-xs cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>Rejani Saqlash</span>
          </button>
        </div>
      </div>

      {confirmReset && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <span className="font-bold text-amber-900">
            Oʻquv rejasini rasmiy davlat standartiga qaytarishni tasdiqlaysizmi?
          </span>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setConfirmReset(false)}
              className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-700 font-semibold cursor-pointer"
            >
              Bekor qilish
            </button>
            <button
              onClick={handleResetToStandard}
              className="px-3 py-1.5 rounded-lg bg-amber-600 text-white font-bold cursor-pointer"
            >
              Ha, Qaytarish
            </button>
          </div>
        </div>
      )}

      {/* Main Table */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 text-slate-600 font-bold border-b border-slate-200 text-[10px] uppercase">
                <th className="py-3 px-2.5 w-10 text-center border-r border-slate-200">T/r</th>
                <th className="py-3 px-4 min-w-[210px] border-r border-slate-200">
                  Fan yoʻnalishlari va nomlari
                </th>
                <th colSpan={4} className="py-2 px-2 text-center bg-sky-50 text-sky-800 border-r border-slate-200">
                  1–4 Sinflar (Boshlangʻich)
                </th>
                <th colSpan={7} className="py-2 px-2 text-center bg-indigo-50 text-indigo-800 border-r border-slate-200">
                  5–11 Sinflar (Yuqori)
                </th>
                <th className="py-3 px-2.5 text-center min-w-[75px]">Jami</th>
              </tr>
              <tr className="bg-slate-50 text-slate-700 font-mono text-[11px] font-bold border-b border-slate-200">
                <th className="border-r border-slate-200"></th>
                <th className="border-r border-slate-200 text-slate-400 font-normal italic px-4">
                  Sinf:
                </th>
                {[1, 2, 3, 4].map((g) => (
                  <th key={g} className="py-2 px-1 text-center bg-sky-50/60 text-sky-700 border-r border-slate-200 w-12">
                    {g}
                  </th>
                ))}
                {[5, 6, 7, 8, 9, 10, 11].map((g) => (
                  <th key={g} className="py-2 px-1 text-center bg-indigo-50/60 text-indigo-700 border-r border-slate-200 w-12">
                    {g}
                  </th>
                ))}
                <th className="py-2 px-2 text-center text-emerald-700">∑</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100 text-slate-800">
              {CATEGORIES.map((cat) => {
                const catItems = planItems.filter((i) => i.category === cat);
                if (catItems.length === 0) return null;

                return (
                  <React.Fragment key={cat}>
                    <tr className="bg-slate-100/80 font-bold text-slate-900 text-xs border-y border-slate-200">
                      <td className="py-2 px-2 text-center border-r border-slate-200"></td>
                      <td className="py-2 px-4 border-r border-slate-200 uppercase tracking-wide text-[11px]">
                        {CATEGORY_LABELS[cat]}
                      </td>
                      {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((g) => (
                        <td
                          key={g}
                          className="py-2 px-1 text-center font-mono text-blue-700 border-r border-slate-200"
                        >
                          {getCategoryGradeTotal(cat, g) || '-'}
                        </td>
                      ))}
                      <td className="py-2 px-2 text-center font-mono text-emerald-700 font-black bg-emerald-50">
                        {getCategoryTotalHours(cat)}
                      </td>
                    </tr>

                    {catItems.map((item) => (
                      <tr key={item.id} className="hover:bg-slate-50 transition">
                        <td className="py-1.5 px-2 text-center font-mono text-slate-400 border-r border-slate-100">
                          {item.orderNumber}
                        </td>
                        <td className="py-1.5 px-4 font-semibold text-slate-800 border-r border-slate-100">
                          {item.subjectName}
                        </td>
                        {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((g) => {
                          const hours = item.weeklyHoursByGrade[g] || 0;
                          return (
                            <td key={g} className="py-1 px-1 text-center border-r border-slate-100">
                              <input
                                type="number"
                                step="0.5"
                                min={0}
                                max={20}
                                value={hours === 0 ? '' : hours}
                                onChange={(e) =>
                                  handleCellChange(item.id, g, parseFloat(e.target.value) || 0)
                                }
                                placeholder="0"
                                className="w-10 bg-slate-50 text-slate-900 text-center font-mono text-xs font-bold py-1 px-0.5 rounded border border-slate-200 focus:outline-none focus:border-blue-500 focus:bg-white [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                              />
                            </td>
                          );
                        })}
                        <td className="py-1.5 px-2 text-center font-mono font-bold text-slate-900 bg-slate-50">
                          {item.totalWeeklyHours}
                        </td>
                      </tr>
                    ))}
                  </React.Fragment>
                );
              })}

              <tr className="bg-blue-50 font-bold text-slate-900 text-xs border-t-2 border-blue-200">
                <td className="py-3 px-2 text-center border-r border-blue-200">∑</td>
                <td className="py-3 px-4 border-r border-blue-200 uppercase">
                  Umumiy Haftalik Oʻquv Yuklamasi
                </td>
                {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((g) => (
                  <td
                    key={g}
                    className="py-3 px-1 text-center font-mono text-blue-800 font-black border-r border-blue-200"
                  >
                    {getOverallGradeTotal(g)}
                  </td>
                ))}
                <td className="py-3 px-2 text-center font-mono text-emerald-700 font-black text-sm bg-emerald-100">
                  {getOverallGrandTotal()}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

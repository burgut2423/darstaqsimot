import React, { useState } from 'react';
import { CurriculumPlanItem } from '../../types';
import { initialCurriculumPlan } from '../../data/initialData';
import { CalendarDays, Save, RotateCcw, Edit2, CheckCircle2 } from 'lucide-react';

interface CurriculumModuleProps {
  curriculumPlan: CurriculumPlanItem[];
  onSaveCurriculumPlan: (plan: CurriculumPlanItem[]) => void;
}

const CATEGORIES: Array<CurriculumPlanItem['category']> = [
  'Filologiya',
  'Ijtimoiy',
  'Aniq',
  'Tabiiy',
];

const CATEGORY_LABELS: Record<CurriculumPlanItem['category'], string> = {
  Filologiya: 'I. Filologiya fanlari',
  Ijtimoiy: 'II. Ijtimoiy fanlar',
  Aniq: 'III. Aniq fanlar',
  Tabiiy: 'IV. Tabiiy va iqtisodiy fanlar',
  Sanat_Sport: 'V. Sanʻat va Sport fanlari',
};

export const CurriculumModule: React.FC<CurriculumModuleProps> = ({
  curriculumPlan,
  onSaveCurriculumPlan,
}) => {
  const [planItems, setPlanItems] = useState<CurriculumPlanItem[]>(curriculumPlan);
  const [isSavedAlert, setIsSavedAlert] = useState(false);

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
    setIsSavedAlert(true);
    setTimeout(() => setIsSavedAlert(false), 3000);
  };

  const handleResetToStandard = () => {
    if (confirm("O'quv rejasini rasmiy davlat standartiga qaytarishni tasdiqlaysizmi?")) {
      setPlanItems(initialCurriculumPlan);
      onSaveCurriculumPlan(initialCurriculumPlan);
    }
  };

  // Calculate category totals
  const getCategoryGradeTotal = (cat: CurriculumPlanItem['category'], grade: number) => {
    return planItems
      .filter((i) => i.category === cat)
      .reduce((sum, item) => sum + (item.weeklyHoursByGrade[grade] || 0), 0);
  };

  const getCategoryTotalHours = (cat: CurriculumPlanItem['category']) => {
    return planItems
      .filter((i) => i.category === cat)
      .reduce((sum, item) => sum + item.totalWeeklyHours, 0);
  };

  // Calculate overall grand total
  const getOverallGradeTotal = (grade: number) => {
    return planItems.reduce((sum, item) => sum + (item.weeklyHoursByGrade[grade] || 0), 0);
  };

  const getOverallGrandTotal = () => {
    return planItems.reduce((sum, item) => sum + item.totalWeeklyHours, 0);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-900 border border-slate-800 p-5 rounded-2xl">
        <div>
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <CalendarDays className="w-6 h-6 text-emerald-400" />
            Rasmiy Oʻquv Reja va Dars Soatlari Maktrixi
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Sinflar (1-11) kesimida haftalik oʻquv soatlarini belgilash hamda saqlash
          </p>
        </div>

        <div className="flex items-center space-x-3 shrink-0">
          <button
            onClick={handleResetToStandard}
            className="bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold px-3.5 py-2 rounded-xl text-xs flex items-center space-x-2 transition border border-slate-700"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Standart Rejaga Qaytarish</span>
          </button>

          <button
            onClick={handleSaveAll}
            className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold px-4 py-2 rounded-xl text-xs flex items-center space-x-2 transition shadow-md shadow-emerald-900/40"
          >
            <Save className="w-4 h-4" />
            <span>Oʻquv Rejani Saqlash</span>
          </button>
        </div>
      </div>

      {isSavedAlert && (
        <div className="bg-emerald-950 border border-emerald-500/40 text-emerald-300 px-4 py-3 rounded-xl text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>Oʻquv reja muvaffaqiyatli saqlandi! Dars taqsimotida ushbu soatlar qoʻllaniladi.</span>
        </div>
      )}

      {/* Main Table */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-950 text-slate-300 font-semibold border-b border-slate-800 text-[10px]">
                <th className="py-3 px-3 w-10 text-center border-r border-slate-800">T/r</th>
                <th className="py-3 px-4 min-w-[220px] border-r border-slate-800">
                  Fan yoʻnalishlari va nomlari
                </th>
                <th colSpan={11} className="py-2 px-2 text-center border-r border-slate-800">
                  Haftalik oʻquv soatlari (sinflar kesimida)
                </th>
                <th className="py-3 px-3 text-center min-w-[90px]">Haftalik umumiy soat</th>
              </tr>
              <tr className="bg-slate-950/80 text-emerald-400 font-mono text-[11px] font-bold border-b border-slate-800">
                <th className="border-r border-slate-800"></th>
                <th className="border-r border-slate-800 text-slate-400 font-normal italic px-4">
                  Sinflar:
                </th>
                {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((g) => (
                  <th key={g} className="py-2 px-2 text-center border-r border-slate-800/60 w-12">
                    {g}
                  </th>
                ))}
                <th className="py-2 px-2 text-center text-emerald-400">Jami</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-800/60 text-slate-200">
              {CATEGORIES.map((cat) => {
                const catItems = planItems.filter((i) => i.category === cat);

                return (
                  <React.Fragment key={cat}>
                    {/* Category Header Row */}
                    <tr className="bg-slate-950/90 font-bold text-emerald-300 text-xs border-y border-slate-800">
                      <td className="py-2.5 px-3 text-center border-r border-slate-800"></td>
                      <td className="py-2.5 px-4 border-r border-slate-800 uppercase tracking-wide">
                        {CATEGORY_LABELS[cat]}
                      </td>
                      {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((g) => (
                        <td
                          key={g}
                          className="py-2.5 px-1 text-center font-mono text-emerald-400 border-r border-slate-800/60"
                        >
                          {getCategoryGradeTotal(cat, g) || '-'}
                        </td>
                      ))}
                      <td className="py-2.5 px-2 text-center font-mono text-emerald-400 font-extrabold bg-emerald-950/40">
                        {getCategoryTotalHours(cat)}
                      </td>
                    </tr>

                    {/* Subject Items under Category */}
                    {catItems.map((item) => (
                      <tr key={item.id} className="hover:bg-slate-800/40 transition text-xs">
                        <td className="py-2 px-3 text-center font-mono text-slate-500 border-r border-slate-800">
                          {item.orderNumber}
                        </td>
                        <td className="py-2 px-4 font-medium text-slate-200 border-r border-slate-800">
                          {item.subjectName}
                        </td>

                        {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((g) => {
                          const hours = item.weeklyHoursByGrade[g] || 0;

                          return (
                            <td
                              key={g}
                              className="py-1 px-1 text-center border-r border-slate-800/60"
                            >
                              <input
                                type="number"
                                step="0.5"
                                min={0}
                                max={20}
                                value={hours === 0 ? '' : hours}
                                onChange={(e) =>
                                  handleCellChange(
                                    item.id,
                                    g,
                                    parseFloat(e.target.value) || 0
                                  )
                                }
                                placeholder="0"
                                className="w-10 sm:w-11 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 text-center font-mono text-xs font-bold py-1 px-0.5 rounded border border-slate-300 dark:border-slate-800/80 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                              />
                            </td>
                          );
                        })}

                        <td className="py-2 px-2 text-center font-mono font-bold text-slate-100 bg-slate-950/40">
                          {item.totalWeeklyHours}
                        </td>
                      </tr>
                    ))}
                  </React.Fragment>
                );
              })}

              {/* Overall Grand Total Row */}
              <tr className="bg-emerald-950/80 font-bold text-white text-xs border-t-2 border-emerald-500">
                <td className="py-3 px-3 text-center border-r border-slate-800">∑</td>
                <td className="py-3 px-4 border-r border-slate-800 uppercase tracking-wider">
                  Umumiy Haftalik Oʻquv Yuklamasi
                </td>
                {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((g) => (
                  <td
                    key={g}
                    className="py-3 px-1 text-center font-mono text-emerald-300 font-extrabold border-r border-slate-800"
                  >
                    {getOverallGradeTotal(g)}
                  </td>
                ))}
                <td className="py-3 px-2 text-center font-mono text-emerald-300 font-black text-sm bg-emerald-900/60">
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

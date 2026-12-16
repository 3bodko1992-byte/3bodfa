import React, { useState } from 'react';
import { ArrowUpDown, Check, Pencil, Trash2 } from 'lucide-react';
import type { SortDirection, SortField, TouristPlace } from '../types';

interface PlacesTableProps {
  places: TouristPlace[];
  allPlacesCount: number;
  visitedAllCount: number;
  isLoading: boolean;
  sortField: SortField;
  sortDirection: SortDirection;
  onToggleSort: (field: SortField) => void;
  onToggleVisited: (place: TouristPlace) => void;
  onEdit: (place: TouristPlace) => void;
  onDelete: (placeId: string) => void;
  onResetFilters: () => void;
  onFocusAddForm: () => void;
}

export function PlacesTable({
  places,
  allPlacesCount,
  visitedAllCount,
  isLoading,
  sortField,
  sortDirection,
  onToggleSort,
  onToggleVisited,
  onEdit,
  onDelete,
  onResetFilters,
  onFocusAddForm,
}: PlacesTableProps) {
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const remainingCount = Math.max(0, allPlacesCount - visitedAllCount);

  if (isLoading) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="divide-y divide-slate-200">
          <div className="h-12 bg-slate-50 px-4 sm:px-6 flex items-center justify-between">
            <div className="h-3.5 w-32 bg-slate-200 rounded animate-pulse" />
            <div className="h-3.5 w-20 bg-slate-200 rounded animate-pulse" />
          </div>
          {[1, 2, 3, 4].map((row) => (
            <div key={row} className="h-16 px-4 sm:px-6 flex items-center justify-between gap-4">
              <div className="h-6 w-6 bg-slate-200 rounded animate-pulse shrink-0" />
              <div className="space-y-2 flex-1">
                <div className="h-4 w-44 bg-slate-200 rounded animate-pulse" />
                <div className="h-3 w-28 bg-slate-100 rounded animate-pulse" />
              </div>
              <div className="hidden sm:block h-4 w-24 bg-slate-100 rounded animate-pulse" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <section
      id="places-table"
      aria-labelledby="places-table-heading"
      className="bg-white border border-slate-200 rounded-xl overflow-hidden"
    >
      <div className="px-4 sm:px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
        <h2 id="places-table-heading" className="text-base font-semibold text-slate-900">
          جدول أماكن رحلة آسيا
        </h2>
        <span className="text-xs text-slate-500 font-mono-nums">
          {places.length} {places.length === 1 ? 'وجهة' : 'وجهات'}
        </span>
      </div>

      {places.length === 0 ? (
        <div className="px-4 sm:px-6 py-12 sm:py-14 text-center space-y-3">
          <p className="text-base font-semibold text-slate-900">
            {allPlacesCount === 0
              ? 'لا توجد أماكن مضافة بعد'
              : 'لا توجد نتائج تطابق خيارات التبويب أو البحث'}
          </p>
          <p className="text-sm text-slate-500 max-w-md mx-auto">
            {allPlacesCount === 0
              ? 'ابدأ بإضافة أول وجهة لرحلتك في تايلند أو الصين من النموذج أعلاه.'
              : 'جرّب التبديل بين تبويب تايلند والصين أو مسح الفلاتر لعرض جميع الوجهات.'}
          </p>
          <div className="pt-2">
            {allPlacesCount === 0 ? (
              <button
                type="button"
                onClick={onFocusAddForm}
                className="min-h-[44px] px-5 py-2.5 text-sm font-medium text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
              >
                إضافة أول مكان
              </button>
            ) : (
              <button
                type="button"
                onClick={onResetFilters}
                className="min-h-[44px] px-5 py-2.5 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
              >
                عرض جميع الأماكن
              </button>
            )}
          </div>
        </div>
      ) : (
        <>
          {/* Mobile Touch-First Card List (< 768px) */}
          <div className="md:hidden divide-y divide-slate-200">
            {places.map((place) => {
              const isConfirmingDelete = confirmDeleteId === place.id;

              return (
                <article
                  key={place.id}
                  className={`p-4 transition-colors ${
                    place.visited ? 'bg-emerald-50' : 'bg-white'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <button
                      type="button"
                      role="checkbox"
                      aria-checked={place.visited}
                      onClick={() => onToggleVisited(place)}
                      aria-label={
                        place.visited
                          ? `إلغاء تحديد ${place.placeName} كتمت زيارته`
                          : `تحديد ${place.placeName} كتمت زيارته`
                      }
                      className="min-h-[44px] min-w-[44px] -mt-1 -mr-1.5 flex items-center justify-center rounded-lg cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 shrink-0"
                    >
                      <span
                        className={`w-6 h-6 rounded-md flex items-center justify-center border transition-colors ${
                          place.visited
                            ? 'bg-emerald-600 border-emerald-600 text-white'
                            : 'border-slate-300 bg-white text-transparent'
                        }`}
                      >
                        <Check className="w-4 h-4 stroke-[2.75]" />
                      </span>
                    </button>

                    <div className="flex-1 min-w-0 space-y-1.5">
                      <div className="flex items-start justify-between gap-2">
                        <h3
                          className={`text-base font-semibold leading-snug ${
                            place.visited ? 'text-emerald-950' : 'text-slate-900'
                          }`}
                        >
                          {place.placeName}
                        </h3>
                      </div>

                      <p
                        className={`text-xs ${
                          place.visited ? 'text-emerald-800' : 'text-slate-500'
                        }`}
                      >
                        {place.location}
                      </p>

                      <div
                        className={`flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-medium pt-0.5 ${
                          place.visited ? 'text-emerald-900' : 'text-slate-700'
                        }`}
                      >
                        <span>{place.country}</span>
                        <span aria-hidden="true" className="text-slate-300">
                          ·
                        </span>
                        <span>{place.placeType}</span>
                        <span aria-hidden="true" className="text-slate-300">
                          ·
                        </span>
                        <span>{place.bestTime}</span>
                      </div>

                      {place.notes && (
                        <p
                          className={`text-xs leading-relaxed pt-1 ${
                            place.visited ? 'text-emerald-800/85' : 'text-slate-600'
                          }`}
                        >
                          {place.notes}
                        </p>
                      )}

                      <div className="flex items-center justify-between pt-2">
                        <button
                          type="button"
                          onClick={() => onToggleVisited(place)}
                          className={`min-h-[40px] px-2 -mr-2 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                            place.visited
                              ? 'text-emerald-800 font-semibold'
                              : 'text-slate-600'
                          }`}
                        >
                          {place.visited ? 'تمت الزيارة ✓' : 'تحديد كتمت الزيارة'}
                        </button>

                        {isConfirmingDelete ? (
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                onDelete(place.id);
                                setConfirmDeleteId(null);
                              }}
                              className="min-h-[40px] px-3.5 text-xs font-medium text-white bg-red-600 hover:bg-red-700 rounded-lg transition-colors cursor-pointer"
                            >
                              تأكيد الحذف
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="min-h-[40px] px-3.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
                            >
                              إلغاء
                            </button>
                          </div>
                        ) : (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => onEdit(place)}
                              aria-label={`تعديل ${place.placeName}`}
                              className={`min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg transition-colors cursor-pointer ${
                                place.visited
                                  ? 'text-emerald-800 hover:bg-emerald-200/60'
                                  : 'text-slate-500 hover:text-teal-700 hover:bg-slate-100'
                              }`}
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(place.id)}
                              aria-label={`حذف ${place.placeName}`}
                              className={`min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg transition-colors cursor-pointer ${
                                place.visited
                                  ? 'text-emerald-800 hover:text-red-700 hover:bg-red-100/70'
                                  : 'text-slate-500 hover:text-red-600 hover:bg-red-50'
                              }`}
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}

            <div className="bg-slate-50 px-4 py-3.5 text-xs text-slate-600 flex flex-wrap items-center justify-between gap-2">
              <span className="font-medium text-slate-700">ملخص التقدم في رحلة آسيا</span>
              <span className="font-mono-nums">
                تمت زيارة <strong className="text-emerald-700">{visitedAllCount}</strong> من{' '}
                <strong className="text-slate-900">{allPlacesCount}</strong> · متبقي:{' '}
                <strong className="text-slate-900">{remainingCount}</strong>
              </span>
            </div>
          </div>

          {/* Desktop Table (>= 768px) */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-right border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                  <th scope="col" className="py-3.5 pr-6 pl-4 w-36">
                    <button
                      type="button"
                      onClick={() => onToggleSort('visited')}
                      className="inline-flex items-center gap-1.5 hover:text-slate-900 transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <span>
                        تمت الزيارة
                        {sortField === 'visited'
                          ? sortDirection === 'desc'
                            ? ' ↓'
                            : ' ↑'
                          : ''}
                      </span>
                      <ArrowUpDown className="w-3.5 h-3.5 text-slate-400" />
                    </button>
                  </th>
                  <th scope="col" className="py-3.5 px-4 whitespace-nowrap">
                    الدولة
                  </th>
                  <th scope="col" className="py-3.5 px-4 min-w-[230px]">
                    <button
                      type="button"
                      onClick={() => onToggleSort('placeName')}
                      className="inline-flex items-center gap-1.5 hover:text-slate-900 transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <span>المكان والموقع</span>
                      <ArrowUpDown className="w-3.5 h-3.5 text-slate-400" />
                    </button>
                  </th>
                  <th scope="col" className="py-3.5 px-4 whitespace-nowrap">
                    نوع المكان
                  </th>
                  <th scope="col" className="py-3.5 px-4 whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => onToggleSort('bestTime')}
                      className="inline-flex items-center gap-1.5 hover:text-slate-900 transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <span>الوقت المناسب للزيارة</span>
                      <ArrowUpDown className="w-3.5 h-3.5 text-slate-400" />
                    </button>
                  </th>
                  <th scope="col" className="py-3.5 pl-6 pr-3 text-left w-36 whitespace-nowrap">
                    الإجراءات
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-200 text-sm">
                {places.map((place) => {
                  const isConfirmingDelete = confirmDeleteId === place.id;

                  return (
                    <tr
                      key={place.id}
                      className={`transition-colors align-middle ${
                        place.visited
                          ? 'bg-emerald-50 hover:bg-emerald-100/80'
                          : 'bg-white hover:bg-slate-50/80'
                      }`}
                    >
                      <td className="py-4 pr-6 pl-4 whitespace-nowrap">
                        <button
                          type="button"
                          role="checkbox"
                          aria-checked={place.visited}
                          onClick={() => onToggleVisited(place)}
                          className="inline-flex items-center gap-2.5 text-xs font-medium py-1.5 px-2 rounded-md transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
                          aria-label={
                            place.visited
                              ? `إلغاء تحديد ${place.placeName} كتمت زيارته`
                              : `تحديد ${place.placeName} كتمت زيارته`
                          }
                        >
                          <span
                            className={`w-5 h-5 rounded flex items-center justify-center border transition-colors ${
                              place.visited
                                ? 'bg-emerald-600 border-emerald-600 text-white'
                                : 'border-slate-300 bg-white text-transparent hover:border-emerald-500'
                            }`}
                          >
                            <Check className="w-3.5 h-3.5 stroke-[2.75]" />
                          </span>
                          <span className={place.visited ? 'text-emerald-900 font-semibold' : 'text-slate-600'}>
                            {place.visited ? 'تمت الزيارة' : 'مخطط لها'}
                          </span>
                        </button>
                      </td>

                      <td
                        className={`py-4 px-4 font-medium whitespace-nowrap ${
                          place.visited ? 'text-emerald-900' : 'text-slate-800'
                        }`}
                      >
                        {place.country}
                      </td>

                      <td className="py-4 px-4">
                        <div
                          className={`font-semibold ${
                            place.visited ? 'text-emerald-950' : 'text-slate-900'
                          }`}
                        >
                          {place.placeName}
                        </div>
                        <div
                          className={`text-xs mt-0.5 ${
                            place.visited ? 'text-emerald-800/80' : 'text-slate-500'
                          }`}
                        >
                          {place.location}
                        </div>
                        {place.notes && (
                          <div
                            className={`text-xs mt-1 leading-relaxed ${
                              place.visited ? 'text-emerald-800/80' : 'text-slate-500'
                            }`}
                          >
                            {place.notes}
                          </div>
                        )}
                      </td>

                      <td
                        className={`py-4 px-4 whitespace-nowrap ${
                          place.visited ? 'text-emerald-900' : 'text-slate-700'
                        }`}
                      >
                        {place.placeType}
                      </td>

                      <td
                        className={`py-4 px-4 whitespace-nowrap ${
                          place.visited ? 'text-emerald-900' : 'text-slate-700'
                        }`}
                      >
                        {place.bestTime}
                      </td>

                      <td className="py-4 pl-6 pr-3 text-left whitespace-nowrap">
                        {isConfirmingDelete ? (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                onDelete(place.id);
                                setConfirmDeleteId(null);
                              }}
                              className="px-2.5 py-1.5 text-xs font-medium text-white bg-red-600 hover:bg-red-700 rounded-md transition-colors cursor-pointer"
                            >
                              تأكيد
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors cursor-pointer"
                            >
                              إلغاء
                            </button>
                          </div>
                        ) : (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => onEdit(place)}
                              aria-label={`تعديل ${place.placeName}`}
                              className={`p-2 rounded-lg transition-colors cursor-pointer ${
                                place.visited
                                  ? 'text-emerald-800 hover:bg-emerald-200/60'
                                  : 'text-slate-500 hover:text-teal-700 hover:bg-slate-100'
                              }`}
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(place.id)}
                              aria-label={`حذف ${place.placeName}`}
                              className={`p-2 rounded-lg transition-colors cursor-pointer ${
                                place.visited
                                  ? 'text-emerald-800 hover:text-red-700 hover:bg-red-100/70'
                                  : 'text-slate-500 hover:text-red-600 hover:bg-red-50'
                              }`}
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>

              <tfoot className="border-t border-slate-200 bg-slate-50 text-xs text-slate-600">
                <tr>
                  <td colSpan={6} className="py-3.5 px-6">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-medium text-slate-700">
                        ملخص التقدم في رحلة آسيا
                      </span>
                      <span className="font-mono-nums">
                        تمت زيارة <strong className="text-emerald-700">{visitedAllCount}</strong> من أصل{' '}
                        <strong className="text-slate-900">{allPlacesCount}</strong> · متبقي للزيارة:{' '}
                        <strong className="text-slate-900">{remainingCount}</strong>
                      </span>
                    </div>
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </>
      )}
    </section>
  );
}

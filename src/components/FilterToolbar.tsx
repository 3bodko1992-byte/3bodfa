import React from 'react';
import { Download, RotateCcw, Search, X } from 'lucide-react';
import {
  BEST_TIMES,
  PLACE_TYPES,
  type BestTime,
  type PlaceType,
  type SortDirection,
  type SortField,
} from '../types';

interface FilterToolbarProps {
  searchQuery: string;
  onSearchChange: (val: string) => void;
  selectedType: PlaceType | 'all';
  onSelectType: (val: PlaceType | 'all') => void;
  selectedTime: BestTime | 'all';
  onSelectTime: (val: BestTime | 'all') => void;
  selectedStatus: 'all' | 'visited' | 'planned';
  onSelectStatus: (val: 'all' | 'visited' | 'planned') => void;
  sortField: SortField;
  sortDirection: SortDirection;
  onSortChange: (field: SortField, direction: SortDirection) => void;
  hasActiveFilters: boolean;
  onResetFilters: () => void;
  onExportCsv: () => void;
  totalCount: number;
  filteredCount: number;
}

export function FilterToolbar({
  searchQuery,
  onSearchChange,
  selectedType,
  onSelectType,
  selectedTime,
  onSelectTime,
  selectedStatus,
  onSelectStatus,
  sortField,
  sortDirection,
  onSortChange,
  hasActiveFilters,
  onResetFilters,
  onExportCsv,
  totalCount,
  filteredCount,
}: FilterToolbarProps) {
  const sortValue = `${sortField}:${sortDirection}`;

  const handleSortSelect = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const [field, direction] = e.target.value.split(':') as [SortField, SortDirection];
    onSortChange(field, direction);
  };

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 space-y-4 sm:space-y-5">
      {/* Top Row: Search, Sort, Export */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 sm:gap-4">
        <div className="relative flex-1 max-w-xl">
          <Search
            className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="ابحث باسم المكان أو الموقع أو الملاحظات..."
            aria-label="بحث في الأماكن السياحية"
            className="w-full h-11 pr-10 pl-10 text-sm text-slate-900 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:bg-white focus:ring-2 focus:ring-teal-700/20 focus:border-teal-700 transition-colors"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label="مسح البحث"
              className="absolute left-1.5 top-1/2 -translate-y-1/2 min-h-[36px] min-w-[36px] flex items-center justify-center text-slate-400 hover:text-slate-700 rounded-md transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
          <select
            value={sortValue}
            onChange={handleSortSelect}
            aria-label="ترتيب الأماكن"
            className="flex-1 sm:flex-none min-h-[44px] sm:min-h-[40px] px-3 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-700/20 focus:border-teal-700"
          >
            <option value="createdAt:desc">الترتيب: الأحدث إضافة</option>
            <option value="bestTime:asc">الوقت المناسب للزيارة</option>
            <option value="placeName:asc">اسم المكان (أ - ي)</option>
            <option value="visited:asc">المخطط لها أولاً</option>
            <option value="visited:desc">تمت زيارتها أولاً</option>
          </select>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={onResetFilters}
              className="inline-flex items-center justify-center gap-1.5 min-h-[44px] sm:min-h-[40px] px-3.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>إعادة تعيين</span>
            </button>
          )}

          <button
            type="button"
            onClick={onExportCsv}
            disabled={totalCount === 0}
            className="inline-flex items-center justify-center gap-1.5 min-h-[44px] sm:min-h-[40px] px-3.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>تصدير CSV</span>
          </button>
        </div>
      </div>

      {/* Filter Rows - Horizontal scrollable strips on mobile, wrapping cleanly on desktop */}
      <div className="pt-4 border-t border-slate-100 space-y-3.5">
        {/* Filter by Place Type */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-2">
          <span className="text-xs font-semibold text-slate-500 sm:w-32 shrink-0">
            تصفية حسب النوع
          </span>
          <div
            className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 sm:flex-wrap sm:overflow-visible -mx-1 px-1 sm:mx-0 sm:px-0"
            role="group"
            aria-label="تصفية حسب نوع المكان"
          >
            <button
              type="button"
              onClick={() => onSelectType('all')}
              className={`min-h-[44px] sm:min-h-[36px] px-3.5 sm:px-3 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                selectedType === 'all'
                  ? 'bg-teal-700 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              الكل
            </button>
            {PLACE_TYPES.map((type) => (
              <button
                key={type}
                type="button"
                onClick={() => onSelectType(selectedType === type ? 'all' : type)}
                className={`min-h-[44px] sm:min-h-[36px] px-3.5 sm:px-3 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  selectedType === type
                    ? 'bg-teal-700 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {type}
              </button>
            ))}
          </div>
        </div>

        {/* Filter by Best Time */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-2">
          <span className="text-xs font-semibold text-slate-500 sm:w-32 shrink-0">
            الوقت المناسب للزيارة
          </span>
          <div
            className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 sm:flex-wrap sm:overflow-visible -mx-1 px-1 sm:mx-0 sm:px-0"
            role="group"
            aria-label="تصفية حسب الوقت المناسب للزيارة"
          >
            <button
              type="button"
              onClick={() => onSelectTime('all')}
              className={`min-h-[44px] sm:min-h-[36px] px-3.5 sm:px-3 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                selectedTime === 'all'
                  ? 'bg-teal-700 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              جميع الأوقات
            </button>
            {BEST_TIMES.map((time) => (
              <button
                key={time}
                type="button"
                onClick={() => onSelectTime(selectedTime === time ? 'all' : time)}
                className={`min-h-[44px] sm:min-h-[36px] px-3.5 sm:px-3 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  selectedTime === time
                    ? 'bg-teal-700 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {time}
              </button>
            ))}
          </div>
        </div>

        {/* Filter by Visit Status + Active Count */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-1">
          <div className="flex flex-col sm:flex-row sm:items-center gap-2">
            <span className="text-xs font-semibold text-slate-500 sm:w-32 shrink-0">
              حالة الزيارة
            </span>
            <div
              className="grid grid-cols-3 sm:inline-flex items-center p-1 bg-slate-100 rounded-lg w-full sm:w-fit"
              role="group"
              aria-label="تصفية حسب حالة الزيارة"
            >
              <button
                type="button"
                onClick={() => onSelectStatus('all')}
                className={`min-h-[40px] sm:min-h-[32px] px-3 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  selectedStatus === 'all'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                الجميع
              </button>
              <button
                type="button"
                onClick={() => onSelectStatus('planned')}
                className={`min-h-[40px] sm:min-h-[32px] px-3 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  selectedStatus === 'planned'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                مخطط لها
              </button>
              <button
                type="button"
                onClick={() => onSelectStatus('visited')}
                className={`min-h-[40px] sm:min-h-[32px] px-3 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  selectedStatus === 'visited'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                تمت زيارتها
              </button>
            </div>
          </div>

          <p className="text-xs text-slate-500 font-mono-nums">
            عرض {filteredCount} من أصل {totalCount} مكان
          </p>
        </div>
      </div>
    </div>
  );
}

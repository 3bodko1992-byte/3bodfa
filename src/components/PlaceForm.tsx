import React, { useEffect, useState } from 'react';
import { Plus, Save, X } from 'lucide-react';
import {
  BEST_TIMES,
  COUNTRIES,
  FIELD_LIMITS,
  PLACE_TYPES,
  type BestTime,
  type Country,
  type PlaceType,
  type TouristPlace,
  type TouristPlaceInput,
} from '../types';

interface PlaceFormProps {
  defaultCountry: Country;
  editingPlace: TouristPlace | null;
  onCancelEdit: () => void;
  onSubmit: (input: TouristPlaceInput) => Promise<void> | void;
  isSubmitting: boolean;
}

export function PlaceForm({
  defaultCountry,
  editingPlace,
  onCancelEdit,
  onSubmit,
  isSubmitting,
}: PlaceFormProps) {
  const [country, setCountry] = useState<Country>(defaultCountry);
  const [placeName, setPlaceName] = useState('');
  const [location, setLocation] = useState('');
  const [placeType, setPlaceType] = useState<PlaceType>(PLACE_TYPES[0]);
  const [bestTime, setBestTime] = useState<BestTime>(BEST_TIMES[0]);
  const [notes, setNotes] = useState('');
  const [visited, setVisited] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);

  useEffect(() => {
    if (editingPlace) {
      setCountry(editingPlace.country);
      setPlaceName(editingPlace.placeName);
      setLocation(editingPlace.location);
      setPlaceType(editingPlace.placeType);
      setBestTime(editingPlace.bestTime);
      setNotes(editingPlace.notes);
      setVisited(editingPlace.visited);
      setValidationError(null);
    } else {
      setCountry(defaultCountry);
      setPlaceName('');
      setLocation('');
      setPlaceType(PLACE_TYPES[0]);
      setBestTime(BEST_TIMES[0]);
      setNotes('');
      setVisited(false);
      setValidationError(null);
    }
  }, [editingPlace, defaultCountry]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError(null);

    const trimmedName = placeName.trim();
    const trimmedLocation = location.trim();
    const trimmedNotes = notes.trim();

    if (!trimmedName) {
      setValidationError('يرجى إدخال اسم المكان.');
      return;
    }
    if (trimmedName.length > FIELD_LIMITS.placeNameMax) {
      setValidationError(`اسم المكان يجب ألا يتجاوز ${FIELD_LIMITS.placeNameMax} حرفاً.`);
      return;
    }
    if (!trimmedLocation) {
      setValidationError('يرجى إدخال الموقع أو المدينة.');
      return;
    }
    if (trimmedLocation.length > FIELD_LIMITS.locationMax) {
      setValidationError(`الموقع يجب ألا يتجاوز ${FIELD_LIMITS.locationMax} حرفاً.`);
      return;
    }

    await onSubmit({
      country,
      placeName: trimmedName,
      location: trimmedLocation,
      placeType,
      bestTime,
      visited,
      notes: trimmedNotes.slice(0, FIELD_LIMITS.notesMax),
    });

    if (!editingPlace) {
      setPlaceName('');
      setLocation('');
      setNotes('');
      setVisited(false);
    }
  };

  return (
    <section
      id="add-place"
      aria-labelledby="place-form-heading"
      className="bg-white border border-slate-200 rounded-xl p-4 sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 sm:gap-4 pb-4 sm:pb-5 border-b border-slate-200">
        <h2 id="place-form-heading" className="text-lg font-semibold text-slate-900">
          {editingPlace ? 'تعديل وجهة في رحلة آسيا' : 'رحلة آسيا'}
        </h2>

        <div className="flex items-center gap-2 sm:gap-3">
          <div
            className="inline-flex items-center p-1 bg-slate-100 rounded-lg"
            role="group"
            aria-label="اختيار الدولة"
          >
            {COUNTRIES.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setCountry(c)}
                className={`min-h-[40px] sm:min-h-[36px] px-4 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  country === c
                    ? 'bg-teal-700 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {c}
              </button>
            ))}
          </div>

          {editingPlace && (
            <button
              type="button"
              onClick={onCancelEdit}
              className="inline-flex items-center gap-1.5 min-h-[44px] sm:min-h-[36px] px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <X className="w-4 h-4" />
              <span>إلغاء التعديل</span>
            </button>
          )}
        </div>
      </div>

      <form onSubmit={handleSubmit} className="pt-4 sm:pt-5 space-y-4 sm:space-y-5" noValidate>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-3">
            <label htmlFor="placeName" className="block text-xs font-medium text-slate-700 mb-1.5">
              اسم المكان
            </label>
            <input
              id="placeName"
              type="text"
              value={placeName}
              onChange={(e) => setPlaceName(e.target.value)}
              maxLength={FIELD_LIMITS.placeNameMax}
              placeholder={country === 'تايلند' ? 'مثال: القصر الكبير' : 'مثال: سور الصين العظيم'}
              className="w-full h-11 px-3.5 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-700/20 focus:border-teal-700 transition-colors"
              required
            />
          </div>

          <div className="lg:col-span-3">
            <label htmlFor="location" className="block text-xs font-medium text-slate-700 mb-1.5">
              الموقع
            </label>
            <input
              id="location"
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              maxLength={FIELD_LIMITS.locationMax}
              placeholder={country === 'تايلند' ? 'مثال: بانكوك / بوكيت' : 'مثال: بكين / شنغهاي'}
              className="w-full h-11 px-3.5 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-700/20 focus:border-teal-700 transition-colors"
              required
            />
          </div>

          <div className="lg:col-span-3">
            <label htmlFor="placeType" className="block text-xs font-medium text-slate-700 mb-1.5">
              نوع المكان
            </label>
            <select
              id="placeType"
              value={placeType}
              onChange={(e) => setPlaceType(e.target.value as PlaceType)}
              className="w-full h-11 px-3 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-700/20 focus:border-teal-700 transition-colors"
            >
              {PLACE_TYPES.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-3">
            <label htmlFor="bestTime" className="block text-xs font-medium text-slate-700 mb-1.5">
              الوقت المناسب للزيارة
            </label>
            <select
              id="bestTime"
              value={bestTime}
              onChange={(e) => setBestTime(e.target.value as BestTime)}
              className="w-full h-11 px-3 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-700/20 focus:border-teal-700 transition-colors"
            >
              {BEST_TIMES.map((time) => (
                <option key={time} value={time}>
                  {time}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
          <div className="md:col-span-9">
            <label htmlFor="notes" className="block text-xs font-medium text-slate-700 mb-1.5">
              ملاحظات مختصرة (اختياري)
            </label>
            <input
              id="notes"
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              maxLength={FIELD_LIMITS.notesMax}
              placeholder="مثال: ساعات العمل، طريقة الوصول، نصيحة للزيارة..."
              className="w-full h-11 px-3.5 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-700/20 focus:border-teal-700 transition-colors"
            />
          </div>

          <div className="md:col-span-3 flex justify-end">
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full md:w-auto inline-flex items-center justify-center gap-2 h-11 px-5 text-sm font-medium text-white bg-teal-700 hover:bg-teal-800 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {editingPlace ? <Save className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
              <span>
                {isSubmitting
                  ? 'جاري الحفظ...'
                  : editingPlace
                    ? 'حفظ التعديلات'
                    : `إضافة إلى ${country}`}
              </span>
            </button>
          </div>
        </div>

        {validationError && (
          <div
            role="alert"
            className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-4 py-2.5"
          >
            {validationError}
          </div>
        )}
      </form>
    </section>
  );
}

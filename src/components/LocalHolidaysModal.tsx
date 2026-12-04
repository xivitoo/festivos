import React, {useEffect, useState} from 'react';
import {Pencil, Plus, Trash2, X} from 'lucide-react';
import type {LocalHoliday} from '../types/holidays';
import {formatDateFullEs} from '../utils/dateUtils';
import {getRegionDisplayName} from '../utils/territories';
import {BackToSuiteButton} from './BackToSuiteButton';

interface LocalHolidaysModalProps {
  isOpen: boolean;
  onClose: () => void;
  countryCode: string;
  regionCode: string;
  year: number;
  initialDate?: string | null;
  localHolidays: LocalHoliday[];
  onSaveHoliday: (item: LocalHoliday) => void;
  onDeleteHoliday: (id: string) => void;
}

export const LocalHolidaysModal: React.FC<LocalHolidaysModalProps> = ({
  isOpen,
  onClose,
  countryCode,
  regionCode,
  year,
  initialDate,
  localHolidays,
  onSaveHoliday,
  onDeleteHoliday,
}) => {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [date, setDate] = useState(`${year}-05-15`);
  const [recurring, setRecurring] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen) {
      setEditingId(null);
      setName('');
      setDate(initialDate || `${year}-05-15`);
      setRecurring(true);
      setError('');
    }
  }, [isOpen, initialDate, year]);

  if (!isOpen) return null;

  const filteredList = localHolidays.filter(
    (h) => h.countryCode === countryCode && (!h.regionCode || !regionCode || h.regionCode === regionCode),
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError('Introduce el nombre del festivo local.');
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      setError('Selecciona una fecha válida.');
      return;
    }

    onSaveHoliday({
      id: editingId || `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      name: trimmed,
      date,
      countryCode,
      regionCode,
      recurring,
    });

    setEditingId(null);
    setName('');
    setError('');
  };

  const handleStartEdit = (item: LocalHoliday) => {
    setEditingId(item.id);
    setName(item.name);
    setDate(item.date);
    setRecurring(item.recurring);
    setError('');
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="local-holidays-modal-title"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 p-0 sm:p-4"
    >
      <div className="w-full sm:max-w-lg max-h-[90vh] flex flex-col rounded-t-2xl sm:rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 shadow-xl overflow-hidden">
        <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-neutral-200 dark:border-neutral-800">
          <div className="min-w-0">
            <h2 id="local-holidays-modal-title" className="text-base font-bold text-neutral-900 dark:text-white truncate">
              Festivos locales
            </h2>
            <p className="text-xs text-neutral-500 dark:text-neutral-400 truncate">
              {getRegionDisplayName(countryCode, regionCode)} · Guardado local
            </p>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <BackToSuiteButton />
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar gestor de festivos locales"
              className="min-w-[44px] min-h-[44px] -mr-2 flex items-center justify-center rounded-lg text-neutral-500 hover:text-neutral-900 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-6">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="sm:col-span-2">
                <label htmlFor="local-name" className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">
                  Nombre del festivo municipal
                </label>
                <input
                  id="local-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ej. San Isidro Labrador"
                  maxLength={64}
                  className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-950 text-sm text-neutral-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-neutral-900 dark:focus:ring-white"
                />
              </div>

              <div>
                <label htmlFor="local-date" className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">
                  Fecha
                </label>
                <input
                  id="local-date"
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-950 font-mono text-sm text-neutral-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-neutral-900 dark:focus:ring-white"
                />
              </div>

              <div className="flex items-end">
                <label className="flex items-center gap-2.5 min-h-[44px] cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={recurring}
                    onChange={(e) => setRecurring(e.target.checked)}
                    className="w-4 h-4 rounded border-neutral-300 dark:border-neutral-700 accent-neutral-900 dark:accent-white"
                  />
                  <span className="text-xs font-medium text-neutral-700 dark:text-neutral-300">
                    Repetir todos los años
                  </span>
                </label>
              </div>
            </div>

            {error && (
              <p className="text-xs font-medium text-red-600 dark:text-red-400" role="alert">
                {error}
              </p>
            )}

            <div className="flex items-center gap-2">
              <button
                type="submit"
                className="flex-1 inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 rounded-lg bg-neutral-900 text-white dark:bg-white dark:text-neutral-950 text-sm font-semibold hover:opacity-90 transition-opacity"
              >
                <Plus className="w-4 h-4" />
                <span>{editingId ? 'Guardar cambios' : 'Añadir festivo local'}</span>
              </button>
              {editingId && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingId(null);
                    setName('');
                  }}
                  className="min-h-[44px] px-4 py-2 rounded-lg border border-neutral-200 dark:border-neutral-800 text-sm font-medium text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800"
                >
                  Cancelar
                </button>
              )}
            </div>
          </form>

          <div className="border-t border-neutral-200 dark:border-neutral-800 pt-4">
            <h3 className="text-xs font-semibold text-neutral-500 dark:text-neutral-400 mb-3">
              Festivos locales guardados ({filteredList.length})
            </h3>
            {filteredList.length === 0 ? (
              <p className="text-sm text-neutral-500 dark:text-neutral-400 py-4">
                Aún no has añadido festivos de tu municipio. Se integrarán automáticamente en el calendario y el detector de puentes.
              </p>
            ) : (
              <ul className="divide-y divide-neutral-200 dark:divide-neutral-800">
                {filteredList.map((item) => (
                  <li key={item.id} className="py-3 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-neutral-900 dark:text-white truncate">
                        {item.name}
                      </p>
                      <p className="text-xs text-neutral-500 dark:text-neutral-400 font-mono tabular-nums">
                        {formatDateFullEs(item.date)}
                        {item.recurring ? ' · Anual' : ''}
                      </p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleStartEdit(item)}
                        aria-label={`Editar ${item.name}`}
                        className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg text-neutral-500 hover:text-neutral-900 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-neutral-800"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteHoliday(item.id)}
                        aria-label={`Eliminar ${item.name}`}
                        className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg text-neutral-500 hover:text-red-600 dark:hover:text-red-400 hover:bg-neutral-100 dark:hover:bg-neutral-800"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

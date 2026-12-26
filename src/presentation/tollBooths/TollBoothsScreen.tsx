import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Landmark,
  Loader2,
  MapPin,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { extractApiErrorMessage } from '../../core/api/adminApi';
import {
  TOLL_BOOTH_DIRECTION_LABELS,
  type CreateTollBoothPayload,
  type TollBooth,
} from '../../core/tollBooths/interfaces/toll-booth.interface';
import { useTollBoothMutations, useTollBooths } from './hooks/useTollBooths';
import { TollBoothFormModal } from './components/TollBoothFormModal';
import { AnimatedNumber } from '../components/common/AnimatedNumber';

type StatusFilter = 'all' | 'active' | 'inactive';

const formatCurrency = (amount: string) =>
  new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: 'ARS',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number(amount));

const formatDateTime = (iso: string) => {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString('es-AR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

export default function TollBoothsScreen() {
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingBooth, setEditingBooth] = useState<TollBooth | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [deletingBooth, setDeletingBooth] = useState<TollBooth | null>(null);
  const [toast, setToast] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  const queryFilters = useMemo(
    () =>
      statusFilter === 'all'
        ? {}
        : { is_active: statusFilter === 'active' },
    [statusFilter],
  );

  const listQuery = useTollBooths(queryFilters);
  const { createMutation, updateMutation, deleteMutation } = useTollBoothMutations();

  const booths = useMemo(() => listQuery.data ?? [], [listQuery.data]);
  const filteredBooths = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return booths;
    return booths.filter(
      (b) =>
        b.name.toLowerCase().includes(q) ||
        TOLL_BOOTH_DIRECTION_LABELS[b.direction].toLowerCase().includes(q),
    );
  }, [booths, searchTerm]);

  const activeCount = useMemo(() => booths.filter((b) => b.is_active).length, [booths]);

  const showToast = (text: string, type: 'success' | 'error' = 'success') => {
    setToast({ text, type });
    setTimeout(() => setToast(null), 4500);
  };

  const openCreateModal = () => {
    setEditingBooth(null);
    setFormError(null);
    setIsModalOpen(true);
  };

  const openEditModal = (booth: TollBooth) => {
    setEditingBooth(booth);
    setFormError(null);
    setIsModalOpen(true);
  };

  const handleSubmitForm = async (payload: CreateTollBoothPayload) => {
    setFormError(null);
    try {
      if (editingBooth) {
        const updated = await updateMutation.mutateAsync({ id: editingBooth.id, payload });
        showToast(`Cabina "${updated.name}" actualizada.`);
      } else {
        const created = await createMutation.mutateAsync(payload);
        showToast(`Cabina "${created.name}" creada correctamente.`);
      }
      setIsModalOpen(false);
      setEditingBooth(null);
    } catch (error) {
      const msg = extractApiErrorMessage(error, 'No se pudo guardar la cabina de peaje.');
      setFormError(msg);
      showToast(msg, 'error');
    }
  };

  const handleToggleActive = async (booth: TollBooth) => {
    setTogglingId(booth.id);
    try {
      const updated = await updateMutation.mutateAsync({
        id: booth.id,
        payload: { is_active: !booth.is_active },
      });
      showToast(
        updated.is_active
          ? `Cabina "${updated.name}" activada.`
          : `Cabina "${updated.name}" desactivada.`,
      );
    } catch (error) {
      showToast(extractApiErrorMessage(error, 'No se pudo cambiar el estado de la cabina.'), 'error');
    } finally {
      setTogglingId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingBooth) return;
    const target = deletingBooth;
    try {
      await deleteMutation.mutateAsync(target.id);
      setDeletingBooth(null);
      showToast(`Cabina "${target.name}" eliminada.`);
    } catch (error) {
      showToast(extractApiErrorMessage(error, 'No se pudo eliminar la cabina.'), 'error');
    }
  };

  return (
    <div className="space-y-5">
      {toast && (
        <div
          className={`fixed top-5 right-5 z-[1050] px-4 py-3 rounded-xl shadow-xl text-xs font-semibold flex items-center gap-2 border ${
            toast.type === 'success'
              ? 'bg-emerald-950 text-emerald-200 border-emerald-500/40'
              : 'bg-red-950 text-red-200 border-red-500/40'
          }`}
        >
          <span>{toast.text}</span>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="font-display text-2xl font-bold text-gray-900 dark:text-white tracking-tight">
              Cabinas de peaje
            </h1>
            <span className="inline-flex items-center gap-1 rounded-full bg-gray-100 dark:bg-white/10 border border-gray-200 dark:border-white/10 px-2.5 py-0.5 text-xs font-semibold text-gray-700 dark:text-gray-200">
              <AnimatedNumber value={activeCount} /> activas
            </span>
          </div>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
            Administrá tarifas locales de peajes en ARS para cotizaciones cuando Google no informa precio. El peaje se incluye en la tarifa y va 100% al conductor.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="tb-btn-electrum inline-flex items-center justify-center gap-1.5 rounded-full px-5 py-2.5 text-xs font-bold shrink-0"
        >
          <Plus className="w-4 h-4" />
          Nueva cabina
        </button>
      </div>

      {/* Filters toolbar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="tb-admin-pill inline-flex items-center gap-1 rounded-full p-1 self-start">
          {(
            [
              { id: 'all', label: 'Todas' },
              { id: 'active', label: 'Activas' },
              { id: 'inactive', label: 'Inactivas' },
            ] as const
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setStatusFilter(opt.id)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all ${
                statusFilter === opt.id
                  ? 'bg-white dark:bg-white/[0.12] text-gray-900 dark:text-champagne-gold shadow-sm'
                  : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Buscar cabina o sentido..."
            className="w-full rounded-full border border-gray-200 dark:border-white/10 bg-white dark:bg-white/[0.04] pl-8 pr-3.5 py-2 text-xs text-gray-900 dark:text-white placeholder:text-gray-400 focus:border-champagne-gold focus:outline-none"
          />
        </div>
      </div>

      {/* Error state */}
      {listQuery.isError && (
        <div className="tb-admin-card rounded-2xl p-6 border-red-300/60 dark:border-red-500/30 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-red-500 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-bold text-gray-900 dark:text-white">
                No pudimos cargar las cabinas de peaje
              </p>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                {extractApiErrorMessage(listQuery.error, 'Error de conexión con el servidor.')}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => void listQuery.refetch()}
            className="tb-btn-electrum rounded-full px-4 py-2 text-xs font-bold"
          >
            Reintentar
          </button>
        </div>
      )}

      {/* Table */}
      {!listQuery.isError && (
        <div className="tb-admin-card rounded-2xl overflow-hidden">
          {listQuery.isLoading ? (
            <div className="p-10 flex items-center justify-center gap-2 text-xs text-gray-500 dark:text-gray-400">
              <Loader2 className="w-4 h-4 animate-spin text-champagne-gold" />
              Cargando cabinas de peaje...
            </div>
          ) : filteredBooths.length === 0 ? (
            <div className="p-12 text-center flex flex-col items-center justify-center space-y-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-gray-200 dark:border-white/10 bg-gray-100/80 dark:bg-white/[0.04] text-gray-400">
                <Landmark className="w-5 h-5" />
              </div>
              <div className="space-y-1 max-w-xs">
                <p className="text-sm font-semibold text-gray-900 dark:text-white">
                  {booths.length === 0 ? 'Sin cabinas de peaje cargadas' : 'Sin resultados para tu búsqueda'}
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  {booths.length === 0
                    ? 'Cargá las cabinas de la red vial para cotizar peajes con tarifa exacta en ARS.'
                    : 'Probá con otro nombre o cambiá el filtro de estado.'}
                </p>
              </div>
              {booths.length === 0 && (
                <button
                  type="button"
                  onClick={openCreateModal}
                  className="tb-btn-rhodium inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold"
                >
                  <Plus className="w-3.5 h-3.5 text-champagne-gold" />
                  Cargar primera cabina
                </button>
              )}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-gray-200 dark:border-white/10 text-[10.5px] font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                    <th className="py-3.5 px-4">Cabina / Ubicación</th>
                    <th className="py-3.5 px-4">Sentido / Radio</th>
                    <th className="py-3.5 px-4">Tarifa ARS</th>
                    <th className="py-3.5 px-4">Última actualización</th>
                    <th className="py-3.5 px-4">Estado</th>
                    <th className="py-3.5 px-4 text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-white/[0.06] text-xs">
                  {filteredBooths.map((booth) => {
                    const isToggling = togglingId === booth.id;
                    return (
                      <tr
                        key={booth.id}
                        className="hover:bg-gray-50/70 dark:hover:bg-white/[0.02] transition-colors"
                      >
                        <td className="py-3.5 px-4">
                          <p className="font-semibold text-gray-900 dark:text-white">{booth.name}</p>
                          <p className="mt-0.5 text-[11px] font-mono text-gray-500 dark:text-gray-400 inline-flex items-center gap-1">
                            <MapPin className="w-3 h-3 text-champagne-gold" />
                            {booth.latitude.toFixed(5)}, {booth.longitude.toFixed(5)}
                          </p>
                        </td>
                        <td className="py-3.5 px-4">
                          <p className="font-medium text-gray-800 dark:text-gray-200">
                            {TOLL_BOOTH_DIRECTION_LABELS[booth.direction]}
                          </p>
                          <p className="text-[11px] text-gray-500 dark:text-gray-400">
                            Radio {booth.radius_meters} m
                          </p>
                        </td>
                        <td className="py-3.5 px-4 font-mono font-bold text-gray-900 dark:text-champagne-gold whitespace-nowrap">
                          {formatCurrency(booth.tariff_ars)}
                        </td>
                        <td className="py-3.5 px-4 text-[11px] text-gray-500 dark:text-gray-400 whitespace-nowrap tabular-nums">
                          {formatDateTime(booth.updated_at)}
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <div className="flex items-center gap-2.5">
                            <button
                              type="button"
                              role="switch"
                              aria-checked={booth.is_active}
                              aria-label={booth.is_active ? `Desactivar ${booth.name}` : `Activar ${booth.name}`}
                              disabled={isToggling}
                              onClick={() => void handleToggleActive(booth)}
                              className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors disabled:opacity-50 ${
                                booth.is_active ? 'bg-emerald-500' : 'bg-gray-300 dark:bg-white/20'
                              }`}
                            >
                              <span
                                className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow transition ${
                                  booth.is_active ? 'translate-x-4' : 'translate-x-0'
                                }`}
                              />
                            </button>
                            <span
                              className={`text-[11px] font-semibold ${
                                booth.is_active
                                  ? 'text-emerald-700 dark:text-emerald-400'
                                  : 'text-gray-500 dark:text-gray-400'
                              }`}
                            >
                              {booth.is_active ? 'Activa' : 'Inactiva'}
                            </span>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => openEditModal(booth)}
                              className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold text-gray-700 dark:text-champagne-gold hover:bg-gray-100 dark:hover:bg-white/10 transition-colors"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                              Editar
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeletingBooth(booth)}
                              className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-500/10 transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              Eliminar
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Create / Edit modal */}
      <TollBoothFormModal
        isOpen={isModalOpen}
        editingBooth={editingBooth}
        isSubmitting={createMutation.isPending || updateMutation.isPending}
        errorMessage={formError}
        onSubmit={handleSubmitForm}
        onClose={() => {
          setIsModalOpen(false);
          setEditingBooth(null);
          setFormError(null);
        }}
      />

      {/* Delete confirmation modal */}
      {deletingBooth && (
        <div
          className="fixed inset-0 z-[1100] flex items-center justify-center bg-black/65 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-toll-booth-title"
        >
          <div className="tb-admin-card w-full max-w-md rounded-2xl p-6 space-y-4">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-100 dark:bg-red-500/15 text-red-600 dark:text-red-400">
                <Trash2 className="w-5 h-5" />
              </div>
              <div>
                <h3 id="delete-toll-booth-title" className="text-base font-bold text-gray-900 dark:text-white">
                  Eliminar cabina de peaje
                </h3>
                <p className="mt-1 text-xs text-gray-600 dark:text-gray-300 leading-relaxed">
                  ¿Confirmás eliminar permanentemente <strong>{deletingBooth.name}</strong>? Si solo querés dejar de
                  usarla temporalmente, podés desactivarla con el interruptor.
                </p>
              </div>
            </div>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={deleteMutation.isPending}
                onClick={() => setDeletingBooth(null)}
                className="tb-btn-rhodium rounded-full px-4 py-2 text-xs font-semibold disabled:opacity-50"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={deleteMutation.isPending}
                onClick={() => void handleConfirmDelete()}
                className="inline-flex items-center gap-1.5 rounded-full bg-red-600 px-4 py-2 text-xs font-bold text-white hover:bg-red-500 disabled:opacity-50"
              >
                {deleteMutation.isPending ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    Eliminando...
                  </>
                ) : (
                  'Eliminar definitivamente'
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

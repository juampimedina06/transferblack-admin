import React, { useEffect, useMemo, useState } from 'react';
import {
  Car,
  CheckCircle2,
  Images,
  Layers,
  Plus,
  Search,
  Sparkles,
} from 'lucide-react';
import { Button, Card } from '../components/common';
import { AnimatedNumber } from '../components/common/AnimatedNumber';
import { extractApiErrorMessage } from '../../core/api/adminApi';
import {
  VEHICLE_CATALOG_COLORS,
  VEHICLE_CATALOG_SEGMENTS,
  countUploadedColors,
  type ListAdminVehicleCatalogFilters,
  type VehicleCatalogModel,
  type VehicleCatalogSegment,
} from '../../core/vehicleCatalog/interfaces/vehicleCatalog.interface';
import {
  useVehicleCatalog,
  useVehicleCatalogBrands,
  useVehicleCatalogMutations,
} from './hooks/useVehicleCatalog';
import { VehicleCatalogTable } from './components/VehicleCatalogTable';
import { VehicleModelModal } from './components/VehicleModelModal';
import { VehicleFallbackImagesTab } from './components/VehicleFallbackImagesTab';

type CatalogTab = 'models' | 'fallbacks';
type StatusFilter = 'active' | 'all' | 'inactive';

const STATUS_TABS: ReadonlyArray<{ value: StatusFilter; label: string }> = [
  { value: 'active', label: 'Activos' },
  { value: 'all', label: 'Todos' },
  { value: 'inactive', label: 'Inactivos' },
];

export const VehicleCatalogScreen: React.FC = () => {
  const [activeTab, setActiveTab] = useState<CatalogTab>('models');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [brandFilter, setBrandFilter] = useState('');
  const [segmentFilter, setSegmentFilter] = useState<'' | VehicleCatalogSegment>('');
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingModel, setEditingModel] = useState<VehicleCatalogModel | null>(null);
  const [busyModelId, setBusyModelId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'error'; text: string } | null>(null);

  useEffect(() => {
    const trimmed = searchInput.trim();
    if (trimmed === debouncedSearch) return;
    const timer = window.setTimeout(() => setDebouncedSearch(trimmed), 250);
    return () => window.clearTimeout(timer);
  }, [searchInput, debouncedSearch]);

  const filters: ListAdminVehicleCatalogFilters = useMemo(
    () => ({
      ...(brandFilter ? { brand: brandFilter } : {}),
      ...(segmentFilter ? { segment: segmentFilter } : {}),
      ...(debouncedSearch ? { search: debouncedSearch } : {}),
      ...(statusFilter === 'active'
        ? { isActive: true }
        : statusFilter === 'inactive'
          ? { isActive: false }
          : {}),
    }),
    [brandFilter, segmentFilter, debouncedSearch, statusFilter],
  );

  const catalogQuery = useVehicleCatalog(filters);
  const brandsQuery = useVehicleCatalogBrands();
  const {
    createMutation,
    updateMutation,
    toggleActiveMutation,
    uploadImageMutation,
    deleteImageMutation,
    uploadFallbackImageMutation,
    generateModelColorsMutation,
  } = useVehicleCatalogMutations();

  const models = useMemo(() => catalogQuery.data?.models ?? [], [catalogQuery.data]);
  const brands = useMemo(() => brandsQuery.data?.brands ?? [], [brandsQuery.data]);
  const cdnBaseUrl = catalogQuery.data?.cdnBaseUrl ?? brandsQuery.data?.cdnBaseUrl ?? null;
  const fallbackImages = useMemo(
    () => catalogQuery.data?.fallbackImages ?? {},
    [catalogQuery.data],
  );

  const kpis = useMemo(() => {
    let activeCount = 0;
    let withAnyRender = 0;
    let fullCoverage = 0;
    const totalColors = VEHICLE_CATALOG_COLORS.length;

    for (const m of models) {
      if (m.isActive) activeCount++;
      const uploaded = countUploadedColors(m);
      if (uploaded > 0 || Boolean(m.defaultImageUrl)) withAnyRender++;
      if (uploaded === totalColors) fullCoverage++;
    }

    return { activeCount, withAnyRender, fullCoverage };
  }, [models]);

  const handleOpenCreate = () => {
    setEditingModel(null);
    setFeedback(null);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (model: VehicleCatalogModel) => {
    setEditingModel(model);
    setFeedback(null);
    setIsModalOpen(true);
  };

  const handleToggleActive = async (model: VehicleCatalogModel) => {
    setFeedback(null);
    setBusyModelId(model.id);
    try {
      await toggleActiveMutation.mutateAsync({
        id: model.id,
        isActive: !model.isActive,
      });
      setFeedback({
        type: 'ok',
        text: model.isActive
          ? `${model.brand} ${model.model} desactivado del catálogo.`
          : `${model.brand} ${model.model} activado en el catálogo.`,
      });
    } catch (error) {
      setFeedback({
        type: 'error',
        text: extractApiErrorMessage(error, 'No pudimos actualizar el estado del modelo.'),
      });
    } finally {
      setBusyModelId(null);
    }
  };

  return (
    <div className="flex flex-col gap-6 w-full px-4 py-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className="flex items-center gap-3 flex-wrap">
          <h1 className="text-xl font-bold text-gray-900 dark:text-white tracking-tight">
            Catálogo de Vehículos
          </h1>
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-500 dark:text-gray-400">
            <AnimatedNumber value={models.length} />
            <span>{models.length === 1 ? 'modelo' : 'modelos'}</span>
          </span>
        </div>

        {activeTab === 'models' && (
          <Button
            variant="primary"
            size="md"
            leftIcon={<Plus className="w-4 h-4" />}
            onClick={handleOpenCreate}
          >
            Nuevo modelo
          </Button>
        )}
      </div>

      {/* Primary Section Tabs */}
      <div className="bg-white dark:bg-dark-surface border border-gray-200/80 dark:border-dark-border rounded-2xl p-1.5 shadow-sm">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={() => setActiveTab('models')}
            className={`flex items-center gap-3 px-4 py-2.5 rounded-xl text-left transition-all cursor-pointer ${
              activeTab === 'models'
                ? 'bg-obsidian dark:bg-champagne-gold text-white dark:text-obsidian shadow-sm'
                : 'text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-white/5'
            }`}
          >
            <span
              className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                activeTab === 'models'
                  ? 'bg-white/15 dark:bg-obsidian/15 text-champagne-gold dark:text-obsidian'
                  : 'bg-gray-100 dark:bg-white/10 text-gray-500 dark:text-gray-400'
              }`}
            >
              <Car className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <p className="text-xs sm:text-[13px] font-bold leading-tight">
                Modelos y renders por color
              </p>
              <p
                className={`text-[11px] leading-tight mt-0.5 truncate ${
                  activeTab === 'models'
                    ? 'text-gray-300 dark:text-obsidian/75'
                    : 'text-gray-400 dark:text-gray-500'
                }`}
              >
                Alta, edición y subida directa a S3 (8 colores + default)
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('fallbacks')}
            className={`flex items-center gap-3 px-4 py-2.5 rounded-xl text-left transition-all cursor-pointer ${
              activeTab === 'fallbacks'
                ? 'bg-obsidian dark:bg-champagne-gold text-white dark:text-obsidian shadow-sm'
                : 'text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-white/5'
            }`}
          >
            <span
              className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                activeTab === 'fallbacks'
                  ? 'bg-white/15 dark:bg-obsidian/15 text-champagne-gold dark:text-obsidian'
                  : 'bg-gray-100 dark:bg-white/10 text-gray-500 dark:text-gray-400'
              }`}
            >
              <Layers className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <p className="text-xs sm:text-[13px] font-bold leading-tight">
                Imágenes Fallback por Categoría
              </p>
              <p
                className={`text-[11px] leading-tight mt-0.5 truncate ${
                  activeTab === 'fallbacks'
                    ? 'text-gray-300 dark:text-obsidian/75'
                    : 'text-gray-400 dark:text-gray-500'
                }`}
              >
                Respaldo para Sedán, SUV, Van y Blindado × 8 colores
              </p>
            </div>
          </button>
        </div>
      </div>

      {activeTab === 'fallbacks' ? (
        <VehicleFallbackImagesTab
          cdnBaseUrl={cdnBaseUrl}
          fallbackImages={fallbackImages}
          onUploadFallback={(params) => uploadFallbackImageMutation.mutateAsync(params)}
        />
      ) : (
        <>
          {/* KPIs Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Card>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium text-gray-500 dark:text-gray-400">
                    Modelos activos (en vista)
                  </p>
                  <p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-1 tabular-nums">
                    <AnimatedNumber value={kpis.activeCount} />
                  </p>
                </div>
                <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
              </div>
            </Card>

            <Card>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium text-gray-500 dark:text-gray-400">
                    Con imagen cargada
                  </p>
                  <p className="text-2xl font-bold text-gray-900 dark:text-white mt-1 tabular-nums">
                    <AnimatedNumber value={kpis.withAnyRender} />
                  </p>
                </div>
                <div className="w-10 h-10 rounded-xl bg-gray-100 dark:bg-white/10 text-gray-700 dark:text-platinum flex items-center justify-center">
                  <Images className="w-5 h-5" />
                </div>
              </div>
            </Card>

            <Card>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium text-gray-500 dark:text-gray-400">
                    Cobertura completa (8/8 colores)
                  </p>
                  <p className="text-2xl font-bold text-gray-900 dark:text-champagne-gold mt-1 tabular-nums">
                    <AnimatedNumber value={kpis.fullCoverage} />
                  </p>
                </div>
                <div className="w-10 h-10 rounded-xl bg-champagne-gold/15 text-champagne-gold flex items-center justify-center">
                  <Sparkles className="w-5 h-5" />
                </div>
              </div>
            </Card>
          </div>

          {feedback && (
            <div
              role="status"
              className={`px-4 py-3 rounded-xl text-xs font-medium border ${
                feedback.type === 'ok'
                  ? 'bg-emerald-50 dark:bg-emerald-500/10 border-emerald-200 dark:border-emerald-500/30 text-emerald-800 dark:text-emerald-300'
                  : 'bg-red-50 dark:bg-red-500/10 border-red-200 dark:border-red-500/30 text-red-700 dark:text-red-300'
              }`}
            >
              {feedback.text}
            </div>
          )}

          {/* Filters Toolbar */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex gap-2 overflow-x-auto pb-1 lg:pb-0">
              {STATUS_TABS.map((tab) => (
                <button
                  key={tab.value}
                  type="button"
                  onClick={() => setStatusFilter(tab.value)}
                  className={`px-4 py-1.5 rounded-full text-xs sm:text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    statusFilter === tab.value
                      ? 'bg-obsidian dark:bg-champagne-gold text-white dark:text-obsidian font-semibold shadow-sm'
                      : 'bg-white dark:bg-dark-surface text-gray-600 dark:text-gray-400 border border-gray-200 dark:border-dark-border hover:bg-gray-50 dark:hover:bg-white/5'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <div className="relative flex-1 sm:flex-none">
                <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="Buscar marca o modelo..."
                  aria-label="Buscar marca o modelo"
                  className="w-full sm:w-56 pl-9 pr-3 py-2 bg-white dark:bg-dark-surface border border-gray-200 dark:border-dark-border rounded-lg text-xs sm:text-sm text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:border-champagne-gold"
                />
              </div>

              <select
                value={brandFilter}
                onChange={(e) => setBrandFilter(e.target.value)}
                aria-label="Filtrar por marca"
                className="px-3 py-2 bg-white dark:bg-dark-surface border border-gray-200 dark:border-dark-border rounded-lg text-xs sm:text-sm text-gray-700 dark:text-gray-200 focus:outline-none focus:border-champagne-gold"
              >
                <option value="">Todas las marcas</option>
                {brands.map((brand) => (
                  <option key={brand} value={brand}>
                    {brand}
                  </option>
                ))}
              </select>

              <select
                value={segmentFilter}
                onChange={(e) =>
                  setSegmentFilter(e.target.value as '' | VehicleCatalogSegment)
                }
                aria-label="Filtrar por segmento"
                className="px-3 py-2 bg-white dark:bg-dark-surface border border-gray-200 dark:border-dark-border rounded-lg text-xs sm:text-sm text-gray-700 dark:text-gray-200 focus:outline-none focus:border-champagne-gold"
              >
                <option value="">Todos los segmentos</option>
                {VEHICLE_CATALOG_SEGMENTS.map((seg) => (
                  <option key={seg.value} value={seg.value}>
                    {seg.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Models Table */}
          <VehicleCatalogTable
            models={models}
            isLoading={catalogQuery.isLoading}
            isRefreshing={catalogQuery.isFetching && catalogQuery.isPlaceholderData}
            isError={catalogQuery.isError}
            errorMessage={
              catalogQuery.error
                ? extractApiErrorMessage(catalogQuery.error, 'No pudimos cargar el catálogo.')
                : undefined
            }
            busyModelId={busyModelId}
            onRetry={() => void catalogQuery.refetch()}
            onToggleActive={(m) => void handleToggleActive(m)}
            onEditModel={handleOpenEdit}
          />

          {/* Create / Edit + Bulk Photo Manager Modal */}
          <VehicleModelModal
            isOpen={isModalOpen}
            editingModel={editingModel}
            isSavingModel={createMutation.isPending || updateMutation.isPending}
            onClose={() => setIsModalOpen(false)}
            onCreateModel={(payload) => createMutation.mutateAsync(payload)}
            onUpdateModel={(id, payload) => updateMutation.mutateAsync({ id, payload })}
            onUploadImage={(params) => uploadImageMutation.mutateAsync(params)}
            onDeleteImage={(id, colorSlug) =>
              deleteImageMutation.mutateAsync({ id, colorSlug })
            }
            onGenerateColors={(params) => generateModelColorsMutation.mutateAsync(params)}
          />
        </>
      )}
    </div>
  );
};

export default VehicleCatalogScreen;

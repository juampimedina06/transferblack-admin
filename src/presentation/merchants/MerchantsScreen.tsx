import React, { useCallback, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { CheckCircle2, Layers, PauseCircle, Plus, Search } from 'lucide-react';
import { Button, Card } from '../components/common';
import { AllianceSectionNav } from '../components/common/AllianceSectionNav';
import { AnimatedNumber } from '../components/common/AnimatedNumber';
import { extractApiErrorMessage } from '../../core/api/adminApi';
import type {
  ListMerchantsFilters,
  MerchantItem,
} from '../../core/merchants/interfaces/merchant.interface';
import { useMerchantMutations, useMerchants } from './hooks/useMerchants';
import { MERCHANT_CATEGORY_PRESETS } from './schemas/merchantForm.schema';
import { MerchantsTable } from './components/MerchantsTable';
import { MerchantFormModal } from './components/MerchantFormModal';
import { MerchantApiKeyModal } from './components/MerchantApiKeyModal';

const STATUS_TABS = [
  { value: 'all', label: 'Todos' },
  { value: 'active', label: 'Activos' },
  { value: 'inactive', label: 'Inactivos' },
] as const;

export const MerchantsScreen: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingMerchant, setEditingMerchant] = useState<MerchantItem | null>(null);
  const [busyMerchantId, setBusyMerchantId] = useState<string | null>(null);
  const [generatedApiKey, setGeneratedApiKey] = useState<{
    merchantName: string;
    apiKey: string;
  } | null>(null);
  const [actionFeedback, setActionFeedback] = useState<{
    type: 'ok' | 'error';
    text: string;
  } | null>(null);

  const parsedPage = Number.parseInt(searchParams.get('page') || '1', 10);
  const currentPage = Number.isFinite(parsedPage) && parsedPage >= 1 ? parsedPage : 1;
  const statusParam = searchParams.get('status') || 'all';
  const categoryParam = searchParams.get('category') || '';
  const searchTerm = searchParams.get('search') || '';
  const trimmedSearch = searchTerm.trim();

  const filters: ListMerchantsFilters = {
    page: currentPage,
    limit: 12,
    ...(categoryParam && { category: categoryParam }),
    ...(statusParam === 'active' && { isActive: true }),
    ...(statusParam === 'inactive' && { isActive: false }),
    ...(trimmedSearch && { search: trimmedSearch }),
  };

  const { data, isLoading, isError } = useMerchants(filters);
  const {
    createMutation,
    updateMutation,
    toggleActiveMutation,
    uploadLogoMutation,
    rotateApiKeyMutation,
  } = useMerchantMutations();

  const kpis = useMemo(() => {
    const items = data?.data ?? [];
    let active = 0;
    let inactive = 0;
    const categories = new Set<string>();
    for (const m of items) {
      if (m.isActive) active++;
      else inactive++;
      if (m.category) categories.add(m.category);
    }
    return { active, inactive, categoriesCount: categories.size };
  }, [data]);

  const updateParam = useCallback(
    (key: string, value: string | null) => {
      setSearchParams((prev) => {
        if (!value || value === 'all') {
          prev.delete(key);
        } else {
          prev.set(key, value);
        }
        if (key !== 'page') {
          prev.set('page', '1');
        }
        return prev;
      });
    },
    [setSearchParams],
  );

  const handleOpenCreate = () => {
    setEditingMerchant(null);
    setActionFeedback(null);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (merchant: MerchantItem) => {
    setEditingMerchant(merchant);
    setActionFeedback(null);
    setIsModalOpen(true);
  };

  const handleToggleActive = async (merchant: MerchantItem) => {
    setActionFeedback(null);
    setBusyMerchantId(merchant.id);
    try {
      await toggleActiveMutation.mutateAsync({
        id: merchant.id,
        isActive: !merchant.isActive,
      });
      setActionFeedback({
        type: 'ok',
        text: merchant.isActive
          ? `Comercio "${merchant.name}" desactivado.`
          : `Comercio "${merchant.name}" reactivado.`,
      });
    } catch (error) {
      setActionFeedback({
        type: 'error',
        text: extractApiErrorMessage(error, 'No pudimos actualizar el estado del comercio.'),
      });
    } finally {
      setBusyMerchantId(null);
    }
  };

  const handleRotateApiKey = async (merchant: MerchantItem) => {
    const confirmed = window.confirm(
      `¿Generar una nueva API Key para "${merchant.name}"? Si ya tenía una clave anterior, dejará de funcionar.`,
    );
    if (!confirmed) return;

    setActionFeedback(null);
    setBusyMerchantId(merchant.id);
    try {
      const result = await rotateApiKeyMutation.mutateAsync(merchant.id);
      setGeneratedApiKey({
        merchantName: merchant.name,
        apiKey: result.apiKey,
      });
    } catch (error) {
      setActionFeedback({
        type: 'error',
        text: extractApiErrorMessage(error, 'No pudimos generar la API Key del comercio.'),
      });
    } finally {
      setBusyMerchantId(null);
    }
  };

  const isSubmitting =
    createMutation.isPending || updateMutation.isPending || uploadLogoMutation.isPending;

  return (
    <div className="flex flex-col gap-5 w-full px-4 py-6">
      {/* Header */}
      <div>
        <div className="flex items-center gap-3 flex-wrap">
          <h1 className="text-xl font-bold text-gray-900 dark:text-white tracking-tight">
            Comercios adheridos
          </h1>
          {data?.pagination && (
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-gray-500 dark:text-gray-400">
              <AnimatedNumber value={data.pagination.totalCount} />
              <span>{data.pagination.totalCount === 1 ? 'comercio' : 'comercios'}</span>
            </span>
          )}
        </div>
        <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
          Locales adheridos habilitados para publicar beneficios y validar cupones
        </p>
      </div>

      {/* Sub-navigation pill + primary CTA */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <AllianceSectionNav variant="compact" />

        <Button
          variant="primary"
          size="md"
          className="!rounded-full !px-5"
          leftIcon={<Plus className="w-4 h-4" />}
          onClick={handleOpenCreate}
        >
          Nuevo comercio
        </Button>
      </div>

      {/* KPIs Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-gray-500 dark:text-gray-400">
                Activos (en vista)
              </p>
              <p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-1 tabular-nums">
                <AnimatedNumber value={kpis.active} />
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
                Inactivos (en vista)
              </p>
              <p className="text-2xl font-bold text-amber-600 dark:text-amber-400 mt-1 tabular-nums">
                <AnimatedNumber value={kpis.inactive} />
              </p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center">
              <PauseCircle className="w-5 h-5" />
            </div>
          </div>
        </Card>

        <Card>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-gray-500 dark:text-gray-400">
                Rubros activos (en vista)
              </p>
              <p className="text-2xl font-bold text-gray-900 dark:text-champagne-gold mt-1 tabular-nums">
                <AnimatedNumber value={kpis.categoriesCount} />
              </p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-champagne-gold/15 text-champagne-gold flex items-center justify-center">
              <Layers className="w-5 h-5" />
            </div>
          </div>
        </Card>
      </div>

      {/* Feedback Banner */}
      {actionFeedback && (
        <div
          className={`px-4 py-3 rounded-xl text-xs font-medium border ${
            actionFeedback.type === 'ok'
              ? 'bg-emerald-50 dark:bg-emerald-500/10 border-emerald-200 dark:border-emerald-500/30 text-emerald-800 dark:text-emerald-300'
              : 'bg-red-50 dark:bg-red-500/10 border-red-200 dark:border-red-500/30 text-red-700 dark:text-red-300'
          }`}
        >
          {actionFeedback.text}
        </div>
      )}

      {/* Filters Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex gap-2 overflow-x-auto pb-1">
          {STATUS_TABS.map((tab) => (
            <button
              key={tab.value}
              type="button"
              onClick={() => updateParam('status', tab.value)}
              className={`px-4 py-1.5 rounded-full text-xs sm:text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                statusParam === tab.value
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
              value={searchTerm}
              onChange={(e) => updateParam('search', e.target.value || null)}
              placeholder="Buscar comercio..."
              aria-label="Buscar comercios"
              className="w-full sm:w-56 pl-9 pr-3 py-2 bg-white dark:bg-dark-surface border border-gray-200 dark:border-dark-border rounded-lg text-xs sm:text-sm text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:border-champagne-gold"
            />
          </div>

          <select
            value={categoryParam}
            onChange={(e) => updateParam('category', e.target.value || null)}
            aria-label="Filtrar por rubro"
            className="px-3 py-2 bg-white dark:bg-dark-surface border border-gray-200 dark:border-dark-border rounded-lg text-xs sm:text-sm text-gray-700 dark:text-gray-200 focus:outline-none focus:border-champagne-gold"
          >
            <option value="">Todos los rubros</option>
            {MERCHANT_CATEGORY_PRESETS.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Table */}
      <MerchantsTable
        data={data}
        isLoading={isLoading}
        isError={isError}
        currentPage={currentPage}
        busyMerchantId={busyMerchantId}
        onPageChange={(page) => updateParam('page', String(page))}
        onEdit={handleOpenEdit}
        onToggleActive={handleToggleActive}
        onRotateApiKey={handleRotateApiKey}
        onCreatePromotionForMerchant={(merchant) =>
          navigate(`/promociones?merchantId=${merchant.id}&create=1`)
        }
      />

      {/* Create / Edit Modal */}
      <MerchantFormModal
        isOpen={isModalOpen}
        editingMerchant={editingMerchant}
        isSubmitting={isSubmitting}
        onClose={() => setIsModalOpen(false)}
        onCreate={async (payload, logoFile) => {
          const created = await createMutation.mutateAsync(payload);
          if (logoFile) {
            try {
              await uploadLogoMutation.mutateAsync({ id: created.id, file: logoFile });
            } catch {
              setActionFeedback({
                type: 'error',
                text: `Comercio "${created.name}" creado, pero falló la subida del logo. Podés reintentar editándolo.`,
              });
              return;
            }
          }
          setActionFeedback({
            type: 'ok',
            text: `Comercio "${created.name}" creado con éxito. Ya podés crearle promociones.`,
          });
        }}
        onUpdate={async (id, payload, logoFile) => {
          const updated = await updateMutation.mutateAsync({ id, payload });
          if (logoFile) {
            await uploadLogoMutation.mutateAsync({ id, file: logoFile });
          }
          setActionFeedback({
            type: 'ok',
            text: `Comercio "${updated.name}" actualizado con éxito.`,
          });
        }}
      />

      {/* API Key One-Time Modal */}
      <MerchantApiKeyModal
        merchantName={generatedApiKey?.merchantName ?? ''}
        apiKey={generatedApiKey?.apiKey ?? null}
        onClose={() => setGeneratedApiKey(null)}
      />
    </div>
  );
};

export default MerchantsScreen;

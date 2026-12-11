import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { CheckCircle2, PauseCircle, Plus, Search, Store, Ticket } from 'lucide-react';
import { Button, Card } from '../components/common';
import { AllianceSectionNav } from '../components/common/AllianceSectionNav';
import { AnimatedNumber } from '../components/common/AnimatedNumber';
import { extractApiErrorMessage } from '../../core/api/adminApi';
import {
  getPromotionComputedStatus,
  type ListPromotionsFilters,
  type PromotionDiscountType,
  type PromotionItem,
  type PromotionTargetAudience,
} from '../../core/promotions/interfaces/promotion.interface';
import {
  useMerchantsSelector,
  usePromotionMutations,
  usePromotions,
} from './hooks/usePromotions';
import { PromotionsTable } from './components/PromotionsTable';
import { PromotionFormModal } from './components/PromotionFormModal';

const STATUS_TABS = [
  { value: 'all', label: 'Todas' },
  { value: 'active', label: 'Activas' },
  { value: 'paused', label: 'Pausadas / Inactivas' },
] as const;

export const PromotionsScreen: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingPromotion, setEditingPromotion] = useState<PromotionItem | null>(null);
  const [busyPromotionId, setBusyPromotionId] = useState<string | null>(null);
  const [actionFeedback, setActionFeedback] = useState<{
    type: 'ok' | 'error';
    text: string;
  } | null>(null);

  const parsedPage = Number.parseInt(searchParams.get('page') || '1', 10);
  const currentPage = Number.isFinite(parsedPage) && parsedPage >= 1 ? parsedPage : 1;
  const statusParam = searchParams.get('status') || 'all';
  const merchantParam = searchParams.get('merchantId') || '';
  const shouldOpenCreate = searchParams.get('create') === '1';
  const [prevShouldOpenCreate, setPrevShouldOpenCreate] = useState(false);

  if (shouldOpenCreate && !prevShouldOpenCreate) {
    setPrevShouldOpenCreate(true);
    setEditingPromotion(null);
    setActionFeedback(null);
    setIsModalOpen(true);
  } else if (!shouldOpenCreate && prevShouldOpenCreate) {
    setPrevShouldOpenCreate(false);
  }

  useEffect(() => {
    if (!shouldOpenCreate) return;
    setSearchParams(
      (prev) => {
        prev.delete('create');
        return prev;
      },
      { replace: true },
    );
  }, [shouldOpenCreate, setSearchParams]);
  const discountTypeParam = (searchParams.get('discountType') || '') as
    | ''
    | PromotionDiscountType;
  const targetAudienceParam = (searchParams.get('targetAudience') || '') as
    | ''
    | PromotionTargetAudience;
  const searchTerm = searchParams.get('search') || '';
  const trimmedSearch = searchTerm.trim();

  const filters: ListPromotionsFilters = {
    page: currentPage,
    limit: 12,
    ...(merchantParam && { merchantId: merchantParam }),
    ...(discountTypeParam && { discountType: discountTypeParam }),
    ...(targetAudienceParam && { targetAudience: targetAudienceParam }),
    ...(statusParam === 'active' && { isActive: true }),
    ...(statusParam === 'paused' && { isActive: false }),
    ...(trimmedSearch && { search: trimmedSearch }),
  };

  const { data, isLoading, isError } = usePromotions(filters);
  const { data: merchantsData, isLoading: isLoadingMerchants } = useMerchantsSelector();
  const { createMutation, updateMutation, toggleActiveMutation, finalizeMutation } =
    usePromotionMutations();

  const merchants = useMemo(() => merchantsData?.data ?? [], [merchantsData]);
  const merchantsById = useMemo(
    () => new Map(merchants.map((m) => [m.id, m])),
    [merchants],
  );

  const kpis = useMemo(() => {
    const items = data?.data ?? [];
    let active = 0;
    let paused = 0;
    let totalIssued = 0;
    for (const promo of items) {
      const computed = getPromotionComputedStatus(promo);
      if (computed === 'active') active++;
      if (computed === 'paused') paused++;
      totalIssued += promo.issuedCount;
    }
    return { active, paused, totalIssued };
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
    setEditingPromotion(null);
    setActionFeedback(null);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (promo: PromotionItem) => {
    setEditingPromotion(promo);
    setActionFeedback(null);
    setIsModalOpen(true);
  };

  const handleToggleActive = async (promo: PromotionItem) => {
    setActionFeedback(null);
    setBusyPromotionId(promo.id);
    try {
      await toggleActiveMutation.mutateAsync({ id: promo.id, isActive: !promo.isActive });
      setActionFeedback({
        type: 'ok',
        text: promo.isActive
          ? `Promoción "${promo.title}" pausada.`
          : `Promoción "${promo.title}" reactivada.`,
      });
    } catch (error) {
      setActionFeedback({
        type: 'error',
        text: extractApiErrorMessage(error, 'No pudimos actualizar el estado de la promoción.'),
      });
    } finally {
      setBusyPromotionId(null);
    }
  };

  const handleFinalize = async (promo: PromotionItem) => {
    const confirmed = window.confirm(
      `¿Finalizar la promoción "${promo.title}"? Los pasajeros ya no podrán emitir nuevos vouchers.`,
    );
    if (!confirmed) return;

    setActionFeedback(null);
    setBusyPromotionId(promo.id);
    try {
      await finalizeMutation.mutateAsync(promo);
      setActionFeedback({
        type: 'ok',
        text: `Promoción "${promo.title}" finalizada correctamente.`,
      });
    } catch (error) {
      setActionFeedback({
        type: 'error',
        text: extractApiErrorMessage(error, 'No pudimos finalizar la promoción.'),
      });
    } finally {
      setBusyPromotionId(null);
    }
  };

  return (
    <div className="flex flex-col gap-5 w-full px-4 py-6">
      {/* Header */}
      <div>
        <div className="flex items-center gap-3 flex-wrap">
          <h1 className="text-xl font-bold text-gray-900 dark:text-white tracking-tight">
            Promociones y beneficios
          </h1>
          {data?.pagination && (
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-gray-500 dark:text-gray-400">
              <AnimatedNumber value={data.pagination.totalCount} />
              <span>{data.pagination.totalCount === 1 ? 'promoción' : 'promociones'}</span>
            </span>
          )}
        </div>
        <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
          Descuentos, reglas de elegibilidad y vigencia para pasajeros y choferes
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
          disabled={!isLoadingMerchants && merchants.length === 0}
          onClick={handleOpenCreate}
        >
          Nueva promoción
        </Button>
      </div>

      {/* Guided banner when no merchants exist yet */}
      {!isLoadingMerchants && merchants.length === 0 && (
        <Card className="!p-5 border-champagne-gold/40 bg-amber-50/60 dark:bg-champagne-gold/5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-champagne-gold/20 text-amber-700 dark:text-champagne-gold flex items-center justify-center shrink-0">
                <Store className="w-5 h-5" />
              </div>
              <div>
                <p className="text-sm font-bold text-gray-900 dark:text-white">
                  Primero cargá un comercio adherido
                </p>
                <p className="text-xs text-gray-600 dark:text-gray-300 mt-0.5">
                  Cada promoción pertenece a un comercio. Creá el primer comercio en menos de un minuto y después volvé acá para publicar descuentos.
                </p>
              </div>
            </div>
            <Button
              variant="primary"
              size="sm"
              leftIcon={<Plus className="w-4 h-4" />}
              onClick={() => navigate('/comercios')}
            >
              Ir a Comercios
            </Button>
          </div>
        </Card>
      )}

      {/* KPIs Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-gray-500 dark:text-gray-400">
                Activas (en vista)
              </p>
              <p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-1">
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
                Pausadas (en vista)
              </p>
              <p className="text-2xl font-bold text-amber-600 dark:text-amber-400 mt-1">
                <AnimatedNumber value={kpis.paused} />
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
                Vouchers emitidos (en vista)
              </p>
              <p className="text-2xl font-bold text-gray-900 dark:text-champagne-gold mt-1">
                <AnimatedNumber value={kpis.totalIssued} />
              </p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-champagne-gold/15 text-champagne-gold flex items-center justify-center">
              <Ticket className="w-5 h-5" />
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
        {/* Status Pills */}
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

        {/* Search + Merchant + Type */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative flex-1 sm:flex-none">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => updateParam('search', e.target.value || null)}
              placeholder="Buscar promoción..."
              aria-label="Buscar promociones"
              className="w-full sm:w-56 pl-9 pr-3 py-2 bg-white dark:bg-dark-surface border border-gray-200 dark:border-dark-border rounded-lg text-xs sm:text-sm text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:border-champagne-gold"
            />
          </div>

          <select
            value={merchantParam}
            onChange={(e) => updateParam('merchantId', e.target.value || null)}
            aria-label="Filtrar por comercio"
            className="px-3 py-2 bg-white dark:bg-dark-surface border border-gray-200 dark:border-dark-border rounded-lg text-xs sm:text-sm text-gray-700 dark:text-gray-200 focus:outline-none focus:border-champagne-gold"
          >
            <option value="">Todos los comercios</option>
            {merchants.map((merchant) => (
              <option key={merchant.id} value={merchant.id}>
                {merchant.name}
              </option>
            ))}
          </select>

          <select
            value={discountTypeParam}
            onChange={(e) => updateParam('discountType', e.target.value || null)}
            aria-label="Filtrar por tipo de descuento"
            className="px-3 py-2 bg-white dark:bg-dark-surface border border-gray-200 dark:border-dark-border rounded-lg text-xs sm:text-sm text-gray-700 dark:text-gray-200 focus:outline-none focus:border-champagne-gold"
          >
            <option value="">Todos los tipos</option>
            <option value="PERCENTAGE">Porcentaje (%)</option>
            <option value="FIXED_AMOUNT">Monto fijo ($)</option>
          </select>

          <select
            value={targetAudienceParam}
            onChange={(e) => updateParam('targetAudience', e.target.value || null)}
            aria-label="Filtrar por audiencia"
            className="px-3 py-2 bg-white dark:bg-dark-surface border border-gray-200 dark:border-dark-border rounded-lg text-xs sm:text-sm text-gray-700 dark:text-gray-200 focus:outline-none focus:border-champagne-gold"
          >
            <option value="">Todas las audiencias</option>
            <option value="PASSENGER">Solo Pasajeros</option>
            <option value="DRIVER">Solo Choferes</option>
            <option value="BOTH">Ambos</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <PromotionsTable
        data={data}
        merchantsById={merchantsById}
        isLoading={isLoading}
        isError={isError}
        currentPage={currentPage}
        busyPromotionId={busyPromotionId}
        onPageChange={(page) => updateParam('page', String(page))}
        onEdit={handleOpenEdit}
        onToggleActive={handleToggleActive}
        onFinalize={handleFinalize}
      />

      {/* Create / Edit Modal with Live Passenger Preview */}
      <PromotionFormModal
        isOpen={isModalOpen}
        editingPromotion={editingPromotion}
        initialMerchantId={merchantParam || undefined}
        merchants={merchants}
        isLoadingMerchants={isLoadingMerchants}
        isSubmitting={createMutation.isPending || updateMutation.isPending}
        onClose={() => setIsModalOpen(false)}
        onCreate={async (payload) => {
          const created = await createMutation.mutateAsync(payload);
          setActionFeedback({
            type: 'ok',
            text: `Promoción "${created.title}" creada con éxito.`,
          });
        }}
        onUpdate={async (id, payload) => {
          const updated = await updateMutation.mutateAsync({ id, payload });
          setActionFeedback({
            type: 'ok',
            text: `Promoción "${updated.title}" actualizada con éxito.`,
          });
        }}
      />
    </div>
  );
};

export default PromotionsScreen;

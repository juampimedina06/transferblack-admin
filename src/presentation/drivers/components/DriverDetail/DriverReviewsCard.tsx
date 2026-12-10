import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Star } from 'lucide-react';
import { getDriverReviews } from '../../../../core/drivers/actions/getDriverReviews.action';
import { Button } from '../../../components/common';

const tagLabels: ReadonlyMap<string, string> = new Map([
  ['punctuality', 'Puntualidad'],
  ['smooth_driving', 'Conducción suave'],
  ['clean_vehicle', 'Vehículo impecable'],
]);
const reviewDate = new Intl.DateTimeFormat('es-AR', {
  dateStyle: 'medium',
  timeZone: 'America/Argentina/Buenos_Aires',
});

export function DriverReviewsCard({ driverId }: { driverId: string }) {
  const [page, setPage] = useState(1);
  const reviews = useQuery({
    queryKey: ['driver-reviews', driverId, page],
    queryFn: ({ signal }) => getDriverReviews(driverId, page, signal),
    staleTime: 30_000,
    retry: false,
  });
  const result = reviews.data;

  return (
    <section className="bg-white dark:bg-dark-surface border border-gray-200/80 dark:border-dark-border rounded-2xl p-5 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <h2 className="text-sm font-bold text-gray-900 dark:text-white">
          Reseñas del conductor
        </h2>
        {result && (
          <span className="text-[10.5px] font-semibold uppercase tracking-wider text-gray-400 dark:text-gray-400 text-right shrink-0">
            {result.pagination.totalCount} en total
          </span>
        )}
      </div>

      <div className="mt-3 space-y-3 text-sm">
        {reviews.isPending && (
          <p role="status" className="text-xs text-gray-500 dark:text-gray-400">
            Cargando reseñas…
          </p>
        )}

        {reviews.isError && (
          <div className="flex flex-wrap items-center gap-2 text-xs text-red-600 dark:text-red-400">
            <p role="alert">No se pudieron cargar las reseñas.</p>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={reviews.isFetching}
              onClick={() => void reviews.refetch()}
            >
              Reintentar
            </Button>
          </div>
        )}

        {result && (
          <>
            {result.data.length === 0 ? (
              <p className="text-xs text-gray-500 dark:text-gray-400">
                {page === 1
                  ? 'Este conductor todavía no recibió reseñas.'
                  : 'No hay reseñas en esta página.'}
              </p>
            ) : (
              <ul className="divide-y divide-gray-100 dark:divide-white/[0.06]">
                {result.data.map((review) => (
                  <li key={review.id} className="space-y-2 py-3 first:pt-1 last:pb-0">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span
                        className="inline-flex gap-0.5"
                        role="img"
                        aria-label={`${review.rating} de 5 estrellas`}
                      >
                        {Array.from({ length: 5 }, (_, index) => (
                          <Star
                            key={index}
                            size={15}
                            aria-hidden="true"
                            className={
                              index < review.rating
                                ? 'fill-current text-amber-500'
                                : 'text-gray-300 dark:text-gray-600'
                            }
                          />
                        ))}
                      </span>
                      <time
                        dateTime={review.createdAt}
                        className="text-xs text-gray-500 dark:text-gray-400"
                      >
                        {reviewDate.format(new Date(review.createdAt))}
                      </time>
                    </div>
                    {review.comment && (
                      <p className="whitespace-pre-wrap break-words text-[13px] text-gray-800 dark:text-gray-200 leading-relaxed">
                        {review.comment}
                      </p>
                    )}
                    {review.tags.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {review.tags.map((tag) => (
                          <span
                            key={tag}
                            className="rounded-full bg-gray-100 dark:bg-white/[0.07] px-2.5 py-0.5 text-[11px] text-gray-700 dark:text-gray-300"
                          >
                            {tagLabels.get(tag) ?? tag}
                          </span>
                        ))}
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </>
        )}

        {(page > 1 || (result?.pagination.totalPages ?? 0) > 1) && (
          <nav
            aria-label="Paginación de reseñas"
            className="pt-3 border-t border-gray-100 dark:border-white/[0.06] flex flex-wrap items-center justify-between gap-2"
          >
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={page === 1}
              onClick={() => setPage(page - 1)}
            >
              Anterior
            </Button>
            <span className="text-xs text-gray-500 dark:text-gray-400">
              {result && page <= result.pagination.totalPages
                ? `Página ${page} de ${result.pagination.totalPages}`
                : `Página ${page}`}
            </span>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={page >= (result?.pagination.totalPages ?? 0)}
              onClick={() => setPage(page + 1)}
            >
              Siguiente
            </Button>
          </nav>
        )}
      </div>
    </section>
  );
}

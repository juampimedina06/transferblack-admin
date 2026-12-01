import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Star } from 'lucide-react';
import { getDriverReviews } from '../../../../core/drivers/actions/getDriverReviews.action';
import { Button, Card, CardHeader, CardTitle } from '../../../components/common';

const tagLabels: ReadonlyMap<string, string> = new Map([
  ['punctuality', 'Puntualidad'],
  ['smooth_driving', 'Conducción suave'],
  ['clean_vehicle', 'Vehículo impecable'],
]);
const reviewDate = new Intl.DateTimeFormat('es-AR', { dateStyle: 'medium', timeZone: 'America/Argentina/Buenos_Aires' });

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
    <Card>
      <CardHeader>
        <CardTitle>Reseñas del conductor</CardTitle>
        {result && <span className="text-xs text-gray-500 dark:text-gray-400">{result.pagination.totalCount} en total</span>}
      </CardHeader>
      <div className="space-y-3 px-5 pb-5 text-sm">
        {reviews.isPending && <p role="status">Cargando reseñas…</p>}
        {reviews.isError && (
          <div className="flex flex-wrap items-center gap-2">
            <p role="alert">No se pudieron cargar las reseñas.</p>
            <Button type="button" variant="secondary" size="sm" disabled={reviews.isFetching} onClick={() => void reviews.refetch()}>
              Reintentar
            </Button>
          </div>
        )}
        {result && (
          <>
            {result.data.length === 0 ? (
              <p className="text-gray-500 dark:text-gray-400">
                {page === 1 ? 'Este conductor todavía no recibió reseñas.' : 'No hay reseñas en esta página.'}
              </p>
            ) : (
              <ul className="divide-y divide-gray-200 dark:divide-dark-border">
                {result.data.map((review) => (
                  <li key={review.id} className="space-y-2 py-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex gap-0.5" role="img" aria-label={`${review.rating} de 5 estrellas`}>
                        {Array.from({ length: 5 }, (_, index) => (
                          <Star key={index} size={16} aria-hidden="true" className={index < review.rating ? 'fill-current text-amber-500' : 'text-gray-400'} />
                        ))}
                      </span>
                      <time dateTime={review.createdAt} className="text-xs text-gray-500 dark:text-gray-400">
                        {reviewDate.format(new Date(review.createdAt))}
                      </time>
                    </div>
                    {review.comment && <p className="whitespace-pre-wrap break-words text-gray-800 dark:text-gray-100">{review.comment}</p>}
                    {review.tags.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {review.tags.map((tag) => (
                          <span key={tag} className="rounded-full bg-gray-100 px-2 py-1 text-xs text-gray-700 dark:bg-white/10 dark:text-gray-200">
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
          <nav aria-label="Paginación de reseñas" className="flex flex-wrap items-center justify-between gap-2">
            <Button type="button" variant="secondary" size="sm" disabled={page === 1} onClick={() => setPage(page - 1)}>Anterior</Button>
            <span>{result && page <= result.pagination.totalPages ? `Página ${page} de ${result.pagination.totalPages}` : `Página ${page}`}</span>
            <Button type="button" variant="secondary" size="sm" disabled={page >= (result?.pagination.totalPages ?? 0)} onClick={() => setPage(page + 1)}>Siguiente</Button>
          </nav>
        )}
      </div>
    </Card>
  );
}

/** Esquema de deep link de la app del pasajero (ver `app.json` -> `expo.scheme`). */
const PASSENGER_APP_SCHEME = 'transferblack-passenger';
const PASSENGER_DEEP_LINK_HOST = 'payment-return';

/** Esquema de deep link de la app del conductor. */
const DRIVER_APP_SCHEME = 'transferblackconductor';
const DRIVER_DEEP_LINK_HOST = 'wallet';

/**
 * Parametros permitidos al reenviar al deep link de la app de pasajeros.
 */
const PASSENGER_FORWARDED_PARAM_KEYS = [
  'trip_id',
  'reference',
  'kind',
  'result',
  'status',
  'payment_id',
  'collection_status',
  'collection_id',
  'external_reference',
  'merchant_order_id',
] as const;

export type PaymentOutcome = 'approved' | 'pending' | 'rejected' | 'unknown';

export interface ReturnToAppTarget {
  isDriverApp: boolean;
  deepLink: string;
  pageTitle: string;
  heading: string;
  buttonLabel: string;
  outcome: PaymentOutcome;
}

/** Determina el resultado a mostrar a partir de `result`/`status`/`collection_status`. */
export function resolvePaymentOutcome(searchParams: URLSearchParams): PaymentOutcome {
  const raw = (
    searchParams.get('result') ??
    searchParams.get('status') ??
    searchParams.get('collection_status') ??
    ''
  ).toLowerCase();

  if (raw === 'approved' || raw === 'success') {
    return 'approved';
  }
  if (raw === 'pending' || raw === 'in_process') {
    return 'pending';
  }
  if (raw === 'rejected' || raw === 'failure') {
    return 'rejected';
  }
  return 'unknown';
}

/**
 * Construye el deep link y los textos de retorno para `/volver-a-la-app`
 * segun el query param `app`.
 */
export function buildReturnToAppTarget(searchParams: URLSearchParams): ReturnToAppTarget {
  const isDriverApp = searchParams.get('app')?.trim().toLowerCase() === 'driver';
  const outcome = resolvePaymentOutcome(searchParams);

  if (isDriverApp) {
    const forwarded = new URLSearchParams();
    searchParams.forEach((value, key) => {
      if (value) {
        forwarded.append(key, value);
      }
    });
    const query = forwarded.toString();
    const deepLink = query
      ? `${DRIVER_APP_SCHEME}://${DRIVER_DEEP_LINK_HOST}?${query}`
      : `${DRIVER_APP_SCHEME}://${DRIVER_DEEP_LINK_HOST}`;

    return {
      isDriverApp: true,
      deepLink,
      pageTitle: 'Volviendo a TransferBlack Conductor…',
      heading: 'Volviendo a TransferBlack Conductor…',
      buttonLabel: 'Volver a TransferBlack Conductor',
      outcome,
    };
  }

  const forwarded = new URLSearchParams();
  for (const key of PASSENGER_FORWARDED_PARAM_KEYS) {
    const value = searchParams.get(key);
    if (value) {
      forwarded.set(key, value);
    }
  }
  const query = forwarded.toString();
  const deepLink = query
    ? `${PASSENGER_APP_SCHEME}://${PASSENGER_DEEP_LINK_HOST}?${query}`
    : `${PASSENGER_APP_SCHEME}://${PASSENGER_DEEP_LINK_HOST}?`;

  return {
    isDriverApp: false,
    deepLink,
    pageTitle: 'Volviendo a Transfer Black…',
    heading: 'Volviendo a Transfer Black…',
    buttonLabel: 'Abrir la app',
    outcome,
  };
}

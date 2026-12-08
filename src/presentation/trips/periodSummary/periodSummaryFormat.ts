const PAYMENT_METHOD_LABELS: Record<string, string> = {
  account_money: 'Mercado Pago',
  cash: 'Efectivo',
  voucher: 'Voucher',
  corporate: 'Empresa (saldo prepago)',
};

export const paymentMethodLabel = (method: string | null): string =>
  method ? (PAYMENT_METHOD_LABELS[method] ?? method) : 'Sin pago';

/** `"1234.5"` -> `$ 1.234,50`. */
export const formatMoney = (amount: string | number | null): string =>
  `$ ${Number(amount ?? 0).toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

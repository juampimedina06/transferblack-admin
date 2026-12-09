/** Textos del botón de ayuda (ⓘ) de cada tarjeta de dinero del dashboard. */
export const KPI_INFO: Record<string, string> = {
  'Facturación bruta':
    'Suma de la tarifa de todos los viajes completados en el período, según la fecha en que terminaron, con cualquier medio de pago. Es el volumen de viajes, no el dinero que ingresó: incluye viajes en efectivo (el dinero lo cobra el chofer) y viajes de empresa (pagados con saldo cargado antes). No descuenta reembolsos ni comisiones de Mercado Pago.',
  'Ganancia Transfer Black':
    'Comisión que le corresponde a Transfer Black por los movimientos del período: comisiones de viajes, penalidades de cancelación y costos de retiros, menos reembolsos, contracargos, compensaciones a choferes y ajustes. Es lo devengado: incluye la comisión de viajes en efectivo que los choferes todavía pueden deber. Monto aproximado: no descuenta las comisiones de Mercado Pago.',
  'Dinero ingresado':
    'Dinero que efectivamente entró en el período: pagos acreditados por Mercado Pago, menos reembolsos procesados, más lo que pagaron los choferes de su deuda y las cargas de saldo de empresas. No incluye el efectivo que los choferes todavía no rindieron. Monto aproximado: no descuenta las comisiones de Mercado Pago.',
  'Ganancia cobrada':
    'Comisión que Transfer Black ya cobró: la de los viajes pagados por la plataforma (Mercado Pago, voucher o saldo de empresa), descontando reembolsos, más lo que pagaron los choferes de su deuda en el período. Monto aproximado: los pagos de deuda no se asignan a viajes puntuales y no descuenta las comisiones de Mercado Pago.',
  'Deuda de choferes':
    'Lo que los choferes le deben hoy a Transfer Black, sobre todo comisiones de viajes cobrados en efectivo. Es el saldo actual, no depende del período elegido.',
  'Reembolsos del período':
    'Reembolsos procesados en el período (automáticos y reclamos resueltos) y reclamos que todavía esperan una resolución.',
};

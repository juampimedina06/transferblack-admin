import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';

import type { PeriodSummary, PeriodSummaryTripRow } from '../../../core/trips/interfaces/periodSummary.interface';
import { formatISODateAR } from '../../utils/dates';
import { formatMoney, paymentMethodLabel } from './periodSummaryFormat';

const TIME_ZONE = 'America/Argentina/Cordoba';
const FOOTER_NOTE = 'Pasajeros sin DNI/CUIT registrado: facturar como consumidor final. Viajes de empresa: CUIT de la empresa.';
const GOLD: [number, number, number] = [26, 26, 26];

const formatCordoba = (value: string, withTime: boolean) =>
  new Date(value).toLocaleString('es-AR', {
    timeZone: TIME_ZONE,
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    ...(withTime ? { hour: '2-digit', minute: '2-digit', hour12: false } : {}),
  });

const PAYMENT_STATUS_LABELS: Record<string, string> = {
  pending: 'Pendiente',
  paid: 'Pagado',
  approved: 'Pagado',
  refunded: 'Reembolsado',
  partially_refunded: 'Reemb. parcial',
  failed: 'Fallido',
  cancelled: 'Cancelado',
};

const rowCells = (trip: PeriodSummaryTripRow): string[] => [
  trip.date ? formatCordoba(trip.date, true) : '-',
  trip.public_code,
  trip.kind === 'cancellation_penalty' ? 'Penalidad de cancelación' : 'Viaje',
  trip.third_party_name ? `${trip.third_party_name} (invitado)` : (trip.passenger?.name ?? '-'),
  trip.driver ? `${trip.driver.name ?? '-'}${trip.driver.plate ? ` (${trip.driver.plate})` : ''}` : '-',
  trip.company
    ? `${trip.company.name}${trip.company.tax_id ? ` - ${trip.company.tax_id_type ?? 'CUIT'} ${trip.company.tax_id}` : ''}`
    : '-',
  paymentMethodLabel(trip.payment_method),
  trip.payment_status ? (PAYMENT_STATUS_LABELS[trip.payment_status] ?? trip.payment_status) : '-',
  formatMoney(trip.amount),
  formatMoney(trip.refunded_amount),
  trip.platform_amount === null ? '-' : formatMoney(trip.platform_amount),
  trip.driver_amount === null ? '-' : formatMoney(trip.driver_amount),
];

export const periodSummaryFileName = (summary: PeriodSummary): string =>
  summary.period
    ? `resumen-transfer-black_${summary.period.from}_${summary.period.to}.pdf`
    : `resumen-transfer-black_${summary.trip_code ?? 'viaje'}.pdf`;

/** Arma el PDF (A4 horizontal) con los datos para facturar a mano en ARCA. */
export const buildPeriodSummaryPdf = (summary: PeriodSummary): jsPDF => {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  const margin = 10;
  const { totals } = summary;

  doc.setFontSize(16).setFont('helvetica', 'bold');
  doc.text('Transfer Black — Resumen de período', margin, 14);
  doc.setFontSize(10).setFont('helvetica', 'normal');
  const subject = summary.period
    ? `Período: ${formatISODateAR(summary.period.from)} al ${formatISODateAR(summary.period.to)}`
    : `Viaje: ${summary.trip_code ?? '-'}`;
  doc.text(subject, margin, 21);
  doc.text(`Generado: ${formatCordoba(summary.generated_at, true)} (Córdoba)   Moneda: ${summary.currency}`, margin, 26);

  autoTable(doc, {
    startY: 31,
    head: [['Viajes', 'Monto total', 'Reembolsado', 'Neto', 'Comisión Transfer Black', 'Parte choferes']],
    body: [
      [
        String(totals.trips_count),
        formatMoney(totals.amount),
        formatMoney(totals.refunded_amount),
        formatMoney(totals.net_amount),
        formatMoney(totals.platform_amount),
        formatMoney(totals.driver_amount),
      ],
    ],
    theme: 'grid',
    headStyles: { fillColor: GOLD },
    styles: { fontSize: 9 },
    margin: { left: margin, right: margin },
  });

  if (totals.by_payment_method.length > 0) {
    autoTable(doc, {
      startY: (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 4,
      head: [['Medio de pago', 'Viajes', 'Monto', 'Reembolsado', 'Neto', 'Comisión TB', 'Parte choferes']],
      body: totals.by_payment_method.map((row) => [
        paymentMethodLabel(row.payment_method),
        String(row.trips_count),
        formatMoney(row.amount),
        formatMoney(row.refunded_amount),
        formatMoney(row.net_amount),
        formatMoney(row.platform_amount),
        formatMoney(row.driver_amount),
      ]),
      theme: 'grid',
      headStyles: { fillColor: GOLD },
      styles: { fontSize: 9 },
      margin: { left: margin, right: margin },
    });
  }

  const afterTotals = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 6;
  if (summary.trips.length === 0) {
    doc.setFontSize(11).text('Sin viajes en el período', margin, afterTotals + 4);
  } else {
    autoTable(doc, {
      startY: afterTotals,
      head: [['Fecha', 'Código', 'Tipo', 'Pasajero', 'Chofer (patente)', 'Empresa (CUIT)', 'Medio de pago', 'Estado pago', 'Monto', 'Reembolsado', 'Comisión TB', 'Parte chofer']],
      body: summary.trips.map(rowCells),
      theme: 'striped',
      headStyles: { fillColor: GOLD },
      styles: { fontSize: 7.5, cellPadding: 1.5 },
      columnStyles: { 8: { halign: 'right' }, 9: { halign: 'right' }, 10: { halign: 'right' }, 11: { halign: 'right' } },
      margin: { left: margin, right: margin, bottom: 14 },
    });
  }

  const pages = doc.getNumberOfPages();
  const { width, height } = doc.internal.pageSize;
  for (let page = 1; page <= pages; page += 1) {
    doc.setPage(page);
    doc.setFontSize(8).setFont('helvetica', 'normal');
    doc.text(FOOTER_NOTE, margin, height - 6);
    doc.text(`Página ${page} de ${pages}`, width - margin, height - 6, { align: 'right' });
  }
  return doc;
};

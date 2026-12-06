/**
 * Taylor's standard Graph Colors palette (matching OurGov WidgetSeriesColors & LiverRight ChartPalette).
 */
export const GRAPH_COLORS = {
  altitude: '#0091ea',
  lime: '#69c300',
  golden: '#f4c100',
  blush: '#FF6665',
  dahlia: '#b429cc',
  caribbean: '#00bfd4',
  tangerine: '#ff9200',
  wisteria: '#6a4ce0',
  sky: '#24a4ee',
  rose: '#d94e6f',
  fuchsia: '#dd299d',
  azure: '#0085f2',
  mediterranean: '#19c295',
  slate: '#9ca3af',
} as const;

export function formatUsd(amount: number | null | undefined): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount ?? 0);
}

export function formatMonthLabel(yyyyMm: string): string {
  const [y, m] = yyyyMm.split('-').map(Number);
  if (!y || !m) return yyyyMm;
  return new Date(y, m - 1, 1).toLocaleDateString('en-US', { month: 'short', year: '2-digit' });
}

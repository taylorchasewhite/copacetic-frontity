"use client";

import dynamic from 'next/dynamic';
import type { ApexOptions } from 'apexcharts';
import type { CategoryBreakdown, CumulativePoint, ProviderBreakdown, ProviderSeries } from './api';
import { formatMonthLabel, formatUsd, GRAPH_COLORS } from './colors';

const Chart = dynamic(() => import('react-apexcharts'), { ssr: false });

export function MonthlySpendChart({
  months,
  series,
}: {
  months: string[];
  series: ProviderSeries[];
}) {
  const hasData = series.length > 0;
  const chartSeries = hasData
    ? series.map((s) => ({ name: s.displayName, data: s.values }))
    : [{ name: 'Spend', data: months.map(() => 0) }];

  const colors = hasData ? series.map((s) => s.colorHex) : [GRAPH_COLORS.azure];

  const options: ApexOptions = {
    chart: {
      type: 'bar',
      stacked: true,
      toolbar: { show: false },
      fontFamily: 'inherit',
      animations: { enabled: true, speed: 450 },
    },
    colors,
    plotOptions: {
      bar: {
        borderRadius: 0,
        columnWidth: '58%',
      },
    },
    dataLabels: { enabled: false },
    stroke: { width: 1, colors: ['#ffffff'] },
    xaxis: {
      categories: months.map(formatMonthLabel),
      axisBorder: { show: false },
      axisTicks: { show: false },
      labels: { style: { colors: '#64748b', fontSize: '12px' } },
    },
    yaxis: {
      labels: {
        style: { colors: '#64748b', fontSize: '12px' },
        formatter: (v) => `$${v.toFixed(0)}`,
      },
    },
    grid: {
      borderColor: '#f1f5f9',
      strokeDashArray: 4,
    },
    legend: {
      position: 'bottom',
      horizontalAlign: 'left',
      fontSize: '12px',
      markers: { size: 7, shape: 'circle' },
      itemMargin: { horizontal: 10, vertical: 6 },
    },
    tooltip: {
      y: { formatter: (val) => formatUsd(val) },
    },
  };

  return <Chart options={options} series={chartSeries} type="bar" height={330} />;
}

export function ProviderDonutChart({
  providers,
  totalYtd,
}: {
  providers: ProviderBreakdown[];
  totalYtd: number;
}) {
  const active = providers.filter((p) => p.yearToDateUsd > 0);
  if (active.length === 0) {
    return (
      <div className="flex h-[300px] items-center justify-center text-sm text-slate-400">
        No YTD spend recorded yet.
      </div>
    );
  }

  const options: ApexOptions = {
    chart: { type: 'donut', fontFamily: 'inherit' },
    labels: active.map((p) => p.displayName),
    colors: active.map((p) => p.colorHex),
    stroke: { width: 2, colors: ['#ffffff'] },
    dataLabels: { enabled: false },
    legend: {
      position: 'bottom',
      fontSize: '12px',
      markers: { size: 7, shape: 'circle' },
    },
    plotOptions: {
      pie: {
        donut: {
          size: '68%',
          labels: {
            show: true,
            name: { show: true, fontSize: '12px', color: '#64748b' },
            value: {
              show: true,
              fontSize: '20px',
              fontWeight: 700,
              color: '#0f172a',
              formatter: (val) => formatUsd(Number(val)),
            },
            total: {
              show: true,
              label: 'YTD Total',
              color: '#64748b',
              formatter: () => formatUsd(totalYtd),
            },
          },
        },
      },
    },
    tooltip: {
      y: { formatter: (val) => formatUsd(val) },
    },
  };

  return <Chart options={options} series={active.map((p) => p.yearToDateUsd)} type="donut" height={310} />;
}

export function CumulativeYtdChart({ points }: { points: CumulativePoint[] }) {
  const options: ApexOptions = {
    chart: {
      type: 'area',
      toolbar: { show: false },
      fontFamily: 'inherit',
      sparkline: { enabled: false },
    },
    colors: [GRAPH_COLORS.azure, GRAPH_COLORS.sky],
    stroke: { curve: 'smooth', width: [3, 2], dashArray: [0, 4] },
    fill: {
      type: ['gradient', 'solid'],
      gradient: {
        shadeIntensity: 1,
        opacityFrom: 0.32,
        opacityTo: 0.03,
        stops: [0, 95, 100],
      },
      opacity: [1, 0],
    },
    dataLabels: { enabled: false },
    markers: { size: 3, strokeWidth: 0, hover: { size: 6 } },
    xaxis: {
      categories: points.map((p) => formatMonthLabel(p.month)),
      axisBorder: { show: false },
      axisTicks: { show: false },
      labels: { style: { colors: '#64748b', fontSize: '11px' } },
    },
    yaxis: {
      labels: {
        style: { colors: '#64748b', fontSize: '11px' },
        formatter: (v) => `$${v.toFixed(0)}`,
      },
    },
    grid: { borderColor: '#f1f5f9', strokeDashArray: 4 },
    legend: { position: 'top', horizontalAlign: 'right', fontSize: '12px' },
    tooltip: { y: { formatter: (val) => formatUsd(val) } },
  };

  const series = [
    { name: 'Cumulative YTD', data: points.map((p) => p.cumulativeUsd) },
    { name: 'Monthly Spend', data: points.map((p) => p.monthlyUsd) },
  ];

  return <Chart options={options} series={series} type="area" height={270} />;
}

export function CategoryBarChart({ categories }: { categories: CategoryBreakdown[] }) {
  if (categories.length === 0) {
    return (
      <div className="flex h-[270px] items-center justify-center text-sm text-slate-400">
        No category spend recorded yet.
      </div>
    );
  }

  const options: ApexOptions = {
    chart: { type: 'bar', toolbar: { show: false }, fontFamily: 'inherit' },
    colors: categories.map((c) => c.colorHex),
    plotOptions: {
      bar: {
        horizontal: true,
        distributed: true,
        borderRadius: 0,
        barHeight: '55%',
      },
    },
    dataLabels: {
      enabled: true,
      formatter: (val) => formatUsd(Number(val)),
      style: { fontSize: '12px', colors: ['#ffffff'] },
    },
    legend: { show: false },
    xaxis: {
      categories: categories.map((c) => c.category),
      labels: {
        style: { colors: '#64748b', fontSize: '12px' },
        formatter: (v) => `$${Number(v).toFixed(0)}`,
      },
    },
    yaxis: {
      labels: { style: { colors: '#334155', fontSize: '13px', fontWeight: 600 } },
    },
    grid: { borderColor: '#f1f5f9', strokeDashArray: 4 },
    tooltip: { y: { formatter: (val) => formatUsd(val) } },
  };

  return (
    <Chart
      options={options}
      series={[{ name: 'YTD Spend', data: categories.map((c) => c.yearToDateUsd) }]}
      type="bar"
      height={270}
    />
  );
}

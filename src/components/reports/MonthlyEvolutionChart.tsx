import { Line } from 'react-chartjs-2';
import { useMemo } from 'react';
import { useTheme } from '../../hooks/useTheme';
import { getChartColors } from '../../utils/chartSetup';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/Card';

interface MonthlyEvolutionChartProps {
  data?: {
    labels: string[];
    datasets: Array<{ label?: string; data: number[] }>;
  };
}

export function MonthlyEvolutionChart({ data }: MonthlyEvolutionChartProps) {
  const { theme } = useTheme();
  const isDark =
    theme === 'dark' ||
    (theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);

  const colors = useMemo(() => getChartColors(isDark), [isDark]);

  // Sécurité : si les données sont absentes, on met des tableaux vides
  const safeData = data || {
    labels: [],
    datasets: [{ data: [] }]
  };

  const chartData = {
    labels: safeData.labels || [],
    datasets: safeData.datasets?.map((dataset, index) => ({
      label: dataset.label || `Série ${index + 1}`,
      data: dataset.data || [],
      borderColor: index === 0 ? colors.primary : colors.success,
      backgroundColor: index === 0 ? `${colors.primary}20` : 'transparent',
      tension: 0.4,
      fill: index === 0,
      pointRadius: 4,
      pointHoverRadius: 6,
      pointBackgroundColor: index === 0 ? colors.primary : colors.success,
      pointBorderColor: '#fff',
      pointBorderWidth: 2,
    })) || [],
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'bottom' as const,
        labels: {
          color: colors.text,
          usePointStyle: true,
          pointStyle: 'circle' as const,
          padding: 20,
          font: { size: 12 },
        },
      },
      tooltip: {
        backgroundColor: isDark ? '#1e293b' : '#ffffff',
        titleColor: colors.textStrong,
        bodyColor: colors.text,
        borderColor: colors.grid,
        borderWidth: 1,
        padding: 12,
        cornerRadius: 8,
      },
    },
    scales: {
      x: {
        grid: { display: false },
        ticks: { color: colors.text, font: { size: 12 } },
      },
      y: {
        beginAtZero: true,
        grid: { color: colors.grid },
        ticks: { color: colors.text, font: { size: 12 } },
      },
    },
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Évolution mensuelle</CardTitle>
        <CardDescription>Progression sur la période sélectionnée</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="h-80">
          <Line data={chartData} options={options} />
        </div>
      </CardContent>
    </Card>
  );
}
import { Doughnut } from 'react-chartjs-2';
import { useMemo } from 'react';
import { useTheme } from '../../hooks/useTheme';
import { getChartColors } from '../../utils/chartSetup';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/Card';

interface StatusReportDoughnutProps {
  data?: {
    labels: string[];
    datasets: Array<{ data: number[] }>;
  };
}

export function StatusReportDoughnut({ data }: StatusReportDoughnutProps) {
  const { theme } = useTheme();
  const isDark =
    theme === 'dark' ||
    (theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);

  const colors = useMemo(() => getChartColors(isDark), [isDark]);

  // Sécurité : si les données sont absentes
  const safeData = data || {
    labels: ['Aucune donnée'],
    datasets: [{ data: [1] }]
  };

  const chartData = {
    labels: safeData.labels || [],
    datasets: [
      {
        data: safeData.datasets?.[0]?.data || [],
        backgroundColor: [colors.primary, colors.success, colors.warning, colors.danger],
        borderColor: isDark ? '#1e293b' : '#ffffff',
        borderWidth: 2,
      },
    ],
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    cutout: '70%',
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
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Répartition par statut</CardTitle>
        <CardDescription>État des projets sur la période</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="h-80">
          <Doughnut data={chartData} options={options} />
        </div>
      </CardContent>
    </Card>
  );
}
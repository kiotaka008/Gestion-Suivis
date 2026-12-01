import { Doughnut } from 'react-chartjs-2';
import { useMemo } from 'react';
import { useTheme } from '../../hooks/useTheme';
import { getChartColors } from '../../utils/chartSetup';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/Card';

interface StatusDoughnutProps {
  statusData?: {
    labels: string[];
    datasets: Array<{ data: number[] }>;
  };
}

export function StatusDoughnut({ statusData }: StatusDoughnutProps) {
  const { theme } = useTheme();
  const isDark =
    theme === 'dark' ||
    (theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);

  const colors = useMemo(() => getChartColors(isDark), [isDark]);

  // Sécurité : si les données sont vides, on met un tableau par défaut
  const safeData = statusData || {
    labels: ['Aucune donnée'],
    datasets: [{ data: [1] }]
  };

  const data = {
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
        <CardTitle>Répartition des statuts</CardTitle>
        <CardDescription>Projets par état d'avancement</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="h-72">
          <Doughnut data={data} options={options} />
        </div>
      </CardContent>
    </Card>
  );
}
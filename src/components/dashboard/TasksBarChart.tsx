import { Bar } from 'react-chartjs-2';
import { useMemo } from 'react';
import { useTheme } from '../../hooks/useTheme';
import { getChartColors } from '../../utils/chartSetup';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/Card';

interface TasksBarChartProps {
  tasksData?: {
    labels: string[];
    datasets: Array<{ data: number[] }>;
  };
}

export function TasksBarChart({ tasksData }: TasksBarChartProps) {
  const { theme } = useTheme();
  const isDark =
    theme === 'dark' ||
    (theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);

  const colors = useMemo(() => getChartColors(isDark), [isDark]);

  // Sécurité : si les données sont absentes, on met un tableau vide
  const safeData = tasksData || {
    labels: [],
    datasets: [{ data: [] }]
  };

  const data = {
    labels: safeData.labels || [],
    datasets: [
      {
        label: 'Tâches terminées',
        data: safeData.datasets?.[0]?.data || [],
        backgroundColor: colors.success,
        borderRadius: 4,
      },
      {
        label: 'Tâches en cours',
        data: safeData.datasets?.[1]?.data || [],
        backgroundColor: colors.primary,
        borderRadius: 4,
      },
    ],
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
        <CardTitle>Activités par statut</CardTitle>
        <CardDescription>Répartition des tâches</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="h-72">
          <Bar data={data} options={options} />
        </div>
      </CardContent>
    </Card>
  );
}
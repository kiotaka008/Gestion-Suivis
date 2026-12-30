import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
  Filler,
} from 'chart.js';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

export const getChartColors = (isDark: boolean) => {
  const styles = getComputedStyle(document.documentElement);
  const color = (name: string) => styles.getPropertyValue(name).trim();
  const mode = isDark ? 'dark' : 'light';

  return {
    text: color(`--chart-${mode}-text`),
    textStrong: color(`--chart-${mode}-text-strong`),
    grid: color(`--chart-${mode}-grid`),
    surface: color(`--chart-${mode}-surface`),
    primary: color('--color-ciel'),
    primaryLight: color('--color-ciel'),
    success: color(`--chart-${mode}-success`),
    warning: color(`--chart-${mode}-warning`),
    danger: color('--color-cramoisi'),
    info: color('--color-ciel'),
    neutral: color(`--chart-${mode}-neutral`),
  };
};
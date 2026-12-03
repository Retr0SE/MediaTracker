import { useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

export interface ChartPoint {
  name: string;
  value: number;
}

interface StatsChartProps {
  data: ChartPoint[];
  title: string;
  valueLabel?: string;
  defaultType?: 'bar' | 'line';
}

export default function StatsChart({
  data,
  title,
  valueLabel = 'Кількість',
  defaultType = 'bar',
}: StatsChartProps) {
  const [chartType, setChartType] = useState<'bar' | 'line'>(defaultType);

  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900/70">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white">{title}</h3>
        <div className="inline-flex rounded-lg border border-gray-200 bg-gray-50 p-0.5 text-xs dark:border-zinc-800 dark:bg-zinc-900">
          <button
            type="button"
            onClick={() => setChartType('bar')}
            className={`rounded-md px-2.5 py-1 font-medium transition-colors ${
              chartType === 'bar'
                ? 'bg-primary-600 text-white'
                : 'text-gray-600 hover:text-gray-900 dark:text-zinc-400 dark:hover:text-white'
            }`}
          >
            Стовпчики
          </button>
          <button
            type="button"
            onClick={() => setChartType('line')}
            className={`rounded-md px-2.5 py-1 font-medium transition-colors ${
              chartType === 'line'
                ? 'bg-primary-600 text-white'
                : 'text-gray-600 hover:text-gray-900 dark:text-zinc-400 dark:hover:text-white'
            }`}
          >
            Лінія
          </button>
        </div>
      </div>

      {data.length === 0 ? (
        <p className="py-12 text-center text-sm text-gray-500 dark:text-zinc-400">
          Недостатньо даних для побудови графіка.
        </p>
      ) : (
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            {chartType === 'bar' ? (
              <BarChart data={data} margin={{ top: 8, right: 16, left: -12, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.2} />
                <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                <Tooltip
                  contentStyle={{
                    borderRadius: '12px',
                    border: '1px solid rgba(148, 163, 184, 0.3)',
                    backgroundColor: 'rgba(24, 24, 27, 0.92)',
                    color: '#fff',
                  }}
                />
                <Legend />
                <Bar
                  dataKey="value"
                  name={valueLabel}
                  fill="#6366f1"
                  radius={[6, 6, 0, 0]}
                />
              </BarChart>
            ) : (
              <LineChart data={data} margin={{ top: 8, right: 16, left: -12, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.2} />
                <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                <Tooltip
                  contentStyle={{
                    borderRadius: '12px',
                    border: '1px solid rgba(148, 163, 184, 0.3)',
                    backgroundColor: 'rgba(24, 24, 27, 0.92)',
                    color: '#fff',
                  }}
                />
                <Legend />
                <Line
                  type="monotone"
                  dataKey="value"
                  name={valueLabel}
                  stroke="#6366f1"
                  strokeWidth={2.5}
                  dot={{ r: 4 }}
                />
              </LineChart>
            )}
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}
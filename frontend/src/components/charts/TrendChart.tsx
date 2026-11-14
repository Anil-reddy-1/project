import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';
import { format, parseISO } from 'date-fns';

interface TrendChartProps {
  data: Array<{
    date: string;
    [key: string]: any;
  }>;
  dataKeyLeft: string;
  dataKeyRight: string;
  leftLabel?: string;
  rightLabel?: string;
  leftColor?: string;
  rightColor?: string;
  height?: number;
  formatLeftValue?: (value: number) => string;
  formatRightValue?: (value: number) => string;
}

export function TrendChart({
  data,
  dataKeyLeft,
  dataKeyRight,
  leftLabel = 'Orders',
  rightLabel = 'Deliveries',
  leftColor = '#3b82f6',
  rightColor = '#10b981',
  height = 300,
  formatLeftValue = (val) => val.toString(),
  formatRightValue = (val) => val.toString(),
}: TrendChartProps) {
  // Format data with readable dates
  const formattedData = data.map((item) => ({
    ...item,
    displayDate: format(parseISO(item.date), 'MMM dd'),
  }));

  // Custom tooltip
  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-white border border-slate-200 rounded-lg shadow-lg p-3">
          <p className="text-sm font-semibold text-slate-700 mb-2">{label}</p>
          {payload.map((entry: any, index: number) => (
            <div key={index} className="flex items-center justify-between gap-4 mb-1">
              <div className="flex items-center gap-2">
                <div
                  className="w-3 h-3 rounded-sm"
                  style={{ backgroundColor: entry.color }}
                />
                <span className="text-xs text-slate-600">{entry.name}:</span>
              </div>
              <span className="text-xs font-semibold text-slate-900">
                {entry.name === leftLabel
                  ? formatLeftValue(entry.value as number)
                  : formatRightValue(entry.value as number)}
              </span>
            </div>
          ))}
        </div>
      );
    }
    return null;
  };

  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart
        data={formattedData}
        margin={{ top: 10, right: 30, left: 0, bottom: 0 }}
      >
        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
        <XAxis
          dataKey="displayDate"
          tick={{ fill: '#64748b', fontSize: 12 }}
          tickLine={{ stroke: '#cbd5e1' }}
        />
        <YAxis
          yAxisId="left"
          tick={{ fill: '#64748b', fontSize: 12 }}
          tickLine={{ stroke: '#cbd5e1' }}
          label={{
            value: leftLabel,
            angle: -90,
            position: 'insideLeft',
            style: { fill: leftColor, fontSize: 12, fontWeight: 600 },
          }}
        />
        <YAxis
          yAxisId="right"
          orientation="right"
          tick={{ fill: '#64748b', fontSize: 12 }}
          tickLine={{ stroke: '#cbd5e1' }}
          label={{
            value: rightLabel,
            angle: 90,
            position: 'insideRight',
            style: { fill: rightColor, fontSize: 12, fontWeight: 600 },
          }}
        />
        <Tooltip content={<CustomTooltip />} cursor={{ fill: '#f1f5f9' }} />
        <Legend
          wrapperStyle={{ paddingTop: '20px' }}
          iconType="rect"
          iconSize={12}
        />
        <Bar
          yAxisId="left"
          dataKey={dataKeyLeft}
          name={leftLabel}
          fill={leftColor}
          radius={[4, 4, 0, 0]}
          maxBarSize={50}
        />
        <Bar
          yAxisId="right"
          dataKey={dataKeyRight}
          name={rightLabel}
          fill={rightColor}
          radius={[4, 4, 0, 0]}
          maxBarSize={50}
        />
      </BarChart>
    </ResponsiveContainer>
  );
}

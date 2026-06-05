import type { ReactNode } from 'react';
import { motion } from 'framer-motion';
import { LineChart, Line, ResponsiveContainer } from 'recharts';
import { TrendingUp, TrendingDown } from 'lucide-react';
import GradientCard from './GradientCard';
import { useCountUp } from '@/hooks/useCountUp';
import { cn } from '@/lib/utils';

interface DataStatCardProps {
  title: string;
  value: number;
  unit?: string;
  decimals?: number;
  icon: ReactNode;
  iconBg?: string;
  trend?: number;
  trendData?: number[];
  accentColor?: string;
  delay?: number;
  loading?: boolean;
}

export default function DataStatCard({
  title,
  value,
  unit,
  decimals = 0,
  icon,
  iconBg = 'from-brand-cyan/20 to-brand-cyan/5',
  trend,
  trendData,
  accentColor = '#00D4AA',
  delay = 0,
  loading = false,
}: DataStatCardProps) {
  const displayValue = useCountUp(loading ? 0 : value, { decimals, duration: 1400 });
  const isPositive = (trend ?? 0) >= 0;

  const chartData = trendData?.map((v, i) => ({ i, v })) ?? [];

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay }}
    >
      <GradientCard className="p-5">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <p className="text-[13px] text-white/50 font-medium">{title}</p>
            <div className="mt-2 flex items-baseline gap-1">
              {loading ? (
                <div className="w-24 h-9 rounded-md bg-white/5 animate-pulse" />
              ) : (
                <>
                  <span className="text-3xl font-bold text-white font-mono tracking-tight">
                    {displayValue.toLocaleString()}
                  </span>
                  {unit && <span className="text-sm text-white/40">{unit}</span>}
                </>
              )}
            </div>
            {!loading && typeof trend === 'number' && (
              <div className="mt-2 flex items-center gap-1.5">
                <div
                  className={cn(
                    'flex items-center gap-0.5 px-1.5 py-0.5 rounded-md text-[11px] font-semibold',
                    isPositive
                      ? 'text-brand-green bg-brand-green/15'
                      : 'text-brand-orange bg-brand-orange/15'
                  )}
                >
                  {isPositive ? (
                    <TrendingUp className="w-3 h-3" />
                  ) : (
                    <TrendingDown className="w-3 h-3" />
                  )}
                  {Math.abs(trend)}%
                </div>
                <span className="text-[11px] text-white/35">较上周期</span>
              </div>
            )}
            {loading && <div className="mt-3 w-16 h-4 rounded-md bg-white/5 animate-pulse" />}
          </div>
          <div className="flex flex-col items-end gap-3">
            <div
              className={cn(
                'w-11 h-11 rounded-xl bg-gradient-to-br flex items-center justify-center',
                iconBg
              )}
              style={{ color: accentColor }}
            >
              {loading ? <div className="w-5 h-5 rounded-full bg-white/10 animate-pulse" /> : icon}
            </div>
            {!loading && chartData.length >= 2 && (
              <div className="w-24 h-10 -mr-1">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={chartData}>
                    <Line
                      type="monotone"
                      dataKey="v"
                      stroke={accentColor}
                      strokeWidth={2}
                      dot={false}
                      isAnimationActive
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </div>
      </GradientCard>
    </motion.div>
  );
}

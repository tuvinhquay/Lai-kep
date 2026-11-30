import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { ProjectionPoint } from "@/lib/interest";
import { formatVnd } from "@/lib/money";

function axisVnd(value: number): string {
  if (value >= 1_000_000_000) return `${Math.round(value / 1_000_000_000)} tỷ`;
  if (value >= 1_000_000) return `${Math.round(value / 1_000_000)} tr`;
  if (value >= 1_000) return `${Math.round(value / 1_000)} nghìn`;
  return String(Math.round(value));
}

export function GrowthChartInner({
  points,
  showPlan,
}: {
  points: ProjectionPoint[];
  showPlan: boolean;
}) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <AreaChart data={points} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
        <CartesianGrid stroke="var(--color-border)" vertical={false} />
        <XAxis
          dataKey="label"
          tick={{ fill: "var(--color-muted)", fontSize: 12 }}
          tickLine={false}
          axisLine={false}
          interval="preserveStartEnd"
        />
        <YAxis
          tickFormatter={axisVnd}
          tick={{ fill: "var(--color-muted)", fontSize: 12 }}
          tickLine={false}
          axisLine={false}
          width={56}
        />
        <Tooltip
          formatter={(value, name) => [
            formatVnd(Number(value ?? 0)),
            name === "ifRegular" ? "Nếu gửi đủ" : "Tiền đã ghi",
          ]}
          labelFormatter={(_label, payload) => {
            const key = payload?.[0]?.payload?.key;
            return typeof key === "string" ? key.split("-").reverse().join("/") : "";
          }}
        />
        <Area
          type="monotone"
          dataKey="recorded"
          name="recorded"
          stroke="var(--color-accent)"
          fill="var(--color-accent)"
          fillOpacity={0.12}
          strokeWidth={2}
          dot={false}
        />
        {showPlan ? (
          <Area
            type="monotone"
            dataKey="ifRegular"
            name="ifRegular"
            stroke="var(--color-positive)"
            fill="transparent"
            strokeWidth={2}
            strokeDasharray="4 4"
            dot={false}
          />
        ) : null}
      </AreaChart>
    </ResponsiveContainer>
  );
}

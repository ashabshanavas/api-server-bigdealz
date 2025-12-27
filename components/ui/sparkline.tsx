import * as React from "react";
import { LineChart, Line, ResponsiveContainer } from "recharts";

export function SparklineChart({ data, color = "#00fff7" }: { data: number[]; color?: string }) {
  const chartData = data.map((value, idx) => ({ idx, value }));
  return (
    <div style={{ width: 80, height: 28 }}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={chartData} margin={{ top: 8, right: 0, left: 0, bottom: 8 }}>
          <Line type="monotone" dataKey="value" stroke={color} strokeWidth={2} dot={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
} 
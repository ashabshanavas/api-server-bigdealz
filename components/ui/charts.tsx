import * as React from "react";
import {
  PieChart as RePieChart,
  Pie,
  Cell,
  BarChart as ReBarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  LineChart as ReLineChart,
  Line,
  CartesianGrid,
  Legend,
} from "recharts";

const COLORS = [
  "#00fff7",
  "#ff2d55",
  "#5e5ce6",
  "#ffcc00",
  "#4cd964",
  "#007aff",
  "#ff9500",
  "#ff3b30",
];

export function PieChart({ data }: { data: Record<string, number> | { label: string; value: number }[] }) {
  const chartData = Array.isArray(data)
    ? data
    : Object.entries(data).map(([label, value]) => ({ label, value }));
  return (
    <ResponsiveContainer width="100%" height={180}>
      <RePieChart>
        <Pie
          data={chartData}
          dataKey="value"
          nameKey="label"
          cx="50%"
          cy="50%"
          outerRadius={60}
          fill="#8884d8"
          label
        >
          {chartData.map((entry, idx) => (
            <Cell key={`cell-${idx}`} fill={COLORS[idx % COLORS.length]} />
          ))}
        </Pie>
        <Tooltip />
      </RePieChart>
    </ResponsiveContainer>
  );
}

export function BarChart({ data }: { data: { label: string; value: number }[] }) {
  return (
    <ResponsiveContainer width="100%" height={180}>
      <ReBarChart data={data} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" />
        <XAxis dataKey="label" />
        <YAxis />
        <Tooltip />
        <Bar dataKey="value" fill="#00fff7" />
      </ReBarChart>
    </ResponsiveContainer>
  );
}

export function LineChart({ data, labels }: { data: number[]; labels?: string[] }) {
  const chartData = data.map((value, idx) => ({ label: labels ? labels[idx] : `Day ${idx + 1}`, value }));
  return (
    <ResponsiveContainer width="100%" height={180}>
      <ReLineChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" />
        <XAxis dataKey="label" />
        <YAxis />
        <Tooltip />
        <Legend />
        <Line type="monotone" dataKey="value" stroke="#ff2d55" strokeWidth={2} dot={{ r: 4 }} />
      </ReLineChart>
    </ResponsiveContainer>
  );
} 
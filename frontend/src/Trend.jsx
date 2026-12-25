import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import { slots, format } from "./data";
export function points(readings, daily) {
  return readings.map((r) => ({
    label: (daily ? "" : format(r.date) + " · ") + slots[r.slot],
    value: r.value,
  }));
}
export default function Trend({ readings, daily }) {
  return (
    <section className="panel stack">
      <h2>Glucose trend · mg/dL</h2>
      <ResponsiveContainer width="100%" height={240}>
        <LineChart
          data={points(readings, daily)}
          margin={{ top: 10, right: 16, left: -16, bottom: 12 }}
        >
          <CartesianGrid vertical={false} stroke="#dce9e6" />
          <XAxis
            dataKey="label"
            minTickGap={15}
            fontSize={12}
            tickFormatter={(s) => s.split(" · ")[0]}
          />
          <YAxis fontSize={12} />
          <Tooltip />
          <Line
            type="linear"
            stroke="#007568"
            strokeWidth={3}
            dataKey="value"
            name="Glucose"
            unit=" mg/dL"
            isAnimationActive={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </section>
  );
}

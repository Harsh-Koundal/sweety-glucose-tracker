import { useState } from "react";
import { format, slots } from "./data";

function SlotBars({ readings, daily }) {
  const groups = Object.entries(slots).map(([slot, label]) => {
    const values = readings.filter((r) => r.slot === slot);
    const count = values.length;
    const mean = count
      ? values.reduce((sum, r) => sum + r.value, 0) / count
      : null;
    return { label, count, mean };
  });
  const maximum = Math.max(...groups.map(({ mean }) => mean ?? 0));
  return (
    <section className="panel stack content-start">
      <div>
        <h2>{daily ? "Daily readings" : "Average by time of day"}</h2>
        <small>
          {daily
            ? `${readings.length} of ${groups.length} slots recorded`
            : "Each average uses only recorded readings."}
        </small>
      </div>
      {groups.map(({ label, mean, count }) => (
        <div key={label}>
          <div className="row">
            <span>{label}</span>
            {count ? (
              <b>{daily ? mean : mean.toFixed(1)} mg/dL</b>
            ) : (
              <small>No reading</small>
            )}
          </div>
          <div aria-hidden="true" className="my-2 h-3 rounded-full bg-teal-50">
            {count > 0 && (
              <div
                className="h-full rounded-full bg-[#007568]"
                style={{ width: `${(100 * mean) / maximum}%` }}
              />
            )}
          </div>
          {!daily && count > 0 && (
            <small>
              {count} {count === 1 ? "reading" : "readings"}
            </small>
          )}
        </div>
      ))}
    </section>
  );
}

function ReadingCalendar({ readings, startDate, endDate }) {
  const [selected, setSelected] = useState(readings.at(-1).date);
  const byDate = new Map();
  for (const reading of readings) {
    if (!byDate.has(reading.date)) byDate.set(reading.date, []);
    byDate.get(reading.date).push(reading);
  }
  const days = Number(endDate.slice(-2));
  const offset = (new Date(startDate).getUTCDay() + 6) % 7;
  const entries = byDate.get(selected) ?? [];
  return (
    <section className="panel stack content-start">
      <div>
        <h2>Reading calendar</h2>
        <small>
          {byDate.size} of {days} days logged · One dot per reading
        </small>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center">
        {["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"].map((day) => (
          <small key={day}>{day}</small>
        ))}
        {Array.from({ length: days }, (_, i) => {
          const date = startDate.slice(0, 8) + String(i + 1).padStart(2, "0");
          const rows = byDate.get(date) ?? [];
          return (
            <button
              key={date}
              className="calendar-day"
              style={{ gridColumnStart: i === 0 ? offset + 1 : undefined }}
              aria-label={`${format(date)}, ${rows.length} ${rows.length === 1 ? "reading" : "readings"}`}
              aria-pressed={date === selected}
              onClick={() => setSelected(date)}
            >
              {i + 1}
              <span aria-hidden="true" className="flex gap-0.5 h-1">
                {rows.map((r) => (
                  <span
                    key={r.slot}
                    className="size-1 rounded-full bg-current"
                  />
                ))}
              </span>
            </button>
          );
        })}
      </div>
      <div aria-live="polite" aria-atomic="true">
        <h3>{format(selected)}</h3>
        {entries.length ? (
          entries.map((r) => (
            <div className="row" key={r.slot}>
              {slots[r.slot]}
              <b>{r.value} mg/dL</b>
            </div>
          ))
        ) : (
          <small>No readings recorded.</small>
        )}
      </div>
    </section>
  );
}

export default function ReadingCharts({ data }) {
  const daily = data.type === "daily";
  return (
    <div className="reading-charts">
      <SlotBars readings={data.readings} daily={daily} />
      {!daily && (
        <ReadingCalendar
          key={data.endDate}
          readings={data.readings}
          startDate={data.startDate}
          endDate={data.endDate}
        />
      )}
    </div>
  );
}

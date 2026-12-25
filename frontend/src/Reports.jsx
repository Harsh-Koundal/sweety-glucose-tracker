import { lazy, Suspense } from "react";
const Trend = lazy(() => import("./Trend"));
import { useState } from "react";
import { format, useData, slots } from "./data";
const types = {
  daily: "Daily",
  "month-to-date": "Month to date",
  monthly: "Monthly · previous month",
};
export function Summary({ data }) {
  const {
    startDate,
    endDate,
    count,
    highest,
    lowest,
    average,
    readings,
    type,
  } = data;
  return (
    <>
      <h2>
        {format(startDate)} – {format(endDate)}
      </h2>
      {!count ? (
        <p className="panel">
          No glucose readings found for the selected period.
        </p>
      ) : (
        <>
          <div className="cards">
            {Object.entries({
              Highest: highest,
              Lowest: lowest,
              Average: average.toFixed(1),
              "Total readings": count,
            }).map(([key, v]) => (
              <article key={key} className="panel">
                <h3>{key}</h3>
                <p>
                  <strong>{v}</strong> {key !== "Total readings" && "mg/dL"}
                </p>
              </article>
            ))}
          </div>
          {readings?.length > 0 && (
            <Suspense fallback="Loading chart…">
              <Trend readings={readings} daily={type === "daily"} />
            </Suspense>
          )}
          {type === "daily" && (
            <section className="stack panel">
              <h2>Daily readings</h2>
              {readings.map((r) => (
                <div className="row line" key={r.slot}>
                  {slots[r.slot]}
                  <b>{r.value} mg/dL</b>
                </div>
              ))}
            </section>
          )}
        </>
      )}
    </>
  );
}
export default function Reports({ today }) {
  const [type, setType] = useState("daily"),
    [day, setDay] = useState(today);
  const { data, error } = useData("/reports/" + type + "?date=" + day);
  return (
    <div className="stack">
      <div className="row">
        <h1>Reports</h1>
        <label>
          Selected date
          <input
            type="date"
            value={day}
            max={today}
            onChange={(e) => {
              if (e.target.value && e.target.validity.valid)
                setDay(e.target.value);
            }}
          />
        </label>
      </div>
      <div className="flex gap-2 flex-wrap">
        {Object.entries(types).map(([t, label]) => (
          <button
            key={t}
            aria-pressed={type === t}
            className={type === t ? "" : "quiet"}
            onClick={() => setType(t)}
          >
            {label}
          </button>
        ))}
      </div>
      {error ? (
        <p role="alert">{error}</p>
      ) : data ? (
        <Summary data={data} />
      ) : (
        "Loading…"
      )}
    </div>
  );
}

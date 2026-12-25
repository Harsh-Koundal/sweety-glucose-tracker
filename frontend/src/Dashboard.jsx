import { useRef, useState, useEffect } from "react";
import { Sunrise, Coffee, Sun, Moon, Plus, X } from "lucide-react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { api, message } from "./api";
import { useData, slots, format } from "./data";
const icons = [Sunrise, Coffee, Sun, Moon];
export function Editor({ item, today, close, saved }) {
  const dialog = useRef(null);
  useEffect(() => {
    dialog.current.showModal();
  }, []);
  const {
    register,
    watch,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({ defaultValues: item });
  const date = watch("date");
  const { data, error } = useData(
    date && date <= today ? "/readings?date=" + date : null,
  );
  const taken = (s) => data?.some((r) => r.slot === s && r.id !== item.id);
  async function submit({ date, slot, value }) {
    try {
      const body = { date, slot, value: Number(value) };
      if (item.id) await api.patch("/readings/" + item.id, body);
      else await api.post("/readings", body);
      toast.success(item.id ? "Reading updated" : "Reading added");
      saved(date);
    } catch (e) {
      setError("root", { message: message(e) });
    }
  }
  return (
    <dialog
      ref={dialog}
      aria-labelledby="title"
      onCancel={(e) => (isSubmitting ? e.preventDefault() : close())}
    >
      <form noValidate onSubmit={handleSubmit(submit)}>
        <div className="row">
          <h2 id="title">{item.id ? "Edit" : "Add"} reading</h2>
          <button
            type="button"
            className="quiet"
            disabled={isSubmitting}
            aria-label="Close"
            onClick={close}
          >
            <X />
          </button>
        </div>
        <label>
          Date
          <input
            type="date"
            max={today}
            {...register("date", {
              required: "Choose a date.",
              validate: (d) => d <= today || "Date cannot be in the future.",
            })}
          />
        </label>
        <label>
          Time slot
          <select
            {...register("slot", {
              required: "Choose a slot.",
              validate: (s) => !taken(s) || "This slot is already recorded.",
            })}
          >
            <option value="">Choose a slot</option>
            {Object.entries(slots).map(([s, label]) => (
              <option key={s} value={s} disabled={taken(s)}>
                {label}
                {taken(s) ? " · Recorded" : ""}
              </option>
            ))}
          </select>
        </label>
        <label>
          Glucose (mg/dL)
          <input
            type="number"
            min="40"
            max="600"
            step="1"
            {...register("value", {
              required: "Please enter a glucose value.",
              validate: (v) =>
                (Number.isInteger(+v) && v >= 40 && v <= 600) ||
                "Value must be between 40 and 600 mg/dl.",
            })}
          />
        </label>
        {error && <p role="alert">{error}</p>}
        {Object.values(errors).map((e) => (
          <p key={e.message} role="alert">
            {e.message}
          </p>
        ))}
        {data?.filter((r) => r.id !== item.id).length === 4 ? (
          <p role="alert">You can add only 4 readings per day.</p>
        ) : (
          <button disabled={isSubmitting || !data}>Save reading</button>
        )}
      </form>
    </dialog>
  );
}
export default function Dashboard({ user }) {
  const [date, select] = useState(user.today),
    [version, refresh] = useState(0),
    [item, edit] = useState(),
    [busy, setBusy] = useState(false);
  const day = useData("/readings?date=" + date, version);
  const current = useData(
    date === user.today ? null : "/readings?date=" + user.today,
    version,
  );
  const count = (date === user.today ? day : current).data?.length;
  const [page, setPage] = useState(1);
  const history = useData("/readings?limit=8&page=" + page, version);
  function saved(d) {
    select(d);
    edit(null);
    setPage(1);
    refresh((v) => v + 1);
  }
  async function remove(r) {
    if (
      !window.confirm("Delete " + slots[r.slot] + " on " + format(r.date) + "?")
    )
      return;
    setBusy(true);
    try {
      await api.delete("/readings/" + r.id);
      toast.success("Reading deleted");
      saved(date);
    } catch (e) {
      toast.error(message(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="stack">
      <div className="row">
        <h1>Welcome, {user.name}</h1>
        <button onClick={() => edit({ date: user.today, slot: "" })}>
          <Plus />
          Add reading
        </button>
      </div>
      <div className="row panel">
        <div>
          <h3>Today’s progress</h3>
          {count != null ? (
            <>
              <p>{count} of 4 readings logged</p>
              <progress value={count} max="4" aria-label="Today's readings" />
            </>
          ) : (
            current.error || "—"
          )}
        </div>
        <label>
          Selected date
          <input
            type="date"
            value={date}
            max={user.today}
            onChange={(e) => {
              if (e.target.value && e.target.validity.valid)
                select(e.target.value);
            }}
          />
        </label>
      </div>
      {day.error ? (
        <p role="alert">{day.error}</p>
      ) : !day.data ? (
        "Loading…"
      ) : (
        <div className="cards">
          {Object.entries(slots).map(([slot, label], i) => {
            const Icon = icons[i],
              r = day.data.find((row) => row.slot === slot);
            return (
              <article key={slot} className="panel stack">
                <Icon className="text-teal-700" />
                <h3>{label}</h3>
                <small>{format(date)}</small>
                {r ? (
                  <>
                    <p>
                      <strong>{r.value}</strong> mg/dL
                    </p>
                    <div className="row">
                      <button className="quiet" onClick={() => edit(r)}>
                        Edit
                      </button>
                      <button
                        className="danger"
                        disabled={busy}
                        onClick={() => remove(r)}
                      >
                        Delete
                      </button>
                    </div>
                  </>
                ) : (
                  <>
                    <p>No reading yet</p>
                    <button
                      className="quiet"
                      onClick={() => edit({ date, slot })}
                    >
                      <Plus />
                      Add
                    </button>
                  </>
                )}
              </article>
            );
          })}
        </div>
      )}
      <section className="panel stack">
        <h2>Recent readings</h2>
        {history.error ||
          (!history.data
            ? "Loading…"
            : history.data.length
              ? history.data.map((r) => (
                  <div className="line row" key={r.id}>
                    <span>{format(r.date)}</span>
                    <span>{slots[r.slot]}</span>
                    <b>{r.value} mg/dL</b>
                    <button className="quiet" onClick={() => edit(r)}>
                      Edit
                    </button>
                  </div>
                ))
              : "Your readings will appear here.")}
        {history.pagination?.totalPages > 1 && (
          <div className="row">
            <button
              disabled={!history.pagination.hasPreviousPage}
              onClick={() => setPage(page - 1)}
            >
              Previous
            </button>
            Page {page} of {history.pagination.totalPages}
            <button
              disabled={!history.pagination.hasNextPage}
              onClick={() => setPage(page + 1)}
            >
              Next
            </button>
          </div>
        )}
      </section>
      {item && (
        <Editor
          item={item}
          today={user.today}
          close={() => edit(null)}
          saved={saved}
        />
      )}
    </div>
  );
}

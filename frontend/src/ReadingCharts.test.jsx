import { test, expect, afterEach } from "vitest";
import { cleanup, fireEvent, render } from "@testing-library/react";
import ReadingCharts from "./ReadingCharts";

afterEach(cleanup);
const data = {
  type: "monthly",
  startDate: "2024-02-01",
  endDate: "2024-02-29",
  readings: [
    { date: "2024-02-01", slot: "AFTER_LUNCH", value: 101 },
    { date: "2024-02-29", slot: "AFTER_LUNCH", value: 120 },
    { date: "2024-02-29", slot: "AFTER_DINNER", value: 145 },
  ],
};

test("daily bars preserve values and distinguish missing slots", () => {
  const view = render(
    <ReadingCharts
      data={{ ...data, type: "daily", readings: data.readings.slice(1) }}
    />,
  );
  expect(view.getByText("120 mg/dL")).toBeTruthy();
  expect(view.getAllByText("No reading")).toHaveLength(2);
  expect(view.queryByText("Reading calendar")).toBeNull();
});

test("monthly means exclude gaps and the calendar shows individual days", () => {
  const view = render(<ReadingCharts data={data} />);
  expect(view.getByText("110.5 mg/dL")).toBeTruthy();
  expect(
    view.getByText("2 of 29 days logged · One dot per reading"),
  ).toBeTruthy();
  expect(
    view.getByRole("button", {
      name: "29 Feb 2024, 2 readings",
      pressed: true,
    }),
  ).toBeTruthy();
  fireEvent.click(view.getByText("2"));
  expect(view.getByText("No readings recorded.")).toBeTruthy();
  fireEvent.click(view.getByText("1"));
  expect(view.getByText("101 mg/dL")).toBeTruthy();
});

test("month to date ends on the selected day", () => {
  const view = render(
    <ReadingCharts
      data={{
        ...data,
        type: "month-to-date",
        endDate: "2024-02-03",
        readings: data.readings.slice(0, 1),
      }}
    />,
  );
  expect(view.getAllByRole("button")).toHaveLength(3);
});

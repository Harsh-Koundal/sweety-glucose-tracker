import { test, expect } from "vitest";
import { render } from "@testing-library/react";
import { Summary } from "./Reports";
test("empty and one decimal", () => {
  const period = { startDate: "2024-01-01", endDate: "2024-01-02" };
  const view = render(<Summary data={{ ...period, count: 0 }} />);
  expect(view.getByText(/No glucose/)).toBeTruthy();
  view.rerender(
    <Summary
      data={{ ...period, count: 1, highest: 90, lowest: 90, average: 90 }}
    />,
  );
  expect(view.getByText("90.0")).toBeTruthy();
});
import { points } from "./Trend";
test("chart preserves observed points", () =>
  expect(points([{ slot: "AFTER_DINNER", value: 112 }], true)).toEqual([
    { label: "After dinner", value: 112 },
  ]));

import { describe, expect, it } from "vitest";
import { isRouteManual, pickRouteFields, routeCoordKey, routeDistanceText, routeDurationText } from "./route-fields";

const coords = { fromX: 127.1, fromY: 37.5, toX: 127.2, toY: 37.6 };

describe("route fields", () => {
  it("shows the manually saved 18.7km and 40 minutes", () => {
    const d = { ...coords, distanceKm: 18.7, durationMin: 40, routeManualKey: routeCoordKey(coords) };
    expect(routeDistanceText(d)).toBe("18.7km");
    expect(routeDurationText(d)).toBe("40분");
  });
  it("shows '-' only when there is no value; manual 0 stays 0", () => {
    expect(routeDistanceText({ ...coords })).toBe("-");
    expect(routeDistanceText({ ...coords, distanceKm: 0 })).toBe("-");
    expect(routeDistanceText({ ...coords, distanceKm: 0, routeManualKey: routeCoordKey(coords) })).toBe("0km");
  });
  it("manual values stop protecting once the addresses change", () => {
    const d = { ...coords, routeManualKey: routeCoordKey(coords) };
    expect(isRouteManual(d)).toBe(true);
    expect(isRouteManual({ ...d, toX: 128 })).toBe(false);
  });
  it("picks only route values from a saved estimate", () => {
    expect(pickRouteFields({ distanceKm: 18.7, durationMin: 40, total: 100, routeManualKey: "k" })).toEqual({ distanceKm: 18.7, durationMin: 40, routeManualKey: "k" });
    expect(pickRouteFields({ distanceKm: "18.7" })).toEqual({});
  });
});

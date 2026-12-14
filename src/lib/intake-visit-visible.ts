/** Cancellation timestamps are audit history; current status decides restored visibility. */
export function intakeVisitVisible(row: {
  status: string; visit_status: string; visit_date: string | null;
  deleted_at: string | null; visit_completed_at: string | null;
}) {
  return row.visit_status === "scheduled" && !!row.visit_date && !row.deleted_at
    && !row.visit_completed_at && row.status !== "cancelled";
}
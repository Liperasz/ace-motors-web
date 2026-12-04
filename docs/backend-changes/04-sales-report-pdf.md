# 04 — Sales report as PDF

**Status:** Proposed

## Today
`/reports/sales/by-day`, `/by-product` and `/by-category` return JSON only.

## Why the frontend needs it
The professor's reference project (giuvane/tds-ui) downloads a PDF report as a blob; that is part of
the minimum expected. The admin should be able to download a formatted sales report for a period.

## Suggested API shape
- `GET /reports/sales/pdf?start=yyyy-MM-dd&end=yyyy-MM-dd` → `200`, `Content-Type: application/pdf`,
  `Content-Disposition: attachment; filename="sales-<start>-<end>.pdf"`. Permission `ROLE_VIEW_REPORTS`.
- Same period rules as the JSON reports (default: first day of the month to today; at most 366 days).
- Content: totals for the period, by category, by product. JasperReports (as in the reference project)
  or OpenPDF.
- Expose `Content-Disposition` in CORS so the web app can read the file name.

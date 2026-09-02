from prometheus_client import Counter, Histogram

# Withdrawals
HEVIKA_WITHDRAWALS_TOTAL = Counter(
    "hevika_withdrawals_total",
    "Total withdrawals processed",
    ["status"]
)

# Repayments
HEVIKA_REPAYMENTS_TOTAL = Counter(
    "hevika_repayments_total",
    "Total repayments processed",
    ["status"]
)

# Webhooks
HEVIKA_WEBHOOKS_TOTAL = Counter(
    "hevika_webhooks_processed_total",
    "Total webhooks processed",
    ["provider", "event_type", "status"]
)
HEVIKA_WEBHOOK_DURATION = Histogram(
    "hevika_webhook_processing_duration_seconds",
    "Webhook processing duration",
    ["provider", "event_type"]
)

# Reconciliation
HEVIKA_RECONCILIATION_RUNS = Counter(
    "hevika_reconciliation_runs_total",
    "Total reconciliation runs"
)
HEVIKA_RECONCILIATION_SCANNED = Counter(
    "hevika_reconciliation_records_scanned_total",
    "Total records scanned by reconciliation"
)
HEVIKA_RECONCILIATION_RESOLVED = Counter(
    "hevika_reconciliation_records_resolved_total",
    "Total records successfully resolved by reconciliation"
)
HEVIKA_RECONCILIATION_PENDING = Counter(
    "hevika_reconciliation_records_pending_total",
    "Total records remaining pending after reconciliation"
)
HEVIKA_RECONCILIATION_ERRORS = Counter(
    "hevika_reconciliation_provider_errors_total",
    "Total provider lookup errors during reconciliation"
)
HEVIKA_RECONCILIATION_AGED = Counter(
    "hevika_reconciliation_aged_withdrawals_total",
    "Total withdrawals pending for more than 24 hours"
)

# Notifications
HEVIKA_NOTIFICATIONS_TOTAL = Counter(
    "hevika_notifications_outbox_total",
    "Total outbox notifications",
    ["status"]
)

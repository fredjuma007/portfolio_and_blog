CREATE TABLE IF NOT EXISTS projects (
  id TEXT PRIMARY KEY,
  client_name TEXT NOT NULL,
  client_email TEXT NOT NULL,
  project_name TEXT NOT NULL,
  quotation_ref TEXT,
  agreed_total INTEGER NOT NULL,
  completion_pct INTEGER NOT NULL DEFAULT 0,
  current_stage TEXT NOT NULL DEFAULT 'Commencement',
  status TEXT NOT NULL DEFAULT 'active',
  notes TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS payments (
  id TEXT PRIMARY KEY,
  project_id TEXT NOT NULL,
  receipt_no TEXT NOT NULL UNIQUE,
  amount_paid INTEGER NOT NULL,
  balance_after INTEGER NOT NULL,
  completion_pct_snapshot INTEGER NOT NULL,
  stage_snapshot TEXT NOT NULL,
  payment_method TEXT,
  payment_ref TEXT,
  client_note TEXT,
  email_status TEXT NOT NULL DEFAULT 'not_sent',
  email_message_id TEXT,
  email_error TEXT,
  paid_at TEXT NOT NULL,
  sent_at TEXT,
  created_at TEXT NOT NULL,
  FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS login_attempts (
  ip TEXT PRIMARY KEY,
  failed_count INTEGER NOT NULL DEFAULT 0,
  locked_until TEXT,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_payments_project_id ON payments(project_id);
CREATE INDEX IF NOT EXISTS idx_payments_paid_at ON payments(paid_at DESC);

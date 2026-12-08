-- WeCare core schema

CREATE TABLE departments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL UNIQUE,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT NOT NULL UNIQUE COLLATE NOCASE,
  name TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('employee','investigator','hr','compliance','admin')),
  department_id INTEGER REFERENCES departments(id),
  password_hash TEXT NOT NULL,
  must_change_password INTEGER NOT NULL DEFAULT 0,
  active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- id is the public complaint reference (e.g. WC-7K2M9QXA)
CREATE TABLE complaints (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  category TEXT NOT NULL,
  department_id INTEGER REFERENCES departments(id),
  anonymous INTEGER NOT NULL DEFAULT 0,
  reporter_id INTEGER REFERENCES users(id),      -- NULL when anonymous
  pin_hash TEXT,                                 -- tracking PIN, anonymous only
  status TEXT NOT NULL DEFAULT 'submitted' CHECK (status IN
    ('submitted','under_review','assigned','investigation','action_required','resolved','closed','reopened')),
  risk_level TEXT CHECK (risk_level IN ('low','medium','high','critical')),
  risk_score INTEGER,
  assigned_to INTEGER REFERENCES users(id),
  escalated_to TEXT,                             -- last escalation target role
  escalated_at TEXT,
  reopen_count INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  resolved_at TEXT
);
CREATE INDEX idx_complaints_status ON complaints(status);
CREATE INDEX idx_complaints_reporter ON complaints(reporter_id);
CREATE INDEX idx_complaints_assigned ON complaints(assigned_to);

-- Only written when the admin setting anonymous_identity_mapping is on
CREATE TABLE anonymous_identities (
  complaint_id TEXT PRIMARY KEY REFERENCES complaints(id),
  user_id INTEGER NOT NULL REFERENCES users(id)
);

-- Timeline shown to the reporter (visible = 1) and to staff (all rows)
CREATE TABLE complaint_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  complaint_id TEXT NOT NULL REFERENCES complaints(id),
  type TEXT NOT NULL,
  status TEXT,
  note TEXT,
  visible INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX idx_events_complaint ON complaint_events(complaint_id);

CREATE TABLE complaint_messages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  complaint_id TEXT NOT NULL REFERENCES complaints(id),
  sender_id INTEGER REFERENCES users(id),        -- NULL for anonymous reporter
  sender_role TEXT NOT NULL,                     -- reporter | investigator | hr | compliance | admin
  internal INTEGER NOT NULL DEFAULT 0,           -- 1 = staff-only note
  body TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX idx_messages_complaint ON complaint_messages(complaint_id);

CREATE TABLE complaint_attachments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  complaint_id TEXT NOT NULL REFERENCES complaints(id),
  r2_key TEXT NOT NULL UNIQUE,
  filename TEXT NOT NULL,
  mime TEXT NOT NULL,
  size INTEGER NOT NULL,
  uploaded_by_role TEXT NOT NULL,
  internal INTEGER NOT NULL DEFAULT 0,           -- 1 = investigation material, staff only
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX idx_attachments_complaint ON complaint_attachments(complaint_id);

CREATE TABLE investigations (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  complaint_id TEXT NOT NULL REFERENCES complaints(id),
  author_id INTEGER NOT NULL REFERENCES users(id),
  kind TEXT NOT NULL CHECK (kind IN ('finding','note')),
  body TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX idx_investigations_complaint ON investigations(complaint_id);

CREATE TABLE labor_topics (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT NOT NULL UNIQUE,
  topic_name TEXT NOT NULL,
  heatmap_group TEXT NOT NULL,                   -- Payroll, Leave, Management, Harassment, Safety, Other
  summary TEXT NOT NULL,
  keywords TEXT NOT NULL,                        -- comma separated
  risk_level TEXT NOT NULL CHECK (risk_level IN ('low','medium','high','critical')),
  risk_score INTEGER NOT NULL,
  legal_reference TEXT,
  employer_obligations TEXT NOT NULL,            -- one item per line
  employee_rights TEXT NOT NULL,
  required_documents TEXT NOT NULL,
  recommended_actions TEXT NOT NULL,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE compliance_analysis (
  complaint_id TEXT PRIMARY KEY REFERENCES complaints(id),
  source TEXT NOT NULL,                          -- claude | rules
  category TEXT NOT NULL,
  topic_slugs TEXT NOT NULL,                     -- JSON array
  suggested_department TEXT NOT NULL,
  required_documents TEXT NOT NULL,              -- JSON array
  investigation_steps TEXT NOT NULL,             -- JSON array
  concerns TEXT NOT NULL,                        -- JSON array
  escalation TEXT NOT NULL,
  summary TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE risk_assessments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  complaint_id TEXT NOT NULL REFERENCES complaints(id),
  score INTEGER NOT NULL CHECK (score BETWEEN 1 AND 10),
  level TEXT NOT NULL,
  rationale TEXT NOT NULL,
  assessed_by INTEGER REFERENCES users(id),      -- NULL = engine
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX idx_risk_complaint ON risk_assessments(complaint_id);

CREATE TABLE audit_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  at TEXT NOT NULL DEFAULT (datetime('now')),
  actor_id INTEGER,                              -- NULL = anonymous reporter or system
  actor_role TEXT NOT NULL,
  action TEXT NOT NULL,
  entity TEXT NOT NULL,
  entity_id TEXT,
  detail TEXT
);
CREATE INDEX idx_audit_entity ON audit_logs(entity, entity_id);

-- Audit logs are append-only
CREATE TRIGGER audit_logs_no_update BEFORE UPDATE ON audit_logs
BEGIN SELECT RAISE(ABORT, 'audit_logs is append-only'); END;
CREATE TRIGGER audit_logs_no_delete BEFORE DELETE ON audit_logs
BEGIN SELECT RAISE(ABORT, 'audit_logs is append-only'); END;

CREATE TABLE notifications (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id),
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  link TEXT,
  read INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX idx_notifications_user ON notifications(user_id, read);

CREATE TABLE system_settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

INSERT INTO system_settings (key, value) VALUES
  ('anonymous_identity_mapping', 'off'),
  ('company_name', 'WeCare');

INSERT INTO departments (name) VALUES
  ('Human Resources'), ('Finance'), ('Operations'), ('Sales'), ('IT'), ('Legal & Compliance');

-- Senior leaders (CEO, COO, CHRO, Operations Director) get their own role, with a job title shown to employees.
-- SQLite cannot change a CHECK constraint in place, so the users table is rebuilt with the same ids and data.
PRAGMA defer_foreign_keys = true;
CREATE TABLE users_backup AS SELECT * FROM users;
DROP TABLE users;
CREATE TABLE users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT NOT NULL UNIQUE COLLATE NOCASE,
  name TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('employee','investigator','hr','compliance','admin','executive')),
  department_id INTEGER REFERENCES departments(id),
  password_hash TEXT NOT NULL,
  must_change_password INTEGER NOT NULL DEFAULT 0,
  active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  title TEXT
);
-- Re-inserting every row with its old id satisfies the links from other tables before the migration commits
INSERT INTO users (id, email, name, role, department_id, password_hash, must_change_password, active, created_at)
  SELECT id, email, name, role, department_id, password_hash, must_change_password, active, created_at FROM users_backup;
DROP TABLE users_backup;

-- A complaint sent straight to one leader. While leader_only = 1, nobody else (HR, Compliance, Investigation, admin) sees it.
-- The leader can later send it to a team, which sets leader_only = 0.
ALTER TABLE complaints ADD COLUMN direct_to INTEGER REFERENCES users(id);
ALTER TABLE complaints ADD COLUMN leader_only INTEGER NOT NULL DEFAULT 0;
CREATE INDEX idx_complaints_direct ON complaints(direct_to, leader_only);

-- Positive feedback: what employees like about the company. Name and store are optional.
CREATE TABLE appreciations (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  message TEXT NOT NULL,
  topic TEXT,
  store_id INTEGER REFERENCES stores(id),
  name TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

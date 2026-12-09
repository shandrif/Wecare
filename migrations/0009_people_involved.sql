-- People the employee names in a complaint (never the employee themselves).
-- name_key is the name normalised for matching, so the same person named in several complaints can be spotted.
CREATE TABLE complaint_people (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  complaint_id TEXT NOT NULL REFERENCES complaints(id),
  name TEXT NOT NULL,
  name_key TEXT NOT NULL,
  role TEXT,
  relation TEXT NOT NULL DEFAULT 'involved' CHECK (relation IN ('involved', 'witness')),
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX idx_people_complaint ON complaint_people(complaint_id);
CREATE INDEX idx_people_key ON complaint_people(name_key, relation);

-- Simple routing: each open case is with one team, which does its part and sends it on.
ALTER TABLE complaints ADD COLUMN holder TEXT DEFAULT 'hr' CHECK (holder IN ('hr','investigator','compliance'));
UPDATE complaints SET holder = NULL WHERE status IN ('resolved','closed');
UPDATE complaints SET holder = 'investigator' WHERE status IN ('assigned','investigation') AND findings_sent_at IS NULL;
CREATE TABLE case_actions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  complaint_id TEXT NOT NULL REFERENCES complaints(id),
  author_id INTEGER REFERENCES users(id),
  from_team TEXT NOT NULL,
  to_team TEXT NOT NULL,                -- hr, investigator, compliance or close
  note TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX idx_case_actions_complaint ON case_actions(complaint_id);
CREATE INDEX idx_complaints_holder ON complaints(holder);

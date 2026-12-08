-- Who holds the case at each step: investigator hands findings to HR,
-- Compliance signs off high and critical outcomes, the employee gets 7 days to dispute.
ALTER TABLE complaints ADD COLUMN findings_sent_at TEXT;
ALTER TABLE complaints ADD COLUMN signoff_requested_at TEXT;
ALTER TABLE complaints ADD COLUMN signoff_requested_by INTEGER REFERENCES users(id);
ALTER TABLE complaints ADD COLUMN signoff_status TEXT CHECK (signoff_status IN ('resolved','closed'));
ALTER TABLE complaints ADD COLUMN signoff_note TEXT;
ALTER TABLE complaints ADD COLUMN signed_off_by INTEGER REFERENCES users(id);
ALTER TABLE complaints ADD COLUMN signed_off_at TEXT;

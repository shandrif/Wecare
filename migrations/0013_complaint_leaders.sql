-- A complaint can go straight to several leaders at once. Each one listed here sees it.
CREATE TABLE complaint_leaders (
  complaint_id TEXT NOT NULL REFERENCES complaints(id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES users(id),
  PRIMARY KEY (complaint_id, user_id)
);
CREATE INDEX idx_complaint_leaders_user ON complaint_leaders(user_id);
-- Complaints sent to one leader before this change
INSERT INTO complaint_leaders (complaint_id, user_id) SELECT id, direct_to FROM complaints WHERE direct_to IS NOT NULL;

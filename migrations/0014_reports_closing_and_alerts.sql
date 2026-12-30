-- Two topics that always go straight to senior leadership
INSERT OR IGNORE INTO labor_topics (slug, topic_name, topic_name_ar, heatmap_group, summary, keywords, risk_level, risk_score, legal_reference, employer_obligations, employee_rights, required_documents, recommended_actions) VALUES
('theft', 'Theft', 'السرقة', 'Management',
 'Stealing or misuse of company, customer or colleague money or property',
 'theft,steal,stole,stolen,stealing,thief,robbery,embezzle,embezzlement,سرقة,سرق,يسرق,مسروق,اختلاس',
 'high', 8,
 'Labor Law Art. 80: confirm the applicable paragraph',
 'Look into the report before taking any action
Keep the matter confidential',
 'Confidential handling of the report
Protection from retaliation',
 'Complaint statement
CCTV where available
Cash, stock or till records
Witness statements',
 'Preserve CCTV and records
Interview the employee and witnesses
Hear the person named before any decision'),
('sexual-harassment', 'Sexual harassment', 'التحرش الجنسي', 'Harassment',
 'Unwanted sexual words, messages, touching or behaviour',
 'sexual harassment,sexually harassed,sexual,sexually,تحرش جنسي,تحرش جنسيا',
 'critical', 10,
 'Anti-Harassment Law (Royal Decree M/96, 1439H); Labor Law Art. 61 (respect for worker dignity)',
 'Act on harassment reports promptly
Protect the reporter from contact with the accused during the investigation
Keep the matter confidential',
 'A workplace free from harassment
Confidential handling of the report
Protection from retaliation',
 'Complaint statement
Messages, emails or recordings
Witness statements
CCTV where available',
 'Separate the parties during the investigation
Interview the employee and witnesses
Interview the accused
Preserve evidence');

-- Set while a case waits for the CHRO, who alone closes it. Holds who asked: hr, investigator, compliance or leadership.
ALTER TABLE complaints ADD COLUMN closing_from TEXT;

-- Where alerts are emailed. target is a team (hr, investigator, compliance) or one leader (user:12). Without a row, alerts go to each user's own email.
CREATE TABLE alert_emails (
  target TEXT PRIMARY KEY,
  emails TEXT NOT NULL
);

-- Specific articles the AI cites for a complaint, checked against the knowledge base. JSON array of {topic, reference, reason}.
ALTER TABLE compliance_analysis ADD COLUMN legal_basis TEXT NOT NULL DEFAULT '[]';

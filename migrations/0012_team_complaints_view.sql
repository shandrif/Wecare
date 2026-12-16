-- Everything except complaints only a senior leader can see. Dashboards, counts and escalations read this.
CREATE VIEW team_complaints AS SELECT * FROM complaints WHERE leader_only = 0;

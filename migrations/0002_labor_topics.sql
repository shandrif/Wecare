-- Starting KSA labor topics. Admins edit these in the Knowledge base screen.
-- Article references follow the Saudi Labor Law (Royal Decree M/51, 1426H) and must be
-- checked against the current official text from HRSD: the law was amended in 2025.

INSERT INTO labor_topics (slug, topic_name, heatmap_group, summary, keywords, risk_level, risk_score, legal_reference, employer_obligations, employee_rights, required_documents, recommended_actions) VALUES
('wages', 'Wages & payroll', 'Payroll',
 'Late, partial or missing salary payments and deductions without a legal basis',
 'salary,wage,wages,paid,payment,late,delay,delayed,deduction,deducted,payroll,unpaid,allowance,wps,bank',
 'high', 8,
 'Labor Law Arts. 90-94 (payment of wages, permitted deductions); Wage Protection System (WPS)',
 'Pay wages on the due date through the Wage Protection System
Make deductions only where the law or a court allows them
Keep payroll records for every pay period',
 'Receive the full agreed wage on time
Receive a statement of wages and deductions',
 'Payroll records
Bank transfer confirmations
WPS data
Employment contract
Attendance reports',
 'Compare WPS data with the contract wage
Confirm the reason for any deduction
Interview payroll and the line manager
Arrange back-payment if wages are owed'),

('overtime', 'Overtime', 'Payroll',
 'Hours worked beyond the legal daily or weekly limit without the required overtime pay',
 'overtime,extra hours,extra time,long hours,weekend work,after hours,48 hours,unpaid hours',
 'high', 7,
 'Labor Law Art. 98 (working hours), Art. 107 (overtime pay)',
 'Keep working hours within legal limits
Pay overtime at the hourly wage plus 50% of the basic wage
Record overtime hours',
 'Be paid for every overtime hour
Refuse hours above legal limits outside permitted exceptions',
 'Attendance reports
Timesheets
Overtime approvals
Payroll records
Employment contract',
 'Reconcile attendance with payroll
Check who approved the overtime
Interview the line manager
Calculate any overtime owed'),

('annual-leave', 'Annual leave', 'Leave',
 'Refused, cancelled or unpaid annual leave, or a wrong leave balance',
 'leave,vacation,holiday,annual leave,time off,leave balance,leave request,refused leave,cancelled leave',
 'medium', 5,
 'Labor Law Art. 109 (annual leave entitlement), Art. 111 (pay for unused leave)',
 'Grant at least 21 days of paid annual leave, 30 days after five years of continuous service
Schedule leave so it is actually taken
Pay unused leave when employment ends',
 'Take paid annual leave every year
Receive payment for unused leave at the end of service',
 'Leave requests
Leave balance
Employment contract
Leave policy',
 'Verify leave eligibility
Review leave history
Interview the manager who refused the request
Agree leave dates in writing'),

('sick-leave', 'Sick leave', 'Leave',
 'Medical leave refused, unpaid or held against the employee',
 'sick,sick leave,medical,illness,hospital,doctor,medical certificate,injury leave',
 'medium', 5,
 'Labor Law Art. 117 (sick leave and pay)',
 'Accept valid medical certificates
Pay sick leave at the legal rate
Do not penalise the employee for approved sick leave',
 'Paid sick leave on a medical certificate: 30 days full pay, 60 days at three quarters, then 30 days unpaid within a year',
 'Medical certificates
Leave records
Payroll records
Attendance reports',
 'Check certificates against leave records
Confirm sick pay was calculated correctly
Interview HR and the manager'),

('end-of-service', 'End of service benefits', 'Payroll',
 'End of service award, final settlement or unused leave not paid or paid late',
 'end of service,eosb,gratuity,final settlement,resigned,resignation,last salary,clearance,final pay',
 'high', 7,
 'Labor Law Art. 84 (end of service award), Art. 85 (resignation), Art. 88 (settlement deadline)',
 'Pay half a month of wages for each of the first five years and a full month for each later year
Settle final dues within the legal deadline',
 'Receive the end of service award and final settlement on time',
 'Employment contract
Resignation or termination letter
Final settlement calculation
Payroll records',
 'Recalculate the award from contract dates and last wage
Confirm the settlement date
Arrange payment of any shortfall'),

('termination', 'Termination', 'Management',
 'Dismissal without notice, without a valid reason or without due process',
 'fired,dismissed,dismissal,terminated,termination,notice period,laid off,contract ended,let go',
 'high', 8,
 'Labor Law Art. 74 (end of contract), Art. 75 (notice), Art. 77 (compensation for termination without valid reason), Art. 80 (dismissal grounds)',
 'Give written notice as the contract and law require
Terminate only for a valid reason
Give the employee a chance to respond before dismissal under Art. 80',
 'Notice or pay in lieu of notice
Compensation where termination had no valid reason',
 'Employment contract
Termination notice
Disciplinary records
Performance reviews',
 'Review the grounds for termination
Check notice and due process were followed
Interview the manager and HR
Assess compensation exposure'),

('harassment', 'Harassment', 'Harassment',
 'Sexual harassment, bullying, intimidation or humiliating treatment at work',
 'harass,harassment,harassed,sexual,touch,touched,bully,bullying,intimidate,intimidation,threat,threatened,humiliate,humiliated,insult,insulted,abuse,abused,inappropriate',
 'critical', 9,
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
Preserve evidence
Escalate to Compliance immediately'),

('discrimination', 'Discrimination', 'Management',
 'Unequal pay, promotion or treatment based on nationality, gender, religion, age or disability',
 'discriminate,discrimination,discriminated,because i am,nationality,gender,woman,women,a man,religion,too old,age discrimination,disability,racist,equal pay,promotion denied,passed over',
 'critical', 9,
 'Equal treatment provisions of the Labor Law and HRSD regulations: confirm the applicable articles',
 'Apply the same pay and promotion criteria to every employee
Document the reasons for employment decisions',
 'Equal treatment in pay, promotion and working conditions',
 'Pay and grade data for comparable roles
Promotion and hiring records
Performance reviews
Witness statements',
 'Compare treatment with comparable employees
Review the decision trail
Interview the decision makers
Escalate to Compliance'),

('safety', 'Workplace safety', 'Safety',
 'Unsafe conditions, missing protective equipment, injuries or unreported accidents',
 'safety,unsafe,danger,dangerous,injury,injured,accident,fire hazard,fire exit,ppe,helmet,chemical,heat stress,protective equipment,hazard,fell,fall',
 'critical', 9,
 'Labor Law Part VIII (occupational safety and health), from Art. 121',
 'Provide a safe workplace and protective equipment
Train employees on hazards
Report and record work injuries',
 'Safe working conditions and protective equipment
Treatment and compensation for work injuries',
 'Incident reports
Safety inspection records
Training records
Photos of the hazard
Medical reports',
 'Make the hazard safe now
Inspect the site
Interview the employee and supervisor
Record the incident
Escalate to Compliance immediately'),

('retaliation', 'Retaliation', 'Management',
 'Punishment for raising a complaint, taking leave, or acting as a witness',
 'retaliate,retaliation,retaliated,revenge,punished,punishment,because i complained,after i complained,after i reported,demoted,blacklist,blacklisted',
 'critical', 10,
 'Labor Law Art. 61 (employer conduct) and the company whistleblower policy',
 'Protect reporters and witnesses from any adverse action
Review any action taken against a reporter',
 'Raise concerns without being punished for it',
 'Original complaint
Timeline of actions taken against the employee
Performance and disciplinary records
Messages or emails',
 'Build a timeline of events before and after the complaint
Check the reason for every adverse action
Interview the manager
Escalate to Compliance immediately'),

('work-schedule', 'Work schedule', 'Management',
 'Shift changes, rest days or breaks that break policy or the contract',
 'schedule,shift,shifts,roster,rest day,day off,break,breaks,ramadan hours,working hours,timing',
 'medium', 4,
 'Labor Law Art. 98 (hours), Art. 101 (rest breaks), Art. 104 (weekly rest day)',
 'Give rest breaks and a weekly rest day
Publish schedules in advance
Apply reduced Ramadan hours where required',
 'Rest breaks, a weekly rest day and predictable hours',
 'Rosters
Attendance reports
Employment contract
Scheduling policy',
 'Review rosters against policy
Interview the scheduling manager
Correct the roster'),

('management-conduct', 'Management conduct', 'Management',
 'Unfair or disrespectful treatment by a manager that is not harassment',
 'manager,supervisor,boss,unfair,disrespect,shouting,shouted,favouritism,favoritism,micromanage,ignored',
 'medium', 5,
 'Labor Law Art. 61 (respect for worker dignity)',
 'Treat employees with respect
Give employees a way to raise concerns about managers',
 'Respectful treatment at work',
 'Complaint statement
Messages or emails
Witness statements
Performance reviews',
 'Interview the employee
Interview the manager
Interview witnesses
Agree corrective actions'),

('contract-documents', 'Contract & documents', 'Payroll',
 'Missing contract, withheld passport, unpaid iqama or work permit fees, or changed contract terms',
 'contract,passport,iqama,work permit,visa,exit re-entry,documents,signed,terms changed,recruitment fee,kafala',
 'high', 7,
 'Labor Law Art. 40 (fees the employer bears), Art. 51 (written contract); passport retention is prohibited by ministerial resolution',
 'Give the employee a written contract
Pay recruitment, iqama, work permit and renewal fees
Do not hold employee passports',
 'A copy of the signed contract
Keep their own passport',
 'Employment contract
Iqama and work permit records
Fee receipts
Passport custody records',
 'Confirm who holds the passport
Check fees were paid by the employer
Provide a copy of the contract'),

('general', 'General suggestion', 'Other',
 'Suggestions and minor process issues with no legal exposure',
 'suggestion,suggest,improve,improvement,idea,process,feedback,parking,canteen,office',
 'low', 2,
 NULL,
 'Acknowledge the suggestion and respond',
 'Be heard and receive a response',
 'Complaint statement',
 'Acknowledge the employee
Route to the owner of the process
Close with a response');

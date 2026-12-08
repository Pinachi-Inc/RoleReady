// Hard-skill terms for the in-browser keyword fallback (basicKeywords.js). Tools, systems,
// licenses and methods only, no soft skills. Grouped by the ten families of the guide pages.
const GROUPS = {
  'software-it': ['SQL', 'Python', 'JavaScript', 'TypeScript', 'Java', 'React', 'Node.js', 'AWS', 'Azure', 'Docker', 'Kubernetes', 'Git', 'REST API', 'CI/CD', 'Linux', 'Terraform', 'PostgreSQL', 'MongoDB', 'Agile', 'Scrum'],
  'product-design': ['Figma', 'Jira', 'roadmap', 'user research', 'wireframes', 'prototyping', 'A/B testing', 'Sketch', 'Adobe Creative Cloud', 'Photoshop', 'Illustrator', 'usability testing', 'Confluence', 'product requirements', 'design system', 'Amplitude', 'Mixpanel'],
  healthcare: ['BLS', 'ACLS', 'CPR', 'Epic', 'Cerner', 'HIPAA', 'EMR', 'EHR', 'telemetry', 'triage', 'IV therapy', 'patient assessment', 'medication administration', 'wound care', 'PALS', 'phlebotomy', 'charting', 'infection control'],
  sales: ['Salesforce', 'HubSpot', 'CRM', 'cold calling', 'pipeline', 'quota', 'lead generation', 'account management', 'prospecting', 'LinkedIn Sales Navigator', 'Outreach', 'Gong', 'contract negotiation', 'forecasting', 'upselling', 'inside sales'],
  marketing: ['SEO', 'SEM', 'Google Analytics', 'Google Ads', 'Meta Ads', 'email marketing', 'content marketing', 'Mailchimp', 'Marketo', 'HubSpot', 'social media', 'copywriting', 'marketing automation', 'conversion rate', 'Semrush', 'Canva'],
  finance: ['GAAP', 'QuickBooks', 'Excel', 'accounts payable', 'accounts receivable', 'general ledger', 'reconciliation', 'month-end close', 'financial reporting', 'budgeting', 'forecasting', 'SAP', 'NetSuite', 'CPA', 'variance analysis', 'audit', 'payroll', 'tax preparation'],
  operations: ['inventory management', 'forklift', 'supply chain', 'logistics', 'OSHA', 'Lean', 'Six Sigma', 'warehouse management system', 'WMS', 'ERP', 'procurement', 'quality control', 'shipping and receiving', 'cycle counts', 'scheduling', 'vendor management', 'safety compliance'],
  service: ['POS', 'point of sale', 'cash handling', 'Zendesk', 'Salesforce Service Cloud', 'ServSafe', 'food safety', 'ticketing system', 'customer service', 'call center', 'order entry', 'Microsoft Office', 'complaint resolution', 'merchandising', 'upselling'],
  education: ['IEP', 'lesson planning', 'classroom management', 'curriculum', 'differentiated instruction', 'Google Classroom', 'assessment', 'Common Core', 'special education', 'teaching certificate', 'student engagement', 'Canvas', 'parent communication', 'tutoring'],
  'hr-admin': ['SHRM-CP', 'PHR', 'HRIS', 'Workday', 'ADP', 'onboarding', 'payroll', 'benefits administration', 'applicant tracking system', 'recruiting', 'FMLA', 'Microsoft 365', 'calendar management', 'data entry', 'scheduling', 'filing', 'employee relations'],
};

export const BASIC_TERMS = [...new Set(Object.values(GROUPS).flat())];
export const BASIC_TERM_GROUPS = GROUPS;

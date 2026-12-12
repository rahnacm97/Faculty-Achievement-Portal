import {
  GraduationCap,
  FileText,
  BookOpen,
  Presentation,
  Trophy,
  ShieldCheck,
  BadgeCheck,
  Handshake,
  Users,
  FlaskConical,
  Microscope,
  Building2,
  Lightbulb,
  Landmark,
  Mic,
  Sparkles,
  Award,
} from 'lucide-react';

export const ICON_MAP = {
  GraduationCap,
  FileText,
  BookOpen,
  Presentation,
  Trophy,
  ShieldCheck,
  BadgeCheck,
  Handshake,
  Users,
  FlaskConical,
  Microscope,
  Building2,
  Lightbulb,
  Landmark,
  Mic,
  Sparkles,
  Award,
};

export function getCategoryIcon(iconName) {
  return ICON_MAP[iconName] || Award;
}

export const STATUS_STYLES = {
  'Not Started': {
    badge: 'bg-slate-100 text-slate-700 border-slate-200',
    dot: 'bg-slate-400',
  },
  Draft: {
    badge: 'bg-amber-50 text-amber-700 border-amber-200',
    dot: 'bg-amber-500',
  },
  Submitted: {
    badge: 'bg-teal-50 text-teal-700 border-teal-200',
    dot: 'bg-teal-500',
  },
  'Under Review': {
    badge: 'bg-sky-50 text-sky-700 border-sky-200',
    dot: 'bg-sky-500',
  },
  Approved: {
    badge: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    dot: 'bg-emerald-500',
  },
  Rejected: {
    badge: 'bg-rose-50 text-rose-700 border-rose-200',
    dot: 'bg-rose-500',
  },
};

export const DESIGNATION_OPTIONS = [
  'Professor',
  'Associate Professor',
  'Assistant Professor',
  'Professor of Practice',
  'Adjunct Faculty',
  'Lecturer',
  'Research Faculty',
  'Head of Department',
  'Dean',
];

export const CATEGORY_FORM_CONFIG = {
  'academic-achievements': {
    documentLabel: 'Supporting Document',
    fields: [
      { name: 'achievementTitle', label: 'Achievement Title', type: 'text', required: true, placeholder: 'e.g., Best PhD Thesis Award' },
      { name: 'achievementType', label: 'Achievement Type', type: 'text', required: true, placeholder: 'e.g., Fellowship / Academic Honor / Rank' },
      { name: 'organizingInstitution', label: 'Organizing Institution', type: 'text', required: true, placeholder: 'e.g., IIT Madras' },
      { name: 'date', label: 'Date', type: 'date', required: true },
      { name: 'achievementDescription', label: 'Achievement Description', type: 'textarea', required: true, fullWidth: true, placeholder: 'Describe the academic achievement and significance...' },
    ],
  },
  'research-publications': {
    documentLabel: 'Supporting Document (Paper PDF / Acceptance / Indexing Proof)',
    fields: [
      { name: 'paperTitle', label: 'Paper Title', type: 'text', required: true, fullWidth: true, placeholder: 'Full title of the published paper' },
      { name: 'journalOrConferenceName', label: 'Journal / Conference Name', type: 'text', required: true, placeholder: 'e.g., IEEE Access' },
      { name: 'publicationType', label: 'Publication Type', type: 'select', required: true, options: ['Journal', 'Conference'] },
      { name: 'authors', label: 'Authors', type: 'text', required: true, placeholder: 'e.g., Dr. A. Kumar, Dr. B. Rao' },
      { name: 'publisher', label: 'Publisher', type: 'text', required: true, placeholder: 'e.g., IEEE / Springer / Elsevier' },
      { name: 'publicationDate', label: 'Publication Date', type: 'date', required: true },
      { name: 'indexing', label: 'Indexing', type: 'select', required: true, options: ['SCI', 'Scopus', 'Web of Science', 'Others'] },
      { name: 'doi', label: 'DOI', type: 'text', required: false, placeholder: 'e.g., 10.1109/ACCESS.2026.123456' },
      { name: 'issnOrIsbn', label: 'ISSN / ISBN', type: 'text', required: false, placeholder: 'e.g., 2169-3536' },
      { name: 'publicationLink', label: 'Publication Link', type: 'url', required: false, placeholder: 'https://...' },
    ],
  },
  'book-publications': {
    documentLabel: 'Supporting Document (Cover / Title Page / ISBN Proof)',
    fields: [
      { name: 'publicationType', label: 'Publication Type', type: 'select', required: true, options: ['Book', 'Book Chapter'] },
      { name: 'bookTitle', label: 'Book Title', type: 'text', required: true, placeholder: 'Title of the book' },
      { name: 'chapterTitle', label: 'Chapter Title', type: 'text', required: false, placeholder: 'Required if Book Chapter' },
      { name: 'authorNames', label: 'Author Names', type: 'text', required: true, placeholder: 'All author names in order' },
      { name: 'publisher', label: 'Publisher', type: 'text', required: true, placeholder: 'e.g., CRC Press / Springer' },
      { name: 'isbn', label: 'ISBN', type: 'text', required: true, placeholder: 'e.g., 978-3-16-148410-0' },
      { name: 'publicationDate', label: 'Publication Date', type: 'date', required: true },
    ],
  },
  'fdp-workshop-conference': {
    documentLabel: 'Supporting Certificate',
    fields: [
      { name: 'programmeTitle', label: 'Programme Title', type: 'text', required: true, fullWidth: true, placeholder: 'Name of the FDP / Workshop / Conference' },
      { name: 'programmeType', label: 'Programme Type', type: 'text', required: true, placeholder: 'e.g., FDP / STTP / Workshop / Conference' },
      { name: 'organizingInstitution', label: 'Organizing Institution', type: 'text', required: true, placeholder: 'e.g., NIT Trichy' },
      { name: 'duration', label: 'Duration', type: 'text', required: true, placeholder: 'e.g., 5 Days / 2 Weeks' },
      { name: 'startDate', label: 'Start Date', type: 'date', required: true },
      { name: 'endDate', label: 'End Date', type: 'date', required: true },
      { name: 'mode', label: 'Mode', type: 'select', required: true, options: ['Online', 'Offline'] },
      { name: 'role', label: 'Role', type: 'select', required: true, options: ['Participant', 'Coordinator', 'Organizer'] },
    ],
  },
  'awards-recognitions': {
    documentLabel: 'Supporting Certificate',
    fields: [
      { name: 'awardTitle', label: 'Award Title', type: 'text', required: true, placeholder: 'e.g., Best Researcher Award' },
      { name: 'awardedBy', label: 'Awarded By', type: 'text', required: true, placeholder: 'Issuing body or organization' },
      { name: 'awardCategory', label: 'Award Category', type: 'text', required: true, placeholder: 'e.g., National / International / Institutional' },
      { name: 'date', label: 'Date', type: 'date', required: true },
      { name: 'description', label: 'Description', type: 'textarea', required: true, fullWidth: true, placeholder: 'Brief details of the award or recognition' },
    ],
  },
  'patents-copyright': {
    documentLabel: 'Supporting Document (Filing Receipt / Certificate)',
    fields: [
      { name: 'title', label: 'Title', type: 'text', required: true, fullWidth: true, placeholder: 'Title of Patent or Copyright' },
      { name: 'type', label: 'Type', type: 'select', required: true, options: ['Patent', 'Copyright'] },
      { name: 'patentOrCopyrightNumber', label: 'Patent / Copyright Number', type: 'text', required: true, placeholder: 'Application / Registration Number' },
      { name: 'status', label: 'Status', type: 'select', required: true, options: ['Filed', 'Published', 'Granted', 'Registered'] },
      { name: 'applicationDate', label: 'Application Date', type: 'date', required: true },
      { name: 'registrationDate', label: 'Registration Date', type: 'date', required: false },
      { name: 'inventorNames', label: 'Inventor Names', type: 'text', required: true, fullWidth: true, placeholder: 'Names of all inventors / authors' },
    ],
  },
  'professional-certifications': {
    documentLabel: 'Supporting Certificate',
    fields: [
      { name: 'certificationName', label: 'Certification Name', type: 'text', required: true, placeholder: 'e.g., AWS Solutions Architect / NPTEL Elite' },
      { name: 'issuingOrganization', label: 'Issuing Organization', type: 'text', required: true, placeholder: 'e.g., NPTEL / Coursera / AWS / Cisco' },
      { name: 'certificationId', label: 'Certification ID', type: 'text', required: true, placeholder: 'Credential / Certificate ID' },
      { name: 'certificationDate', label: 'Certification Date', type: 'date', required: true },
      { name: 'validity', label: 'Validity', type: 'text', required: false, placeholder: 'e.g., Lifetime / Valid till Dec 2028' },
    ],
  },
  mou: {
    documentLabel: 'Supporting Document (Signed MoU Copy)',
    fields: [
      { name: 'organizationName', label: 'Organization Name', type: 'text', required: true, placeholder: 'Partner industry or organization name' },
      { name: 'institutionName', label: 'Institution Name', type: 'text', required: true, placeholder: 'Department / College name' },
      { name: 'dateOfSigning', label: 'Date of Signing', type: 'date', required: true },
      { name: 'validityPeriod', label: 'Validity Period', type: 'text', required: true, placeholder: 'e.g., 3 Years (2026–2029)' },
      { name: 'facultyRole', label: 'Faculty Role', type: 'text', required: true, placeholder: 'e.g., MoU Coordinator / Signatory Lead' },
      { name: 'purposeOfMou', label: 'Purpose of MoU', type: 'textarea', required: true, fullWidth: true, placeholder: 'Scope and objectives of the MoU' },
    ],
  },
  'professional-memberships': {
    documentLabel: 'Supporting Document (Membership Card / Certificate)',
    fields: [
      { name: 'professionalOrganization', label: 'Professional Organization', type: 'text', required: true, placeholder: 'e.g., IEEE / ACM / ISTE / CSI' },
      { name: 'membershipType', label: 'Membership Type', type: 'text', required: true, placeholder: 'e.g., Senior Member / Life Member' },
      { name: 'membershipId', label: 'Membership ID', type: 'text', required: true, placeholder: 'Membership number' },
      { name: 'joiningDate', label: 'Joining Date', type: 'date', required: true },
      { name: 'validity', label: 'Validity', type: 'text', required: false, placeholder: 'e.g., Lifetime / Annual (2027)' },
    ],
  },
  'research-projects-consultancy': {
    documentLabel: 'Supporting Document (Sanction Letter / Agreement)',
    fields: [
      { name: 'projectTitle', label: 'Project Title', type: 'text', required: true, fullWidth: true, placeholder: 'Full title of the research or consultancy project' },
      { name: 'fundingAgency', label: 'Funding Agency / Organization', type: 'text', required: true, placeholder: 'e.g., DST-SERB / AICTE / Industry Client' },
      { name: 'principalInvestigator', label: 'Principal Investigator', type: 'text', required: true, placeholder: 'Name of PI' },
      { name: 'coInvestigators', label: 'Co-Investigators', type: 'text', required: false, placeholder: 'Names of Co-PIs (if any)' },
      { name: 'projectAmount', label: 'Project Amount', type: 'text', required: true, placeholder: 'e.g., Rs. 15,00,000' },
      { name: 'projectDuration', label: 'Project Duration', type: 'text', required: true, placeholder: 'e.g., 24 Months' },
      { name: 'startDate', label: 'Start Date', type: 'date', required: true },
      { name: 'endDate', label: 'End Date', type: 'date', required: false },
      { name: 'projectStatus', label: 'Project Status', type: 'select', required: true, options: ['Submitted', 'Ongoing', 'Completed'] },
    ],
  },
  'research-guidance-phd': {
    documentLabel: 'Supporting Document (Registration / Viva Order)',
    fields: [
      { name: 'researchScholarName', label: 'Research Scholar Name', type: 'text', required: true, placeholder: 'Full name of scholar' },
      { name: 'researchTitle', label: 'Research Title', type: 'text', required: true, fullWidth: true, placeholder: 'Thesis / research topic title' },
      { name: 'university', label: 'University', type: 'text', required: true, placeholder: 'Affiliated university name' },
      { name: 'roleOfFaculty', label: 'Role of Faculty', type: 'select', required: true, options: ['Supervisor', 'Co-Supervisor'] },
      { name: 'researchStatus', label: 'Research Status', type: 'select', required: true, options: ['Ongoing', 'Thesis Submitted', 'Awarded'] },
      { name: 'registrationDate', label: 'Registration Date', type: 'date', required: true },
      { name: 'completionDate', label: 'Completion Date', type: 'date', required: false },
    ],
  },
  'industry-interaction': {
    documentLabel: 'Supporting Document (Letter / Report / Photos)',
    fields: [
      { name: 'organizationName', label: 'Organization Name', type: 'text', required: true, placeholder: 'Industry or company name' },
      { name: 'interactionType', label: 'Interaction Type', type: 'text', required: true, placeholder: 'e.g., Industrial Visit / Internship / Expert Talk' },
      { name: 'programmeTitle', label: 'Programme Title', type: 'text', required: true, placeholder: 'Title of the interaction / activity' },
      { name: 'date', label: 'Date', type: 'date', required: true },
      { name: 'numberOfParticipants', label: 'Number of Participants', type: 'number', required: false, placeholder: 'e.g., 60' },
      { name: 'description', label: 'Description', type: 'textarea', required: true, fullWidth: true, placeholder: 'Outcomes and summary of the interaction' },
    ],
  },
  'teaching-learning': {
    documentLabel: 'Supporting Document (E-Content / Manual / Link Proof)',
    fields: [
      { name: 'contributionTitle', label: 'Contribution Title', type: 'text', required: true, placeholder: 'e.g., Interactive Lab Manual / MOOC Module' },
      { name: 'contributionType', label: 'Contribution Type', type: 'text', required: true, placeholder: 'e.g., Innovative Pedagogy / E-Content / Curriculum' },
      { name: 'courseOrSubject', label: 'Course / Subject', type: 'text', required: true, placeholder: 'e.g., CS301 Data Structures' },
      { name: 'dateOrDuration', label: 'Date / Duration', type: 'text', required: true, placeholder: 'e.g., Aug 2026 – Nov 2026' },
      { name: 'description', label: 'Description', type: 'textarea', required: true, fullWidth: true, placeholder: 'Describe the teaching-learning contribution and impact' },
    ],
  },
  'institutional-administrative': {
    documentLabel: 'Supporting Document (Appointment Order / Circular)',
    fields: [
      { name: 'contributionTitle', label: 'Contribution Title', type: 'text', required: true, placeholder: 'e.g., NAAC Criteria Coordinator' },
      { name: 'committeeOrDepartment', label: 'Committee / Department', type: 'text', required: true, placeholder: 'e.g., IQAC / Examination Cell / CSE' },
      { name: 'role', label: 'Role', type: 'text', required: true, placeholder: 'e.g., Coordinator / Member / Convener' },
      { name: 'startDate', label: 'Start Date', type: 'date', required: true },
      { name: 'endDate', label: 'End Date', type: 'date', required: false },
      { name: 'responsibilityDescription', label: 'Responsibility Description', type: 'textarea', required: true, fullWidth: true, placeholder: 'Key duties and institutional contributions' },
    ],
  },
  'resource-person': {
    documentLabel: 'Supporting Invitation / Certificate',
    fields: [
      { name: 'programmeTitle', label: 'Programme Title', type: 'text', required: true, placeholder: 'Event or workshop name' },
      { name: 'topic', label: 'Topic', type: 'text', required: true, placeholder: 'Talk or session topic delivered' },
      { name: 'institutionOrOrganization', label: 'Institution / Organization', type: 'text', required: true, placeholder: 'Host institution' },
      { name: 'date', label: 'Date', type: 'date', required: true },
      { name: 'role', label: 'Role', type: 'text', required: true, placeholder: 'e.g., Keynote Speaker / Resource Person / Guest Lecturer' },
      { name: 'programmeType', label: 'Programme Type', type: 'text', required: true, placeholder: 'e.g., FDP / Seminar / Webinar / Workshop' },
    ],
  },
  other: {
    documentLabel: 'Supporting Document',
    fields: [
      { name: 'achievementTitle', label: 'Achievement Title', type: 'text', required: true, placeholder: 'Title of the achievement' },
      { name: 'achievementCategory', label: 'Achievement Category', type: 'text', required: true, placeholder: 'Specify custom category or domain' },
      { name: 'date', label: 'Date', type: 'date', required: true },
      { name: 'description', label: 'Description', type: 'textarea', required: true, fullWidth: true, placeholder: 'Provide complete details of your achievement' },
    ],
  },
};

export function createEmptyEntry(slug, formFields = null) {
  const cfg = CATEGORY_FORM_CONFIG[slug];
  const fields = Array.isArray(formFields) && formFields.length > 0 ? formFields : cfg?.fields || [];
  const entryId =
    typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID()
      : `entry-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

  const entry = { entryId, attachments: [] };
  fields.forEach((f) => {
    entry[f.name] = f.type === 'checkbox' || f.type === 'file' ? [] : '';
  });
  return entry;
}

export function getEntryDisplayTitle(entry = {}, formFields = []) {
  const firstTextKey = Array.isArray(formFields)
    ? formFields.find((f) => ['text', 'textarea'].includes(f.type))?.name
    : null;

  return (
    entry.paperTitle ||
    entry.achievementTitle ||
    entry.bookTitle ||
    entry.programmeTitle ||
    entry.awardTitle ||
    entry.title ||
    entry.certificationName ||
    entry.organizationName ||
    entry.professionalOrganization ||
    entry.projectTitle ||
    entry.researchTitle ||
    entry.contributionTitle ||
    entry.topic ||
    (firstTextKey && entry[firstTextKey]) ||
    'Achievement Entry'
  );
}


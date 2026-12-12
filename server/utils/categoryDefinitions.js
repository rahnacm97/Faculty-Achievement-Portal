const { z } = require('zod');

const nonEmpty = (label) => z.string({ required_error: `${label} is required` }).trim().min(1, `${label} is required`);
const optionalStr = () => z.string().trim().optional().default('');

const CATEGORIES_SEED = [
  {
    categoryName: 'Academic Achievements',
    slug: 'academic-achievements',
    categoryDescription: 'Academic honors, fellowships, university ranks, or scholarly milestones.',
    categoryIcon: 'GraduationCap',
    displayOrder: 1,
  },
  {
    categoryName: 'Research Publications',
    slug: 'research-publications',
    categoryDescription: 'Peer-reviewed journal articles and conference research papers.',
    categoryIcon: 'FileText',
    displayOrder: 2,
  },
  {
    categoryName: 'Book / Book Chapter Publications',
    slug: 'book-publications',
    categoryDescription: 'Authored or edited books and contributed book chapters with ISBN.',
    categoryIcon: 'BookOpen',
    displayOrder: 3,
  },
  {
    categoryName: 'FDP / Workshop / Conference Participation',
    slug: 'fdp-workshop-conference',
    categoryDescription: 'Faculty development programs, STTPs, workshops, and conferences attended or organized.',
    categoryIcon: 'Presentation',
    displayOrder: 4,
  },
  {
    categoryName: 'Awards and Recognitions',
    slug: 'awards-recognitions',
    categoryDescription: 'Institutional, national, or international awards, honors, and recognitions.',
    categoryIcon: 'Trophy',
    displayOrder: 5,
  },
  {
    categoryName: 'Patents / Copyright',
    slug: 'patents-copyright',
    categoryDescription: 'Patents filed, published, or granted and registered copyrights.',
    categoryIcon: 'ShieldCheck',
    displayOrder: 6,
  },
  {
    categoryName: 'Professional Certifications',
    slug: 'professional-certifications',
    categoryDescription: 'Industry, NPTEL, Coursera, or recognized technical certifications.',
    categoryIcon: 'BadgeCheck',
    displayOrder: 7,
  },
  {
    categoryName: 'MoU',
    slug: 'mou',
    categoryDescription: 'Memoranda of Understanding signed with industry or academic partners.',
    categoryIcon: 'Handshake',
    displayOrder: 8,
  },
  {
    categoryName: 'Professional Memberships',
    slug: 'professional-memberships',
    categoryDescription: 'Active memberships in IEEE, ACM, ISTE, CSI, IEI, and other bodies.',
    categoryIcon: 'Users',
    displayOrder: 9,
  },
  {
    categoryName: 'Research Projects and Consultancy',
    slug: 'research-projects-consultancy',
    categoryDescription: 'Funded research grants, sponsored projects, and consultancy assignments.',
    categoryIcon: 'FlaskConical',
    displayOrder: 10,
  },
  {
    categoryName: 'Research Guidance and PhD Supervisions',
    slug: 'research-guidance-phd',
    categoryDescription: 'PhD scholars supervised, ongoing doctoral research, and degrees awarded.',
    categoryIcon: 'Microscope',
    displayOrder: 11,
  },
  {
    categoryName: 'Industry and Professional Interaction',
    slug: 'industry-interaction',
    categoryDescription: 'Industrial visits, expert talks arranged, internships, and industry collaborations.',
    categoryIcon: 'Building2',
    displayOrder: 12,
  },
  {
    categoryName: 'Teaching-Learning and Academic Contributions',
    slug: 'teaching-learning',
    categoryDescription: 'Innovative pedagogy, e-content, lab manuals, MOOCs, and curriculum design.',
    categoryIcon: 'Lightbulb',
    displayOrder: 13,
  },
  {
    categoryName: 'Institutional and Administrative Contributions',
    slug: 'institutional-administrative',
    categoryDescription: 'Committee memberships, NAAC/NBA coordination, and institutional responsibilities.',
    categoryIcon: 'Landmark',
    displayOrder: 14,
  },
  {
    categoryName: 'Resource Person / Invited Speaker',
    slug: 'resource-person',
    categoryDescription: 'Keynote addresses, guest lectures, and sessions delivered as resource person.',
    categoryIcon: 'Mic',
    displayOrder: 15,
  },
  {
    categoryName: 'Other',
    slug: 'other',
    categoryDescription: 'Any other notable academic, research, or professional achievement.',
    categoryIcon: 'Sparkles',
    displayOrder: 16,
  },
];

const CATEGORY_ENTRY_SCHEMAS = {
  'academic-achievements': z.object({
    entryId: nonEmpty('Entry ID'),
    achievementTitle: nonEmpty('Achievement Title'),
    achievementDescription: nonEmpty('Achievement Description'),
    achievementType: nonEmpty('Achievement Type'),
    organizingInstitution: nonEmpty('Organizing Institution'),
    date: nonEmpty('Date'),
    attachments: z.array(z.string()).optional().default([]),
  }),
  'research-publications': z.object({
    entryId: nonEmpty('Entry ID'),
    paperTitle: nonEmpty('Paper Title'),
    journalOrConferenceName: nonEmpty('Journal / Conference Name'),
    publicationType: z.enum(['Journal', 'Conference'], { required_error: 'Publication Type is required' }),
    authors: nonEmpty('Authors'),
    doi: optionalStr(),
    issnOrIsbn: optionalStr(),
    publisher: nonEmpty('Publisher'),
    publicationDate: nonEmpty('Publication Date'),
    indexing: z.enum(['SCI', 'Scopus', 'Web of Science', 'Others'], { required_error: 'Indexing is required' }),
    publicationLink: optionalStr(),
    attachments: z.array(z.string()).optional().default([]),
  }),
  'book-publications': z.object({
    entryId: nonEmpty('Entry ID'),
    bookTitle: nonEmpty('Book Title'),
    chapterTitle: optionalStr(),
    publisher: nonEmpty('Publisher'),
    isbn: nonEmpty('ISBN'),
    authorNames: nonEmpty('Author Names'),
    publicationDate: nonEmpty('Publication Date'),
    publicationType: z.enum(['Book', 'Book Chapter'], { required_error: 'Publication Type is required' }),
    attachments: z.array(z.string()).optional().default([]),
  }),
  'fdp-workshop-conference': z.object({
    entryId: nonEmpty('Entry ID'),
    programmeTitle: nonEmpty('Programme Title'),
    programmeType: nonEmpty('Programme Type'),
    organizingInstitution: nonEmpty('Organizing Institution'),
    duration: nonEmpty('Duration'),
    startDate: nonEmpty('Start Date'),
    endDate: nonEmpty('End Date'),
    mode: z.enum(['Online', 'Offline'], { required_error: 'Mode is required' }),
    role: z.enum(['Participant', 'Coordinator', 'Organizer'], { required_error: 'Role is required' }),
    attachments: z.array(z.string()).optional().default([]),
  }),
  'awards-recognitions': z.object({
    entryId: nonEmpty('Entry ID'),
    awardTitle: nonEmpty('Award Title'),
    awardedBy: nonEmpty('Awarded By'),
    awardCategory: nonEmpty('Award Category'),
    date: nonEmpty('Date'),
    description: nonEmpty('Description'),
    attachments: z.array(z.string()).optional().default([]),
  }),
  'patents-copyright': z.object({
    entryId: nonEmpty('Entry ID'),
    title: nonEmpty('Title'),
    patentOrCopyrightNumber: nonEmpty('Patent / Copyright Number'),
    type: z.enum(['Patent', 'Copyright'], { required_error: 'Type is required' }),
    applicationDate: nonEmpty('Application Date'),
    registrationDate: optionalStr(),
    status: nonEmpty('Status'),
    inventorNames: nonEmpty('Inventor Names'),
    attachments: z.array(z.string()).optional().default([]),
  }),
  'professional-certifications': z.object({
    entryId: nonEmpty('Entry ID'),
    certificationName: nonEmpty('Certification Name'),
    issuingOrganization: nonEmpty('Issuing Organization'),
    certificationDate: nonEmpty('Certification Date'),
    validity: optionalStr(),
    certificationId: nonEmpty('Certification ID'),
    attachments: z.array(z.string()).optional().default([]),
  }),
  mou: z.object({
    entryId: nonEmpty('Entry ID'),
    organizationName: nonEmpty('Organization Name'),
    institutionName: nonEmpty('Institution Name'),
    purposeOfMou: nonEmpty('Purpose of MoU'),
    dateOfSigning: nonEmpty('Date of Signing'),
    validityPeriod: nonEmpty('Validity Period'),
    facultyRole: nonEmpty('Faculty Role'),
    attachments: z.array(z.string()).optional().default([]),
  }),
  'professional-memberships': z.object({
    entryId: nonEmpty('Entry ID'),
    professionalOrganization: nonEmpty('Professional Organization'),
    membershipType: nonEmpty('Membership Type'),
    membershipId: nonEmpty('Membership ID'),
    joiningDate: nonEmpty('Joining Date'),
    validity: optionalStr(),
    attachments: z.array(z.string()).optional().default([]),
  }),
  'research-projects-consultancy': z.object({
    entryId: nonEmpty('Entry ID'),
    projectTitle: nonEmpty('Project Title'),
    fundingAgency: nonEmpty('Funding Agency / Organization'),
    principalInvestigator: nonEmpty('Principal Investigator'),
    coInvestigators: optionalStr(),
    projectAmount: nonEmpty('Project Amount'),
    projectDuration: nonEmpty('Project Duration'),
    startDate: nonEmpty('Start Date'),
    endDate: optionalStr(),
    projectStatus: nonEmpty('Project Status'),
    attachments: z.array(z.string()).optional().default([]),
  }),
  'research-guidance-phd': z.object({
    entryId: nonEmpty('Entry ID'),
    researchScholarName: nonEmpty('Research Scholar Name'),
    researchTitle: nonEmpty('Research Title'),
    university: nonEmpty('University'),
    researchStatus: nonEmpty('Research Status'),
    registrationDate: nonEmpty('Registration Date'),
    completionDate: optionalStr(),
    roleOfFaculty: nonEmpty('Role of Faculty'),
    attachments: z.array(z.string()).optional().default([]),
  }),
  'industry-interaction': z.object({
    entryId: nonEmpty('Entry ID'),
    organizationName: nonEmpty('Organization Name'),
    interactionType: nonEmpty('Interaction Type'),
    programmeTitle: nonEmpty('Programme Title'),
    date: nonEmpty('Date'),
    numberOfParticipants: z.union([z.string(), z.number()]).optional().default(''),
    description: nonEmpty('Description'),
    attachments: z.array(z.string()).optional().default([]),
  }),
  'teaching-learning': z.object({
    entryId: nonEmpty('Entry ID'),
    contributionTitle: nonEmpty('Contribution Title'),
    contributionType: nonEmpty('Contribution Type'),
    courseOrSubject: nonEmpty('Course / Subject'),
    description: nonEmpty('Description'),
    dateOrDuration: nonEmpty('Date / Duration'),
    attachments: z.array(z.string()).optional().default([]),
  }),
  'institutional-administrative': z.object({
    entryId: nonEmpty('Entry ID'),
    contributionTitle: nonEmpty('Contribution Title'),
    committeeOrDepartment: nonEmpty('Committee / Department'),
    role: nonEmpty('Role'),
    responsibilityDescription: nonEmpty('Responsibility Description'),
    startDate: nonEmpty('Start Date'),
    endDate: optionalStr(),
    attachments: z.array(z.string()).optional().default([]),
  }),
  'resource-person': z.object({
    entryId: nonEmpty('Entry ID'),
    programmeTitle: nonEmpty('Programme Title'),
    topic: nonEmpty('Topic'),
    institutionOrOrganization: nonEmpty('Institution / Organization'),
    date: nonEmpty('Date'),
    role: nonEmpty('Role'),
    programmeType: nonEmpty('Programme Type'),
    attachments: z.array(z.string()).optional().default([]),
  }),
  other: z.object({
    entryId: nonEmpty('Entry ID'),
    achievementTitle: nonEmpty('Achievement Title'),
    achievementCategory: nonEmpty('Achievement Category'),
    description: nonEmpty('Description'),
    date: nonEmpty('Date'),
    attachments: z.array(z.string()).optional().default([]),
  }),
};

function validateDynamicFormEntries(formFields, entries, isDraft) {
  if (isDraft) {
    const normalized = entries.map((entry, idx) => ({
      ...entry,
      entryId: entry?.entryId || `draft-${Date.now()}-${idx}`,
      attachments: Array.isArray(entry?.attachments) ? entry.attachments : [],
    }));
    return { valid: true, data: normalized };
  }

  const errors = [];
  const parsedEntries = entries.map((entry, index) => {
    const clean = {
      ...entry,
      entryId: entry?.entryId || `entry-${Date.now()}-${index}`,
      attachments: Array.isArray(entry?.attachments) ? entry.attachments : [],
    };

    for (const field of formFields) {
      const val = clean[field.name];
      if (field.type === 'checkbox') {
        const arr = Array.isArray(val) ? val : [];
        if (field.required && arr.length === 0) {
          errors.push(`Entry ${index + 1}: Please select at least one option for ${field.label}`);
        }
        clean[field.name] = arr;
      } else if (field.type === 'file') {
        const arr = Array.isArray(val) ? val : [];
        if (field.required && arr.length === 0) {
          errors.push(`Entry ${index + 1}: Please upload a file for ${field.label}`);
        }
        clean[field.name] = arr;
      } else {
        const strVal = val === undefined || val === null ? '' : String(val).trim();
        if (field.required && !strVal) {
          errors.push(`Entry ${index + 1}: ${field.label} is required`);
        }
        if (field.type === 'url' && strVal) {
          try {
            new URL(strVal);
          } catch {
            errors.push(`Entry ${index + 1}: ${field.label} must be a valid URL`);
          }
        }
        clean[field.name] = strVal;
      }
    }
    return clean;
  });

  if (errors.length > 0) {
    return { valid: false, errors };
  }
  return { valid: true, data: parsedEntries };
}

function validateCategoryEntries(slug, entries, isDraft = false, formFields = null) {
  if (!Array.isArray(entries)) {
    return { valid: false, errors: ['Entries must be an array'] };
  }
  if (!isDraft && entries.length === 0) {
    return { valid: false, errors: ['At least one achievement entry is required before submitting'] };
  }

  // Prefer Admin-configured dynamic formFields on AchievementCategory when available
  if (Array.isArray(formFields) && formFields.length > 0) {
    return validateDynamicFormEntries(formFields, entries, isDraft);
  }

  const schema = CATEGORY_ENTRY_SCHEMAS[slug];
  if (!schema) {
    if (!isDraft) {
      const hasEmpty = entries.some((e) => !e || Object.keys(e).length === 0);
      if (hasEmpty) return { valid: false, errors: ['Entries cannot be empty'] };
    }
    return { valid: true, data: entries };
  }

  if (isDraft) {
    const normalized = entries.map((entry, idx) => ({
      ...entry,
      entryId: entry?.entryId || `draft-${Date.now()}-${idx}`,
      attachments: Array.isArray(entry?.attachments) ? entry.attachments : [],
    }));
    return { valid: true, data: normalized };
  }

  const parsedEntries = [];
  const errors = [];
  entries.forEach((entry, index) => {
    const res = schema.safeParse(entry);
    if (!res.success) {
      const msgs = res.error.issues.map((i) => `Entry ${index + 1}: ${i.message}`);
      errors.push(...msgs);
    } else {
      parsedEntries.push(res.data);
    }
  });

  if (errors.length > 0) {
    return { valid: false, errors };
  }
  return { valid: true, data: parsedEntries };
}

function summarizeEntry(slug, entry = {}, formFields = []) {
  const firstTextKey = Array.isArray(formFields)
    ? formFields.find((f) => ['text', 'textarea'].includes(f.type))?.name
    : null;

  const title =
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
    'Untitled Achievement';

  const date =
    entry.publicationDate ||
    entry.date ||
    entry.startDate ||
    entry.applicationDate ||
    entry.certificationDate ||
    entry.dateOfSigning ||
    entry.joiningDate ||
    entry.registrationDate ||
    entry.dateOrDuration ||
    '';

  const labelMap = new Map((formFields || []).map((f) => [f.name, f.label]));
  const fileFieldNames = new Set((formFields || []).filter((f) => f.type === 'file').map((f) => f.name));

  const ignoreKeys = new Set(['entryId', 'attachments']);
  const details = Object.entries(entry)
    .filter(([k, v]) => {
      if (ignoreKeys.has(k) || fileFieldNames.has(k)) return false;
      if (Array.isArray(v)) return v.length > 0;
      return v !== undefined && v !== null && String(v).trim() !== '';
    })
    .map(([k, v]) => {
      const label =
        labelMap.get(k) ||
        k.replace(/([A-Z])/g, ' $1').replace(/^./, (s) => s.toUpperCase());
      const formatted = Array.isArray(v) ? v.join(', ') : v;
      return `${label}: ${formatted}`;
    })
    .join(' | ');

  return { title, date, details };
}

const DEPARTMENTS_SEED = [
  { name: 'Computer Science and Engineering', code: 'CSE', displayOrder: 1 },
  { name: 'Information Technology', code: 'IT', displayOrder: 2 },
  { name: 'Electronics and Communication Engineering', code: 'ECE', displayOrder: 3 },
  { name: 'Electrical and Electronics Engineering', code: 'EEE', displayOrder: 4 },
  { name: 'Mechanical Engineering', code: 'MECH', displayOrder: 5 },
  { name: 'Civil Engineering', code: 'CIVIL', displayOrder: 6 },
  { name: 'Other', code: 'OTHER', displayOrder: 7 },
];

module.exports = {
  CATEGORIES_SEED,
  DEPARTMENTS_SEED,
  CATEGORY_ENTRY_SCHEMAS,
  validateCategoryEntries,
  summarizeEntry,
};


process.env.STORAGE_PROVIDER = 'local';

const assert = require('assert');
const http = require('http');
const crypto = require('crypto');
const mongoose = require('mongoose');
const ExcelJS = require('exceljs');
const env = require('../config/env');
const seedInitialData = require('../config/seed');
const app = require('../app');

const TEST_DB_URI = process.env.TEST_MONGODB_URI || 'mongodb://127.0.0.1:27017/faculty_achievement_portal_test';

function solveChallenge(question) {
  const match = question.match(/(\d+)\s*\+\s*(\d+)/);
  if (!match) throw new Error(`Unexpected captcha question: ${question}`);
  return String(Number(match[1]) + Number(match[2]));
}

async function request(baseUrl, path, { method = 'GET', headers = {}, body } = {}) {
  const opts = { method, headers: { ...headers } };
  if (body !== undefined) {
    if (body instanceof FormData) {
      opts.body = body;
    } else {
      opts.headers['Content-Type'] = 'application/json';
      opts.body = JSON.stringify(body);
    }
  }
  const res = await fetch(`${baseUrl}${path}`, opts);
  const contentType = res.headers.get('content-type') || '';
  let data;
  if (contentType.includes('application/json')) {
    data = await res.json();
  } else {
    const ab = await res.arrayBuffer();
    data = Buffer.from(ab);
  }
  return { status: res.status, headers: res.headers, data };
}

async function getSolvedCaptcha(baseUrl) {
  const { status, data } = await request(baseUrl, '/api/public/captcha');
  assert.strictEqual(status, 200);
  return {
    captchaToken: data.captchaToken,
    captchaAnswer: solveChallenge(data.question),
  };
}

async function runTests() {
  await mongoose.connect(TEST_DB_URI);
  await mongoose.connection.dropDatabase();
  await seedInitialData();

  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  try {
    console.log('Running 10-scenario verification suite...');

    // Fetch public config
    const cfgRes = await request(baseUrl, '/api/public/config');
    assert.strictEqual(cfgRes.status, 200);
    const { academicYears, semesters, categories } = cfgRes.data;
    assert.strictEqual(academicYears[0].yearLabel, '2026–2027');
    assert.strictEqual(semesters.length, 2);
    assert.strictEqual(categories.length, 16);

    const year2026 = academicYears[0];
    const oddSem = semesters.find((s) => s.semesterName === 'Odd');
    const evenSem = semesters.find((s) => s.semesterName === 'Even');
    const researchCat = categories.find((c) => c.slug === 'research-publications');
    const fdpCat = categories.find((c) => c.slug === 'fdp-workshop-conference');
    const awardsCat = categories.find((c) => c.slug === 'awards-recognitions');
    const certCat = categories.find((c) => c.slug === 'professional-certifications');

    // SCENARIO 1: Submit Research Publications only
    const cap1 = await getSolvedCaptcha(baseUrl);
    const s1Res = await request(baseUrl, '/api/public/sessions', {
      method: 'POST',
      body: {
        faculty: {
          facultyName: 'Dr. Priya Nair',
          facultyId: 'FAC-CSE-001',
          designation: 'Associate Professor',
          department: 'Computer Science and Engineering',
          email: 'priya.nair@college.edu',
          contactNumber: '9876543210',
        },
        academicYearId: year2026._id,
        semesterId: oddSem._id,
        selectedCategories: [researchCat._id],
        ...cap1,
      },
    });
    assert.strictEqual(s1Res.status, 201);
    assert.ok(s1Res.data.referenceId.startsWith('FAP-2026-'));
    assert.ok(s1Res.data.resumeToken);
    const s1Token = s1Res.data.sessionToken;

    const submit1 = await request(baseUrl, `/api/faculty/categories/${researchCat._id}/submit`, {
      method: 'POST',
      headers: { 'X-Session-Token': s1Token },
      body: {
        entries: [
          {
            entryId: 'e1-1',
            paperTitle: 'Federated Learning for Edge IoT',
            journalOrConferenceName: 'IEEE Internet of Things Journal',
            publicationType: 'Journal',
            authors: 'Dr. Priya Nair',
            publisher: 'IEEE',
            publicationDate: '2026-09-15',
            indexing: 'SCI',
            doi: '10.1109/IOT.2026.001',
          },
        ],
      },
    });
    assert.strictEqual(submit1.status, 200);
    assert.strictEqual(submit1.data.achievement.submissionStatus, 'Submitted');
    console.log('✓ Scenario 1 passed');

    // SCENARIO 2 & 3 & 4: Select 4 categories, save 2 as drafts, resume later, submit 3 publications + upload file
    const cap2 = await getSolvedCaptcha(baseUrl);
    const s2Res = await request(baseUrl, '/api/public/sessions', {
      method: 'POST',
      body: {
        faculty: {
          facultyName: 'Prof. Arjun Menon',
          facultyId: 'FAC-IT-002',
          designation: 'Assistant Professor',
          department: 'Information Technology',
          email: 'arjun.menon@college.edu',
        },
        academicYearId: year2026._id,
        semesterId: oddSem._id,
        selectedCategories: [researchCat._id, fdpCat._id, awardsCat._id, certCat._id],
        ...cap2,
      },
    });
    assert.strictEqual(s2Res.status, 201);
    const s2Ref = s2Res.data.referenceId;
    const s2ResumeToken = s2Res.data.resumeToken;
    let s2Token = s2Res.data.sessionToken;

    // Upload a valid PDF file to Research Publications entry 1
    const formData = new FormData();
    formData.append('entryId', 'pub-1');
    formData.append('files', new Blob([Buffer.from('%PDF-1.4 sample pdf content')], { type: 'application/pdf' }), 'paper1.pdf');
    const upRes = await request(baseUrl, `/api/faculty/categories/${researchCat._id}/upload`, {
      method: 'POST',
      headers: { 'X-Session-Token': s2Token },
      body: formData,
    });
    assert.strictEqual(upRes.status, 201);
    const uploadedDocId = upRes.data.documents[0]._id;

    // Verify private file download works with session token
    const dlFacultyRes = await request(baseUrl, `/api/faculty/documents/${uploadedDocId}/download`, {
      headers: { 'X-Session-Token': s2Token },
    });
    assert.strictEqual(dlFacultyRes.status, 200);

    // Also verify MongoDB GridFS upload + download + delete
    process.env.STORAGE_PROVIDER = 'gridfs';
    const gridForm = new FormData();
    gridForm.append('entryId', 'pub-1');
    gridForm.append('files', new Blob([Buffer.from('%PDF-1.4 gridfs pdf')], { type: 'application/pdf' }), 'gridfs_paper.pdf');
    const gridUpRes = await request(baseUrl, `/api/faculty/categories/${researchCat._id}/upload`, {
      method: 'POST',
      headers: { 'X-Session-Token': s2Token },
      body: gridForm,
    });
    assert.strictEqual(gridUpRes.status, 201);
    assert.strictEqual(gridUpRes.data.documents[0].storageProvider, 'gridfs');
    const gridDocId = gridUpRes.data.documents[0]._id;

    const gridDlRes = await request(baseUrl, `/api/faculty/documents/${gridDocId}/download`, {
      headers: { 'X-Session-Token': s2Token },
    });
    assert.strictEqual(gridDlRes.status, 200);
    assert.strictEqual(gridDlRes.data.toString('utf8'), '%PDF-1.4 gridfs pdf');

    const gridDelRes = await request(baseUrl, `/api/faculty/documents/${gridDocId}`, {
      method: 'DELETE',
      headers: { 'X-Session-Token': s2Token },
    });
    assert.strictEqual(gridDelRes.status, 200);
    process.env.STORAGE_PROVIDER = 'local';

    // Save 2 categories as drafts
    const draftFdp = await request(baseUrl, `/api/faculty/categories/${fdpCat._id}/draft`, {
      method: 'PUT',
      headers: { 'X-Session-Token': s2Token },
      body: {
        entries: [{ entryId: 'fdp-1', programmeTitle: 'AI in Education FDP', mode: 'Online' }],
      },
    });
    assert.strictEqual(draftFdp.status, 200);
    assert.strictEqual(draftFdp.data.achievement.submissionStatus, 'Draft');

    const draftAward = await request(baseUrl, `/api/faculty/categories/${awardsCat._id}/draft`, {
      method: 'PUT',
      headers: { 'X-Session-Token': s2Token },
      body: {
        entries: [{ entryId: 'awd-1', awardTitle: 'Best Innovator Award' }],
      },
    });
    assert.strictEqual(draftAward.status, 200);

    // Simulate closing browser and resuming with invalid token -> 401
    const badResumeCap = await getSolvedCaptcha(baseUrl);
    const badResume = await request(baseUrl, '/api/public/sessions/resume', {
      method: 'POST',
      body: { referenceId: s2Ref, resumeToken: 'WRONG-TOKEN', ...badResumeCap },
    });
    assert.strictEqual(badResume.status, 401);

    // Resume with valid credentials
    const goodResumeCap = await getSolvedCaptcha(baseUrl);
    const goodResume = await request(baseUrl, '/api/public/sessions/resume', {
      method: 'POST',
      body: { referenceId: s2Ref, resumeToken: s2ResumeToken, ...goodResumeCap },
    });
    assert.strictEqual(goodResume.status, 200);
    s2Token = goodResume.data.sessionToken;

    // Submit 3 research publications under Research Publications (Scenario 4)
    const submit3Pubs = await request(baseUrl, `/api/faculty/categories/${researchCat._id}/submit`, {
      method: 'POST',
      headers: { 'X-Session-Token': s2Token },
      body: {
        entries: [
          {
            entryId: 'pub-1',
            paperTitle: 'Graph Neural Networks for Smart Grids',
            journalOrConferenceName: 'IEEE Transactions on Smart Grid',
            publicationType: 'Journal',
            authors: 'Arjun Menon',
            publisher: 'IEEE',
            publicationDate: '2026-08-01',
            indexing: 'SCI',
            attachments: [uploadedDocId],
          },
          {
            entryId: 'pub-2',
            paperTitle: 'Zero Trust Cloud Security',
            journalOrConferenceName: 'ACM CCS',
            publicationType: 'Conference',
            authors: 'Arjun Menon, S. Rao',
            publisher: 'ACM',
            publicationDate: '2026-09-10',
            indexing: 'Scopus',
          },
          {
            entryId: 'pub-3',
            paperTitle: 'Quantum Key Distribution Analysis',
            journalOrConferenceName: 'Springer Wireless Networks',
            publicationType: 'Journal',
            authors: 'Arjun Menon',
            publisher: 'Springer',
            publicationDate: '2026-10-05',
            indexing: 'Web of Science',
          },
        ],
      },
    });
    assert.strictEqual(submit3Pubs.status, 200);
    assert.strictEqual(submit3Pubs.data.achievement.entries.length, 3);

    // Verify independent submission: FDP and Awards remain Draft, Cert remains Not Started
    const dash2 = await request(baseUrl, '/api/faculty/session', {
      headers: { 'X-Session-Token': s2Token },
    });
    const statusMap = Object.fromEntries(
      dash2.data.categories.map((c) => [c.category.slug, c.submissionStatus])
    );
    assert.strictEqual(statusMap['research-publications'], 'Submitted');
    assert.strictEqual(statusMap['fdp-workshop-conference'], 'Draft');
    assert.strictEqual(statusMap['awards-recognitions'], 'Draft');
    assert.strictEqual(statusMap['professional-certifications'], 'Not Started');

    // Submit FDP independently
    const submitFdp = await request(baseUrl, `/api/faculty/categories/${fdpCat._id}/submit`, {
      method: 'POST',
      headers: { 'X-Session-Token': s2Token },
      body: {
        entries: [
          {
            entryId: 'fdp-1',
            programmeTitle: 'AI in Education FDP',
            programmeType: 'FDP',
            organizingInstitution: 'NIT Warangal',
            duration: '5 Days',
            startDate: '2026-07-01',
            endDate: '2026-07-05',
            mode: 'Online',
            role: 'Participant',
          },
        ],
      },
    });
    assert.strictEqual(submitFdp.status, 200);
    console.log('✓ Scenarios 2, 3, and 4 passed');

    // SCENARIO 5: Two different faculty members submit simultaneously
    const [capA, capB] = await Promise.all([getSolvedCaptcha(baseUrl), getSolvedCaptcha(baseUrl)]);
    const [simA, simB] = await Promise.all([
      request(baseUrl, '/api/public/sessions', {
        method: 'POST',
        body: {
          faculty: {
            facultyName: 'Dr. Kavita Iyer',
            facultyId: 'FAC-ECE-003',
            designation: 'Professor',
            department: 'Electronics and Communication Engineering',
            email: 'kavita@college.edu',
          },
          academicYearId: year2026._id,
          semesterId: oddSem._id,
          selectedCategories: [awardsCat._id],
          ...capA,
        },
      }),
      request(baseUrl, '/api/public/sessions', {
        method: 'POST',
        body: {
          faculty: {
            facultyName: 'Prof. Vikram Patel',
            facultyId: 'FAC-MECH-004',
            designation: 'Assistant Professor',
            department: 'Mechanical Engineering',
            email: 'vikram@college.edu',
          },
          academicYearId: year2026._id,
          semesterId: oddSem._id,
          selectedCategories: [awardsCat._id],
          ...capB,
        },
      }),
    ]);
    assert.strictEqual(simA.status, 201);
    assert.strictEqual(simB.status, 201);
    assert.notStrictEqual(simA.data.referenceId, simB.data.referenceId);
    console.log('✓ Scenario 5 passed');

    // SCENARIO 6: Same faculty submits in both Odd and Even semesters without overwriting
    const capEven = await getSolvedCaptcha(baseUrl);
    const evenSession = await request(baseUrl, '/api/public/sessions', {
      method: 'POST',
      body: {
        faculty: {
          facultyName: 'Dr. Priya Nair',
          facultyId: 'FAC-CSE-001',
          designation: 'Associate Professor',
          department: 'Computer Science and Engineering',
          email: 'priya.nair@college.edu',
        },
        academicYearId: year2026._id,
        semesterId: evenSem._id,
        selectedCategories: [certCat._id],
        ...capEven,
      },
    });
    assert.strictEqual(evenSession.status, 201);
    assert.notStrictEqual(evenSession.data.referenceId, s1Res.data.referenceId);
    console.log('✓ Scenario 6 passed');

    // SCENARIO 10 (security): Unauthorized access checks
    const unauthAdmin = await request(baseUrl, '/api/admin/dashboard');
    assert.strictEqual(unauthAdmin.status, 401);

    const crossSession = await request(baseUrl, `/api/faculty/categories/${fdpCat._id}`, {
      headers: { 'X-Session-Token': s1Token },
    });
    assert.strictEqual(crossSession.status, 403);

    const dupSessionCap = await getSolvedCaptcha(baseUrl);
    const dupSession = await request(baseUrl, '/api/public/sessions', {
      method: 'POST',
      body: {
        faculty: {
          facultyName: 'Dr. Priya Nair',
          facultyId: 'FAC-CSE-001',
          designation: 'Associate Professor',
          department: 'Computer Science and Engineering',
          email: 'priya.nair@college.edu',
        },
        academicYearId: year2026._id,
        semesterId: oddSem._id,
        selectedCategories: [researchCat._id],
        ...dupSessionCap,
      },
    });
    assert.strictEqual(dupSession.status, 200);
    assert.strictEqual(dupSession.data.resumedExisting, true);
    console.log('✓ Scenario 10 passed');

    // SCENARIO 7: Admin login, filter, Excel/CSV/ZIP export
    const adminLogin = await request(baseUrl, '/api/admin/auth/login', {
      method: 'POST',
      body: { email: env.adminEmail, password: env.adminPassword },
    });
    assert.strictEqual(adminLogin.status, 200);
    const adminToken = adminLogin.data.token;

    const filteredExport = await request(
      baseUrl,
      `/api/admin/export/excel?department=${encodeURIComponent('Information Technology')}&semesterId=${oddSem._id}`,
      { headers: { Authorization: `Bearer ${adminToken}` } }
    );
    assert.strictEqual(filteredExport.status, 200);
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(filteredExport.data);
    const sheet = wb.getWorksheet('Faculty Achievements');
    // 3 research pubs + 1 FDP + 1 draft award + 1 unstarted cert = 6 data rows + 1 header = 7 rows
    assert.ok(sheet.rowCount >= 7, `Expected >= 7 rows in Excel export, got ${sheet.rowCount}`);

    const csvExport = await request(baseUrl, '/api/admin/export/csv', {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.strictEqual(csvExport.status, 200);
    assert.ok(csvExport.data.toString('utf8').includes('Graph Neural Networks for Smart Grids'));

    const zipExport = await request(baseUrl, '/api/admin/export/zip', {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.strictEqual(zipExport.status, 200);
    console.log('✓ Scenario 7 passed');

    // SCENARIO 8: Admin rejects entry with remarks, faculty resumes, fixes & resubmits
    const achListRes = await request(
      baseUrl,
      `/api/admin/achievements?facultyCode=FAC-IT-002&categoryId=${fdpCat._id}`,
      { headers: { Authorization: `Bearer ${adminToken}` } }
    );
    assert.strictEqual(achListRes.status, 200);
    const fdpAchId = achListRes.data.achievements[0]._id;

    const rejectRes = await request(baseUrl, `/api/admin/achievements/${fdpAchId}/review`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: { status: 'Rejected', remarks: 'Please attach FDP completion certificate' },
    });
    assert.strictEqual(rejectRes.status, 200);
    assert.strictEqual(rejectRes.data.achievement.submissionStatus, 'Rejected');
    assert.strictEqual(rejectRes.data.reviewHistory.length, 1);

    // Faculty resumes & sees rejection remarks
    const resumedFdp = await request(baseUrl, `/api/faculty/categories/${fdpCat._id}`, {
      headers: { 'X-Session-Token': s2Token },
    });
    assert.strictEqual(resumedFdp.data.canEdit, true);
    assert.strictEqual(resumedFdp.data.achievement.rejectionRemarks, 'Please attach FDP completion certificate');

    // Faculty resubmits
    const resubmitFdp = await request(baseUrl, `/api/faculty/categories/${fdpCat._id}/submit`, {
      method: 'POST',
      headers: { 'X-Session-Token': s2Token },
      body: {
        entries: [
          {
            entryId: 'fdp-1',
            programmeTitle: 'AI in Education FDP (Updated)',
            programmeType: 'FDP',
            organizingInstitution: 'NIT Warangal',
            duration: '5 Days',
            startDate: '2026-07-01',
            endDate: '2026-07-05',
            mode: 'Online',
            role: 'Participant',
          },
        ],
      },
    });
    assert.strictEqual(resubmitFdp.status, 200);
    assert.strictEqual(resubmitFdp.data.achievement.submissionStatus, 'Submitted');

    // Admin approves
    const approveRes = await request(baseUrl, `/api/admin/achievements/${fdpAchId}/review`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: { status: 'Approved', remarks: 'Verified' },
    });
    assert.strictEqual(approveRes.status, 200);
    assert.strictEqual(approveRes.data.reviewHistory.length, 2);

    // Faculty cannot edit or reopen approved category
    const lockedRes = await request(baseUrl, `/api/faculty/categories/${fdpCat._id}`, {
      headers: { 'X-Session-Token': s2Token },
    });
    assert.strictEqual(lockedRes.data.canEdit, false);
    assert.strictEqual(lockedRes.data.canReopenToEdit, false);

    const lockedReopen = await request(baseUrl, `/api/faculty/categories/${fdpCat._id}/reopen`, {
      method: 'POST',
      headers: { 'X-Session-Token': s2Token },
    });
    assert.strictEqual(lockedReopen.status, 403);
    console.log('✓ Scenario 8 passed');

    // SCENARIO 11: Direct Submitted Details View & Edit (No Token / No Resume ID)
    // 1. Direct lookup by Faculty ID returns all submitted details across semesters
    const directLookup = await request(baseUrl, '/api/public/faculty-submissions?facultyId=FAC-CSE-001');
    assert.strictEqual(directLookup.status, 200);
    assert.strictEqual(directLookup.data.sessions.length, 2);
    const oddDirectSess = directLookup.data.sessions.find((s) => s.referenceId === s1Res.data.referenceId);
    assert.ok(oddDirectSess);
    assert.strictEqual(oddDirectSess.categories[0].entries[0]._summary.title, 'Federated Learning for Edge IoT');

    // 2. Direct open without resume token
    const directOpen = await request(baseUrl, '/api/public/sessions/open', {
      method: 'POST',
      body: { sessionId: evenSession.data.session._id },
    });
    assert.strictEqual(directOpen.status, 200);
    const priyaToken = directOpen.data.sessionToken;

    const priyaHist = await request(baseUrl, '/api/faculty/history', {
      headers: { 'X-Session-Token': priyaToken },
    });
    assert.strictEqual(priyaHist.status, 200);
    assert.strictEqual(priyaHist.data.history.length, 2);

    const oddHistoryItem = priyaHist.data.history.find((h) => h.referenceId === s1Res.data.referenceId);
    assert.ok(oddHistoryItem);

    // 3. Switch to previous Odd semester session
    const switched = await request(baseUrl, '/api/faculty/history/switch', {
      method: 'POST',
      headers: { 'X-Session-Token': priyaToken },
      body: { targetSessionId: oddHistoryItem._id },
    });
    assert.strictEqual(switched.status, 200);
    const switchedOddToken = switched.data.sessionToken;

    // 4. Reopen Submitted Research Publications category, add a 2nd entry, and resubmit
    const reopenPub = await request(baseUrl, `/api/faculty/categories/${researchCat._id}/reopen`, {
      method: 'POST',
      headers: { 'X-Session-Token': switchedOddToken },
    });
    assert.strictEqual(reopenPub.status, 200);
    assert.strictEqual(reopenPub.data.achievement.submissionStatus, 'Draft');

    const resubmitMore = await request(baseUrl, `/api/faculty/categories/${researchCat._id}/submit`, {
      method: 'POST',
      headers: { 'X-Session-Token': switchedOddToken },
      body: {
        entries: [
          {
            entryId: 'e1-1',
            paperTitle: 'Federated Learning for Edge IoT',
            journalOrConferenceName: 'IEEE Internet of Things Journal',
            publicationType: 'Journal',
            authors: 'Dr. Priya Nair',
            publisher: 'IEEE',
            publicationDate: '2026-09-15',
            indexing: 'SCI',
          },
          {
            entryId: 'e1-2',
            paperTitle: 'TinyML Anomaly Detection',
            journalOrConferenceName: 'IEEE Sensors Journal',
            publicationType: 'Journal',
            authors: 'Dr. Priya Nair',
            publisher: 'IEEE',
            publicationDate: '2026-11-01',
            indexing: 'Scopus',
          },
        ],
      },
    });
    assert.strictEqual(resubmitMore.status, 200);
    assert.strictEqual(resubmitMore.data.achievement.entries.length, 2);

    // 5. Admin regenerates resume token for Priya's Odd session and Priya resumes with new token
    const regenRes = await request(baseUrl, `/api/admin/sessions/${oddHistoryItem._id}/regenerate-token`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.strictEqual(regenRes.status, 200);
    assert.ok(regenRes.data.resumeToken);

    const regenCap = await getSolvedCaptcha(baseUrl);
    const resumeNewTok = await request(baseUrl, '/api/public/sessions/resume', {
      method: 'POST',
      body: {
        referenceId: regenRes.data.referenceId,
        resumeToken: regenRes.data.resumeToken,
        ...regenCap,
      },
    });
    assert.strictEqual(resumeNewTok.status, 200);
    console.log('✓ Scenario 11 (Previous Data View & Edit) passed');

    // SCENARIO 9: Admin creates new academic year 2027–2028 & Odd/Even semesters
    const newYearRes = await request(baseUrl, '/api/admin/academic-years', {
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: { yearLabel: '2027–2028', isActive: true },
    });
    assert.strictEqual(newYearRes.status, 201);
    const y2027Id = newYearRes.data.academicYear._id;

    const newSemRes = await request(baseUrl, '/api/admin/semesters', {
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: {
        academicYearId: y2027Id,
        semesterName: 'Odd',
        semesterLabel: '2027–28 Odd Semester',
        isActive: true,
      },
    });
    assert.strictEqual(newSemRes.status, 201);

    const updatedCfg = await request(baseUrl, '/api/public/config');
    assert.ok(updatedCfg.data.academicYears.some((y) => y.yearLabel === '2027–2028'));
    assert.ok(updatedCfg.data.semesters.some((s) => s.semesterLabel === '2027–28 Odd Semester'));
    console.log('✓ Scenario 9 passed');

    // SCENARIO 12: Admin customizes category questions (text, dropdown, choice, multiple choice, file upload)
    const getCatRes = await request(baseUrl, `/api/admin/categories/${certCat._id}`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.strictEqual(getCatRes.status, 200);
    assert.ok(getCatRes.data.category.formFields.length >= 5);

    const customFields = [
      ...getCatRes.data.category.formFields,
      { label: 'Delivery Mode', type: 'radio', required: true, options: ['Online', 'Offline'] },
      { label: 'Skills Covered', type: 'checkbox', required: true, options: ['AI', 'Cloud', 'Security'] },
      { label: 'Level', type: 'select', required: true, options: ['Beginner', 'Advanced'] },
      { label: 'Additional Proof', type: 'file', required: true },
    ];

    const putFormRes = await request(baseUrl, `/api/admin/categories/${certCat._id}/form`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: {
        allowSupportingDocuments: true,
        documentLabel: 'Certificate Copy',
        formFields: customFields,
      },
    });
    assert.strictEqual(putFormRes.status, 200);
    const savedFields = putFormRes.data.category.formFields;
    const proofField = savedFields.find((f) => f.label === 'Additional Proof');
    assert.ok(proofField && proofField.name === 'additional_proof');

    // Faculty opens Even semester session (has certCat), tries submitting without required checkbox/file -> 400
    const evenOpenRes = await request(baseUrl, '/api/public/sessions/open', {
      method: 'POST',
      body: { sessionId: evenSession.data.session._id },
    });
    assert.strictEqual(evenOpenRes.status, 200);
    const evenToken = evenOpenRes.data.sessionToken;

    const failCustomSubmit = await request(baseUrl, `/api/faculty/categories/${certCat._id}/submit`, {
      method: 'POST',
      headers: { 'X-Session-Token': evenToken },
      body: {
        entries: [
          {
            entryId: 'cert-1',
            certificationName: 'AWS Cloud Architect',
            issuingOrganization: 'AWS',
            certificationId: 'AWS-991',
            certificationDate: '2026-10-12',
            delivery_mode: 'Online',
            skills_covered: [],
            level: 'Advanced',
            additional_proof: [],
          },
        ],
      },
    });
    assert.strictEqual(failCustomSubmit.status, 400);

    // Upload file for custom file question (fieldName = additional_proof)
    const customFileForm = new FormData();
    customFileForm.append('entryId', 'cert-1');
    customFileForm.append('fieldName', 'additional_proof');
    customFileForm.append('files', new Blob([Buffer.from('%PDF-1.4 cert proof')], { type: 'application/pdf' }), 'cert.pdf');
    const customUpRes = await request(baseUrl, `/api/faculty/categories/${certCat._id}/upload`, {
      method: 'POST',
      headers: { 'X-Session-Token': evenToken },
      body: customFileForm,
    });
    assert.strictEqual(customUpRes.status, 201);
    const customDocId = customUpRes.data.documents[0]._id;

    // Submit valid custom entry
    const okCustomSubmit = await request(baseUrl, `/api/faculty/categories/${certCat._id}/submit`, {
      method: 'POST',
      headers: { 'X-Session-Token': evenToken },
      body: {
        entries: [
          {
            entryId: 'cert-1',
            certificationName: 'AWS Cloud Architect',
            issuingOrganization: 'AWS',
            certificationId: 'AWS-991',
            certificationDate: '2026-10-12',
            delivery_mode: 'Online',
            skills_covered: ['Cloud', 'Security'],
            level: 'Advanced',
            additional_proof: [customDocId],
          },
        ],
      },
    });
    assert.strictEqual(okCustomSubmit.status, 200);

    // Verify Excel export includes multiple-choice answers
    const customCsv = await request(baseUrl, `/api/admin/export/csv?categoryId=${certCat._id}`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.strictEqual(customCsv.status, 200);
    assert.ok(customCsv.data.toString('utf8').includes('Cloud, Security'));

    // Reset category form back to default
    const resetRes = await request(baseUrl, `/api/admin/categories/${certCat._id}/form/reset`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.strictEqual(resetRes.status, 200);
    assert.strictEqual(resetRes.data.category.formFields.length, 5);
    console.log('✓ Scenario 12 (Admin Custom Category Questions) passed');

    console.log('\nALL 12 SCENARIOS PASSED SUCCESSFULLY!');
  } finally {
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
    server.close();
  }
}

runTests().catch((err) => {
  console.error('Verification failed:', err);
  process.exit(1);
});


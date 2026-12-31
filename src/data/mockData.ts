import {
  ActivityItem,
  ExamRecord,
  ExamResultRecord,
  FaqItem,
  NotificationItem,
  PortalPreferences,
  QuestionRecord,
  StudentRecord,
  SubjectSyllabusRecord,
  SupportTicketRecord,
  TopicRecord,
} from '../types/exam';

export const ASSETS = {
  loginIllustration: '/src/assets/images/login_exam_illustration_1798527855736.jpg',
  adminAvatar: '/src/assets/images/avatar_admin_1798527857353.jpg',
  studentAvatar: '/src/assets/images/avatar_student_1798527857551.jpg',
};

export const CURRENT_STUDENT = {
  id: 'AIDS-24-014',
  name: 'Arjun E',
  email: 'arjun.e@college.edu',
  department: 'Artificial Intelligence and Data Science',
  year: 'II Year' as const,
  semester: 'Semester IV',
};

export const CURRENT_ADMIN = {
  id: 'FAC-DB-001',
  name: 'Dr. Karthik Raman',
  email: 'karthik.raman@college.edu',
  department: 'Artificial Intelligence and Data Science',
};

export const DEPARTMENTS = [
  'Artificial Intelligence and Data Science',
  'Computer Science and Engineering',
  'Information Technology',
  'Data Science & Analytics',
];

export const INITIAL_PREFERENCES: PortalPreferences = {
  emailAlerts: true,
  reminderAlerts: true,
  defaultWarningLimit: 3,
  autoSubmitOnViolationDefault: true,
};

// Single demo record per table — synced 1:1 with Supabase (arjun-0-4's Project)

export const INITIAL_STUDENTS: StudentRecord[] = [
  {
    id: 'AIDS-24-014',
    name: 'Arjun E',
    email: 'arjun.e@college.edu',
    department: 'Artificial Intelligence and Data Science',
    year: 'II Year',
    semester: 'Semester IV',
    examsTaken: 1,
    avgScore: 85,
    status: 'Active',
  },
];

export const INITIAL_SYLLABI: SubjectSyllabusRecord[] = [
  {
    id: 'SYL-DB-2402',
    code: 'AD2402',
    name: 'Database Systems',
    course: 'B.Tech AI & DS',
    department: 'Artificial Intelligence and Data Science',
    year: 'II Year',
    semester: 'Semester IV',
    description:
      'Foundations of relational databases, ER modeling, SQL querying, normalization, and transactions.',
    status: 'Published',
    updatedAt: '2026-12-20',
    syllabusFileName: 'AD2402_Database_Systems_Syllabus.pdf',
    syllabusText:
      'Unit I - ER Modeling & Relational Algebra.\nUnit II - SQL Queries & Normalization.\nUnit III - Transactions & Indexing.',
    units: [],
  },
];

export const INITIAL_TOPICS: TopicRecord[] = [
  {
    id: 'TOP-108',
    syllabusId: 'SYL-DB-2402',
    subject: 'Database Systems',
    unit: 'Unit II',
    title: 'Normalization',
    description:
      'Functional dependencies and progressive decomposition across 1NF, 2NF, 3NF, and BCNF.',
    subtopics: ['1NF & 2NF', '3NF & BCNF', 'Lossless Join'],
    updatedAt: '2026-12-21',
  },
];

export const INITIAL_EXAMS: ExamRecord[] = [
  {
    id: 'EX-DB-201',
    title: 'Database Systems — Unit I & II Assessment',
    code: 'AD2402-IA1',
    subject: 'Database Systems',
    department: 'Artificial Intelligence and Data Science',
    year: 'II Year',
    semester: 'Semester IV',
    durationMinutes: 15,
    totalMarks: 2,
    passMarks: 1,
    scheduledDate: '2026-12-31',
    scheduledTime: '10:00 AM',
    status: 'Active',
    description:
      'Sample assessment covering ER modeling, SQL, and normalization.',
    monitoring: {
      warningLimit: 3,
      autoSubmitOnViolation: true,
    },
  },
];

export const INITIAL_QUESTIONS: QuestionRecord[] = [
  {
    id: 'Q-101',
    examId: 'EX-DB-201',
    type: 'MCQ',
    text: 'Which normal form eliminates partial functional dependency on a composite primary key?',
    options: [
      'First Normal Form (1NF)',
      'Second Normal Form (2NF)',
      'Third Normal Form (3NF)',
      'Boyce-Codd Normal Form (BCNF)',
    ],
    correctIndex: 1,
    modelAnswer: 'Second Normal Form (2NF)',
    explanation:
      '2NF removes partial dependencies on part of a composite candidate key.',
    marks: 2,
    topic: 'Normalization',
    topicId: 'TOP-108',
    unit: 'Unit II',
    difficulty: 'Easy',
    reviewStatus: 'Approved',
    source: 'Manual',
    order: 1,
  },
];

export const INITIAL_RESULTS: ExamResultRecord[] = [
  {
    id: 'RES-901',
    examId: 'EX-DB-201',
    examTitle: 'Database Systems — Unit I & II Assessment',
    examCode: 'AD2402-IA1',
    subject: 'Database Systems',
    studentId: 'AIDS-24-014',
    studentName: 'Arjun E',
    submittedAt: '2026-12-31 10:12 AM',
    publishedAt: '2026-12-31 10:12 AM',
    timeTakenMinutes: 12,
    totalMarks: 2,
    marksObtained: 2,
    passMarks: 1,
    correctCount: 1,
    incorrectCount: 0,
    unansweredCount: 0,
    totalQuestions: 1,
    percentage: 100,
    status: 'Passed',
    evaluationStatus: 'Published',
    answers: [
      {
        questionId: 'Q-101',
        questionText:
          'Which normal form eliminates partial functional dependency on a composite primary key?',
        questionType: 'MCQ',
        options: [
          'First Normal Form (1NF)',
          'Second Normal Form (2NF)',
          'Third Normal Form (3NF)',
          'Boyce-Codd Normal Form (BCNF)',
        ],
        selectedIndex: 1,
        correctIndex: 1,
        marksAwarded: 2,
        maxMarks: 2,
        topic: 'Normalization',
      },
    ],
  },
];

export const PERFORMANCE_DATA = [
  { label: 'AD2402-IA1', avgScore: 100, passRate: 100, submissions: 1 },
];

export const INITIAL_ACTIVITY: ActivityItem[] = [
  {
    id: 'ACT-1',
    title: 'Arjun E submitted Database Systems — Unit I & II Assessment',
    subtitle: 'Scored 2/2 (100%) · AI & DS II Year',
    timestamp: 'Just now',
    category: 'submission',
  },
];

export const INITIAL_SUPPORT_TICKETS: SupportTicketRecord[] = [
  {
    id: 'TKT-1001',
    requesterId: 'AIDS-24-014',
    requesterName: 'Arjun E',
    requesterEmail: 'arjun.e@college.edu',
    requesterRole: 'student',
    category: 'Exam Instructions',
    subject: 'Sample support ticket',
    description:
      'Single sample support request for verifying Help & Support workflow.',
    status: 'Open',
    createdAt: '2026-12-31 10:00 AM',
    updatedAt: '2026-12-31 10:00 AM',
    isSample: true,
  },
];

export const INITIAL_NOTIFICATIONS: NotificationItem[] = [
  {
    id: 'NOTIF-1',
    title: 'Active Exam Available',
    message:
      'AD2402-IA1 (Database Systems — Unit I & II) is open for attempts.',
    timestamp: 'Just now',
    role: 'student',
    read: false,
    targetPage: 'available-exams',
  },
];

export const FAQ_ITEMS: FaqItem[] = [
  {
    id: 'FAQ-1',
    category: 'Login & Account',
    question: 'Which email and password should I use to sign in?',
    answer:
      'In this frontend demo portal, credentials are pre-filled when you toggle between the Student and Admin tabs on the Sign In screen. Once authentication is enforced, accounts will be verified against Supabase Auth.',
    roles: ['student', 'admin'],
  },
  {
    id: 'FAQ-2',
    category: 'Login & Account',
    question: 'Why can students not open Admin pages like Question Bank or Syllabus Edit?',
    answer:
      'Role-based access control restricts administrative modules (Students, Exams CRUD, Question Bank, Syllabus/Topics editing, Support Management, and Settings) exclusively to Admin sessions. Students have read-only access to assigned syllabus and topics.',
    roles: ['student', 'admin'],
  },
  {
    id: 'FAQ-3',
    category: 'Login & Account',
    question: 'How do I update my name, department, or semester details?',
    answer:
      'Open Profile from the sidebar (or top-right profile menu), edit your basic information, and click Save Changes. Updates persist to Supabase Postgres and localStorage cache.',
    roles: ['student', 'admin'],
  },
  {
    id: 'FAQ-4',
    category: 'Exam Instructions',
    question: 'What happens before an examination starts?',
    answer:
      'Clicking Start Exam displays a pre-exam instructions modal summarizing duration, total marks, pass mark, question count, and tab-switch monitoring policy. The countdown timer only starts once you confirm and begin the attempt.',
    roles: ['student', 'admin'],
  },
  {
    id: 'FAQ-5',
    category: 'Exam Instructions',
    question: 'What does "Mark for Review" do during an exam?',
    answer:
      'Mark for Review flags a question in amber inside the Question Palette so you can quickly jump back before submitting. Marked answers that have a selection are still graded when you submit.',
    roles: ['student'],
  },
  {
    id: 'FAQ-6',
    category: 'Exam Instructions',
    question: 'Can exams include non-MCQ questions like Short or Long Answer?',
    answer:
      'Yes. Faculty can add MCQ, True/False, Fill in the Blanks, Short Answer, Descriptive, and Long Answer questions inside the Question Studio and Question Bank. Objective types are scored automatically, while descriptive responses are flagged for manual faculty review.',
    roles: ['student', 'admin'],
  },
  {
    id: 'FAQ-7',
    category: 'Timer & Monitoring',
    question: 'How does the exam countdown timer work?',
    answer:
      'Each exam uses its configured duration (in minutes). The timer turns amber under 5 minutes and red under 1 minute. When it reaches 00:00, your responses are automatically submitted and scored immediately.',
    roles: ['student', 'admin'],
  },
  {
    id: 'FAQ-8',
    category: 'Timer & Monitoring',
    question: 'What triggers a tab-switch warning during an exam?',
    answer:
      'Switching browser tabs, minimizing the browser, or moving window focus outside the examination window logs a focus alert. A brief cooldown prevents duplicate counts from a single switch. This portal does NOT access your camera, microphone, screenshots, or browsing history.',
    roles: ['student', 'admin'],
  },
  {
    id: 'FAQ-9',
    category: 'Timer & Monitoring',
    question: 'What happens if I hit the tab-switch warning limit?',
    answer:
      'If auto-submit on violation is enabled for the exam (default limit: 3 warnings), the attempt is submitted automatically and the violation log is attached to the result report for faculty review.',
    roles: ['student', 'admin'],
  },
  {
    id: 'FAQ-10',
    category: 'Results & Marks',
    question: 'How are marks and pass/fail status calculated?',
    answer:
      'MCQs, True/False, and exact-match Fill in the Blanks are evaluated automatically with no negative marking. Total marks equal the sum of question marks, and passing requires meeting or exceeding the exam pass mark (typically 50%).',
    roles: ['student', 'admin'],
  },
  {
    id: 'FAQ-11',
    category: 'Results & Marks',
    question: 'Can I download or export my examination results?',
    answer:
      'Students and Admins can download a formatted PDF report for any result on the Results page. Admins can also export the full results table as a CSV spreadsheet from Results & Reports.',
    roles: ['student', 'admin'],
  },
  {
    id: 'FAQ-12',
    category: 'Technical',
    question: 'Where is my data stored right now?',
    answer:
      'Data is stored in your connected Supabase Postgres database with localStorage caching as an offline fallback.',
    roles: ['student', 'admin'],
  },
  {
    id: 'FAQ-13',
    category: 'Technical',
    question: 'How do Admins manage uploaded syllabus files and AI draft questions?',
    answer:
      'Plain-text files (.txt, .md, .csv, .json) are read directly in the browser into the syllabus editor; binary files (.pdf, .docx) are saved as filename metadata only until backend storage is added. The AI Question Generator runs locally as a mock draft generator and keeps generated questions as Pending Review until approved by staff.',
    roles: ['admin'],
  },
];

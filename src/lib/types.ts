export type Role = 'student' | 'admin';

export interface User {
  id: number;
  email: string;
  full_name: string;
  phone: string;
  role: Role;
}

export interface SiteSettings {
  brandName: string;
  tagline: string;
  heroBadge: string;
  heroTitle: string;
  heroSubtitle: string;
  aboutTitle: string;
  aboutText: string;
  phone: string;
  email: string;
  telegram: string;
  instagram: string;
  address: string;
  workingHours: string;
  demoNotice: string;
}

export interface Teacher {
  id: number;
  name: string;
  specialty: string;
  experience: string;
  bio: string;
  achievements: string;
  color: string;
}

export interface Course {
  id: number;
  slug: string;
  title: string;
  category: string;
  description: string;
  duration: string;
  price: string;
  schedule: string;
  level: string;
  is_active: boolean;
  teacher: { id: number; name: string; specialty: string; experience: string; color: string } | null;
}

export interface TestSummary {
  id: number;
  title: string;
  category: string;
  description: string;
  course_id: number | null;
  course_title: string | null;
  is_active: boolean;
  question_count: number;
}

export interface AttendanceStats {
  present: number;
  absent: number;
  late: number;
  total: number;
}

export interface Overview {
  site: SiteSettings;
  stats: { courses: number; teachers: number; tests: number; students: number };
  courses: Course[];
  teachers: Teacher[];
  tests: TestSummary[];
  categories: string[];
}

export interface Inquiry {
  id: number;
  name: string;
  phone: string;
  service_type: string;
  message: string;
  status: 'new' | 'contacted' | 'enrolled' | 'closed';
  created_at: string;
}

export interface AttemptSummary {
  id: number;
  test_id: number;
  score: number;
  total: number;
  created_at: string;
  test_title: string;
  category: string;
  percent: number;
}

export interface AttemptDetail {
  question_id: number;
  prompt: string;
  options: string[];
  selected: number | null;
  correct_index: number;
  is_correct: boolean;
}

export interface HomeworkItem {
  id: number;
  course_id: number;
  title: string;
  description: string;
  due_date: string;
  course_title: string;
  submission: {
    id: number;
    homework_id: number;
    content: string;
    status: string;
    grade: string;
    submitted_at: string;
  } | null;
}

export interface EnrollmentStudentView {
  id: number;
  status: 'active' | 'paused' | 'completed';
  created_at: string;
  course: Course;
  attendance: AttendanceStats;
}

export interface StudentDashboardData {
  user: User;
  enrollments: EnrollmentStudentView[];
  availableCourses: Course[];
  tests: (TestSummary & { attempts_count: number; best_percent: number | null })[];
  attempts: AttemptSummary[];
  homeworks: HomeworkItem[];
  attendanceLog: { id: number; enrollment_id: number; date: string; status: string }[];
}

export interface AdminTotals {
  students: number;
  courses: number;
  active_courses: number;
  teachers: number;
  tests: number;
  inquiries: number;
  new_inquiries: number;
  enrollments: number;
  attempts: number;
  submissions_pending: number;
}

export interface AdminOverview {
  totals: AdminTotals;
  avg_score_percent: number | null;
  inquiries_by_status: Record<string, number>;
  enrollments_by_course: { id: number; title: string; c: number }[];
  inquiries_recent: Inquiry[];
  attempts_recent: { id: number; user_name: string; test_title: string; score: number; total: number; percent: number; created_at: string }[];
  avg_score_by_test: { id: number; title: string; avg_percent: number | null; attempts: number }[];
  attendance_summary: AttendanceStats;
  recent_students: { id: number; full_name: string; email: string; c: number }[];
}

export interface AdminStudent {
  id: number;
  full_name: string;
  email: string;
  phone: string;
  created_at: string;
}

export interface AdminEnrollment {
  id: number;
  status: 'active' | 'paused' | 'completed';
  created_at: string;
  user: { id: number; full_name: string; email: string };
  course: { id: number; title: string };
  attendance: AttendanceStats;
}

export interface AdminHomework {
  id: number;
  course_id: number;
  title: string;
  description: string;
  due_date: string;
  created_at: string;
  course_title: string;
  submissions_count: number;
  pending_count: number;
}

export interface Submission {
  id: number;
  homework_id: number;
  user_id: number;
  content: string;
  status: 'submitted' | 'reviewed';
  grade: string;
  submitted_at: string;
  user_name?: string;
}

export interface AdminQuestion {
  id: number;
  prompt: string;
  options: string[];
  correct_index: number;
}

export type SectionKey =
  | 'summary'
  | 'experience'
  | 'education'
  | 'projects'
  | 'skills'
  | 'certifications'
  | 'languages';

export interface PersonalInfo {
  fullName: string;
  headline: string;
  email: string;
  phone: string;
  location: string;
  website: string;
  linkedin: string;
  github: string;
  photoUrl: string;
}

export interface ExperienceItem {
  id: string;
  role: string;
  company: string;
  location: string;
  startDate: string;
  endDate: string;
  current: boolean;
  bullets: string[];
}

export interface EducationItem {
  id: string;
  degree: string;
  school: string;
  location: string;
  startDate: string;
  endDate: string;
  gpa: string;
  honors: string;
}

export interface ProjectItem {
  id: string;
  name: string;
  role: string;
  url: string;
  description: string;
  highlights: string[];
}

export interface SkillGroup {
  id: string;
  category: string;
  items: string[];
}

export interface CertificationItem {
  id: string;
  name: string;
  issuer: string;
  date: string;
  credentialUrl: string;
}

export interface LanguageItem {
  id: string;
  name: string;
  proficiency: string;
}

export interface ResumeContent {
  personal: PersonalInfo;
  summary: string;
  experience: ExperienceItem[];
  education: EducationItem[];
  projects: ProjectItem[];
  skills: SkillGroup[];
  certifications: CertificationItem[];
  languages: LanguageItem[];
}

export type LayoutMode = 'single-column' | 'two-column-left' | 'two-column-right';

export type HeaderStyle =
  | 'classic'
  | 'centered'
  | 'split'
  | 'banner-dark'
  | 'banner-accent'
  | 'editorial';

export interface ResumeLayout {
  mode: LayoutMode;
  headerStyle: HeaderStyle;
  sidebarWidth: number; // percentage (e.g. 32)
  mainSections: SectionKey[];
  sidebarSections: SectionKey[];
  hiddenSections: SectionKey[];
  sectionTitles: Record<SectionKey, string>;
}

export type PhotoShape = 'circle' | 'square' | 'rounded';

export interface PhotoConfig {
  visible: boolean;
  shape: PhotoShape;
  zoom: number;
  offsetX: number;
  offsetY: number;
  borderWidth: number;
  borderColor: string;
  shadow: boolean;
}

export type ResumeFontFamily =
  | 'Plus Jakarta Sans'
  | 'DM Sans'
  | 'Manrope'
  | 'Outfit'
  | 'Public Sans'
  | 'Source Serif 4'
  | 'Lora'
  | 'Playfair Display';

export interface ResumeStyles {
  fontFamily: ResumeFontFamily;
  headingFontFamily: ResumeFontFamily;
  fontSize: number; // 9.5 - 12.5 pt
  lineHeight: number; // 1.2 - 1.8
  letterSpacing: number; // -0.02 - 0.08 em
  pageMargin: number; // 20 - 52 px
  sectionSpacing: number; // 10 - 26 px
  primaryColor: string;
  accentColor: string;
  sidebarBgColor: string;
  themeMode: 'light' | 'dark';
  dividerStyle: 'line' | 'double' | 'minimal' | 'dotted' | 'none';
  bulletStyle: 'disc' | 'dash' | 'square' | 'chevron';
  skillDisplay: 'tags' | 'comma' | 'bars' | 'grid';
  paperSize: 'A4' | 'Letter';
  photo: PhotoConfig;
}

export type TemplateCategory = 'design-heavy' | 'classic-academic';

export interface TemplateConfig {
  id: string;
  name: string;
  category: TemplateCategory;
  subCategory: string;
  description: string;
  atsFriendly: boolean;
  isPro: boolean;
  layout: ResumeLayout;
  styles: ResumeStyles;
  content: ResumeContent;
}

export interface ResumeDocument {
  id: string;
  ownerId: string;
  title: string;
  templateId: string;
  isPublic: boolean;
  slug: string;
  viewsCount: number;
  atsScore: number;
  content: ResumeContent;
  styles: ResumeStyles;
  layout: ResumeLayout;
  createdAt: string;
  updatedAt: string;
}

export interface ResumeVersion {
  id: string;
  resumeId: string;
  ownerId: string;
  label: string;
  templateId: string;
  content: ResumeContent;
  styles: ResumeStyles;
  layout: ResumeLayout;
  createdAt: string;
}

export interface ATSCategoryScore {
  name: string;
  score: number;
  feedback: string;
  status: 'strong' | 'moderate' | 'needs_work';
}

export interface ATSSuggestion {
  id: string;
  section: SectionKey | 'summary';
  title: string;
  issue: string;
  fixPreview: string;
}

export interface ATSScoreResult {
  overallScore: number;
  categories: ATSCategoryScore[];
  matchedKeywords: string[];
  missingKeywords: string[];
  suggestions: ATSSuggestion[];
}

export interface CareerKitResult {
  coverLetter: string;
  linkedinHeadline: string;
  linkedinAbout: string;
  elevatorPitch: string;
}

export interface InterviewQuestion {
  id: string;
  category: 'behavioral' | 'technical' | 'gap_probe' | 'leadership';
  question: string;
  whyAsked: string;
  coachingTip: string;
  sampleOutline: string;
}

export interface InterviewPrepResult {
  roleTitle: string;
  questions: InterviewQuestion[];
}

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  photoURL: string;
  plan: 'free' | 'pro';
  credits: number;
  role: 'user' | 'admin';
  createdAt: string;
  updatedAt: string;
}

export interface AIUsageRecord {
  id: string;
  userId: string;
  action: string;
  model: string;
  creditsUsed: number;
  createdAt: string;
}

export interface DiscountCoupon {
  id: string;
  code: string;
  discountPercent: number;
  active: boolean;
  maxUses: number;
  usedCount: number;
  createdAt: string;
}

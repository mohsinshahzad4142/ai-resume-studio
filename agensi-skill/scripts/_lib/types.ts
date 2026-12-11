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
  sidebarWidth: number;
  mainSections: SectionKey[];
  sidebarSections: SectionKey[];
  hiddenSections: SectionKey[];
  sectionTitles: Record<SectionKey, string>;
}

export interface PhotoConfig {
  visible: boolean;
  shape: 'circle' | 'square' | 'rounded';
  zoom: number;
  offsetX: number;
  offsetY: number;
  borderWidth: number;
  borderColor: string;
  shadow: boolean;
}

export interface ResumeStyles {
  fontFamily: string;
  headingFontFamily: string;
  fontSize: number;
  lineHeight: number;
  letterSpacing: number;
  pageMargin: number;
  sectionSpacing: number;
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

export interface RawTemplateDefinition {
  id: string;
  name: string;
  category: 'design-heavy' | 'classic-academic';
  subCategory: string;
  description: string;
  atsFriendly: boolean;
  isPro: boolean;
  contentKey: string;
  layout: ResumeLayout;
  styles: ResumeStyles;
}

export interface ATSDimensionScore {
  dimension:
    | 'Keyword Relevance'
    | 'Formatting Compatibility'
    | 'Resume Structure'
    | 'Readability'
    | 'Professional Summary'
    | 'Skills Relevance'
    | 'Experience Quality'
    | 'Quantified Achievements'
    | 'Action Verbs'
    | 'Grammar and Spelling';
  score: number;
  weight: number;
  status: 'strong' | 'moderate' | 'needs_work';
  feedback: string;
}

export interface ATSSuggestion {
  id: string;
  section: SectionKey | 'summary' | 'personal';
  priority: 'high' | 'medium' | 'low';
  title: string;
  issue: string;
  recommendation: string;
}

export interface ATSAnalysisReport {
  mode: 'gemini-ai' | 'deterministic-offline';
  overallScore: number;
  disclaimer: string;
  dimensions: ATSDimensionScore[];
  matchedKeywords: string[];
  missingKeywords: string[];
  suggestions: ATSSuggestion[];
}

export interface JDMatchReport {
  mode: 'gemini-ai' | 'deterministic-offline';
  matchScore: number;
  disclaimer: string;
  requiredSkills: string[];
  preferredSkills: string[];
  matchedSkills: string[];
  missingKeywords: string[];
  skillGaps: string[];
  relevantExperienceHighlights: string[];
  truthfulRecommendations: string[];
  tailoredResume: ResumeContent;
}

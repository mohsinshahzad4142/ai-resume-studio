import { create } from 'zustand';
import {
  ATSScoreResult,
  CareerKitResult,
  CertificationItem,
  EducationItem,
  ExperienceItem,
  InterviewPrepResult,
  LanguageItem,
  PhotoConfig,
  ProjectItem,
  ResumeContent,
  ResumeDocument,
  ResumeLayout,
  ResumeStyles,
  SectionKey,
  SkillGroup,
} from '../types/resume';
import { getTemplateById } from '../templates';

interface Snapshot {
  templateId: string;
  content: ResumeContent;
  styles: ResumeStyles;
  layout: ResumeLayout;
}

function createInitialResume(): ResumeDocument {
  const tpl = getTemplateById('modern-sidebar');
  const now = new Date().toISOString();
  return {
    id: `res-${Date.now()}`,
    ownerId: 'local-guest',
    title: 'Senior Full-Stack Engineer Resume',
    templateId: tpl.id,
    isPublic: false,
    slug: '',
    viewsCount: 0,
    atsScore: 0,
    content: structuredClone(tpl.content),
    styles: structuredClone(tpl.styles),
    layout: structuredClone(tpl.layout),
    createdAt: now,
    updatedAt: now,
  };
}

interface ResumeState {
  resume: ResumeDocument;
  resumesList: ResumeDocument[];
  history: Snapshot[];
  future: Snapshot[];
  zoom: number;
  isSaving: boolean;
  hasUnsavedChanges: boolean;
  lastSavedAt: string | null;
  atsResult: ATSScoreResult | null;
  careerKit: CareerKitResult | null;
  interviewPrep: InterviewPrepResult | null;
  pendingWorkflowTab: 'clone' | 'prompt' | 'jd' | 'voice' | null;

  setPendingWorkflowTab: (tab: 'clone' | 'prompt' | 'jd' | 'voice' | null) => void;
  setResumesList: (list: ResumeDocument[]) => void;
  loadResume: (doc: ResumeDocument) => void;
  createNewFromTemplate: (templateId: string, ownerId?: string) => void;
  applyTemplate: (templateId: string, preserveContent?: boolean) => void;
  setTitle: (title: string) => void;
  setZoom: (zoom: number) => void;
  setSavingState: (isSaving: boolean, hasUnsavedChanges?: boolean, lastSavedAt?: string) => void;
  setSharingState: (isPublic: boolean, slug: string) => void;
  setAtsResult: (result: ATSScoreResult | null) => void;
  setCareerKit: (kit: CareerKitResult | null) => void;
  setInterviewPrep: (prep: InterviewPrepResult | null) => void;

  undo: () => void;
  redo: () => void;

  setContent: (content: ResumeContent) => void;
  updatePersonal: (patch: Partial<ResumeContent['personal']>) => void;
  updateSummary: (summary: string) => void;

  updateExperience: (id: string, patch: Partial<ExperienceItem>) => void;
  addExperience: () => void;
  duplicateExperience: (id: string) => void;
  removeExperience: (id: string) => void;

  updateEducation: (id: string, patch: Partial<EducationItem>) => void;
  addEducation: () => void;
  removeEducation: (id: string) => void;

  updateProject: (id: string, patch: Partial<ProjectItem>) => void;
  addProject: () => void;
  removeProject: (id: string) => void;

  updateSkillGroup: (id: string, patch: Partial<SkillGroup>) => void;
  addSkillGroup: () => void;
  removeSkillGroup: (id: string) => void;

  updateCertification: (id: string, patch: Partial<CertificationItem>) => void;
  addCertification: () => void;
  removeCertification: (id: string) => void;

  updateLanguage: (id: string, patch: Partial<LanguageItem>) => void;
  addLanguage: () => void;
  removeLanguage: (id: string) => void;

  updateStyles: (patch: Partial<ResumeStyles>) => void;
  updatePhoto: (patch: Partial<PhotoConfig>) => void;
  updateLayout: (patch: Partial<ResumeLayout>) => void;
  updateSectionTitle: (section: SectionKey, title: string) => void;
  toggleSectionVisibility: (section: SectionKey) => void;
  moveSectionToColumn: (section: SectionKey, target: 'main' | 'sidebar') => void;
  reorderSection: (column: 'main' | 'sidebar', fromIdx: number, toIdx: number) => void;
}

const MAX_HISTORY = 30;

function pushHistory(state: ResumeState): { history: Snapshot[]; future: Snapshot[] } {
  const snap: Snapshot = {
    templateId: state.resume.templateId,
    content: structuredClone(state.resume.content),
    styles: structuredClone(state.resume.styles),
    layout: structuredClone(state.resume.layout),
  };
  const history = [...state.history, snap].slice(-MAX_HISTORY);
  return { history, future: [] };
}

export const useResumeStore = create<ResumeState>((set) => ({
  resume: createInitialResume(),
  resumesList: [],
  history: [],
  future: [],
  zoom: 0.85,
  isSaving: false,
  hasUnsavedChanges: false,
  lastSavedAt: null,
  atsResult: null,
  careerKit: null,
  interviewPrep: null,
  pendingWorkflowTab: null,

  setPendingWorkflowTab: (pendingWorkflowTab) => set({ pendingWorkflowTab }),
  setResumesList: (resumesList) => set({ resumesList }),

  loadResume: (doc) =>
    set({
      resume: structuredClone(doc),
      history: [],
      future: [],
      hasUnsavedChanges: false,
      atsResult: null,
    }),

  createNewFromTemplate: (templateId, ownerId = 'local-guest') => {
    const tpl = getTemplateById(templateId);
    const now = new Date().toISOString();
    set({
      resume: {
        id: `res-${Date.now()}`,
        ownerId,
        title: `${tpl.name} Resume`,
        templateId: tpl.id,
        isPublic: false,
        slug: '',
        viewsCount: 0,
        atsScore: 0,
        content: structuredClone(tpl.content),
        styles: structuredClone(tpl.styles),
        layout: structuredClone(tpl.layout),
        createdAt: now,
        updatedAt: now,
      },
      history: [],
      future: [],
      hasUnsavedChanges: true,
      atsResult: null,
    });
  },

  applyTemplate: (templateId, preserveContent = true) =>
    set((state) => {
      const tpl = getTemplateById(templateId);
      const { history, future } = pushHistory(state);
      const nextContent = preserveContent
        ? {
            ...structuredClone(state.resume.content),
            personal: {
              ...state.resume.content.personal,
              photoUrl: state.resume.content.personal.photoUrl || tpl.content.personal.photoUrl,
            },
          }
        : structuredClone(tpl.content);

      return {
        history,
        future,
        hasUnsavedChanges: true,
        resume: {
          ...state.resume,
          templateId: tpl.id,
          styles: structuredClone(tpl.styles),
          layout: structuredClone(tpl.layout),
          content: nextContent,
          updatedAt: new Date().toISOString(),
        },
      };
    }),

  setTitle: (title) =>
    set((state) => ({
      hasUnsavedChanges: true,
      resume: { ...state.resume, title, updatedAt: new Date().toISOString() },
    })),

  setZoom: (zoom) => set({ zoom: Math.min(1.4, Math.max(0.45, zoom)) }),

  setSavingState: (isSaving, hasUnsavedChanges, lastSavedAt) =>
    set((state) => ({
      isSaving,
      hasUnsavedChanges:
        typeof hasUnsavedChanges === 'boolean' ? hasUnsavedChanges : state.hasUnsavedChanges,
      lastSavedAt: lastSavedAt !== undefined ? lastSavedAt : state.lastSavedAt,
    })),

  setSharingState: (isPublic, slug) =>
    set((state) => ({
      resume: { ...state.resume, isPublic, slug, updatedAt: new Date().toISOString() },
    })),

  setAtsResult: (atsResult) =>
    set((state) => ({
      atsResult,
      resume: atsResult
        ? { ...state.resume, atsScore: atsResult.overallScore }
        : state.resume,
    })),

  setCareerKit: (careerKit) => set({ careerKit }),
  setInterviewPrep: (interviewPrep) => set({ interviewPrep }),

  undo: () =>
    set((state) => {
      if (state.history.length === 0) return state;
      const previous = state.history[state.history.length - 1];
      const currentSnap: Snapshot = {
        templateId: state.resume.templateId,
        content: structuredClone(state.resume.content),
        styles: structuredClone(state.resume.styles),
        layout: structuredClone(state.resume.layout),
      };
      return {
        history: state.history.slice(0, -1),
        future: [currentSnap, ...state.future].slice(0, MAX_HISTORY),
        hasUnsavedChanges: true,
        resume: {
          ...state.resume,
          templateId: previous.templateId,
          content: previous.content,
          styles: previous.styles,
          layout: previous.layout,
          updatedAt: new Date().toISOString(),
        },
      };
    }),

  redo: () =>
    set((state) => {
      if (state.future.length === 0) return state;
      const next = state.future[0];
      const currentSnap: Snapshot = {
        templateId: state.resume.templateId,
        content: structuredClone(state.resume.content),
        styles: structuredClone(state.resume.styles),
        layout: structuredClone(state.resume.layout),
      };
      return {
        history: [...state.history, currentSnap].slice(-MAX_HISTORY),
        future: state.future.slice(1),
        hasUnsavedChanges: true,
        resume: {
          ...state.resume,
          templateId: next.templateId,
          content: next.content,
          styles: next.styles,
          layout: next.layout,
          updatedAt: new Date().toISOString(),
        },
      };
    }),

  setContent: (content) =>
    set((state) => {
      const { history, future } = pushHistory(state);
      return {
        history,
        future,
        hasUnsavedChanges: true,
        resume: {
          ...state.resume,
          content: {
            ...content,
            personal: {
              ...content.personal,
              photoUrl: content.personal.photoUrl || state.resume.content.personal.photoUrl,
            },
          },
          updatedAt: new Date().toISOString(),
        },
      };
    }),

  updatePersonal: (patch) =>
    set((state) => ({
      hasUnsavedChanges: true,
      resume: {
        ...state.resume,
        content: {
          ...state.resume.content,
          personal: { ...state.resume.content.personal, ...patch },
        },
        updatedAt: new Date().toISOString(),
      },
    })),

  updateSummary: (summary) =>
    set((state) => ({
      hasUnsavedChanges: true,
      resume: {
        ...state.resume,
        content: { ...state.resume.content, summary },
        updatedAt: new Date().toISOString(),
      },
    })),

  updateExperience: (id, patch) =>
    set((state) => ({
      hasUnsavedChanges: true,
      resume: {
        ...state.resume,
        content: {
          ...state.resume.content,
          experience: state.resume.content.experience.map((e) =>
            e.id === id ? { ...e, ...patch } : e
          ),
        },
        updatedAt: new Date().toISOString(),
      },
    })),

  addExperience: () =>
    set((state) => {
      const { history, future } = pushHistory(state);
      const newExp: ExperienceItem = {
        id: `exp-${Date.now()}`,
        role: 'Senior Role Title',
        company: 'Company Name',
        location: 'City, State',
        startDate: 'Jan 2024',
        endDate: 'Present',
        current: true,
        bullets: [
          'Delivered measurable business outcome by leading key cross-functional initiative.',
        ],
      };
      return {
        history,
        future,
        hasUnsavedChanges: true,
        resume: {
          ...state.resume,
          content: {
            ...state.resume.content,
            experience: [newExp, ...state.resume.content.experience],
          },
          updatedAt: new Date().toISOString(),
        },
      };
    }),

  duplicateExperience: (id) =>
    set((state) => {
      const { history, future } = pushHistory(state);
      const src = state.resume.content.experience.find((e) => e.id === id);
      if (!src) return state;
      const copy: ExperienceItem = { ...structuredClone(src), id: `exp-${Date.now()}` };
      return {
        history,
        future,
        hasUnsavedChanges: true,
        resume: {
          ...state.resume,
          content: {
            ...state.resume.content,
            experience: [...state.resume.content.experience, copy],
          },
        },
      };
    }),

  removeExperience: (id) =>
    set((state) => {
      const { history, future } = pushHistory(state);
      return {
        history,
        future,
        hasUnsavedChanges: true,
        resume: {
          ...state.resume,
          content: {
            ...state.resume.content,
            experience: state.resume.content.experience.filter((e) => e.id !== id),
          },
          updatedAt: new Date().toISOString(),
        },
      };
    }),

  updateEducation: (id, patch) =>
    set((state) => ({
      hasUnsavedChanges: true,
      resume: {
        ...state.resume,
        content: {
          ...state.resume.content,
          education: state.resume.content.education.map((e) =>
            e.id === id ? { ...e, ...patch } : e
          ),
        },
        updatedAt: new Date().toISOString(),
      },
    })),

  addEducation: () =>
    set((state) => {
      const { history, future } = pushHistory(state);
      const newEdu: EducationItem = {
        id: `edu-${Date.now()}`,
        degree: 'B.S. in Computer Science',
        school: 'University Name',
        location: 'City, Country',
        startDate: '2018',
        endDate: '2022',
        gpa: '',
        honors: '',
      };
      return {
        history,
        future,
        hasUnsavedChanges: true,
        resume: {
          ...state.resume,
          content: {
            ...state.resume.content,
            education: [...state.resume.content.education, newEdu],
          },
        },
      };
    }),

  removeEducation: (id) =>
    set((state) => {
      const { history, future } = pushHistory(state);
      return {
        history,
        future,
        hasUnsavedChanges: true,
        resume: {
          ...state.resume,
          content: {
            ...state.resume.content,
            education: state.resume.content.education.filter((e) => e.id !== id),
          },
        },
      };
    }),

  updateProject: (id, patch) =>
    set((state) => ({
      hasUnsavedChanges: true,
      resume: {
        ...state.resume,
        content: {
          ...state.resume.content,
          projects: state.resume.content.projects.map((p) =>
            p.id === id ? { ...p, ...patch } : p
          ),
        },
        updatedAt: new Date().toISOString(),
      },
    })),

  addProject: () =>
    set((state) => {
      const { history, future } = pushHistory(state);
      const newProj: ProjectItem = {
        id: `proj-${Date.now()}`,
        name: 'Project Name',
        role: 'Lead Creator',
        url: '',
        description: 'Concise summary of architecture and measurable user impact.',
        highlights: ['Key technical milestone or metric achieved.'],
      };
      return {
        history,
        future,
        hasUnsavedChanges: true,
        resume: {
          ...state.resume,
          content: {
            ...state.resume.content,
            projects: [...state.resume.content.projects, newProj],
          },
        },
      };
    }),

  removeProject: (id) =>
    set((state) => {
      const { history, future } = pushHistory(state);
      return {
        history,
        future,
        hasUnsavedChanges: true,
        resume: {
          ...state.resume,
          content: {
            ...state.resume.content,
            projects: state.resume.content.projects.filter((p) => p.id !== id),
          },
        },
      };
    }),

  updateSkillGroup: (id, patch) =>
    set((state) => ({
      hasUnsavedChanges: true,
      resume: {
        ...state.resume,
        content: {
          ...state.resume.content,
          skills: state.resume.content.skills.map((s) => (s.id === id ? { ...s, ...patch } : s)),
        },
        updatedAt: new Date().toISOString(),
      },
    })),

  addSkillGroup: () =>
    set((state) => {
      const { history, future } = pushHistory(state);
      return {
        history,
        future,
        hasUnsavedChanges: true,
        resume: {
          ...state.resume,
          content: {
            ...state.resume.content,
            skills: [
              ...state.resume.content.skills,
              { id: `sk-${Date.now()}`, category: 'New Skill Group', items: ['Skill 1', 'Skill 2'] },
            ],
          },
        },
      };
    }),

  removeSkillGroup: (id) =>
    set((state) => {
      const { history, future } = pushHistory(state);
      return {
        history,
        future,
        hasUnsavedChanges: true,
        resume: {
          ...state.resume,
          content: {
            ...state.resume.content,
            skills: state.resume.content.skills.filter((s) => s.id !== id),
          },
        },
      };
    }),

  updateCertification: (id, patch) =>
    set((state) => ({
      hasUnsavedChanges: true,
      resume: {
        ...state.resume,
        content: {
          ...state.resume.content,
          certifications: state.resume.content.certifications.map((c) =>
            c.id === id ? { ...c, ...patch } : c
          ),
        },
      },
    })),

  addCertification: () =>
    set((state) => {
      const { history, future } = pushHistory(state);
      return {
        history,
        future,
        hasUnsavedChanges: true,
        resume: {
          ...state.resume,
          content: {
            ...state.resume.content,
            certifications: [
              ...state.resume.content.certifications,
              {
                id: `cert-${Date.now()}`,
                name: 'Certification Title',
                issuer: 'Issuing Organization',
                date: '2025',
                credentialUrl: '',
              },
            ],
          },
        },
      };
    }),

  removeCertification: (id) =>
    set((state) => {
      const { history, future } = pushHistory(state);
      return {
        history,
        future,
        hasUnsavedChanges: true,
        resume: {
          ...state.resume,
          content: {
            ...state.resume.content,
            certifications: state.resume.content.certifications.filter((c) => c.id !== id),
          },
        },
      };
    }),

  updateLanguage: (id, patch) =>
    set((state) => ({
      hasUnsavedChanges: true,
      resume: {
        ...state.resume,
        content: {
          ...state.resume.content,
          languages: state.resume.content.languages.map((l) =>
            l.id === id ? { ...l, ...patch } : l
          ),
        },
      },
    })),

  addLanguage: () =>
    set((state) => {
      const { history, future } = pushHistory(state);
      return {
        history,
        future,
        hasUnsavedChanges: true,
        resume: {
          ...state.resume,
          content: {
            ...state.resume.content,
            languages: [
              ...state.resume.content.languages,
              { id: `lang-${Date.now()}`, name: 'Spanish', proficiency: 'Conversational' },
            ],
          },
        },
      };
    }),

  removeLanguage: (id) =>
    set((state) => {
      const { history, future } = pushHistory(state);
      return {
        history,
        future,
        hasUnsavedChanges: true,
        resume: {
          ...state.resume,
          content: {
            ...state.resume.content,
            languages: state.resume.content.languages.filter((l) => l.id !== id),
          },
        },
      };
    }),

  updateStyles: (patch) =>
    set((state) => ({
      hasUnsavedChanges: true,
      resume: {
        ...state.resume,
        styles: { ...state.resume.styles, ...patch },
        updatedAt: new Date().toISOString(),
      },
    })),

  updatePhoto: (patch) =>
    set((state) => ({
      hasUnsavedChanges: true,
      resume: {
        ...state.resume,
        styles: {
          ...state.resume.styles,
          photo: { ...state.resume.styles.photo, ...patch },
        },
        updatedAt: new Date().toISOString(),
      },
    })),

  updateLayout: (patch) =>
    set((state) => {
      const { history, future } = pushHistory(state);
      return {
        history,
        future,
        hasUnsavedChanges: true,
        resume: {
          ...state.resume,
          layout: { ...state.resume.layout, ...patch },
          updatedAt: new Date().toISOString(),
        },
      };
    }),

  updateSectionTitle: (section, title) =>
    set((state) => ({
      hasUnsavedChanges: true,
      resume: {
        ...state.resume,
        layout: {
          ...state.resume.layout,
          sectionTitles: { ...state.resume.layout.sectionTitles, [section]: title },
        },
      },
    })),

  toggleSectionVisibility: (section) =>
    set((state) => {
      const hidden = state.resume.layout.hiddenSections;
      const isHidden = hidden.includes(section);
      return {
        hasUnsavedChanges: true,
        resume: {
          ...state.resume,
          layout: {
            ...state.resume.layout,
            hiddenSections: isHidden ? hidden.filter((s) => s !== section) : [...hidden, section],
          },
        },
      };
    }),

  moveSectionToColumn: (section, target) =>
    set((state) => {
      const main = state.resume.layout.mainSections.filter((s) => s !== section);
      const sidebar = state.resume.layout.sidebarSections.filter((s) => s !== section);
      if (target === 'main') main.push(section);
      else sidebar.push(section);
      return {
        hasUnsavedChanges: true,
        resume: {
          ...state.resume,
          layout: { ...state.resume.layout, mainSections: main, sidebarSections: sidebar },
        },
      };
    }),

  reorderSection: (column, fromIdx, toIdx) =>
    set((state) => {
      const key = column === 'main' ? 'mainSections' : 'sidebarSections';
      const arr = [...state.resume.layout[key]];
      if (fromIdx < 0 || toIdx < 0 || fromIdx >= arr.length || toIdx >= arr.length) return state;
      const [moved] = arr.splice(fromIdx, 1);
      arr.splice(toIdx, 0, moved);
      return {
        hasUnsavedChanges: true,
        resume: {
          ...state.resume,
          layout: { ...state.resume.layout, [key]: arr },
        },
      };
    }),
}));

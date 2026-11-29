import designHeavyRaw from './designHeavy.json';
import classicAcademicRaw from './classicAcademic.json';
import {
  ACADEMIC_RESEARCHER_CONTENT,
  CREATIVE_DIRECTOR_CONTENT,
  TECH_LEAD_CONTENT,
} from './defaultContents';
import { ResumeContent, TemplateConfig } from '../types/resume';

function resolveContent(key: string): ResumeContent {
  if (key === 'creative') return structuredClone(CREATIVE_DIRECTOR_CONTENT);
  if (key === 'academic') return structuredClone(ACADEMIC_RESEARCHER_CONTENT);
  return structuredClone(TECH_LEAD_CONTENT);
}

const rawTemplates = [...designHeavyRaw, ...classicAcademicRaw] as Array<
  Omit<TemplateConfig, 'content'> & { contentKey: string }
>;

export const TEMPLATES: TemplateConfig[] = rawTemplates.map((raw) => ({
  id: raw.id,
  name: raw.name,
  category: raw.category,
  subCategory: raw.subCategory,
  description: raw.description,
  atsFriendly: raw.atsFriendly,
  isPro: raw.isPro,
  layout: raw.layout as TemplateConfig['layout'],
  styles: raw.styles as TemplateConfig['styles'],
  content: resolveContent(raw.contentKey),
}));

export function getTemplateById(id: string): TemplateConfig {
  return TEMPLATES.find((t) => t.id === id) || TEMPLATES[0];
}

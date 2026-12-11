import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { RawTemplateDefinition } from './types.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const TEMPLATES_DIR = path.resolve(__dirname, '../../templates');

let cachedTemplates: RawTemplateDefinition[] | null = null;

export function loadAllTemplates(): RawTemplateDefinition[] {
  if (cachedTemplates) return cachedTemplates;
  const designPath = path.join(TEMPLATES_DIR, 'designHeavy.json');
  const classicPath = path.join(TEMPLATES_DIR, 'classicAcademic.json');

  if (!fs.existsSync(designPath) || !fs.existsSync(classicPath)) {
    throw new Error(
      `Template JSON files missing in ${TEMPLATES_DIR}. Expected designHeavy.json and classicAcademic.json.`
    );
  }

  const design = JSON.parse(fs.readFileSync(designPath, 'utf8')) as RawTemplateDefinition[];
  const classic = JSON.parse(fs.readFileSync(classicPath, 'utf8')) as RawTemplateDefinition[];
  cachedTemplates = [...design, ...classic];
  return cachedTemplates;
}

export function getTemplateOrDefault(templateId?: string): RawTemplateDefinition {
  const all = loadAllTemplates();
  if (!templateId) return all[0];
  const found = all.find((t) => t.id === templateId);
  if (!found) {
    const validIds = all.map((t) => t.id).join(', ');
    throw new Error(`Unknown templateId "${templateId}". Available templates: ${validIds}`);
  }
  return found;
}

export function recommendTemplateForContext(input: {
  level?: string;
  industry?: string;
  atsStrict?: boolean;
}): RawTemplateDefinition {
  const all = loadAllTemplates();
  if (input.atsStrict) {
    return all.find((t) => t.id === 'ats-strict-plain') || all[0];
  }
  const ind = (input.industry || '').toLowerCase();
  const lvl = (input.level || '').toLowerCase();

  if (ind.includes('academ') || ind.includes('research') || ind.includes('phd')) {
    return all.find((t) => t.id === 'oxford-academic') || all[0];
  }
  if (ind.includes('legal') || ind.includes('law')) {
    return all.find((t) => t.id === 'legal-counsel') || all[0];
  }
  if (ind.includes('medic') || ind.includes('clinic') || ind.includes('health')) {
    return all.find((t) => t.id === 'medical-clinical') || all[0];
  }
  if (ind.includes('design') || ind.includes('creative') || ind.includes('brand')) {
    return all.find((t) => t.id === 'creative-atelier') || all[0];
  }
  if (ind.includes('finance') || ind.includes('bank') || ind.includes('consult')) {
    return all.find((t) => t.id === 'harvard-classic') || all[0];
  }
  if (ind.includes('product')) {
    return all.find((t) => t.id === 'microsoft-pm') || all[0];
  }
  if (lvl.includes('exec') || lvl.includes('vp') || lvl.includes('director')) {
    return all.find((t) => t.id === 'executive-ivory') || all[0];
  }
  if (ind.includes('software') || ind.includes('eng') || ind.includes('tech')) {
    return all.find((t) => t.id === 'google-engineering') || all[0];
  }
  return all.find((t) => t.id === 'modern-sidebar') || all[0];
}

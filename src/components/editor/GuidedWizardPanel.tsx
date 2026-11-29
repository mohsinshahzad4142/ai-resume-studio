import { useState } from 'react';
import { Plus, Trash2, Copy, ChevronLeft, ChevronRight } from 'lucide-react';
import { useResumeStore } from '../../store/useResumeStore';

const STEPS = [
  'Personal',
  'Summary',
  'Experience',
  'Education',
  'Projects',
  'Skills',
  'Certifications',
  'Languages',
] as const;

export function GuidedWizardPanel() {
  const [stepIndex, setStepIndex] = useState(0);
  const {
    resume,
    updatePersonal,
    updateSummary,
    addExperience,
    updateExperience,
    duplicateExperience,
    removeExperience,
    addEducation,
    updateEducation,
    removeEducation,
    addProject,
    updateProject,
    removeProject,
    addSkillGroup,
    updateSkillGroup,
    removeSkillGroup,
    addCertification,
    updateCertification,
    removeCertification,
    addLanguage,
    updateLanguage,
    removeLanguage,
  } = useResumeStore();

  const { content } = resume;
  const step = STEPS[stepIndex];

  const inputClass =
    'w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500';

  return (
    <div className="space-y-4 text-xs">
      {/* Step Pills Selector (Interactive tabs) */}
      <div className="flex flex-wrap gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
        {STEPS.map((label, idx) => (
          <button
            key={label}
            type="button"
            onClick={() => setStepIndex(idx)}
            className={`px-2 py-1 rounded-md text-[11px] font-medium transition-colors whitespace-nowrap ${
              stepIndex === idx
                ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            {idx + 1}. {label}
          </button>
        ))}
      </div>

      {/* Step Content */}
      {step === 'Personal' && (
        <div className="space-y-2.5">
          <div>
            <label className="block text-slate-500 dark:text-slate-400 mb-1">Full Name</label>
            <input
              className={inputClass}
              value={content.personal.fullName}
              onChange={(e) => updatePersonal({ fullName: e.target.value })}
            />
          </div>
          <div>
            <label className="block text-slate-500 dark:text-slate-400 mb-1">Headline / Role</label>
            <input
              className={inputClass}
              value={content.personal.headline}
              onChange={(e) => updatePersonal({ headline: e.target.value })}
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-slate-500 dark:text-slate-400 mb-1">Email</label>
              <input
                className={inputClass}
                value={content.personal.email}
                onChange={(e) => updatePersonal({ email: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-slate-500 dark:text-slate-400 mb-1">Phone</label>
              <input
                className={inputClass}
                value={content.personal.phone}
                onChange={(e) => updatePersonal({ phone: e.target.value })}
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-slate-500 dark:text-slate-400 mb-1">Location</label>
              <input
                className={inputClass}
                value={content.personal.location}
                onChange={(e) => updatePersonal({ location: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-slate-500 dark:text-slate-400 mb-1">Website</label>
              <input
                className={inputClass}
                value={content.personal.website}
                onChange={(e) => updatePersonal({ website: e.target.value })}
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-slate-500 dark:text-slate-400 mb-1">LinkedIn</label>
              <input
                className={inputClass}
                value={content.personal.linkedin}
                onChange={(e) => updatePersonal({ linkedin: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-slate-500 dark:text-slate-400 mb-1">GitHub</label>
              <input
                className={inputClass}
                value={content.personal.github}
                onChange={(e) => updatePersonal({ github: e.target.value })}
              />
            </div>
          </div>
        </div>
      )}

      {step === 'Summary' && (
        <div className="space-y-2">
          <label className="block text-slate-500 dark:text-slate-400">
            Professional Summary (3–4 high-impact sentences)
          </label>
          <textarea
            rows={6}
            className={inputClass}
            value={content.summary}
            onChange={(e) => updateSummary(e.target.value)}
            placeholder="Summarize your years of experience, core technical domains, and headline metrics..."
          />
        </div>
      )}

      {step === 'Experience' && (
        <div className="space-y-3">
          <button
            type="button"
            onClick={addExperience}
            className="w-full flex items-center justify-center gap-1.5 py-2 rounded-lg bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 font-medium border border-indigo-200 dark:border-indigo-800 hover:bg-indigo-100"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Work Experience</span>
          </button>
          {content.experience.map((exp) => (
            <div
              key={exp.id}
              className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <input
                  className={`${inputClass} font-semibold`}
                  value={exp.role}
                  onChange={(e) => updateExperience(exp.id, { role: e.target.value })}
                  placeholder="Role Title"
                />
                <button
                  type="button"
                  onClick={() => duplicateExperience(exp.id)}
                  className="p-1.5 text-slate-500 hover:text-indigo-600"
                  title="Duplicate entry"
                >
                  <Copy className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => removeExperience(exp.id)}
                  className="p-1.5 text-rose-500 hover:text-rose-600"
                  title="Remove entry"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input
                  className={inputClass}
                  value={exp.company}
                  onChange={(e) => updateExperience(exp.id, { company: e.target.value })}
                  placeholder="Company"
                />
                <input
                  className={inputClass}
                  value={exp.location}
                  onChange={(e) => updateExperience(exp.id, { location: e.target.value })}
                  placeholder="Location"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input
                  className={inputClass}
                  value={exp.startDate}
                  onChange={(e) => updateExperience(exp.id, { startDate: e.target.value })}
                  placeholder="Start (e.g. Jan 2022)"
                />
                <input
                  className={inputClass}
                  value={exp.current ? 'Present' : exp.endDate}
                  onChange={(e) =>
                    updateExperience(exp.id, {
                      endDate: e.target.value,
                      current: e.target.value.toLowerCase() === 'present',
                    })
                  }
                  placeholder="End or Present"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-500 mb-1">
                  Bullets (one per line)
                </label>
                <textarea
                  rows={4}
                  className={inputClass}
                  value={exp.bullets.join('\n')}
                  onChange={(e) =>
                    updateExperience(exp.id, {
                      bullets: e.target.value.split('\n'),
                    })
                  }
                />
              </div>
            </div>
          ))}
        </div>
      )}

      {step === 'Education' && (
        <div className="space-y-3">
          <button
            type="button"
            onClick={addEducation}
            className="w-full flex items-center justify-center gap-1.5 py-2 rounded-lg bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 font-medium border border-indigo-200 dark:border-indigo-800"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Education</span>
          </button>
          {content.education.map((edu) => (
            <div
              key={edu.id}
              className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2"
            >
              <div className="flex items-center gap-2">
                <input
                  className={`${inputClass} font-semibold`}
                  value={edu.degree}
                  onChange={(e) => updateEducation(edu.id, { degree: e.target.value })}
                  placeholder="Degree"
                />
                <button
                  type="button"
                  onClick={() => removeEducation(edu.id)}
                  className="p-1.5 text-rose-500"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
              <input
                className={inputClass}
                value={edu.school}
                onChange={(e) => updateEducation(edu.id, { school: e.target.value })}
                placeholder="Institution"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  className={inputClass}
                  value={edu.startDate}
                  onChange={(e) => updateEducation(edu.id, { startDate: e.target.value })}
                  placeholder="Start Year"
                />
                <input
                  className={inputClass}
                  value={edu.endDate}
                  onChange={(e) => updateEducation(edu.id, { endDate: e.target.value })}
                  placeholder="End Year"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input
                  className={inputClass}
                  value={edu.gpa}
                  onChange={(e) => updateEducation(edu.id, { gpa: e.target.value })}
                  placeholder="GPA (optional)"
                />
                <input
                  className={inputClass}
                  value={edu.honors}
                  onChange={(e) => updateEducation(edu.id, { honors: e.target.value })}
                  placeholder="Honors"
                />
              </div>
            </div>
          ))}
        </div>
      )}

      {step === 'Projects' && (
        <div className="space-y-3">
          <button
            type="button"
            onClick={addProject}
            className="w-full flex items-center justify-center gap-1.5 py-2 rounded-lg bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 font-medium border border-indigo-200 dark:border-indigo-800"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Project</span>
          </button>
          {content.projects.map((proj) => (
            <div
              key={proj.id}
              className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2"
            >
              <div className="flex items-center gap-2">
                <input
                  className={`${inputClass} font-semibold`}
                  value={proj.name}
                  onChange={(e) => updateProject(proj.id, { name: e.target.value })}
                  placeholder="Project Name"
                />
                <button
                  type="button"
                  onClick={() => removeProject(proj.id)}
                  className="p-1.5 text-rose-500"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input
                  className={inputClass}
                  value={proj.role}
                  onChange={(e) => updateProject(proj.id, { role: e.target.value })}
                  placeholder="Role"
                />
                <input
                  className={inputClass}
                  value={proj.url}
                  onChange={(e) => updateProject(proj.id, { url: e.target.value })}
                  placeholder="URL"
                />
              </div>
              <textarea
                rows={2}
                className={inputClass}
                value={proj.description}
                onChange={(e) => updateProject(proj.id, { description: e.target.value })}
                placeholder="Description"
              />
            </div>
          ))}
        </div>
      )}

      {step === 'Skills' && (
        <div className="space-y-3">
          <button
            type="button"
            onClick={addSkillGroup}
            className="w-full flex items-center justify-center gap-1.5 py-2 rounded-lg bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 font-medium border border-indigo-200 dark:border-indigo-800"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Skill Group</span>
          </button>
          {content.skills.map((group) => (
            <div
              key={group.id}
              className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2"
            >
              <div className="flex items-center gap-2">
                <input
                  className={`${inputClass} font-semibold`}
                  value={group.category}
                  onChange={(e) => updateSkillGroup(group.id, { category: e.target.value })}
                  placeholder="Category"
                />
                <button
                  type="button"
                  onClick={() => removeSkillGroup(group.id)}
                  className="p-1.5 text-rose-500"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
              <input
                className={inputClass}
                value={group.items.join(', ')}
                onChange={(e) =>
                  updateSkillGroup(group.id, {
                    items: e.target.value
                      .split(',')
                      .map((s) => s.trim())
                      .filter(Boolean),
                  })
                }
                placeholder="Comma-separated skills"
              />
            </div>
          ))}
        </div>
      )}

      {step === 'Certifications' && (
        <div className="space-y-3">
          <button
            type="button"
            onClick={addCertification}
            className="w-full flex items-center justify-center gap-1.5 py-2 rounded-lg bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 font-medium border border-indigo-200 dark:border-indigo-800"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Certification</span>
          </button>
          {content.certifications.map((cert) => (
            <div
              key={cert.id}
              className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2"
            >
              <div className="flex items-center gap-2">
                <input
                  className={inputClass}
                  value={cert.name}
                  onChange={(e) => updateCertification(cert.id, { name: e.target.value })}
                  placeholder="Certification Name"
                />
                <button
                  type="button"
                  onClick={() => removeCertification(cert.id)}
                  className="p-1.5 text-rose-500"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input
                  className={inputClass}
                  value={cert.issuer}
                  onChange={(e) => updateCertification(cert.id, { issuer: e.target.value })}
                  placeholder="Issuer"
                />
                <input
                  className={inputClass}
                  value={cert.date}
                  onChange={(e) => updateCertification(cert.id, { date: e.target.value })}
                  placeholder="Year"
                />
              </div>
            </div>
          ))}
        </div>
      )}

      {step === 'Languages' && (
        <div className="space-y-3">
          <button
            type="button"
            onClick={addLanguage}
            className="w-full flex items-center justify-center gap-1.5 py-2 rounded-lg bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 font-medium border border-indigo-200 dark:border-indigo-800"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Language</span>
          </button>
          {content.languages.map((lang) => (
            <div
              key={lang.id}
              className="flex items-center gap-2 p-2.5 rounded-xl border border-slate-200 dark:border-slate-800"
            >
              <input
                className={inputClass}
                value={lang.name}
                onChange={(e) => updateLanguage(lang.id, { name: e.target.value })}
                placeholder="Language"
              />
              <input
                className={inputClass}
                value={lang.proficiency}
                onChange={(e) => updateLanguage(lang.id, { proficiency: e.target.value })}
                placeholder="Proficiency"
              />
              <button
                type="button"
                onClick={() => removeLanguage(lang.id)}
                className="p-1.5 text-rose-500"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Wizard Navigation */}
      <div className="flex items-center justify-between pt-3 border-t border-slate-200 dark:border-slate-800">
        <button
          type="button"
          disabled={stepIndex === 0}
          onClick={() => setStepIndex((i) => Math.max(0, i - 1))}
          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 disabled:opacity-40"
        >
          <ChevronLeft className="w-3.5 h-3.5" />
          <span>Previous</span>
        </button>
        <span className="text-slate-400 tabular-nums">
          Step {stepIndex + 1} of {STEPS.length}
        </span>
        <button
          type="button"
          disabled={stepIndex === STEPS.length - 1}
          onClick={() => setStepIndex((i) => Math.min(STEPS.length - 1, i + 1))}
          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-indigo-600 text-white disabled:opacity-40"
        >
          <span>Next</span>
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}

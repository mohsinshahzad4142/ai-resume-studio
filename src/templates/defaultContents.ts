import { ResumeContent } from '../types/resume';

export const TECH_LEAD_CONTENT: ResumeContent = {
  personal: {
    fullName: 'Elena Vance',
    headline: 'Staff Full-Stack & Distributed Systems Engineer',
    email: 'elena.vance@example.com',
    phone: '+1 (415) 555-0194',
    location: 'San Francisco, CA',
    website: 'elenavance.dev',
    linkedin: 'linkedin.com/in/elenavance',
    github: 'github.com/elenavance',
    photoUrl: '/src/assets/images/avatar_tech_lead_1795995379085.jpg',
  },
  summary:
    'Staff Software Engineer with 8+ years architecting low-latency distributed platforms, React/TypeScript web applications, and AI-enabled developer tooling. Scaled multi-region checkout and observability pipelines serving 45M+ monthly active users with 99.99% uptime.',
  experience: [
    {
      id: 'exp-1',
      role: 'Staff Software Engineer',
      company: 'Linearity Cloud',
      location: 'San Francisco, CA',
      startDate: 'Jan 2023',
      endDate: 'Present',
      current: true,
      bullets: [
        'Architected an edge-cached GraphQL & WebSocket sync engine reducing P95 canvas latency by 64% (410ms to 148ms) across 1.8M daily workspaces.',
        'Led a 9-engineer platform squad migrating legacy billing microservices to TypeScript and PostgreSQL, cutting monthly cloud spend by $142K.',
        'Designed zero-downtime schema migration tooling adopted by 14 engineering teams, reducing deployment rollbacks by 81%.',
      ],
    },
    {
      id: 'exp-2',
      role: 'Senior Full-Stack Engineer',
      company: 'Stripework Systems',
      location: 'Seattle, WA',
      startDate: 'Mar 2020',
      endDate: 'Dec 2022',
      current: false,
      bullets: [
        'Built real-time fraud telemetry dashboards in React 18 and D3 processing 28,000 events/sec with sub-second anomaly highlighting.',
        'Implemented automated canary verification gates across 40+ services, improving release velocity from weekly to 12+ deploys/day.',
      ],
    },
    {
      id: 'exp-3',
      role: 'Software Engineer',
      company: 'Northstar Analytics',
      location: 'Austin, TX',
      startDate: 'Jun 2018',
      endDate: 'Feb 2020',
      current: false,
      bullets: [
        'Developed modular TypeScript SDKs and interactive query builders used by 4,200+ enterprise data analysts.',
        'Optimized SQL aggregation pipelines, cutting average report generation time from 14s to 1.9s.',
      ],
    },
  ],
  education: [
    {
      id: 'edu-1',
      degree: 'B.S. in Computer Science',
      school: 'University of California, Berkeley',
      location: 'Berkeley, CA',
      startDate: '2014',
      endDate: '2018',
      gpa: '3.92 / 4.00',
      honors: 'Regents Scholar, Summa Cum Laude',
    },
  ],
  projects: [
    {
      id: 'proj-1',
      name: 'PulseTrace OpenTelemetry Viewer',
      role: 'Creator & Maintainer',
      url: 'github.com/elenavance/pulsetrace',
      description: 'Browser-based flamegraph & trace explorer with 3,400+ GitHub stars.',
      highlights: ['WebWorker-powered span indexing for 500k+ trace nodes at 60fps.'],
    },
  ],
  skills: [
    {
      id: 'sk-1',
      category: 'Languages & Frontend',
      items: ['TypeScript', 'React', 'Next.js', 'Tailwind CSS', 'Python', 'Go', 'SQL'],
    },
    {
      id: 'sk-2',
      category: 'Infrastructure & Data',
      items: ['PostgreSQL', 'Redis', 'Kubernetes', 'GCP', 'Kafka', 'GraphQL', 'Docker'],
    },
  ],
  certifications: [
    {
      id: 'cert-1',
      name: 'Google Cloud Professional Cloud Architect',
      issuer: 'Google Cloud',
      date: '2024',
      credentialUrl: '',
    },
  ],
  languages: [
    { id: 'lang-1', name: 'English', proficiency: 'Native' },
    { id: 'lang-2', name: 'Mandarin', proficiency: 'Professional Working' },
  ],
};

export const CREATIVE_DIRECTOR_CONTENT: ResumeContent = {
  personal: {
    fullName: 'Clara Lindqvist',
    headline: 'Principal Product Designer & Design Systems Lead',
    email: 'clara@lindqvist.studio',
    phone: '+46 70 555 0148',
    location: 'Stockholm / London',
    website: 'lindqvist.studio',
    linkedin: 'linkedin.com/in/claralindqvist',
    github: '',
    photoUrl: '/src/assets/images/avatar_creative_director_1795995379792.jpg',
  },
  summary:
    'Design leader specializing in multi-platform design systems, spatial canvas interfaces, and editorial digital products. Guided flagship product redesigns that lifted enterprise trial-to-paid conversion by 38% across 120+ countries.',
  experience: [
    {
      id: 'exp-1',
      role: 'Principal Product Designer',
      company: 'Atelier Craft Tools',
      location: 'Stockholm, Sweden',
      startDate: 'Apr 2022',
      endDate: 'Present',
      current: true,
      bullets: [
        'Directed a 14-designer visual architecture overhaul across desktop canvas, mobile companion, and web marketplace surfaces.',
        'Established a 240-token Figma-to-Tailwind design system adopted across 18 product squads, cutting UI QA regressions by 52%.',
        'Partnered with Product Leadership to launch collaborative live templates, growing weekly active creators from 190K to 640K.',
      ],
    },
    {
      id: 'exp-2',
      role: 'Senior Brand & UX Designer',
      company: 'Nordic Commerce Co.',
      location: 'London, UK',
      startDate: 'Aug 2019',
      endDate: 'Mar 2022',
      current: false,
      bullets: [
        'Redesigned editorial storefront journeys and checkout ergonomics, lifting mobile AOV by 22% over 4 quarters.',
        'Conducted 60+ moderated usability studies to streamline onboarding time from 9 minutes to 95 seconds.',
      ],
    },
  ],
  education: [
    {
      id: 'edu-1',
      degree: 'M.F.A. in Interaction Design',
      school: 'Royal College of Art',
      location: 'London, UK',
      startDate: '2017',
      endDate: '2019',
      gpa: '',
      honors: 'Distinction Thesis Award',
    },
  ],
  projects: [
    {
      id: 'proj-1',
      name: 'Forma Type Foundry Kit',
      role: 'Design Director',
      url: 'lindqvist.studio/forma',
      description: 'Open-source variable typography pairing showcase for SaaS teams.',
      highlights: ['Featured in Typewolf and adopted by 12,000+ product designers.'],
    },
  ],
  skills: [
    {
      id: 'sk-1',
      category: 'Design & Prototyping',
      items: ['Figma', 'Design Systems', 'Typography', 'Motion Choreography', 'WCAG AA Accessibility'],
    },
    {
      id: 'sk-2',
      category: 'Research & Execution',
      items: ['User Interviews', 'Information Architecture', 'HTML/CSS', 'React Prototyping'],
    },
  ],
  certifications: [
    {
      id: 'cert-1',
      name: 'IAAP Certified Professional in Accessibility (CPACC)',
      issuer: 'IAAP',
      date: '2023',
      credentialUrl: '',
    },
  ],
  languages: [
    { id: 'lang-1', name: 'English', proficiency: 'Bilingual' },
    { id: 'lang-2', name: 'Swedish', proficiency: 'Native' },
    { id: 'lang-3', name: 'French', proficiency: 'Conversational' },
  ],
};

export const ACADEMIC_RESEARCHER_CONTENT: ResumeContent = {
  personal: {
    fullName: 'Dr. Margaret Bennett',
    headline: 'Associate Professor of Computational Biology & Genomics',
    email: 'm.bennett@oxford-lab.edu',
    phone: '+44 1865 555 0172',
    location: 'Oxford, United Kingdom',
    website: 'bennettlab.org',
    linkedin: 'linkedin.com/in/drmargaretbennett',
    github: 'github.com/bennett-genomics',
    photoUrl: '/src/assets/images/avatar_academic_researcher_1795995380182.jpg',
  },
  summary:
    'Computational biologist with 12+ years leading NIH and Wellcome Trust-funded research in single-cell transcriptomics, protein folding inference, and reproducible bioinformatics pipelines. Author of 34 peer-reviewed articles (h-index: 26).',
  experience: [
    {
      id: 'exp-1',
      role: 'Associate Professor & Principal Investigator',
      company: 'Oxford Centre for Genomic Medicine',
      location: 'Oxford, UK',
      startDate: 'Sep 2020',
      endDate: 'Present',
      current: true,
      bullets: [
        'Secured £2.4M in competitive Wellcome Trust & Horizon Europe research grants across 4 multi-institution clinical genomics studies.',
        'Supervised 7 Ph.D. candidates and 4 postdoctoral fellows; 100% placement into faculty or senior biotech scientist roles.',
        'Published 14 senior-author papers in Nature Biotechnology, Genome Research, and Bioinformatics (4,100+ total citations).',
      ],
    },
    {
      id: 'exp-2',
      role: 'Postdoctoral Research Fellow',
      company: 'Broad Institute of MIT and Harvard',
      location: 'Cambridge, MA',
      startDate: 'Jul 2016',
      endDate: 'Aug 2020',
      current: false,
      bullets: [
        'Developed Bayesian spatial clustering algorithms for single-cell RNA-seq datasets exceeding 2M cells.',
        'Co-authored open-source Python & R Bioconductor packages downloaded 180,000+ times globally.',
      ],
    },
  ],
  education: [
    {
      id: 'edu-1',
      degree: 'Ph.D. in Computational Biology',
      school: 'University of Cambridge',
      location: 'Cambridge, UK',
      startDate: '2012',
      endDate: '2016',
      gpa: '',
      honors: 'Wellcome Doctoral Fellowship',
    },
    {
      id: 'edu-2',
      degree: 'M.Sc. in Applied Mathematics (First Class)',
      school: 'Imperial College London',
      location: 'London, UK',
      startDate: '2011',
      endDate: '2012',
      gpa: '',
      honors: 'Departmental Medal',
    },
  ],
  projects: [
    {
      id: 'proj-1',
      name: 'CellAtlas-Bench Open Benchmark',
      role: 'Lead Consortium Chair',
      url: 'bennettlab.org/cellatlas',
      description: 'Standardized cross-tissue annotation benchmark adopted by 28 academic labs.',
      highlights: ['Published dataset and reproducible Nextflow pipeline in Nature Methods (2024).'],
    },
  ],
  skills: [
    {
      id: 'sk-1',
      category: 'Computational & Statistical Methods',
      items: ['Python', 'R / Bioconductor', 'PyTorch', 'Bayesian Inference', 'Nextflow', 'Snakemake'],
    },
    {
      id: 'sk-2',
      category: 'Genomics & Domain Expertise',
      items: ['scRNA-seq', 'Spatial Transcriptomics', 'GWAS', 'Grant Writing', 'Clinical Study Design'],
    },
  ],
  certifications: [
    {
      id: 'cert-1',
      name: 'Fellow of the Royal Society of Biology (FRSB)',
      issuer: 'Royal Society of Biology',
      date: '2023',
      credentialUrl: '',
    },
  ],
  languages: [
    { id: 'lang-1', name: 'English', proficiency: 'Native' },
    { id: 'lang-2', name: 'German', proficiency: 'Reading & Academic' },
  ],
};

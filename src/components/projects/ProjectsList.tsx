'use client';

import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { formatDate } from '@/lib/format';

interface ProjectEntry {
  id: string;
  year: string;
  month: string;
  date: string | null;
  dateRaw: string | number;
  client: string;
  brandProjectCode: string;
  natureOfRequirement: string;
  timeOfEvent: string;
  presenterApp: string;
  viewerApp: string;
  virtualEngagement: string;
  numberOfAttendees: string;
  creativeDevelopment: Record<string, string>;
  projectManagement: Record<string, string>;
  eventProductionTeam: Record<string, string>;
  rowNumber: number;
}

interface ProjectsByYear {
  [year: string]: ProjectEntry[];
}

export default function ProjectsList() {
  const [projectsByYear, setProjectsByYear] = useState<ProjectsByYear>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [expandedYears, setExpandedYears] = useState<Record<string, boolean>>({});
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedYear, setSelectedYear] = useState<string>('all');

  useEffect(() => {
    async function loadProjects() {
      try {
        const url = new URL('/api/projects', window.location.origin);
        if (selectedYear !== 'all') {
          url.searchParams.set('year', selectedYear);
        }
        if (searchQuery) {
          url.searchParams.set('client', searchQuery);
        }

        const res = await fetch(url.toString(), { cache: 'no-store' });
        if (!res.ok) throw new Error('Failed to load projects');
        const data = await res.json();
        
        if (data.projects) {
          setProjectsByYear(data.projects);
          
          const initialExpanded: Record<string, boolean> = {};
          for (const year of Object.keys(data.projects)) {
            initialExpanded[year] = true;
          }
          setExpandedYears(initialExpanded);
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unknown error');
      } finally {
        setLoading(false);
      }
    }

    loadProjects();
  }, [selectedYear, searchQuery]);

  const toggleYear = (year: string) => {
    setExpandedYears(prev => ({
      ...prev,
      [year]: !prev[year]
    }));
  };

  const formatFieldValue = (value: string): string => {
    if (!value || value.trim() === '' || value === 'N/A' || value === 'NA') {
      return '—';
    }
    return value;
  };

  const renderRetailList = (project: ProjectEntry) => {
    const sections = [
      {
        title: 'Event Details',
        fields: [
          { label: 'Date', value: formatDate(project.date) },
          { label: 'Time', value: project.timeOfEvent },
          { label: 'Nature', value: project.natureOfRequirement },
          { label: 'Attendees', value: project.numberOfAttendees },
        ]
      },
      {
        title: 'Technical',
        fields: [
          { label: 'Presenter App', value: project.presenterApp },
          { label: 'Viewer App', value: project.viewerApp },
          { label: 'Virtual Engagement', value: project.virtualEngagement },
        ]
      },
      {
        title: 'Creative Development',
        fields: Object.entries(project.creativeDevelopment).map(([key, value]) => ({
          label: key,
          value: value as string
        }))
      },
      {
        title: 'Project Management',
        fields: Object.entries(project.projectManagement).map(([key, value]) => ({
          label: key,
          value: value as string
        }))
      },
      {
        title: 'Event Production',
        fields: Object.entries(project.eventProductionTeam).map(([key, value]) => ({
          label: key,
          value: value as string
        }))
      }
    ];

    return sections.map((section, sectionIndex) => {
      const hasContent = section.fields.some(field => field.value && field.value.trim() !== '');
      if (!hasContent) return null;

      return (
        <div key={sectionIndex} className="mb-4">
          <h4 className="font-label-caps text-label-caps text-on-surface-variant uppercase mb-2 border-b border-outline-variant pb-1">
            {section.title}
          </h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            {section.fields.map((field, fieldIndex) => (
              field.value && field.value.trim() !== '' && (
                <div key={fieldIndex} className="flex flex-col">
                  <span className="font-body-xs text-body-xs text-on-surface-variant">{field.label}</span>
                  <span className="font-body-sm text-body-sm text-primary">{formatFieldValue(field.value)}</span>
                </div>
              )
            ))}
          </div>
        </div>
      );
    });
  };

  if (loading) {
    return (
      <section className="py-8 text-center" aria-labelledby="projects-list-heading">
        <p className="font-label-caps text-label-caps text-on-surface-variant">[LOADING...]</p>
      </section>
    );
  }

  if (error) {
    return (
      <section className="py-8 text-center" aria-labelledby="projects-list-heading">
        <p className="font-body-sm text-body-sm text-error">{error}</p>
      </section>
    );
  }

  const sortedYears = Object.keys(projectsByYear).sort();

  return (
    <section className="py-8" aria-labelledby="projects-list-heading">
      <div className="mb-6 flex flex-col sm:flex-row gap-4 justify-between items-start sm:items-center">
        <div>
          <h2 id="projects-list-heading" className="font-headline-sm text-headline-sm text-primary uppercase">
            Project List
          </h2>
          <p className="font-body-sm text-body-sm text-on-surface-variant mt-1">
            {Object.values(projectsByYear).reduce((sum, projects) => sum + projects.length, 0)} total projects
          </p>
        </div>
        <div className="flex gap-3">
          <input
            type="text"
            placeholder="Search client or project..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="bg-surface-container-lowest border border-outline-variant text-primary font-body-sm text-body-sm px-3 py-2 rounded-DEFAULT focus:outline-none focus-visible:ring-2 focus-visible:ring-primary w-64"
            aria-label="Search projects"
          />
          <select
            value={selectedYear}
            onChange={(e) => setSelectedYear(e.target.value)}
            className="bg-surface-container-lowest border border-outline-variant text-primary font-label-caps text-label-caps px-3 py-2 rounded-DEFAULT focus:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer"
            aria-label="Filter by year"
          >
            <option value="all">All Years</option>
            {sortedYears.map(year => (
              <option key={year} value={year}>{year}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="space-y-6">
        <AnimatePresence>
          {sortedYears.map(year => {
            const projects = projectsByYear[year] || [];
            const isExpanded = expandedYears[year] !== false;

            return (
              <motion.div
                key={year}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="bg-surface-container-lowest border border-outline-variant rounded-lg overflow-hidden"
              >
                <button
                  onClick={() => toggleYear(year)}
                  className="w-full flex justify-between items-center p-4 hover:bg-surface-container-low transition-colors text-left"
                  aria-expanded={isExpanded}
                  aria-controls={`year-${year}-content`}
                >
                  <div>
                    <h3 className="font-headline-sm text-headline-sm text-primary">{year}</h3>
                    <p className="font-body-sm text-body-sm text-on-surface-variant mt-1">
                      {projects.length} projects
                    </p>
                  </div>
                  <svg
                    className={`w-6 h-6 text-on-surface-variant transition-transform ${isExpanded ? 'rotate-180' : ''}`}
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                </button>

                <AnimatePresence>
                  {isExpanded && (
                    <motion.div
                      id={`year-${year}-content`}
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.3 }}
                      className="overflow-hidden"
                    >
                      <div className="px-4 pb-4 space-y-4">
                        {projects.map((project, index) => (
                          <motion.div
                            key={project.id}
                            initial={{ opacity: 0, x: -20 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: index * 0.02 }}
                            className="border border-outline-variant rounded-DEFAULT p-4 hover:border-primary hover:shadow-[0px_2px_8px_rgba(15,23,42,0.06)] transition-all"
                          >
                            <div className="flex justify-between items-start mb-3">
                              <div className="flex-1">
                                <div className="flex items-center gap-3 mb-2">
                                  <span className="font-label-caps text-label-caps text-on-surface-variant">
                                    {formatDate(project.date) || project.month}
                                  </span>
                                </div>
                                <h4 className="font-body-sm text-body-sm font-bold text-primary mb-1">
                                  {project.client}
                                </h4>
                                <p className="font-body-sm text-body-sm text-on-surface-variant">
                                  {formatFieldValue(project.brandProjectCode)}
                                </p>
                              </div>
                              <div className="ml-4 flex-shrink-0">
                                <span className="font-label-caps text-label-caps px-2 py-1 rounded-sm border border-outline-variant text-on-surface-variant">
                                  #{project.rowNumber}
                                </span>
                              </div>
                            </div>

                            {renderRetailList(project)}
                          </motion.div>
                        ))}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </section>
  );
}

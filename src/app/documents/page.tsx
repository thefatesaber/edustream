'use client';

import { useState, useEffect, useCallback } from 'react';
import { Store } from '@/lib/store';
import type { OmnivoxDocument } from '@/lib/store';

export default function DocumentsPage() {
  const [docs, setDocs] = useState<OmnivoxDocument[]>([]);
  const [filterCourse, setFilterCourse] = useState('');
  const [filterType, setFilterType] = useState<'all' | 'document' | 'travaux'>('all');

  const load = useCallback(() => { setDocs(Store.getDocuments()); }, []);
  useEffect(() => { load(); }, [load]);

  const courses = [...new Set(docs.map(d => d.courseCode))];

  const filtered = docs.filter(d =>
    (filterCourse === '' || d.courseCode === filterCourse) &&
    (filterType === 'all' || d.type === filterType)
  );

  // Group by courseCode → section
  const grouped: Record<string, Record<string, OmnivoxDocument[]>> = {};
  for (const doc of filtered) {
    if (!grouped[doc.courseCode]) grouped[doc.courseCode] = {};
    const sec = doc.section || 'Documents';
    if (!grouped[doc.courseCode][sec]) grouped[doc.courseCode][sec] = [];
    grouped[doc.courseCode][sec].push(doc);
  }

  return (
    <>
      <header className="mb-8 flex flex-col md:flex-row md:justify-between md:items-end gap-4">
        <div>
          <h1 className="text-4xl font-extrabold tracking-tighter text-on-surface mb-2">Documents Léa</h1>
          <p className="text-on-surface-variant font-medium">{docs.length} document{docs.length !== 1 ? 's' : ''} importé{docs.length !== 1 ? 's' : ''} depuis Omnivox</p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <select
            value={filterCourse}
            onChange={e => setFilterCourse(e.target.value)}
            className="bg-surface-container-high text-on-surface text-sm font-semibold rounded-lg px-3 py-2 border-none focus:ring-2 focus:ring-primary"
          >
            <option value="">Tous les cours</option>
            {courses.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
          <div className="flex rounded-lg overflow-hidden border border-outline-variant/30">
            {(['all', 'document', 'travaux'] as const).map(t => (
              <button
                key={t}
                onClick={() => setFilterType(t)}
                className={`px-3 py-2 text-sm font-semibold transition-colors ${filterType === t ? 'bg-primary text-on-primary' : 'bg-surface-container-high text-on-surface hover:bg-surface-container-highest'}`}
              >
                {t === 'all' ? 'Tout' : t === 'document' ? 'Documents' : 'Travaux'}
              </button>
            ))}
          </div>
        </div>
      </header>

      {docs.length === 0 ? (
        <div className="mt-24 flex flex-col items-center gap-3 text-on-surface-variant">
          <span className="material-symbols-outlined text-5xl opacity-30">description</span>
          <p className="font-medium">Aucun document — synchronisez Omnivox dans les Paramètres.</p>
        </div>
      ) : Object.keys(grouped).length === 0 ? (
        <div className="mt-16 flex flex-col items-center gap-3 text-on-surface-variant">
          <span className="material-symbols-outlined text-5xl opacity-30">filter_list</span>
          <p className="font-medium">Aucun résultat pour ces filtres.</p>
        </div>
      ) : (
        <div className="space-y-8">
          {Object.entries(grouped).map(([courseCode, sections]) => {
            const courseName = Object.values(sections).flat()[0]?.courseName ?? courseCode;
            return (
              <div key={courseCode} className="bg-surface-container-lowest rounded-xl shadow-[0px_20px_40px_rgba(25,28,29,0.05)] overflow-hidden">
                {/* Course header */}
                <div className="px-6 py-4 bg-primary/5 border-b border-outline-variant/10 flex items-center gap-3">
                  <span className="material-symbols-outlined text-primary text-xl">school</span>
                  <div>
                    <p className="text-xs font-bold text-primary uppercase tracking-wider">{courseCode}</p>
                    <p className="font-bold text-on-surface">{courseName}</p>
                  </div>
                </div>

                {/* Sections */}
                {Object.entries(sections).map(([section, sectionDocs]) => (
                  <div key={section} className="border-b border-outline-variant/10 last:border-0">
                    {section && (
                      <div className="px-6 py-2 bg-surface-container-low flex items-center gap-2">
                        <span className="material-symbols-outlined text-outline text-sm">folder</span>
                        <span className="text-xs font-bold text-on-surface-variant uppercase tracking-wider">{section}</span>
                        <span className="ml-auto text-xs text-outline">{sectionDocs.length}</span>
                      </div>
                    )}
                    <div className="divide-y divide-outline-variant/5">
                      {sectionDocs.map(doc => (
                        <a
                          key={doc.id}
                          href={doc.localUrl ?? doc.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center gap-4 px-6 py-3 hover:bg-primary/5 transition-colors group"
                        >
                          <span className={`material-symbols-outlined text-xl shrink-0 ${doc.type === 'travaux' ? 'text-amber-500' : 'text-red-500'}`}>
                            {doc.type === 'travaux' ? 'assignment' : 'picture_as_pdf'}
                          </span>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-semibold text-on-surface group-hover:text-primary transition-colors truncate">{doc.title}</p>
                            <p className="text-xs text-on-surface-variant flex items-center gap-1 flex-wrap">
                              {doc.date && <span>{doc.date}</span>}
                              {doc.date && doc.fileSize && <span className="mx-1">·</span>}
                              {doc.fileSize && <span>{doc.fileSize}</span>}
                              {doc.localUrl
                                ? <span className="ml-1 px-1.5 py-0.5 rounded text-[10px] font-bold bg-green-100 text-green-700">local</span>
                                : <span className="ml-1 px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-700">Omnivox</span>
                              }
                            </p>
                          </div>
                          <span className="material-symbols-outlined text-sm text-outline opacity-0 group-hover:opacity-100 transition-opacity shrink-0">open_in_new</span>
                        </a>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            );
          })}
        </div>
      )}
    </>
  );
}

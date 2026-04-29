'use client';

import { useState, useEffect } from 'react';
import { Store } from '@/lib/store';
import type { Institution } from '@/lib/store';
import { useLanguage } from '@/contexts/LanguageContext';

export default function InstitutionForm() {
  const { lang } = useLanguage();
  const [institution, setInstitution] = useState<Institution | null>(null);
  const [name, setName] = useState('');
  const [program, setProgram] = useState('');
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    const inst = Store.getInstitution();
    if (inst) {
      setInstitution(inst);
      setName(inst.name);
      setProgram(inst.program);
    }
  }, []);

  const handleSave = () => {
    const inst: Institution = { name, program, registeredAt: new Date().toISOString() };
    Store.setInstitution(inst);
    setInstitution(inst);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <div className="space-y-6">
      {institution && (
        <div className="flex items-center gap-3 p-4 bg-primary/10 rounded-xl">
          <span className="material-symbols-outlined text-primary text-2xl">school</span>
          <div>
            <p className="font-bold text-on-surface text-sm">{institution.name}</p>
            <p className="text-xs text-on-surface-variant">{institution.program}</p>
          </div>
        </div>
      )}

      <div className="space-y-4">
        <div className="space-y-1">
          <label className="text-xs font-semibold text-on-surface-variant uppercase tracking-wider">
            {lang === 'fr' ? 'Nom de l\'institution' : 'Institution Name'}
          </label>
          <input
            value={name}
            onChange={e => setName(e.target.value)}
            placeholder={lang === 'fr' ? 'Ex: Cégep de Saint-Jérôme' : 'E.g. Cégep de Saint-Jérôme'}
            className="w-full bg-surface-container-low border-none focus:ring-2 focus:ring-primary rounded p-3 text-sm"
          />
        </div>
        <div className="space-y-1">
          <label className="text-xs font-semibold text-on-surface-variant uppercase tracking-wider">
            {lang === 'fr' ? 'Programme' : 'Program'}
          </label>
          <input
            value={program}
            onChange={e => setProgram(e.target.value)}
            placeholder={lang === 'fr' ? 'Ex: Sciences informatiques' : 'E.g. Computer Science'}
            className="w-full bg-surface-container-low border-none focus:ring-2 focus:ring-primary rounded p-3 text-sm"
          />
        </div>
        <button
          onClick={handleSave}
          disabled={!name.trim()}
          className="flex items-center gap-2 px-5 py-2.5 bg-primary text-on-primary font-semibold rounded-lg hover:opacity-90 active:scale-95 disabled:opacity-50"
        >
          <span className="material-symbols-outlined text-sm">save</span>
          {lang === 'fr' ? 'Enregistrer' : 'Save'}
        </button>
        {saved && (
          <p className="text-xs text-primary font-medium">
            {lang === 'fr' ? 'Inscription enregistrée!' : 'Registration saved!'}
          </p>
        )}
      </div>
    </div>
  );
}

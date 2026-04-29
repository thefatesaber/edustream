'use client';

import { ReactNode } from 'react';

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
}

export default function Modal({ open, onClose, title, children }: ModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/30 backdrop-blur-[4px]"
      onClick={e => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className="bg-surface-container-lowest rounded-xl p-8 w-full max-w-md shadow-2xl mx-4">
        <h3 className="text-xl font-bold font-[family-name:var(--font-headline)] mb-6">{title}</h3>
        {children}
      </div>
    </div>
  );
}

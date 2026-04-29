'use client';

import Modal from './Modal';

const AVATARS = ['🎓','🦊','🐼','🦁','🐸','🌟','🎯','🔬','🎵','🌈','🦋','🐉','🎨','🚀','🌙','⭐','🦄','🐠','🎪','🏆'];

export default function AvatarPicker({ open, onClose, onSelect }: {
  open: boolean;
  onClose: () => void;
  onSelect: (a: string) => void;
}) {
  return (
    <Modal open={open} onClose={onClose} title="Choisir un avatar">
      <div className="grid grid-cols-5 gap-3">
        {AVATARS.map(a => (
          <button
            key={a}
            onClick={() => { onSelect(a); onClose(); }}
            className="text-3xl p-3 rounded-lg hover:bg-primary-container transition-colors active:scale-90"
          >
            {a}
          </button>
        ))}
      </div>
    </Modal>
  );
}

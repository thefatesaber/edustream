import type { Friend, SocialEvent } from './store';

export const mockFriends: Friend[] = [
  { id: 'mock_f1', name: 'Émilie Tremblay', avatar: '👩‍🎓', xp: 420, streak: 12, isMock: true },
  { id: 'mock_f2', name: 'Marc-Antoine Gagnon', avatar: '🧑‍💻', xp: 385, streak: 8, isMock: true },
  { id: 'mock_f3', name: 'Sofia Belanger', avatar: '👩‍🔬', xp: 310, streak: 5, isMock: true },
  { id: 'mock_f4', name: 'Alexis Dubois', avatar: '🎓', xp: 275, streak: 3, isMock: true },
  { id: 'mock_f5', name: 'Camille Roy', avatar: '📚', xp: 450, streak: 15, isMock: true },
  { id: 'mock_f6', name: 'Noah Pelletier', avatar: '🧑‍🎓', xp: 195, streak: 2, isMock: true },
  { id: 'mock_f7', name: 'Jade Fournier', avatar: '👩‍💼', xp: 340, streak: 7, isMock: true },
  { id: 'mock_f8', name: 'Olivier Lavoie', avatar: '🎯', xp: 160, streak: 1, isMock: true },
  { id: 'mock_f9', name: 'Léa Bouchard', avatar: '🌟', xp: 290, streak: 6, isMock: true },
  { id: 'mock_f10', name: 'Samuel Côté', avatar: '🏆', xp: 500, streak: 20, isMock: true },
];

export const mockSocialEvents: SocialEvent[] = [
  {
    id: 'sevt_mock1',
    title: 'Groupe d\'étude — Calcul différentiel',
    date: '2026-03-25',
    description: 'Révision des règles de dérivation et problèmes d\'optimisation. Apportez vos exercices!',
    participants: ['mock_f1', 'mock_f3', 'mock_f5'],
  },
  {
    id: 'sevt_mock2',
    title: 'Session de révision — Chimie organique',
    date: '2026-03-27',
    description: 'Préparation pour l\'examen intra. Mécanismes réactionnels et nomenclature.',
    participants: ['mock_f2', 'mock_f4', 'mock_f7', 'mock_f9'],
  },
  {
    id: 'sevt_mock3',
    title: 'Atelier C++ — Pointeurs et mémoire',
    date: '2026-04-01',
    description: 'Pratique collaborative sur les pointeurs, allocation dynamique et gestion mémoire.',
    participants: ['mock_f2', 'mock_f6'],
  },
  {
    id: 'sevt_mock4',
    title: 'Club de lecture — Littérature et imaginaire',
    date: '2026-04-05',
    description: 'Discussion sur le mouvement réaliste. Lecture: Le Père Goriot de Balzac.',
    participants: ['mock_f1', 'mock_f5', 'mock_f9', 'mock_f10'],
  },
];

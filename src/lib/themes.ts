export type ThemeId = 'default' | 'summer' | 'spring' | 'autumn' | 'winter' | 'nature' | 'calm' | 'creativity' | 'energy' | 'minimalist' | 'romantic';

export interface ThemeDefinition {
  id: ThemeId;
  nameEn: string;
  nameFr: string;
  emoji: string;
  swatches: string[];
  season: 'default' | 'summer' | 'spring' | 'autumn' | 'winter';
  color: 'default' | 'nature' | 'calm' | 'creativity' | 'energy' | 'minimalist' | 'romantic';
}

export const themes: ThemeDefinition[] = [
  {
    id: 'default',
    nameEn: 'Default',
    nameFr: 'Par défaut',
    emoji: '🎓',
    swatches: ['#003f98', '#4e5d86', '#f8f9fa'],
    season: 'default',
    color: 'default',
  },
  {
    id: 'summer',
    nameEn: 'Summer',
    nameFr: 'Été',
    emoji: '☀️',
    swatches: ['#e07800', '#558b2f', '#fffde7'],
    season: 'summer',
    color: 'energy',
  },
  {
    id: 'spring',
    nameEn: 'Spring',
    nameFr: 'Printemps',
    emoji: '🌸',
    swatches: ['#7b1fa2', '#ec407a', '#fce4ec'],
    season: 'spring',
    color: 'romantic',
  },
  {
    id: 'autumn',
    nameEn: 'Autumn',
    nameFr: 'Automne',
    emoji: '🍂',
    swatches: ['#bf360c', '#827717', '#fff8e1'],
    season: 'autumn',
    color: 'nature',
  },
  {
    id: 'winter',
    nameEn: 'Winter',
    nameFr: 'Hiver',
    emoji: '❄️',
    swatches: ['#1565c0', '#00695c', '#eceff1'],
    season: 'winter',
    color: 'calm',
  },
  {
    id: 'nature',
    nameEn: 'Nature',
    nameFr: 'Nature',
    emoji: '🌿',
    swatches: ['#7a8f6e', '#d4c9a8', '#f5f0e8'],
    season: 'default',
    color: 'nature',
  },
  {
    id: 'calm',
    nameEn: 'Calm',
    nameFr: 'Calme',
    emoji: '🧘',
    swatches: ['#87ceeb', '#1a7a7a', '#d4d0c8'],
    season: 'default',
    color: 'calm',
  },
  {
    id: 'creativity',
    nameEn: 'Creativity',
    nameFr: 'Créativité',
    emoji: '🎨',
    swatches: ['#ff6b00', '#f5c518', '#ff7f50'],
    season: 'default',
    color: 'creativity',
  },
  {
    id: 'energy',
    nameEn: 'Energy',
    nameFr: 'Énergie',
    emoji: '⚡',
    swatches: ['#e60000', '#800020', '#1a1a1a'],
    season: 'default',
    color: 'energy',
  },
  {
    id: 'minimalist',
    nameEn: 'Minimalist',
    nameFr: 'Minimaliste',
    emoji: '◾',
    swatches: ['#1a1a1a', '#ffffff', '#c9a84c'],
    season: 'default',
    color: 'minimalist',
  },
  {
    id: 'romantic',
    nameEn: 'Romantic',
    nameFr: 'Romantique',
    emoji: '🌹',
    swatches: ['#d4a0b0', '#d4c9a8', '#b0a4d4'],
    season: 'default',
    color: 'romantic',
  },
];

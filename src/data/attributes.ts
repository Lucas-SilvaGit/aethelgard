import type { AttributeKey, AttributePoints, ClassId } from '../types/game';

export interface AttributeMilestone {
  threshold: number;
  name: string;
  description: string;
}

export interface AttributeAreaDef {
  key: AttributeKey;
  name: string;
  shortName: string;
  icon: string;
  color: string;
  perPointSummary: string;
  recommendedFor: ClassId[];
  milestones: [AttributeMilestone, AttributeMilestone, AttributeMilestone];
}

export const EMPTY_ATTRIBUTES: AttributePoints = {
  strength: 0,
  agility: 0,
  intellect: 0,
  stamina: 0,
  spirit: 0,
};

export const ATTRIBUTE_AREAS: AttributeAreaDef[] = [
  {
    key: 'strength',
    name: 'Força',
    shortName: 'FOR',
    icon: '💪',
    color: '#ef4444',
    perPointSummary: '+2 ATK · +0.5 DEF por ponto',
    recommendedFor: ['warrior'],
    milestones: [
      { threshold: 5, name: 'Braço de Ferro', description: '+8% ATK total' },
      { threshold: 10, name: 'Impacto Esmagador', description: '+5% Chance Crítica' },
      { threshold: 15, name: 'Fúria Titânica', description: '+15% ATK total' },
    ],
  },
  {
    key: 'agility',
    name: 'Agilidade',
    shortName: 'AGI',
    icon: '🏃',
    color: '#22c55e',
    perPointSummary: '+1.5 ATK · +1% Crítico · +0.04 Vel. por ponto',
    recommendedFor: ['archer', 'assassin'],
    milestones: [
      { threshold: 5, name: 'Passos Ágeis', description: '+10% Velocidade de Ataque' },
      { threshold: 10, name: 'Olho de Falcão', description: '+6% Chance Crítica' },
      { threshold: 15, name: 'Dança das Lâminas', description: '+18% Velocidade de Ataque' },
    ],
  },
  {
    key: 'intellect',
    name: 'Intelecto',
    shortName: 'INT',
    icon: '🧠',
    color: '#3b82f6',
    perPointSummary: '+2.5 MATK · +10 MP Máx · +0.4% Crítico por ponto',
    recommendedFor: ['mage', 'healer'],
    milestones: [
      { threshold: 5, name: 'Mente Lúcida', description: '-12% custo de mana das magias' },
      { threshold: 10, name: 'Maestria Arcana', description: '+10% MATK total' },
      { threshold: 15, name: 'Fonte Infinita', description: '-22% custo de mana e +15% MATK' },
    ],
  },
  {
    key: 'stamina',
    name: 'Vigor',
    shortName: 'VIG',
    icon: '❤️',
    color: '#f97316',
    perPointSummary: '+14 HP Máx · +0.8 DEF por ponto',
    recommendedFor: ['warrior', 'mage', 'archer', 'assassin', 'healer'],
    milestones: [
      { threshold: 5, name: 'Sangue Robusto', description: '+10% HP Máx' },
      { threshold: 10, name: 'Pele de Rocha', description: '+6 DEF adicional' },
      { threshold: 15, name: 'Fortaleza Viva', description: '+20% HP Máx' },
    ],
  },
  {
    key: 'spirit',
    name: 'Espírito',
    shortName: 'ESP',
    icon: '✨',
    color: '#a855f7',
    perPointSummary: '+8 MP Máx · +1 MATK · +Regeneração de HP/MP por ponto',
    recommendedFor: ['healer', 'mage'],
    milestones: [
      { threshold: 5, name: 'Sopro Vital', description: '+30% regeneração de HP e MP' },
      { threshold: 10, name: 'Sintonia Elemental', description: '-10% tempo de recarga das magias' },
      { threshold: 15, name: 'Aura Transcendente', description: '-18% recarga e +50% regeneração' },
    ],
  },
];

export function attributePointsForLevel(level: number): number {
  if (level <= 1) return 0;
  if (level % 5 === 0) return 10;
  return 1;
}

export function totalAttributePointsEarnedByLevel(level: number): number {
  let total = 0;
  for (let lvl = 2; lvl <= level; lvl++) {
    total += attributePointsForLevel(lvl);
  }
  return total;
}

export function totalSpentAttributePoints(attrs: AttributePoints): number {
  return attrs.strength + attrs.agility + attrs.intellect + attrs.stamina + attrs.spirit;
}

export function computeRespecCost(level: number, respecCount: number): number {
  return Math.min(1500, 150 + level * 30 + respecCount * 100);
}

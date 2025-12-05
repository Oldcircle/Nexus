export type Language = 'en' | 'cn';

export enum Tab {
  COMBAT = 'COMBAT',
  UPGRADES = 'UPGRADES',
  DRONES = 'DRONES',
  SYSTEM = 'SYSTEM',
}

export type UpgradeCategory = 'cybernetic' | 'drone';

export interface Upgrade {
  id: string;
  name: { en: string; cn: string };
  desc: { en: string; cn: string };
  baseCost: number;
  costMultiplier: number;
  effectType: 'damage' | 'speed' | 'crit' | 'gold' | 'auto_damage';
  effectValue: number;
  level: number;
  icon: string;
  category: UpgradeCategory; // Added to separate shops
}

export interface Enemy {
  name: { en: string; cn: string };
  hp: number;
  maxHp: number;
  level: number;
  reward: number;
  xp: number;
}

export interface PlayerStats {
  damage: number;
  autoDamage: number;
  critChance: number;
  critMulti: number;
  goldMulti: number;
}

export interface Skill {
  id: string;
  name: { en: string; cn: string };
  desc: { en: string; cn: string };
  duration: number; // ms
  cooldown: number; // ms
  icon: string;
  color: string;
}

export interface GameState {
  credits: number;
  totalCreditsEarned: number;
  dataFragments: number;
  playerLevel: number;
  playerXp: number;
  xpToNextLevel: number;
  currentZone: number;
  highestZone: number;
  upgrades: Upgrade[];
  language: Language;
  lastSaveTime: number;
  // Skill State
  skillCooldowns: Record<string, number>; // Timestamp when skill is ready
  activeSkills: Record<string, number>; // Timestamp when effect ends
}

export const INITIAL_UPGRADES: Upgrade[] = [
  // CYBERNETICS (Player)
  {
    id: 'upg_dmg_1',
    name: { en: 'Plasma Blade', cn: '等离子光刃' },
    desc: { en: 'Increases click damage.', cn: '增加点击伤害。' },
    baseCost: 15,
    costMultiplier: 1.5,
    effectType: 'damage',
    effectValue: 2,
    level: 0,
    icon: 'Sword',
    category: 'cybernetic'
  },
  {
    id: 'upg_crit_1',
    name: { en: 'Targeting System', cn: '弱点瞄准系统' },
    desc: { en: 'Increases critical hit chance.', cn: '增加暴击几率。' },
    baseCost: 500,
    costMultiplier: 2.0,
    effectType: 'crit',
    effectValue: 0.02,
    level: 0,
    icon: 'Crosshair',
    category: 'cybernetic'
  },
  {
    id: 'upg_dmg_2',
    name: { en: 'Quantum Fist', cn: '量子铁拳' },
    desc: { en: 'Massively increases click damage.', cn: '大幅增加点击伤害。' },
    baseCost: 2500,
    costMultiplier: 1.6,
    effectType: 'damage',
    effectValue: 50,
    level: 0,
    icon: 'Zap',
    category: 'cybernetic'
  },
  
  // DRONES (Auto)
  {
    id: 'upg_auto_1',
    name: { en: 'Micro Drone', cn: '微型无人机' },
    desc: { en: 'Deals damage automatically.', cn: '自动造成伤害。' },
    baseCost: 50,
    costMultiplier: 1.4,
    effectType: 'auto_damage',
    effectValue: 5,
    level: 0,
    icon: 'Bot',
    category: 'drone'
  },
  {
    id: 'upg_gold_1',
    name: { en: 'Scavenger Bot', cn: '拾荒机器人' },
    desc: { en: 'Increases credits gained.', cn: '增加信用点收益。' },
    baseCost: 200,
    costMultiplier: 1.5,
    effectType: 'gold',
    effectValue: 0.1,
    level: 0,
    icon: 'Coins',
    category: 'drone'
  },
  {
    id: 'upg_auto_2',
    name: { en: 'Assault Turret', cn: '突击炮塔' },
    desc: { en: 'Heavy automatic fire.', cn: '强力自动火力。' },
    baseCost: 1000,
    costMultiplier: 1.5,
    effectType: 'auto_damage',
    effectValue: 40,
    level: 0,
    icon: 'Crosshair',
    category: 'drone'
  }
];

export const SKILLS: Skill[] = [
  {
    id: 'skill_overcharge',
    name: { en: 'Overcharge', cn: '过载' },
    desc: { en: '+100% Click Damage', cn: '+100% 点击伤害' },
    duration: 10000,
    cooldown: 30000,
    icon: 'Zap',
    color: 'text-yellow-400'
  },
  {
    id: 'skill_swarm',
    name: { en: 'Drone Swarm', cn: '无人机群' },
    desc: { en: 'x3 Drone DPS', cn: 'x3 无人机伤害' },
    duration: 15000,
    cooldown: 60000,
    icon: 'Bot',
    color: 'text-cyan-400'
  }
];

export const INITIAL_STATE: GameState = {
  credits: 0,
  totalCreditsEarned: 0,
  dataFragments: 0,
  playerLevel: 1,
  playerXp: 0,
  xpToNextLevel: 100,
  currentZone: 1,
  highestZone: 1,
  upgrades: INITIAL_UPGRADES,
  language: 'en',
  lastSaveTime: Date.now(),
  skillCooldowns: {},
  activeSkills: {}
};
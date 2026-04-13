export type MuscleGroup = 
  | 'chest' 
  | 'quads' 
  | 'lats' 
  | 'shoulders' 
  | 'biceps' 
  | 'triceps' 
  | 'lower_back' 
  | 'abs' 
  | 'hamstrings' 
  | 'calves' 
  | 'forearms' 
  | 'traps';

export interface LogEntry {
  id: number;
  exercise: string;
  sets: number;
  reps: number;
  weight: number;
  xp: number;
  date: string;
}

export interface Rank {
  name: string;
  minXP: number;
  tier: 'Starter' | 'Warrior' | 'Elite' | 'Endgame';
}

export type Slot = 'head' | 'torso' | 'legs' | 'accessory';

export interface Gear {
  id: string;
  name: string;
  description: string;
  price: number;
  type: 'Consumable' | 'Gear' | 'Artifact';
  multiplier?: number; // For Gear/Artifacts
  flatBoost?: number; // For Consumables
  duration?: number; // Duration in minutes for consumables
  rarity: 'Common' | 'Rare' | 'Epic' | 'Legendary';
  slot?: Slot; // New: Equipment slot
}

export interface Feat {
  id: string;
  name: string;
  description: string;
  category: 'Strength' | 'Wealth' | 'Streaks';
  requirement: number;
  icon: string;
}

export type Theme = 'red' | 'green' | 'purple' | 'blue';

export interface Bounty {
  id: string;
  title: string;
  description: string;
  requirement: number;
  type: 'reps' | 'sets' | 'streak' | 'coins';
  rewardXP: number;
  rewardCoins: number;
  completed: boolean;
}

export interface UserState {
  uid?: string;
  displayName?: string;
  totalXP: number;
  coins: number;
  history: LogEntry[];
  inventory: string[]; // IDs of owned gear
  unlockedFeats: string[]; // IDs of unlocked feats
  activeConsumable?: {
    itemId: string;
    expiresAt: string;
  };
  // New: Skill Tree XP
  skills: {
    strength: number;   // From 1-5 reps
    endurance: number;  // From 15+ reps
    agility: number;    // From bodyweight/calisthenics
  };
  // New: Equipment Loadout
  loadout: {
    head?: string;
    torso?: string;
    legs?: string;
    accessory?: string;
  };
  lastLogin: string;
  streak: number;
  theme: Theme;
  bounties: Bounty[];
  lastBountyRefresh: string;
}

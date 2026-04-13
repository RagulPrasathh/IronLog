import { MuscleGroup, Rank, Gear, Feat } from './types';

export const RANKS: Rank[] = [
  { name: "Scrawny Recruit", minXP: 0, tier: 'Starter' },
  { name: "Iron Squire", minXP: 500, tier: 'Starter' },
  { name: "Plate Crusher", minXP: 1500, tier: 'Warrior' },
  { name: "Silver Knight", minXP: 18000, tier: 'Warrior' },
  { name: "Platinum Elite", minXP: 35000, tier: 'Elite' },
  { name: "Warlord", minXP: 60000, tier: 'Elite' },
  { name: "Titan", minXP: 110000, tier: 'Endgame' },
  { name: "Iron Deity", minXP: 200000, tier: 'Endgame' }
];

export const GEAR_SHOP: Gear[] = [
  // Consumables
  { id: 'c1', name: 'Black Coffee', description: 'Quick energy boost. +50 XP on logs for 15 mins.', price: 50, type: 'Consumable', flatBoost: 50, duration: 15, rarity: 'Common' },
  { id: 'c2', name: 'Creatine Monohydrate', description: 'Steady gains. +100 XP on logs for 30 mins.', price: 150, type: 'Consumable', flatBoost: 100, duration: 30, rarity: 'Common' },
  { id: 'c3', name: 'Pre-Workout Alpha', description: 'Intense focus. +250 XP on logs for 60 mins.', price: 400, type: 'Consumable', flatBoost: 250, duration: 60, rarity: 'Rare' },
  { id: 'c4', name: 'God-Mode Elixir', description: 'Unleash the beast. +1000 XP on logs for 120 mins.', price: 2000, type: 'Consumable', flatBoost: 1000, duration: 120, rarity: 'Epic' },
  
  // Gear
  { id: 'g1', name: 'Wrist Wraps', description: 'Stability for heavy lifts. Permanent 2% XP boost.', price: 1000, type: 'Gear', multiplier: 1.02, rarity: 'Common', slot: 'accessory' },
  { id: 'g2', name: 'Lifting Belt', description: 'Core support. Permanent 5% XP boost.', price: 3000, type: 'Gear', multiplier: 1.05, rarity: 'Rare', slot: 'torso' },
  { id: 'g3', name: 'Iron Shoes', description: 'Perfect grounding. Permanent 8% XP boost.', price: 7500, type: 'Gear', multiplier: 1.08, rarity: 'Rare', slot: 'legs' },
  { id: 'g4', name: 'Titan Knee Sleeves', description: 'Elite compression. Permanent 12% XP boost.', price: 15000, type: 'Gear', multiplier: 1.12, rarity: 'Epic', slot: 'legs' },
  { id: 'g5', name: 'Cyber Headband', description: 'Neural focus. Permanent 3% XP boost.', price: 2000, type: 'Gear', multiplier: 1.03, rarity: 'Common', slot: 'head' },
  
  // Artifacts
  { id: 'a1', name: 'Mjolnir Plate', description: 'The weight of legends. Permanent 25% XP boost.', price: 50000, type: 'Artifact', multiplier: 1.25, rarity: 'Legendary', slot: 'accessory' },
  { id: 'a2', name: 'Ares Armor', description: 'God of War\'s protection. Permanent 50% XP boost.', price: 120000, type: 'Artifact', multiplier: 1.50, rarity: 'Legendary', slot: 'torso' },
];

export const FEATS: Feat[] = [
  { id: 'f1', name: 'First Blood', description: 'Log your first set.', category: 'Strength', requirement: 1, icon: 'Zap' },
  { id: 'f2', name: 'Century Club', description: 'Log 100 total sets.', category: 'Strength', requirement: 100, icon: 'Trophy' },
  { id: 'f3', name: 'Iron Veteran', description: 'Log 500 total sets.', category: 'Strength', requirement: 500, icon: 'Shield' },
  { id: 'f4', name: 'Titan of Industry', description: 'Log 1000 total sets.', category: 'Strength', requirement: 1000, icon: 'Crown' },
  
  { id: 'w1', name: 'Penny Pincher', description: 'Earn 100 coins.', category: 'Wealth', requirement: 100, icon: 'Coins' },
  { id: 'w2', name: 'Merchant Prince', description: 'Earn 10,000 coins.', category: 'Wealth', requirement: 10000, icon: 'Gem' },
  { id: 'w3', name: 'Iron Bank', description: 'Earn 100,000 coins.', category: 'Wealth', requirement: 100000, icon: 'Banknote' },
  
  { id: 's1', name: 'Consistent', description: 'Maintain a 3-day streak.', category: 'Streaks', requirement: 3, icon: 'Calendar' },
  { id: 's2', name: 'Dedicated', description: 'Maintain a 7-day streak.', category: 'Streaks', requirement: 7, icon: 'Flame' },
  { id: 's3', name: 'Unstoppable', description: 'Maintain a 30-day streak.', category: 'Streaks', requirement: 30, icon: 'Infinity' },
];

export const MUSCLE_MAPPING: Record<string, MuscleGroup> = {
  "Bench Press": "chest",
  "Incline DB Press": "chest",
  "Pushups": "chest",
  "Chest Flys": "chest",
  "Squats": "quads",
  "Leg Press": "quads",
  "Leg Extensions": "quads",
  "Deadlift": "lower_back",
  "Pullups": "lats",
  "Lat Pulldown": "lats",
  "Seated Row": "lats",
  "Overhead Press": "shoulders",
  "Lateral Raises": "shoulders",
  "Front Raises": "shoulders",
  "Bicep Curls": "biceps",
  "Hammer Curls": "biceps",
  "Tricep Extensions": "triceps",
  "Skullcrushers": "triceps",
  "Dips": "triceps",
  "Plank": "abs",
  "Crunches": "abs",
  "Leg Raises": "abs",
  "Hamstring Curls": "hamstrings",
  "Calf Raises": "calves",
  "Wrist Curls": "forearms",
  "Shrugs": "traps"
};

export const EXERCISES = Object.keys(MUSCLE_MAPPING);

export const BOUNTY_TEMPLATES = [
  { title: "Volume Warrior", description: "Log 50 total reps in a single session.", requirement: 50, type: 'reps', rewardXP: 500, rewardCoins: 100 },
  { title: "Iron Consistency", description: "Reach a 3-day streak.", requirement: 3, type: 'streak', rewardXP: 1000, rewardCoins: 500 },
  { title: "Set Specialist", description: "Log 10 total sets.", requirement: 10, type: 'sets', rewardXP: 300, rewardCoins: 50 },
  { title: "Wealth Accumulator", description: "Earn 1000 coins.", requirement: 1000, type: 'coins', rewardXP: 200, rewardCoins: 200 },
  { title: "Heavy Hitter", description: "Log 20 sets of heavy lifts.", requirement: 20, type: 'sets', rewardXP: 1500, rewardCoins: 300 },
];

export const THEMES = [
  { id: 'red', name: 'NEURAL_RED', minRank: 'Scrawny Recruit' },
  { id: 'green', name: 'MATRIX_GREEN', minRank: 'Plate Crusher' },
  { id: 'purple', name: 'NIGHT_CITY_PURPLE', minRank: 'Platinum Elite' },
  { id: 'blue', name: 'CYBER_BLUE', minRank: 'Titan' },
];

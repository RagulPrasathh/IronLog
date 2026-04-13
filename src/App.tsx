import React, { useState, useEffect, useMemo, Component } from 'react';
import { Menu, Plus, Trash2, Zap, Coins, ChevronRight, User, ShoppingBag, Trophy, History as HistoryIcon, Lock, Unlock, Shield, Crown, Gem, Banknote, Calendar, Flame, Infinity as InfinityIcon, X, Activity, Dumbbell, Timer, Sword, LogIn, LogOut, Users, Target, Brain, Palette } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import Sidebar from './components/Sidebar';
import AnatomyMap from './components/AnatomyMap';
import { LogEntry, UserState, MuscleGroup, Gear, Feat, Bounty, Theme } from './types';
import { RANKS, MUSCLE_MAPPING, EXERCISES, GEAR_SHOP, FEATS, BOUNTY_TEMPLATES, THEMES } from './constants';
import { auth, db } from './firebase';
import { onAuthStateChanged, signInWithPopup, GoogleAuthProvider, signOut } from 'firebase/auth';
import { doc, setDoc, onSnapshot, collection, query, orderBy, limit, getDocs, writeBatch, deleteDoc, getDocFromServer } from 'firebase/firestore';
import { GoogleGenAI } from "@google/genai";

const INITIAL_STATE: UserState = {
  totalXP: 0,
  coins: 0,
  history: [],
  inventory: [],
  unlockedFeats: [],
  skills: {
    strength: 0,
    endurance: 0,
    agility: 0,
  },
  loadout: {},
  lastLogin: new Date().toISOString(),
  streak: 0,
  theme: 'red',
  bounties: [],
  lastBountyRefresh: new Date(0).toISOString(),
};

const ICON_MAP: Record<string, any> = {
  Zap, Trophy, Shield, Crown, Coins, Gem, Banknote, Calendar, Flame, Infinity: InfinityIcon
};

class ErrorBoundary extends (Component as any) {
  constructor(props: any) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: any) {
    return { hasError: true, error };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-black flex items-center justify-center p-4 font-mono">
          <div className="max-w-md w-full bg-zinc-900 border border-red-500/50 p-6 rounded-lg shadow-[0_0_30px_rgba(239,68,68,0.2)]">
            <h2 className="text-red-500 text-xl font-bold mb-4">SYSTEM_CRITICAL_ERROR</h2>
            <div className="bg-black/50 p-4 rounded border border-zinc-800 mb-6 overflow-auto max-h-40">
              <pre className="text-xs text-red-400 whitespace-pre-wrap">
                {this.state.error?.message || String(this.state.error)}
              </pre>
            </div>
            <button 
              onClick={() => window.location.reload()}
              className="w-full py-3 bg-red-500 text-white font-bold rounded hover:bg-red-600 transition-colors"
            >
              REBOOT_SYSTEM
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function AppWrapper() {
  return (
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  );
}

function App() {
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [leaderboard, setLeaderboard] = useState<any[]>([]);
  const [userState, setUserState] = useState<UserState>(INITIAL_STATE);

  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [currentPage, setCurrentPage] = useState('home');
  const [selectedExercise, setSelectedExercise] = useState(EXERCISES[0]);
  const [sets, setSets] = useState(3);
  const [reps, setReps] = useState(10);
  const [weight, setWeight] = useState(0);
  const [timeLeft, setTimeLeft] = useState<string | null>(null);
  const [restTimer, setRestTimer] = useState<number | null>(null);
  const [aiAdvice, setAiAdvice] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [showWipeConfirm, setShowWipeConfirm] = useState(false);

  const activeConsumable = useMemo(() => {
    if (!userState.activeConsumable) return null;
    const item = GEAR_SHOP.find(g => g.id === userState.activeConsumable?.itemId);
    const expiresAt = new Date(userState.activeConsumable.expiresAt).getTime();
    if (Date.now() > expiresAt) return null;
    return item || null;
  }, [userState.activeConsumable]);

  useEffect(() => {
    const timer = setInterval(() => {
      if (userState.activeConsumable) {
        const expiresAt = new Date(userState.activeConsumable.expiresAt).getTime();
        const now = Date.now();
        const diff = expiresAt - now;

        if (diff <= 0) {
          setUserState(prev => ({ ...prev, activeConsumable: undefined }));
          setTimeLeft(null);
        } else {
          const mins = Math.floor(diff / 60000);
          const secs = Math.floor((diff % 60000) / 1000);
          setTimeLeft(`${mins}:${secs.toString().padStart(2, '0')}`);
        }
      } else {
        setTimeLeft(null);
      }
    }, 1000);

    return () => clearInterval(timer);
  }, [userState.activeConsumable]);

  useEffect(() => {
    let interval: any;
    if (restTimer !== null && restTimer > 0) {
      interval = setInterval(() => {
        setRestTimer(prev => (prev !== null && prev > 0 ? prev - 1 : null));
      }, 1000);
    } else if (restTimer === 0) {
      setRestTimer(null);
    }
    return () => clearInterval(interval);
  }, [restTimer]);

  const refreshBounties = () => {
    const now = new Date();
    const lastRefresh = new Date(userState.lastBountyRefresh);
    const diffHours = (now.getTime() - lastRefresh.getTime()) / (1000 * 60 * 60);

    if (diffHours >= 24 || userState.bounties.length === 0) {
      const shuffled = [...BOUNTY_TEMPLATES].sort(() => 0.5 - Math.random());
      const selected = shuffled.slice(0, 3).map(b => ({
        ...b,
        id: Math.random().toString(36).substr(2, 9),
        completed: false
      })) as Bounty[];

      setUserState(prev => ({
        ...prev,
        bounties: selected,
        lastBountyRefresh: now.toISOString()
      }));
    }
  };

  const checkBounties = (type: string, value: number) => {
    setUserState(prev => {
      let updated = false;
      const newBounties = prev.bounties.map(b => {
        if (!b.completed && b.type === type && value >= b.requirement) {
          updated = true;
          return { ...b, completed: true };
        }
        return b;
      });

      if (updated) {
        const completedBounty = newBounties.find((b, i) => b.completed && !prev.bounties[i].completed);
        if (completedBounty) {
          return {
            ...prev,
            bounties: newBounties,
            totalXP: prev.totalXP + completedBounty.rewardXP,
            coins: prev.coins + completedBounty.rewardCoins
          };
        }
      }
      return prev;
    });
  };

  const getAIAdvice = async () => {
    if (!process.env.GEMINI_API_KEY) return;
    setIsAnalyzing(true);
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      
      const prompt = `You are the IronLog OS Neural Coach. Analyze this fitness profile:
      XP: ${userState.totalXP}
      Rank: ${currentRank.name}
      Muscle Progress: ${JSON.stringify(muscleProgress)}
      Recent History: ${JSON.stringify(userState.history.slice(0, 5))}
      
      Give one short, cyberpunk-themed advice (max 2 sentences) for their next workout. Use uppercase for emphasis.`;

      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: prompt,
      });
      
      setAiAdvice(response.text || "NEURAL_LINK_ESTABLISHED: NO ADVICE GENERATED.");
    } catch (error) {
      console.error("AI Error", error);
      setAiAdvice("NEURAL_LINK_ERROR: FAILED TO RETRIEVE COACH DATA.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  useEffect(() => {
    refreshBounties();
  }, [userState.lastBountyRefresh]);

  useEffect(() => {
    checkBounties('streak', userState.streak);
    checkBounties('coins', userState.coins);
  }, [userState.streak, userState.coins]);

  const checkFeats = () => {
    const newUnlocked: string[] = [];
    FEATS.forEach(feat => {
      if (userState.unlockedFeats?.includes(feat.id)) return;

      let achieved = false;
      if (feat.category === 'Strength') achieved = userState.history.reduce((sum, e) => sum + e.sets, 0) >= feat.requirement;
      if (feat.category === 'Wealth') achieved = userState.coins >= feat.requirement;
      if (feat.category === 'Streaks') achieved = userState.streak >= feat.requirement;

      if (achieved) newUnlocked.push(feat.id);
    });

    if (newUnlocked.length > 0) {
      setUserState(prev => ({
        ...prev,
        unlockedFeats: [...prev.unlockedFeats, ...newUnlocked]
      }));
    }
  };

  const currentRank = useMemo(() => {
    return [...RANKS].reverse().find(rank => userState.totalXP >= rank.minXP) || RANKS[0];
  }, [userState.totalXP]);

  const nextRank = useMemo(() => {
    return RANKS.find(rank => rank.minXP > userState.totalXP);
  }, [userState.totalXP]);

  useEffect(() => {
    const testConnection = async () => {
      try {
        await getDocFromServer(doc(db, 'system', 'ping'));
      } catch (error: any) {
        if (error.message?.includes('offline')) {
          console.error("FIREBASE_OFFLINE: Please check your connection or project configuration.");
        }
      }
    };
    testConnection();

    let userUnsubscribe: (() => void) | null = null;
    let historyUnsubscribe: (() => void) | null = null;
    let lbUnsubscribe: (() => void) | null = null;

    const authUnsubscribe = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setLoading(false);

      // Cleanup previous listeners
      if (userUnsubscribe) userUnsubscribe();
      if (historyUnsubscribe) historyUnsubscribe();
      if (lbUnsubscribe) lbUnsubscribe();

      if (u) {
        // Sync user state from Firestore
        const userDoc = doc(db, 'users', u.uid);
        userUnsubscribe = onSnapshot(userDoc, (docSnap) => {
          if (docSnap.exists()) {
            const data = docSnap.data();
            setUserState(prev => ({
              ...INITIAL_STATE,
              ...prev,
              ...data,
              skills: { ...INITIAL_STATE.skills, ...(data.skills || {}) },
              loadout: { ...INITIAL_STATE.loadout, ...(data.loadout || {}) }
            }));
          } else {
            // Initialize new user in Firestore
            setDoc(userDoc, {
              ...INITIAL_STATE,
              uid: u.uid,
              displayName: u.displayName || 'Anonymous Recruit'
            }).catch(err => handleFirestoreError(err, 'write', `users/${u.uid}`));
          }
        }, (err) => handleFirestoreError(err, 'get', `users/${u.uid}`));

        // Sync history from subcollection
        const historyQuery = query(collection(db, 'users', u.uid, 'history'), orderBy('date', 'desc'));
        historyUnsubscribe = onSnapshot(historyQuery, (snap) => {
          const history = snap.docs.map(d => d.data() as LogEntry);
          setUserState(prev => ({ ...prev, history }));
        }, (err) => handleFirestoreError(err, 'list', `users/${u.uid}/history`));

        // Leaderboard listener (Only when authenticated)
        const lbQuery = query(collection(db, 'users'), orderBy('totalXP', 'desc'), limit(10));
        lbUnsubscribe = onSnapshot(lbQuery, (snap) => {
          setLeaderboard(snap.docs.map(d => d.data()));
        }, (err) => handleFirestoreError(err, 'list', 'users'));
      } else {
        // Fallback to local storage if not logged in
        const saved = localStorage.getItem('ironLogData');
        if (saved) {
          setUserState({ ...INITIAL_STATE, ...JSON.parse(saved) });
        }
        setLeaderboard([]);
      }
    });

    return () => {
      authUnsubscribe();
      if (userUnsubscribe) userUnsubscribe();
      if (historyUnsubscribe) historyUnsubscribe();
      if (lbUnsubscribe) lbUnsubscribe();
    };
  }, []);

  useEffect(() => {
    if (user) {
      // Sync to Firestore
      const { history, ...stateToSave } = userState;
      setDoc(doc(db, 'users', user.uid), {
        ...stateToSave,
        uid: user.uid,
        displayName: user.displayName,
        rank: currentRank.name
      }, { merge: true }).catch(err => handleFirestoreError(err, 'write', `users/${user.uid}`));
    } else {
      localStorage.setItem('ironLogData', JSON.stringify(userState));
    }
    checkFeats();
  }, [userState.totalXP, userState.coins, userState.history.length, userState.streak, user, currentRank.name]);

  const muscleProgress = useMemo(() => {
    const progress: Record<MuscleGroup, number> = {
      chest: 0, quads: 0, lats: 0, shoulders: 0, biceps: 0, triceps: 0, 
      lower_back: 0, abs: 0, hamstrings: 0, calves: 0, forearms: 0, traps: 0
    };
    (userState.history || []).forEach(entry => {
      const muscle = MUSCLE_MAPPING[entry.exercise];
      if (muscle) {
        progress[muscle] += entry.sets;
      }
    });
    return progress;
  }, [userState.history]);

  const totalMultiplier = useMemo(() => {
    const equippedIds = Object.values(userState.loadout || {}).filter(Boolean) as string[];
    return equippedIds.reduce((acc, itemId) => {
      const item = GEAR_SHOP.find(g => g.id === itemId);
      return acc * (item?.multiplier || 1);
    }, 1);
  }, [userState.loadout]);

  const logSet = () => {
    let xpGained = sets * 10 * totalMultiplier;
    if (activeConsumable?.flatBoost) {
      xpGained += activeConsumable.flatBoost;
    }

    const newEntry: LogEntry = {
      id: Date.now(),
      exercise: selectedExercise,
      sets,
      reps,
      weight,
      xp: Math.round(xpGained),
      date: new Date().toISOString(),
    };

    setUserState(prev => {
      const newTotalXP = prev.totalXP + newEntry.xp;
      
      // Skill XP Logic
      const newSkills = { ...prev.skills };
      if (reps <= 5 && weight > 0) newSkills.strength += newEntry.xp;
      else if (reps >= 15) newSkills.endurance += newEntry.xp;
      else if (weight === 0) newSkills.agility += newEntry.xp;
      else newSkills.strength += newEntry.xp * 0.5; // Default split

      const newState = {
        ...prev,
        history: [newEntry, ...prev.history],
        totalXP: newTotalXP,
        coins: Math.floor(newTotalXP / 10),
        skills: newSkills,
      };

      if (user) {
        setDoc(doc(db, 'users', user.uid, 'history', newEntry.id.toString()), newEntry);
      }

      return newState;
    });

    checkBounties('reps', reps);
    checkBounties('sets', userState.history.length + 1);
    setRestTimer(90); // Default 90s rest
  };

  const equipItem = (itemId: string) => {
    const item = GEAR_SHOP.find(g => g.id === itemId);
    if (!item || !item.slot) return;

    setUserState(prev => ({
      ...prev,
      loadout: {
        ...prev.loadout,
        [item.slot!]: prev.loadout[item.slot as keyof typeof prev.loadout] === itemId ? undefined : itemId
      }
    }));
  };

  const buyItem = (item: Gear) => {
    if (userState.coins < item.price) return;
    if (item.type !== 'Consumable' && userState.inventory?.includes(item.id)) return;

    if (item.type === 'Consumable') {
      const expiresAt = new Date(Date.now() + (item.duration || 0) * 60000).toISOString();
      setUserState(prev => ({
        ...prev,
        coins: prev.coins - item.price,
        activeConsumable: {
          itemId: item.id,
          expiresAt
        }
      }));
    } else {
      setUserState(prev => ({
        ...prev,
        coins: prev.coins - item.price,
        inventory: [...prev.inventory, item.id]
      }));
    }
  };

  const deleteEntry = (id: number) => {
    if (user) {
      const entryDoc = doc(db, 'users', user.uid, 'history', id.toString());
      deleteDoc(entryDoc).catch(err => handleFirestoreError(err, 'delete', `users/${user.uid}/history/${id}`));
    }

    setUserState(prev => {
      const newHistory = prev.history.filter(e => e.id !== id);
      const newTotalXP = newHistory.reduce((sum, e) => sum + e.xp, 0);
      return {
        ...prev,
        history: newHistory,
        totalXP: newTotalXP,
        coins: Math.floor(newTotalXP / 10),
      };
    });
  };

  const wipeData = async () => {
    setShowWipeConfirm(false);
    
    if (user) {
      try {
        const batch = writeBatch(db);
        
        // Delete user document
        batch.delete(doc(db, 'users', user.uid));
        
        // Delete history subcollection (we need to fetch them first as batch delete doesn't support collections)
        const historySnap = await getDocs(collection(db, 'users', user.uid, 'history'));
        historySnap.forEach((d) => {
          batch.delete(d.ref);
        });
        
        await batch.commit();
      } catch (error) {
        handleFirestoreError(error, 'delete', `users/${user.uid}`);
      }
    }
    
    localStorage.removeItem('ironLogData');
    setUserState(INITIAL_STATE);
  };

  const login = async () => {
    const provider = new GoogleAuthProvider();
    try {
      await signInWithPopup(auth, provider);
    } catch (error: any) {
      if (error.code === 'auth/popup-closed-by-user') {
        console.log("Login cancelled by user.");
      } else {
        console.error("Login failed", error);
      }
    }
  };

  const logout = () => signOut(auth);

  const handleFirestoreError = (error: any, operation: string, path: string) => {
    const errInfo = {
      error: error?.message || String(error),
      operation,
      path,
      auth: {
        uid: auth.currentUser?.uid,
        email: auth.currentUser?.email
      }
    };
    console.error("FIRESTORE_ERROR:", JSON.stringify(errInfo, null, 2));
  };

  const renderBounties = () => (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-white font-mono tracking-tighter">DAILY_BOUNTIES</h2>
        <div className="text-[10px] text-zinc-500 font-mono uppercase tracking-widest">Refreshes every 24h</div>
      </div>

      <div className="grid grid-cols-1 gap-4">
        {userState.bounties.map((bounty) => (
          <motion.div 
            key={bounty.id}
            className={`p-4 rounded border font-mono transition-all ${
              bounty.completed ? 'bg-zinc-900/40 border-zinc-800 opacity-50' : 'bg-zinc-950 border-zinc-900 glow-theme'
            }`}
          >
            <div className="flex justify-between items-start">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <Target size={16} className={bounty.completed ? 'text-zinc-600' : 'text-theme'} />
                  <span className={`text-sm font-bold ${bounty.completed ? 'text-zinc-500' : 'text-white'}`}>{bounty.title}</span>
                </div>
                <p className="text-[10px] text-zinc-500 uppercase leading-relaxed">{bounty.description}</p>
              </div>
              {bounty.completed ? (
                <div className="text-[10px] text-zinc-600 font-bold uppercase tracking-widest">Completed</div>
              ) : (
                <div className="text-right">
                  <div className="text-[10px] text-theme font-bold">+{bounty.rewardXP} XP</div>
                  <div className="text-[10px] text-yellow-500 font-bold">+{bounty.rewardCoins} COINS</div>
                </div>
              )}
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );

  const renderAICoach = () => (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-white font-mono tracking-tighter">NEURAL_COACH_v1.5</h2>
        <div className="text-[10px] text-zinc-500 font-mono uppercase tracking-widest">Gemini Analysis Engine</div>
      </div>

      <div className="bg-zinc-950 border border-zinc-900 rounded-lg p-8 text-center space-y-6 glow-theme">
        <div className="flex justify-center">
          <div className={`p-4 rounded-full bg-theme-soft text-theme ${isAnalyzing ? 'animate-pulse' : ''}`}>
            <Brain size={48} />
          </div>
        </div>

        <div className="space-y-4">
          <h3 className="text-lg font-mono text-white">SYSTEM_ANALYSIS</h3>
          <div className="min-h-[80px] flex items-center justify-center">
            {isAnalyzing ? (
              <div className="text-xs text-zinc-500 font-mono animate-pulse">SCANNING_MUSCLE_FIBERS...</div>
            ) : aiAdvice ? (
              <motion.p 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="text-sm font-mono text-zinc-300 leading-relaxed italic"
              >
                "{aiAdvice}"
              </motion.p>
            ) : (
              <p className="text-xs text-zinc-500 font-mono">READY FOR NEURAL UPLOAD. CLICK BELOW TO ANALYZE PROGRESS.</p>
            )}
          </div>
        </div>

        <button 
          onClick={getAIAdvice}
          disabled={isAnalyzing}
          className="w-full py-3 bg-theme text-black font-mono text-sm font-bold rounded hover:opacity-90 transition-all disabled:opacity-50"
        >
          {isAnalyzing ? 'ANALYZING...' : 'INITIALIZE_ANALYSIS'}
        </button>
      </div>
    </div>
  );

  const renderThemeSelector = () => (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-white font-mono tracking-tighter">OS_THEMES</h2>
        <div className="text-[10px] text-zinc-500 font-mono uppercase tracking-widest">Visual Overlays</div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {THEMES.map((t) => {
          const isUnlocked = RANKS.findIndex(r => r.name === t.minRank) <= RANKS.findIndex(r => r.name === currentRank.name);
          const isActive = userState.theme === t.id;

          return (
            <button
              key={t.id}
              disabled={!isUnlocked}
              onClick={() => setUserState(prev => ({ ...prev, theme: t.id as Theme }))}
              className={`p-6 rounded border font-mono text-left transition-all relative overflow-hidden group ${
                isActive ? 'border-theme bg-theme-soft' : 
                isUnlocked ? 'border-zinc-800 bg-zinc-900/20 hover:border-zinc-600' : 'border-zinc-900 bg-black opacity-40 cursor-not-allowed'
              }`}
            >
              <div className="flex justify-between items-center relative z-10">
                <div>
                  <div className="text-xs font-bold text-white mb-1">{t.name}</div>
                  <div className="text-[10px] text-zinc-500 uppercase">Requirement: {t.minRank}</div>
                </div>
                <Palette size={20} className={isActive ? 'text-theme' : 'text-zinc-700'} />
              </div>
              {!isUnlocked && <Lock size={12} className="absolute top-2 right-2 text-zinc-700" />}
              {isActive && <div className="absolute inset-0 bg-theme opacity-5" />}
            </button>
          );
        })}
      </div>
    </div>
  );

  const renderLeaderboard = () => (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-white font-mono tracking-tighter">NEURAL_LEADERBOARD</h2>
        <div className="text-[10px] text-zinc-500 font-mono uppercase tracking-widest">Global Network Status: Online</div>
      </div>

      <div className="space-y-3">
        {leaderboard.map((entry, index) => (
          <motion.div 
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: index * 0.05 }}
            key={entry.uid} 
            className={`p-4 rounded border flex justify-between items-center ${
              entry.uid === user?.uid ? 'bg-red-950/20 border-red-600 shadow-[0_0_15px_rgba(255,0,0,0.2)]' : 'bg-zinc-900/20 border-zinc-900'
            }`}
          >
            <div className="flex items-center gap-4">
              <div className="text-xl font-mono font-bold text-zinc-700 w-8">#{index + 1}</div>
              <div>
                <div className="text-sm font-mono text-white flex items-center gap-2">
                  {entry.displayName}
                  {entry.uid === user?.uid && <span className="text-[8px] bg-red-600 text-white px-1 rounded">YOU</span>}
                </div>
                <div className="text-[10px] text-zinc-500 font-mono uppercase">{entry.rank || 'Scrawny Recruit'}</div>
              </div>
            </div>
            <div className="text-right">
              <div className="text-sm font-mono text-red-500">{entry.totalXP.toLocaleString()} XP</div>
              <div className="text-[10px] text-zinc-600 font-mono uppercase">{entry.streak || 0} DAY STREAK</div>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );

  const renderLogin = () => (
    <div className="min-h-screen flex items-center justify-center p-6 bg-black">
      <div className="max-w-md w-full space-y-8 text-center">
        <div className="space-y-2">
          <h1 className="text-5xl font-bold tracking-tighter text-red-600 font-mono italic">IRONLOG OS</h1>
          <p className="text-zinc-500 font-mono text-xs uppercase tracking-[0.2em]">Neural Fitness Protocol v2.0</p>
        </div>

        <div className="glow-red bg-zinc-950 border border-zinc-900 p-8 rounded-lg space-y-6">
          <div className="p-4 bg-red-950/10 border border-red-900/30 rounded text-left">
            <p className="text-xs text-red-400 font-mono leading-relaxed">
              {'>'} SYSTEM_MESSAGE: Unauthorized access detected. Please initialize neural link to proceed. Your progress will be synced to the global network.
            </p>
          </div>

          <button 
            onClick={login}
            className="w-full flex items-center justify-center gap-3 bg-white text-black font-mono py-4 rounded hover:bg-zinc-200 transition-all active:scale-95"
          >
            <LogIn size={20} />
            INITIALIZE_NEURAL_LINK
          </button>

          <div className="text-[10px] text-zinc-600 font-mono uppercase tracking-widest">
            Secure Google Authentication Required
          </div>
        </div>
      </div>
    </div>
  );

  if (loading) return (
    <div className="min-h-screen bg-black flex items-center justify-center">
      <div className="text-red-600 font-mono animate-pulse tracking-widest">BOOTING_SYSTEM...</div>
    </div>
  );

  if (!user) return renderLogin();

  const renderHome = () => (
    <div className="space-y-6">
      {/* Rest Timer Overlay */}
      <AnimatePresence>
        {restTimer !== null && (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            className="fixed bottom-6 right-6 z-50 glow-red bg-zinc-950 border border-red-900 p-4 rounded-lg flex items-center gap-4"
          >
            <div className="bg-red-950/30 p-2 rounded-full text-red-500 animate-pulse">
              <Timer size={24} />
            </div>
            <div>
              <div className="text-[10px] text-zinc-500 font-mono uppercase tracking-widest">System Recharge</div>
              <div className="text-2xl font-mono text-white">{restTimer}s</div>
            </div>
            <button onClick={() => setRestTimer(null)} className="text-zinc-600 hover:text-white ml-2">
              <X size={16} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          {/* Rank Progress Card */}
          <div className="glow-red bg-zinc-900/50 p-6 rounded-lg">
            <div className="flex justify-between items-end mb-4">
              <div>
                <div className="text-[10px] text-zinc-500 font-mono uppercase tracking-widest mb-1">Current Rank</div>
                <h2 className="text-2xl font-bold text-red-500 font-mono tracking-tighter">{currentRank.name}</h2>
              </div>
              <div className="text-right">
                <div className="text-[10px] text-zinc-500 font-mono uppercase tracking-widest mb-1">Total XP</div>
                <div className="text-xl font-mono text-white">{userState.totalXP.toLocaleString()}</div>
              </div>
            </div>

            {nextRank && (
              <div className="space-y-2">
                <div className="flex justify-between text-[10px] font-mono text-zinc-400">
                  <span>{currentRank.minXP} XP</span>
                  <span>NEXT: {nextRank.name} ({nextRank.minXP} XP)</span>
                </div>
                <div className="h-2 bg-zinc-800 rounded-full overflow-hidden">
                  <motion.div 
                    className="h-full bg-red-600 shadow-[0_0_10px_#ff0000]"
                    initial={{ width: 0 }}
                    animate={{ width: `${((userState.totalXP - currentRank.minXP) / (nextRank.minXP - currentRank.minXP)) * 100}%` }}
                  />
                </div>
              </div>
            )}
          </div>

          {/* Battle Log Entry */}
          <div className="bg-zinc-900/30 border border-zinc-800 p-6 rounded-lg space-y-4">
            <h3 className="text-sm font-mono text-zinc-400 uppercase tracking-widest flex items-center gap-2">
              <Plus size={14} /> Initialize_Battle_Log
            </h3>
            
            <div className="space-y-4">
              {activeConsumable && (
                <div className="bg-blue-950/20 border border-blue-900/50 p-2 rounded flex items-center justify-between">
                  <div className="flex flex-col">
                    <div className="text-[10px] text-blue-400 font-mono uppercase">Active Boost: {activeConsumable.name}</div>
                    <div className="text-[10px] text-blue-300 font-mono">Expires in: {timeLeft}</div>
                  </div>
                  <button 
                    onClick={() => setUserState(prev => ({ ...prev, activeConsumable: undefined }))} 
                    className="text-blue-900 hover:text-blue-400"
                  >
                    <X size={12} />
                  </button>
                </div>
              )}

              <div>
                <label className="block text-[10px] text-zinc-500 font-mono uppercase mb-1">Exercise</label>
                <select 
                  value={selectedExercise}
                  onChange={(e) => setSelectedExercise(e.target.value)}
                  className="w-full bg-black border border-zinc-800 p-2 text-sm font-mono focus:border-red-500 outline-none"
                >
                  {EXERCISES.map(ex => <option key={ex} value={ex}>{ex}</option>)}
                </select>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="block text-[10px] text-zinc-500 font-mono uppercase mb-1">Sets</label>
                  <input 
                    type="number" 
                    value={sets}
                    onChange={(e) => setSets(parseInt(e.target.value) || 0)}
                    className="w-full bg-black border border-zinc-800 p-2 text-sm font-mono focus:border-red-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-zinc-500 font-mono uppercase mb-1">Reps</label>
                  <input 
                    type="number" 
                    value={reps}
                    onChange={(e) => setReps(parseInt(e.target.value) || 0)}
                    className="w-full bg-black border border-zinc-800 p-2 text-sm font-mono focus:border-red-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-zinc-500 font-mono uppercase mb-1">Weight (kg)</label>
                  <input 
                    type="number" 
                    value={weight}
                    onChange={(e) => setWeight(parseInt(e.target.value) || 0)}
                    className="w-full bg-black border border-zinc-800 p-2 text-sm font-mono focus:border-red-500 outline-none"
                  />
                </div>
              </div>

              <button 
                onClick={logSet}
                className="w-full bg-red-600 hover:bg-red-700 text-white font-mono py-3 rounded transition-all shadow-[0_0_15px_rgba(255,0,0,0.3)] active:scale-95"
              >
                LOG_BATTLE [+{Math.round(sets * 10 * totalMultiplier + (activeConsumable?.flatBoost || 0))} XP]
              </button>
            </div>
          </div>
        </div>

        {/* Sidebar Stats */}
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-zinc-900/30 border border-zinc-800 p-4 rounded-lg flex flex-col justify-center items-center">
              <Coins className="text-yellow-500 mb-2" size={24} />
              <div className="text-[10px] text-zinc-500 font-mono uppercase">Credits</div>
              <div className="text-xl font-mono text-white">{userState.coins}</div>
            </div>
            <div className="bg-zinc-900/30 border border-zinc-800 p-4 rounded-lg flex flex-col justify-center items-center">
              <Zap className="text-blue-500 mb-2" size={24} />
              <div className="text-[10px] text-zinc-500 font-mono uppercase">Multiplier</div>
              <div className="text-xl font-mono text-white">x{totalMultiplier.toFixed(2)}</div>
            </div>
          </div>

          <div className="bg-zinc-900/30 border border-zinc-800 p-4 rounded-lg">
            <h3 className="text-[10px] text-zinc-500 font-mono uppercase tracking-widest mb-4">Neural_Skills</h3>
            <div className="space-y-4">
              {['strength', 'endurance', 'agility'].map(skill => (
                <div key={skill} className="space-y-1">
                  <div className="flex justify-between text-[8px] font-mono text-zinc-500 uppercase">
                    <span>{skill}</span>
                    <span>LVL {Math.floor(userState.skills[skill as keyof typeof userState.skills] / 1000) + 1}</span>
                  </div>
                  <div className="h-1 bg-zinc-800 rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-red-500/50" 
                      style={{ width: `${(userState.skills[skill as keyof typeof userState.skills] % 1000) / 10}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Recent History */}
      <div className="space-y-4">
        <div className="flex justify-between items-center">
          <h3 className="text-sm font-mono text-zinc-400 uppercase tracking-widest">Recent_Battles</h3>
          <button onClick={() => setCurrentPage('history')} className="text-[10px] text-red-500 hover:underline font-mono">VIEW_ALL_HISTORY</button>
        </div>
        <div className="space-y-2">
          {userState.history.slice(0, 5).map(entry => (
            <div key={entry.id} className="bg-zinc-900/20 border border-zinc-900 p-4 rounded flex justify-between items-center group">
              <div>
                <div className="text-sm font-mono text-white">{entry.exercise}</div>
                <div className="text-[10px] text-zinc-500 font-mono">
                  {entry.sets} x {entry.reps} @ {entry.weight}kg — {new Date(entry.date).toLocaleDateString()}
                </div>
              </div>
              <div className="flex items-center gap-4">
                <div className="text-red-500 font-mono text-xs">+{entry.xp} XP</div>
                <button 
                  onClick={() => deleteEntry(entry.id)}
                  className="text-zinc-700 hover:text-red-500 transition-colors opacity-0 group-hover:opacity-100"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );

  const renderGearShop = () => (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-xl font-bold font-mono tracking-tighter text-white">GEAR_SHOP</h2>
        <div className="flex items-center gap-2 px-3 py-1 bg-zinc-900 rounded border border-zinc-800">
          <Coins size={14} className="text-yellow-500" />
          <span className="text-xs font-mono">{userState.coins}</span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {GEAR_SHOP.map(item => {
          const isOwned = userState.inventory?.includes(item.id);
          const canAfford = userState.coins >= item.price;
          const isConsumable = item.type === 'Consumable';

          return (
            <div key={item.id} className={`
              bg-zinc-900/30 border p-4 rounded-lg flex flex-col justify-between transition-all
              ${isOwned && !isConsumable ? 'border-zinc-800 opacity-60' : canAfford ? 'border-zinc-800 hover:border-red-900/50' : 'border-zinc-900 opacity-40'}
            `}>
              <div>
                <div className="flex justify-between items-start mb-2">
                  <h4 className={`font-mono text-sm font-bold ${
                    item.rarity === 'Legendary' ? 'text-yellow-500' :
                    item.rarity === 'Epic' ? 'text-purple-500' :
                    item.rarity === 'Rare' ? 'text-blue-500' : 'text-white'
                  }`}>{item.name}</h4>
                  <span className="text-[10px] font-mono text-zinc-600 uppercase">{item.type}</span>
                </div>
                <p className="text-xs text-zinc-500 font-mono mb-4">{item.description}</p>
              </div>
              
              <div className="flex justify-between items-center">
                <div className="flex items-center gap-1">
                  <Coins size={12} className="text-yellow-500" />
                  <span className="text-xs font-mono text-zinc-300">{item.price}</span>
                </div>
                <button 
                  onClick={() => buyItem(item)}
                  disabled={(!isConsumable && isOwned) || !canAfford}
                  className={`
                    px-4 py-1 rounded text-[10px] font-mono transition-all
                    ${isOwned && !isConsumable ? 'bg-zinc-800 text-zinc-500 cursor-not-allowed' : 
                      canAfford ? 'bg-red-600 hover:bg-red-700 text-white shadow-[0_0_10px_rgba(255,0,0,0.2)]' : 
                      'bg-zinc-900 text-zinc-700 cursor-not-allowed'}
                  `}
                >
                  {isOwned && !isConsumable ? 'OWNED' : isConsumable ? 'USE_NOW' : 'PURCHASE'}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );

  const renderFeats = () => (
    <div className="space-y-6">
      <h2 className="text-xl font-bold font-mono tracking-tighter text-white">FEATS_OF_STRENGTH</h2>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {FEATS.map(feat => {
          const isUnlocked = userState.unlockedFeats?.includes(feat.id);
          const Icon = ICON_MAP[feat.icon] || Trophy;

          return (
            <div key={feat.id} className={`
              bg-zinc-900/30 border p-4 rounded-lg flex items-center gap-4 transition-all
              ${isUnlocked ? 'border-theme/50 shadow-[0_0_10px_rgba(var(--theme-primary),0.1)]' : 'border-zinc-900 opacity-40'}
            `}>
              <div className={`p-3 rounded-full ${isUnlocked ? 'bg-theme-soft text-theme' : 'bg-zinc-900 text-zinc-700'}`}>
                {isUnlocked ? <Icon size={24} /> : <Lock size={24} />}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h4 className={`font-mono text-sm font-bold ${isUnlocked ? 'text-white' : 'text-zinc-600'}`}>{feat.name}</h4>
                  <span className="text-[10px] font-mono text-zinc-600 uppercase">[{feat.category}]</span>
                </div>
                <p className="text-xs text-zinc-500 font-mono">{feat.description}</p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );

  const renderHistory = () => (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-xl font-bold font-mono tracking-tighter text-white">BATTLE_ARCHIVES</h2>
        <div className="text-[10px] text-zinc-600 font-mono uppercase tracking-widest">Total Records: {userState.history.length}</div>
      </div>

      <div className="space-y-2">
        {userState.history.map(entry => (
          <div key={entry.id} className="bg-zinc-900/20 border border-zinc-900 p-4 rounded flex justify-between items-center group">
            <div>
              <div className="text-sm font-mono text-white">{entry.exercise}</div>
              <div className="text-[10px] text-zinc-500 font-mono">
                {entry.sets} x {entry.reps} @ {entry.weight}kg — {new Date(entry.date).toLocaleString()}
              </div>
            </div>
            <div className="flex items-center gap-6">
              <div className="text-theme font-mono text-xs">+{entry.xp} XP</div>
              <button 
                onClick={() => deleteEntry(entry.id)}
                className="text-zinc-700 hover:text-red-500 transition-colors"
              >
                <Trash2 size={16} />
              </button>
            </div>
          </div>
        ))}
        {userState.history.length === 0 && (
          <div className="text-center py-20 text-zinc-600 font-mono text-sm italic">
            ARCHIVES_EMPTY: No battle data recorded.
          </div>
        )}
      </div>
    </div>
  );

  const renderAnatomy = () => (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-xl font-bold font-mono tracking-tighter text-white">ANATOMY_MASTERY</h2>
        <div className="flex gap-2">
          <div className="w-3 h-3 bg-[#222] rounded-sm" title="Locked" />
          <div className="w-3 h-3 bg-[#ff4d4d] rounded-sm" title="Beginner" />
          <div className="w-3 h-3 bg-[#cc0000] rounded-sm" title="Intermediate" />
          <div className="w-3 h-3 bg-[#cd7f32] rounded-sm" title="Advanced" />
          <div className="w-3 h-3 bg-[#ffd700] rounded-sm" title="Titan" />
        </div>
      </div>
      <AnatomyMap muscleProgress={muscleProgress} />
      
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {(Object.entries(muscleProgress) as [MuscleGroup, number][]).map(([muscle, sets]) => (
          <div key={muscle} className="bg-zinc-900/30 border border-zinc-800 p-3 rounded">
            <div className="text-[10px] text-zinc-500 font-mono uppercase mb-1">{muscle}</div>
            <div className="flex justify-between items-end">
              <div className="text-sm font-mono text-white">{sets} Sets</div>
              <div className={`text-[10px] font-mono ${
                sets >= 60 ? 'text-yellow-500' : 
                sets >= 30 ? 'text-orange-400' : 
                sets >= 10 ? 'text-red-600' : 
                sets >= 1 ? 'text-red-400' : 'text-zinc-600'
              }`}>
                {sets >= 60 ? 'TITAN' : sets >= 30 ? 'ADV' : sets >= 10 ? 'INT' : sets >= 1 ? 'BEG' : 'LCK'}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );

  const renderSkillTree = () => (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-white font-mono tracking-tighter">NEURAL_SKILL_TREE</h2>
        <div className="text-[10px] text-zinc-500 font-mono uppercase tracking-widest">Specialization Matrix</div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {[
          { id: 'strength', label: 'STRENGTH', icon: Sword, color: 'text-red-500', bg: 'bg-red-500', desc: 'Power & Mass. Gained from low reps (1-5).' },
          { id: 'endurance', label: 'ENDURANCE', icon: Activity, color: 'text-blue-500', bg: 'bg-blue-500', desc: 'Stamina & Volume. Gained from high reps (15+).' },
          { id: 'agility', label: 'AGILITY', icon: Zap, color: 'text-yellow-500', bg: 'bg-yellow-500', desc: 'Speed & Control. Gained from bodyweight sets.' },
        ].map(skill => (
          <div key={skill.id} className="glow-red bg-zinc-900/50 p-6 rounded-lg border border-zinc-800">
            <div className={`p-3 rounded-full ${skill.bg}/10 ${skill.color} w-fit mb-4`}>
              <skill.icon size={24} />
            </div>
            <h3 className={`text-xl font-bold font-mono mb-1 ${skill.color}`}>{skill.label}</h3>
            <p className="text-xs text-zinc-500 mb-4 h-8">{skill.desc}</p>
            <div className="space-y-2">
              <div className="flex justify-between text-[10px] font-mono text-zinc-400">
                <span>LVL {Math.floor(userState.skills[skill.id as keyof typeof userState.skills] / 1000) + 1}</span>
                <span>{userState.skills[skill.id as keyof typeof userState.skills] % 1000} / 1000 XP</span>
              </div>
              <div className="h-1.5 bg-zinc-800 rounded-full overflow-hidden">
                <motion.div 
                  initial={{ width: 0 }}
                  animate={{ width: `${(userState.skills[skill.id as keyof typeof userState.skills] % 1000) / 10}%` }}
                  className={`h-full ${skill.bg} shadow-[0_0_10px_currentColor]`}
                />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );

  const renderLoadout = () => (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-white font-mono tracking-tighter">EQUIPMENT_LOADOUT</h2>
        <div className="text-[10px] text-zinc-500 font-mono uppercase tracking-widest">Active Gear Slots</div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="relative aspect-[3/4] bg-zinc-950 border border-zinc-900 rounded-lg flex items-center justify-center overflow-hidden">
          <div className="absolute inset-0 opacity-10 pointer-events-none">
            <AnatomyMap muscleProgress={muscleProgress} />
          </div>
          
          {/* Slot Indicators */}
          <div className="relative z-10 grid grid-cols-1 gap-12">
            {[
              { slot: 'head', label: 'HEAD', icon: User },
              { slot: 'torso', label: 'TORSO', icon: Shield },
              { slot: 'legs', label: 'LEGS', icon: Activity },
              { slot: 'accessory', label: 'ACCESSORY', icon: Gem },
            ].map(s => {
              const equippedId = userState.loadout[s.slot as keyof typeof userState.loadout];
              const item = GEAR_SHOP.find(g => g.id === equippedId);
              
              return (
                <div key={s.slot} className="flex items-center gap-4">
                  <div className={`w-16 h-16 rounded border flex items-center justify-center transition-all ${
                    item ? 'border-theme bg-theme-soft text-theme shadow-[0_0_15px_rgba(var(--theme-primary),0.2)]' : 'border-zinc-800 bg-zinc-900 text-zinc-700'
                  }`}>
                    {item ? <s.icon size={24} /> : <Plus size={20} />}
                  </div>
                  <div>
                    <div className="text-[10px] text-zinc-500 font-mono uppercase tracking-widest">{s.label}</div>
                    <div className="text-sm font-mono text-white">{item ? item.name : 'EMPTY_SLOT'}</div>
                    {item && <div className="text-[10px] text-red-500 font-mono">+{Math.round((item.multiplier! - 1) * 100)}% XP BOOST</div>}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="space-y-4">
          <h3 className="text-sm font-mono text-zinc-400 uppercase tracking-widest border-b border-zinc-900 pb-2">Inventory</h3>
          <div className="grid grid-cols-1 gap-2 max-h-[500px] overflow-y-auto pr-2">
            {userState.inventory.map(itemId => {
              const item = GEAR_SHOP.find(g => g.id === itemId);
              if (!item || !item.slot) return null;
              const isEquipped = userState.loadout[item.slot as keyof typeof userState.loadout] === itemId;

              return (
                <button
                  key={itemId}
                  onClick={() => equipItem(itemId)}
                  className={`w-full p-3 rounded border text-left flex justify-between items-center transition-all ${
                    isEquipped ? 'border-theme bg-theme-soft' : 'border-zinc-800 bg-zinc-900/30 hover:border-zinc-700'
                  }`}
                >
                  <div>
                    <div className="text-xs font-mono text-white">{item.name}</div>
                    <div className="text-[10px] text-zinc-500 font-mono uppercase">{item.slot}</div>
                  </div>
                  {isEquipped && <div className="text-[10px] text-red-500 font-mono">EQUIPPED</div>}
                </button>
              );
            })}
            {userState.inventory.filter(id => GEAR_SHOP.find(g => g.id === id)?.slot).length === 0 && (
              <div className="text-center py-8 text-zinc-600 font-mono text-xs italic">
                NO_EQUIPMENT_FOUND
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );

  const renderProfile = () => (
    <div className="space-y-8">
      <div className="flex items-center gap-6">
        <div className="w-24 h-24 bg-theme-soft border-2 border-theme rounded-full flex items-center justify-center shadow-[0_0_20px_rgba(var(--theme-primary),0.2)]">
          <User size={48} className="text-theme" />
        </div>
        <div>
          <h2 className="text-3xl font-bold font-mono tracking-tighter text-white">{user?.displayName || 'RECRUIT_310'}</h2>
          <div className="text-theme font-mono text-sm">{currentRank.name}</div>
          <div className="text-zinc-500 font-mono text-xs mt-1">ID: {user?.uid?.slice(-8) || 'OFFLINE'}</div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-zinc-900/30 border border-zinc-800 p-6 rounded-lg">
          <div className="text-[10px] text-zinc-500 font-mono uppercase mb-2">Total Battles</div>
          <div className="text-3xl font-mono text-white">{userState.history.length}</div>
        </div>
        <div className="bg-zinc-900/30 border border-zinc-800 p-6 rounded-lg">
          <div className="text-[10px] text-zinc-500 font-mono uppercase mb-2">XP Accumulated</div>
          <div className="text-3xl font-mono text-white">{userState.totalXP.toLocaleString()}</div>
        </div>
        <div className="bg-zinc-900/30 border border-zinc-800 p-6 rounded-lg">
          <div className="text-[10px] text-zinc-500 font-mono uppercase mb-2">Current Wealth</div>
          <div className="text-3xl font-mono text-white">{userState.coins}</div>
        </div>
      </div>

      <div className="space-y-4">
        <h3 className="text-sm font-mono text-zinc-400 uppercase tracking-widest">System_Operations</h3>
        <div className="space-y-2">
          <button 
            onClick={() => setCurrentPage('anatomy')}
            className="w-full flex justify-between items-center bg-zinc-900/20 border border-zinc-900 p-4 rounded hover:bg-zinc-900/40 transition-all group"
          >
            <span className="font-mono text-sm text-white">ACCESS_ANATOMY_MAP</span>
            <ChevronRight size={16} className="text-zinc-600 group-hover:text-theme" />
          </button>
          <button 
            onClick={() => setCurrentPage('history')}
            className="w-full flex justify-between items-center bg-zinc-900/20 border border-zinc-900 p-4 rounded hover:bg-zinc-900/40 transition-all group"
          >
            <span className="font-mono text-sm text-white">VIEW_BATTLE_ARCHIVES</span>
            <HistoryIcon size={16} className="text-zinc-600 group-hover:text-theme" />
          </button>
          <button 
            onClick={() => setShowWipeConfirm(true)}
            className="w-full flex justify-between items-center bg-theme-soft border border-theme/30 p-4 rounded hover:bg-theme-soft/50 transition-all group"
          >
            <span className="font-mono text-sm text-theme">WIPE_SYSTEM_DATA</span>
            <Trash2 size={16} className="text-theme/50 group-hover:text-theme" />
          </button>
        </div>
      </div>

      {/* Wipe Confirmation Modal */}
      <AnimatePresence>
        {showWipeConfirm && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/90 backdrop-blur-sm">
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="max-w-md w-full bg-zinc-900 border border-red-500 p-8 rounded-lg shadow-[0_0_50px_rgba(239,68,68,0.3)] text-center"
            >
              <div className="w-20 h-20 bg-red-500/10 text-red-500 rounded-full flex items-center justify-center mx-auto mb-6 border border-red-500/50">
                <Trash2 size={40} />
              </div>
              <h2 className="text-2xl font-bold font-mono text-white mb-4 tracking-tighter">SYSTEM_PURGE_INITIATED</h2>
              <p className="text-zinc-400 font-mono text-sm mb-8 leading-relaxed">
                WARNING: You are about to permanently delete all battle logs, XP, and equipment. This action cannot be reversed by the OS.
              </p>
              <div className="grid grid-cols-2 gap-4">
                <button 
                  onClick={() => setShowWipeConfirm(false)}
                  className="py-3 border border-zinc-700 text-zinc-400 font-mono text-sm rounded hover:bg-zinc-800 transition-all"
                >
                  ABORT_MISSION
                </button>
                <button 
                  onClick={wipeData}
                  className="py-3 bg-red-600 text-white font-mono text-sm font-bold rounded hover:bg-red-700 transition-all shadow-[0_0_20px_rgba(220,38,38,0.4)]"
                >
                  CONFIRM_PURGE
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );

  return (
    <div className={`min-h-screen bg-[#050505] text-white font-mono selection:bg-theme-soft selection:text-theme theme-${userState.theme}`}>
      <Sidebar 
        isOpen={isSidebarOpen} 
        onClose={() => setIsSidebarOpen(false)} 
        currentPage={currentPage}
        setCurrentPage={setCurrentPage}
        onLogout={logout}
      />

      <main className="md:ml-72 transition-all duration-300">
        <header className="sticky top-0 z-30 bg-black/80 backdrop-blur-md border-b border-zinc-900 p-4 flex justify-between items-center">
          <div className="flex items-center gap-4">
            <button 
              onClick={() => setIsSidebarOpen(true)}
              className="md:hidden text-zinc-400 hover:text-white"
            >
              <Menu size={24} />
            </button>
            <div className="hidden md:block text-[10px] text-zinc-600 font-mono tracking-widest">
              IRONLOG_OS // {currentPage.toUpperCase()}
            </div>
          </div>

          <div className="flex items-center gap-6">
            <div className="flex items-center gap-2 px-3 py-1 bg-zinc-900 rounded border border-zinc-800">
              <Coins size={14} className="text-yellow-500" />
              <span className="text-xs font-mono">{userState.coins}</span>
            </div>
            <div className="flex items-center gap-2 px-3 py-1 bg-theme-soft rounded border border-theme shadow-[0_0_10px_rgba(255,0,0,0.1)]">
              <Zap size={14} className="text-theme" />
              <span className="text-xs font-mono">{currentRank.name}</span>
            </div>
          </div>
        </header>

        <div className="max-w-4xl mx-auto p-6">
          <AnimatePresence mode="wait">
            <motion.div
              key={currentPage}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
            >
              {currentPage === 'home' && renderHome()}
              {currentPage === 'anatomy' && renderAnatomy()}
              {currentPage === 'account' && renderProfile()}
              {currentPage === 'gear' && renderGearShop()}
              {currentPage === 'feats' && renderFeats()}
              {currentPage === 'history' && renderHistory()}
              {currentPage === 'skills' && renderSkillTree()}
              {currentPage === 'loadout' && renderLoadout()}
              {currentPage === 'leaderboard' && renderLeaderboard()}
              {currentPage === 'bounties' && renderBounties()}
              {currentPage === 'coach' && renderAICoach()}
              {currentPage === 'themes' && renderThemeSelector()}
              {currentPage === 'ranks' && (
                <div className="space-y-6">
                  <h2 className="text-xl font-bold font-mono tracking-tighter text-white">RANK_ROADMAP</h2>
                  <div className="space-y-4">
                    {RANKS.map((rank, index) => {
                      const isReached = userState.totalXP >= rank.minXP;
                      const isCurrent = currentRank.name === rank.name;
                      return (
                        <div key={rank.name} className={`
                          p-4 rounded border font-mono transition-all
                          ${isCurrent ? 'bg-theme-soft border-theme shadow-[0_0_15px_rgba(var(--theme-primary),0.2)]' : 
                            isReached ? 'bg-zinc-900/40 border-zinc-800 opacity-60' : 'bg-black border-zinc-900 opacity-30'}
                        `}>
                          <div className="flex justify-between items-center">
                            <div>
                              <div className="text-[10px] text-zinc-500 uppercase">{rank.tier}</div>
                              <div className={`text-sm font-bold ${isCurrent ? 'text-theme' : 'text-white'}`}>{rank.name}</div>
                            </div>
                            <div className="text-right">
                              <div className="text-[10px] text-zinc-500 uppercase">Requirement</div>
                              <div className="text-xs">{rank.minXP.toLocaleString()} XP</div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </main>
    </div>
  );
}

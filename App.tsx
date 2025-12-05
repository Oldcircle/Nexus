import React, { useState, useEffect, useCallback, useRef } from 'react';
import { 
  Sword, Shield, Zap, Coins, Settings, Database, 
  Cpu, ChevronRight, ChevronLeft, Bot, RefreshCw, Crosshair, 
  BatteryCharging, Timer
} from 'lucide-react';
import { GameState, INITIAL_STATE, INITIAL_UPGRADES, Upgrade, Enemy, PlayerStats, Tab, Language, SKILLS, Skill } from './types';
import { TRANSLATIONS, ZONE_NAMES, ENEMY_NAMES } from './constants';
import { ProgressBar } from './components/ProgressBar';

// Utility for number formatting
const formatNumber = (num: number): string => {
  if (num >= 1e9) return (num / 1e9).toFixed(2) + 'B';
  if (num >= 1e6) return (num / 1e6).toFixed(2) + 'M';
  if (num >= 1e3) return (num / 1e3).toFixed(1) + 'k';
  return Math.floor(num).toString();
};

export default function App() {
  // --- STATE ---
  const [gameState, setGameState] = useState<GameState>(INITIAL_STATE);
  const [activeTab, setActiveTab] = useState<Tab>(Tab.COMBAT);
  const [currentEnemy, setCurrentEnemy] = useState<Enemy | null>(null);
  const [damageTexts, setDamageTexts] = useState<{ id: number; text: string; x: number; y: number; isCrit: boolean }[]>([]);
  const [showTutorial, setShowTutorial] = useState(true);
  const [currentTime, setCurrentTime] = useState(Date.now()); // For UI ticks
  
  // Refs for loops to avoid dependency issues
  const stateRef = useRef(gameState);
  useEffect(() => { stateRef.current = gameState; }, [gameState]);

  const enemyRef = useRef(currentEnemy);
  useEffect(() => { enemyRef.current = currentEnemy; }, [currentEnemy]);

  // --- HELPERS ---
  const t = TRANSLATIONS[gameState.language];
  
  const calculatePlayerStats = useCallback((): PlayerStats => {
    const { upgrades, playerLevel, dataFragments, activeSkills } = stateRef.current;
    
    // Base Stats
    let damage = 1 + (playerLevel * 0.5); 
    let autoDamage = 0;
    let critChance = 0.05;
    let goldMulti = 1;

    // Apply Upgrades
    upgrades.forEach(u => {
      if (u.level > 0) {
        if (u.effectType === 'damage') damage += u.effectValue * u.level;
        if (u.effectType === 'auto_damage') autoDamage += u.effectValue * u.level;
        if (u.effectType === 'crit') critChance += u.effectValue * u.level;
        if (u.effectType === 'gold') goldMulti += u.effectValue * u.level;
      }
    });

    // Apply Skill Buffs
    const now = Date.now();
    
    // Overcharge: +100% Click Damage
    if (activeSkills['skill_overcharge'] > now) {
      damage *= 2;
    }

    // Drone Swarm: x3 Auto Damage
    if (activeSkills['skill_swarm'] > now) {
      autoDamage *= 3;
    }

    // Apply Prestige Multiplier (10% per fragment)
    const prestigeMulti = 1 + (dataFragments * 0.1);
    
    return {
      damage: damage * prestigeMulti,
      autoDamage: autoDamage * prestigeMulti,
      critChance,
      critMulti: 2.0, // Base crit damage 200%
      goldMulti: goldMulti
    };
  }, []);

  const spawnEnemy = useCallback(() => {
    const zone = stateRef.current.currentZone;
    const isBoss = Math.random() < 0.1; // 10% boss chance
    
    // Determine base health scaling: Exponential growth
    const baseHp = 20 * Math.pow(1.5, zone - 1);
    const hp = isBoss ? baseHp * 5 : baseHp;
    
    // Name generation
    const names = ENEMY_NAMES[Math.min(zone, 3)]?.[stateRef.current.language] || (stateRef.current.language === 'en' ? ["Unknown Entity"] : ["未知实体"]);
    const randomName = names[Math.floor(Math.random() * names.length)];
    const fullName = isBoss ? `[BOSS] ${randomName} Prime` : randomName;

    const level = zone * 5 + Math.floor(Math.random() * 5);
    
    // Rewards
    const xp = (level * 2) * (isBoss ? 3 : 1);
    const reward = (level * 1.5) * (isBoss ? 4 : 1);

    setCurrentEnemy({
      name: { en: fullName, cn: fullName }, // Simplification for generated names
      hp: Math.floor(hp),
      maxHp: Math.floor(hp),
      level,
      reward,
      xp
    });
  }, []);

  // --- COMBAT LOGIC ---
  const handleAttack = useCallback((isAuto: boolean = false) => {
    const enemy = enemyRef.current;
    if (!enemy || enemy.hp <= 0) return;

    const stats = calculatePlayerStats();
    let dmg = isAuto ? (stats.autoDamage / 10) : stats.damage; // Auto runs 10 times a sec
    
    if (dmg <= 0) return;

    let isCrit = false;
    // Only manual clicks trigger random crits
    if (!isAuto && Math.random() < stats.critChance) {
      dmg *= stats.critMulti;
      isCrit = true;
    }

    // Visuals
    if (!isAuto || (isAuto && Math.random() < 0.05)) { // Reduce floating text spam for auto
       const text = formatNumber(dmg);
       const id = Date.now() + Math.random();
       // Random position around center
       const x = 50 + (Math.random() * 40 - 20);
       const y = 40 + (Math.random() * 20 - 10);
       
       setDamageTexts(prev => [...prev, { id, text, x, y, isCrit }]);
       setTimeout(() => {
         setDamageTexts(prev => prev.filter(t => t.id !== id));
       }, 800);
    }

    const newHp = enemy.hp - dmg;

    if (newHp <= 0) {
      // Enemy Defeated
      const xpGained = enemy.xp;
      const creditsGained = enemy.reward * stats.goldMulti;
      
      setGameState(prev => {
        let { playerLevel, playerXp, xpToNextLevel } = prev;
        
        // XP Level Up Logic
        let newXp = playerXp + xpGained;
        let newLevel = playerLevel;
        let newNextXp = xpToNextLevel;

        while (newXp >= newNextXp) {
          newXp -= newNextXp;
          newLevel++;
          newNextXp = Math.floor(newNextXp * 1.2); // +20% XP needed per level
        }

        return {
          ...prev,
          credits: prev.credits + creditsGained,
          totalCreditsEarned: prev.totalCreditsEarned + creditsGained,
          playerXp: newXp,
          playerLevel: newLevel,
          xpToNextLevel: newNextXp,
        };
      });
      
      setCurrentEnemy(null);
      // Slight delay before respawn
      setTimeout(spawnEnemy, 500);
    } else {
      setCurrentEnemy({ ...enemy, hp: newHp });
    }
  }, [calculatePlayerStats, spawnEnemy]);

  // --- SKILL LOGIC ---
  const activateSkill = (skill: Skill) => {
    const now = Date.now();
    const readyAt = gameState.skillCooldowns[skill.id] || 0;
    
    if (now >= readyAt) {
      setGameState(prev => ({
        ...prev,
        activeSkills: { ...prev.activeSkills, [skill.id]: now + skill.duration },
        skillCooldowns: { ...prev.skillCooldowns, [skill.id]: now + skill.cooldown }
      }));
    }
  };

  // --- GAME LOOP ---
  useEffect(() => {
    // 1. Auto Attack Loop (10 ticks per second)
    const combatInterval = setInterval(() => {
        handleAttack(true);
    }, 100);

    // 2. UI Refresh Loop (for Cooldowns/Timers)
    const uiInterval = setInterval(() => {
      setCurrentTime(Date.now());
    }, 100);

    // 3. Initial Spawn
    if (!currentEnemy) spawnEnemy();

    // 4. Auto Save (every 30s)
    const saveInterval = setInterval(() => {
      saveGame();
    }, 30000);

    return () => {
      clearInterval(combatInterval);
      clearInterval(uiInterval);
      clearInterval(saveInterval);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); 

  // --- UPGRADE SYSTEM ---
  const buyUpgrade = (upgradeId: string) => {
    setGameState(prev => {
      const upgIndex = prev.upgrades.findIndex(u => u.id === upgradeId);
      if (upgIndex === -1) return prev;
      
      const upg = prev.upgrades[upgIndex];
      const cost = Math.floor(upg.baseCost * Math.pow(upg.costMultiplier, upg.level));

      if (prev.credits >= cost) {
        const newUpgrades = [...prev.upgrades];
        newUpgrades[upgIndex] = { ...upg, level: upg.level + 1 };
        return {
          ...prev,
          credits: prev.credits - cost,
          upgrades: newUpgrades
        };
      }
      return prev;
    });
  };

  // --- PRESTIGE SYSTEM ---
  const calculatePrestigeFragments = () => {
    if (stateRef.current.totalCreditsEarned < 10000) return 0;
    return Math.floor(Math.sqrt(stateRef.current.totalCreditsEarned / 1000));
  };

  const performReboot = () => {
    const gainedFragments = calculatePrestigeFragments();
    if (gainedFragments <= 0 && !window.confirm("You won't earn any fragments. Reboot anyway?")) return;
    
    const newFragments = stateRef.current.dataFragments + gainedFragments;
    
    // Reset State but keep some things
    setGameState({
      ...INITIAL_STATE,
      dataFragments: newFragments,
      language: stateRef.current.language, 
      highestZone: 1, 
    });
    setCurrentEnemy(null);
    setTimeout(spawnEnemy, 100);
  };

  // --- PERSISTENCE ---
  const saveGame = () => {
    localStorage.setItem('neon_nexus_save_v1', JSON.stringify(stateRef.current));
  };

  const loadGame = () => {
    const saved = localStorage.getItem('neon_nexus_save_v1');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        
        // MIGRATION LOGIC: Ensure loaded upgrades have categories
        const mergedUpgrades = INITIAL_UPGRADES.map(initUpg => {
          const loadedUpg = parsed.upgrades?.find((u: Upgrade) => u.id === initUpg.id);
          if (loadedUpg) {
            return { ...initUpg, level: loadedUpg.level }; // Keep level, update static data
          }
          return initUpg;
        });

        // Merge state
        setGameState({ 
          ...INITIAL_STATE, 
          ...parsed,
          upgrades: mergedUpgrades,
          // Ensure objects exist if loading old save
          skillCooldowns: parsed.skillCooldowns || {},
          activeSkills: parsed.activeSkills || {}
        });
      } catch (e) {
        console.error("Failed to load save", e);
      }
    }
  };

  useEffect(() => {
    loadGame();
  }, []);

  // --- RENDER HELPERS ---
  const stats = calculatePlayerStats();
  const currentZoneName = ZONE_NAMES[gameState.currentZone]?.[gameState.language] || `Zone ${gameState.currentZone}`;

  // Helper to render upgrade list based on category
  const renderUpgrades = (category: 'cybernetic' | 'drone') => (
    <div className="space-y-3">
      {gameState.upgrades.filter(u => u.category === category).map(upgrade => {
         const cost = Math.floor(upgrade.baseCost * Math.pow(upgrade.costMultiplier, upgrade.level));
         const canAfford = gameState.credits >= cost;
         
         let IconComp = Sword;
         if (upgrade.icon === 'Bot') IconComp = Bot;
         if (upgrade.icon === 'Coins') IconComp = Coins;
         if (upgrade.icon === 'Zap') IconComp = Zap;
         if (upgrade.icon === 'Crosshair') IconComp = Crosshair;

         return (
           <div key={upgrade.id} className="bg-slate-800 p-3 rounded-lg border border-slate-700 flex items-center gap-4 hover:border-slate-600 transition-colors">
             <div className={`p-3 rounded bg-slate-900 ${canAfford ? 'text-cyan-400' : 'text-slate-600'}`}>
                <IconComp size={24} />
             </div>
             <div className="flex-1">
               <div className="flex justify-between items-center mb-1">
                 <h3 className="font-bold text-white">{upgrade.name[gameState.language]}</h3>
                 <span className="text-xs font-mono bg-slate-900 px-2 py-1 rounded text-slate-400">Lvl {upgrade.level}</span>
               </div>
               <p className="text-xs text-slate-400 mb-2">{upgrade.desc[gameState.language]}</p>
               <button 
                 disabled={!canAfford}
                 onClick={() => buyUpgrade(upgrade.id)}
                 className={`w-full py-2 px-3 rounded text-sm font-bold flex items-center justify-between transition-all ${
                   canAfford 
                     ? 'bg-cyan-600 hover:bg-cyan-500 text-white shadow-[0_0_10px_rgba(8,145,178,0.3)]' 
                     : 'bg-slate-700 text-slate-500 cursor-not-allowed'
                 }`}
               >
                 <span>Buy</span>
                 <span className="flex items-center gap-1">
                   {formatNumber(cost)} <Coins size={12} />
                 </span>
               </button>
             </div>
           </div>
         );
      })}
    </div>
  );

  return (
    <div className="w-full h-screen bg-slate-900 text-cyan-50 flex flex-col md:flex-row overflow-hidden">
      
      {/* --- TUTORIAL MODAL --- */}
      {showTutorial && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="bg-slate-800 border border-cyan-500 rounded-lg max-w-md w-full p-6 shadow-2xl shadow-cyan-500/20 animate-in fade-in zoom-in duration-300">
            <h2 className="text-2xl font-bold text-cyan-400 mb-4">{t.tutorial.title}</h2>
            <p className="text-slate-300 mb-6 leading-relaxed">
              {t.tutorial.body}
            </p>
            <button 
              onClick={() => setShowTutorial(false)}
              className="w-full py-3 bg-cyan-600 hover:bg-cyan-500 text-white font-bold rounded transition-colors"
            >
              INITIALIZE LINK
            </button>
          </div>
        </div>
      )}

      {/* --- LEFT PANEL: COMBAT --- */}
      <div className="flex-1 relative flex flex-col p-4 md:p-6 border-b md:border-b-0 md:border-r border-slate-700 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-slate-800 via-slate-900 to-black">
        
        {/* Top Header Stats */}
        <div className="flex justify-between items-start mb-6 bg-slate-900/50 p-3 rounded-lg border border-slate-700">
          <div>
            <div className="text-xs text-slate-400 font-mono tracking-widest">{t.level}</div>
            <div className="text-2xl font-bold text-white">{gameState.playerLevel}</div>
            <div className="w-32 mt-1">
              <ProgressBar current={gameState.playerXp} max={gameState.xpToNextLevel} color="bg-yellow-500" height="h-2" />
            </div>
          </div>
          <div className="text-right">
             <div className="text-xs text-slate-400 font-mono tracking-widest">{t.credits}</div>
             <div className="text-2xl font-bold text-yellow-400 flex items-center justify-end gap-2">
               {formatNumber(gameState.credits)} <Coins size={20} />
             </div>
          </div>
        </div>

        {/* Zone Selector */}
        <div className="flex items-center justify-center gap-4 mb-4">
          <button 
            disabled={gameState.currentZone <= 1}
            onClick={() => {
                setGameState(p => ({...p, currentZone: p.currentZone - 1}));
                setCurrentEnemy(null);
                setTimeout(spawnEnemy, 100);
            }}
            className="p-2 rounded hover:bg-slate-700 disabled:opacity-30 disabled:cursor-not-allowed"
          >
            <ChevronLeft />
          </button>
          <div className="text-center">
            <div className="text-xs text-cyan-500 font-bold tracking-widest uppercase mb-1">{t.zone} {gameState.currentZone}</div>
            <div className="text-lg font-bold text-white">{currentZoneName}</div>
          </div>
          <button 
            disabled={gameState.currentZone >= 5}
            onClick={() => {
                 setGameState(p => ({...p, currentZone: p.currentZone + 1}));
                 setCurrentEnemy(null);
                 setTimeout(spawnEnemy, 100);
            }}
            className="p-2 rounded hover:bg-slate-700 disabled:opacity-30 disabled:cursor-not-allowed"
          >
            <ChevronRight />
          </button>
        </div>

        {/* Active Skills Bar */}
        <div className="flex gap-4 justify-center mb-8 px-4">
          {SKILLS.map(skill => {
            const readyAt = gameState.skillCooldowns[skill.id] || 0;
            const endsAt = gameState.activeSkills[skill.id] || 0;
            const isActive = currentTime < endsAt;
            const isOnCooldown = currentTime < readyAt && !isActive;
            
            // Calculate progress for cooldown overlay
            let progress = 0;
            if (isOnCooldown) {
               const totalCD = skill.cooldown;
               const remaining = readyAt - currentTime;
               progress = (remaining / totalCD) * 100;
            }

            let Icon = Zap;
            if (skill.icon === 'Bot') Icon = Bot;

            return (
              <button
                key={skill.id}
                onClick={() => activateSkill(skill)}
                disabled={isOnCooldown || isActive}
                className={`
                  relative w-14 h-14 rounded-lg border-2 flex items-center justify-center transition-all overflow-hidden
                  ${isActive ? `${skill.color} border-white shadow-[0_0_15px_currentColor]` : ''}
                  ${isOnCooldown ? 'border-slate-700 bg-slate-800 opacity-80 cursor-not-allowed' : 'border-slate-500 bg-slate-800 hover:border-cyan-400 hover:scale-105'}
                  ${!isActive && !isOnCooldown ? skill.color : 'text-slate-400'}
                `}
                title={skill.desc[gameState.language]}
              >
                {/* Active Pulse Background */}
                {isActive && <div className="absolute inset-0 bg-white/20 animate-pulse" />}
                
                {/* Cooldown Overlay (Top to Bottom) */}
                {isOnCooldown && (
                  <div 
                    className="absolute bottom-0 left-0 right-0 bg-black/60 transition-all duration-100 ease-linear"
                    style={{ height: `${progress}%` }}
                  />
                )}
                
                <Icon size={24} className="relative z-10" />
                
                {/* Cooldown Timer Text */}
                {isOnCooldown && (
                   <span className="absolute z-20 text-xs font-bold text-white drop-shadow-md">
                     {Math.ceil((readyAt - currentTime) / 1000)}s
                   </span>
                )}
              </button>
            );
          })}
        </div>

        {/* The Enemy */}
        <div className="flex-1 flex flex-col items-center justify-center relative min-h-[300px]">
          {currentEnemy ? (
            <div className="w-full max-w-sm flex flex-col items-center animate-in fade-in duration-500">
              {/* Damage Floating Text */}
              {damageTexts.map(dt => (
                 <div 
                  key={dt.id}
                  className={`absolute z-20 pointer-events-none text-2xl font-bold damage-text ${dt.isCrit ? 'text-red-500 text-4xl drop-shadow-[0_2px_2px_rgba(255,0,0,0.5)]' : 'text-white'}`}
                  style={{ left: `${dt.x}%`, top: `${dt.y}%` }}
                 >
                   {dt.text} {dt.isCrit ? '!' : ''}
                 </div>
              ))}

              <div className="text-xl font-bold text-red-400 mb-2">{currentEnemy.name[gameState.language]}</div>
              <div className="w-full mb-6">
                 <ProgressBar 
                    current={currentEnemy.hp} 
                    max={currentEnemy.maxHp} 
                    color="bg-red-600" 
                    label={`${formatNumber(currentEnemy.hp)} / ${formatNumber(currentEnemy.maxHp)}`}
                    height="h-6"
                 />
              </div>

              {/* Main Attack Interaction Area */}
              <button 
                onClick={() => handleAttack(false)}
                className="group relative w-48 h-48 rounded-full bg-slate-800 border-4 border-cyan-500/30 hover:border-cyan-400 hover:shadow-[0_0_50px_rgba(8,145,178,0.4)] transition-all active:scale-95 flex items-center justify-center overflow-hidden"
              >
                <div className="absolute inset-0 bg-cyan-500/10 group-hover:bg-cyan-500/20 transition-colors" />
                <Sword size={64} className="text-cyan-400 group-hover:text-white transition-colors" />
              </button>
              
              <div className="mt-8 grid grid-cols-2 gap-8 text-center w-full">
                <div>
                  <div className="text-xs text-slate-400 uppercase tracking-wider">{t.clickDmg}</div>
                  <div className={`text-xl font-mono ${stats.damage > (calculatePlayerStats().damage / 2) ? 'text-cyan-300' : 'text-yellow-400'}`}>
                    {formatNumber(stats.damage)}
                    {currentTime < (gameState.activeSkills['skill_overcharge'] || 0) && <span className="text-xs text-yellow-400 ml-1 animate-pulse">▲</span>}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-400 uppercase tracking-wider">{t.dps}</div>
                  <div className="text-xl font-mono text-cyan-300">
                    {formatNumber(stats.autoDamage * 10)}
                    {currentTime < (gameState.activeSkills['skill_swarm'] || 0) && <span className="text-xs text-cyan-400 ml-1 animate-pulse">▲</span>}
                  </div>
                </div>
              </div>

            </div>
          ) : (
            <div className="flex flex-col items-center justify-center text-slate-500">
              <RefreshCw className="animate-spin mb-4" />
              <span>Scanning Sector...</span>
            </div>
          )}
        </div>
      </div>

      {/* --- RIGHT PANEL: CONTROLS --- */}
      <div className="w-full md:w-[450px] bg-slate-900 flex flex-col h-[50vh] md:h-auto border-l border-slate-700">
        {/* Tabs */}
        <div className="flex border-b border-slate-700 bg-slate-950">
          <button 
            onClick={() => setActiveTab(Tab.UPGRADES)}
            className={`flex-1 py-4 flex items-center justify-center gap-2 font-bold uppercase text-xs tracking-wider transition-colors ${activeTab === Tab.UPGRADES ? 'text-cyan-400 bg-slate-800 border-b-2 border-cyan-400' : 'text-slate-500 hover:text-slate-300'}`}
          >
            <Zap size={16} /> {t.tabs.upgrades}
          </button>
          <button 
            onClick={() => setActiveTab(Tab.DRONES)}
            className={`flex-1 py-4 flex items-center justify-center gap-2 font-bold uppercase text-xs tracking-wider transition-colors ${activeTab === Tab.DRONES ? 'text-cyan-400 bg-slate-800 border-b-2 border-cyan-400' : 'text-slate-500 hover:text-slate-300'}`}
          >
            <Bot size={16} /> {t.tabs.drones}
          </button>
          <button 
            onClick={() => setActiveTab(Tab.SYSTEM)}
            className={`flex-1 py-4 flex items-center justify-center gap-2 font-bold uppercase text-xs tracking-wider transition-colors ${activeTab === Tab.SYSTEM ? 'text-cyan-400 bg-slate-800 border-b-2 border-cyan-400' : 'text-slate-500 hover:text-slate-300'}`}
          >
            <Settings size={16} /> {t.tabs.system}
          </button>
        </div>

        {/* Content Area */}
        <div className="flex-1 overflow-y-auto p-4 custom-scrollbar bg-slate-900">
          
          {/* CYBERNETICS TAB */}
          {activeTab === Tab.UPGRADES && renderUpgrades('cybernetic')}

          {/* DRONES TAB */}
          {activeTab === Tab.DRONES && renderUpgrades('drone')}

          {/* SYSTEM TAB */}
          {activeTab === Tab.SYSTEM && (
            <div className="space-y-6">
              
              {/* Language */}
              <div className="bg-slate-800 p-4 rounded-lg border border-slate-700">
                <h3 className="font-bold text-white mb-3 flex items-center gap-2">
                  <Settings size={18} /> {t.system.lang}
                </h3>
                <div className="grid grid-cols-2 gap-2">
                  <button 
                    onClick={() => setGameState(p => ({...p, language: 'en'}))}
                    className={`py-2 rounded border ${gameState.language === 'en' ? 'bg-cyan-900/50 border-cyan-500 text-white' : 'border-slate-600 text-slate-400'}`}
                  >
                    English
                  </button>
                  <button 
                    onClick={() => setGameState(p => ({...p, language: 'cn'}))}
                    className={`py-2 rounded border ${gameState.language === 'cn' ? 'bg-cyan-900/50 border-cyan-500 text-white' : 'border-slate-600 text-slate-400'}`}
                  >
                    中文
                  </button>
                </div>
              </div>

              {/* Data Management */}
              <div className="bg-slate-800 p-4 rounded-lg border border-slate-700">
                 <h3 className="font-bold text-white mb-3 flex items-center gap-2">
                  <Database size={18} /> Data Management
                </h3>
                <div className="grid grid-cols-2 gap-2">
                   <button onClick={saveGame} className="bg-green-700 hover:bg-green-600 text-white py-2 rounded font-mono text-sm">
                      {t.system.save}
                   </button>
                   <button 
                      onClick={() => {
                        if(window.confirm("Are you sure? This wipes your save.")) {
                          localStorage.removeItem('neon_nexus_save_v1');
                          window.location.reload();
                        }
                      }} 
                      className="bg-red-900/50 hover:bg-red-900 border border-red-700 text-red-200 py-2 rounded font-mono text-sm"
                   >
                      {t.system.reset}
                   </button>
                </div>
              </div>

              {/* REBIRTH / PRESTIGE */}
              <div className="bg-gradient-to-br from-indigo-900 to-purple-900 p-6 rounded-lg border border-purple-500 relative overflow-hidden group">
                 <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
                    <Cpu size={100} />
                 </div>
                 
                 <h3 className="font-bold text-2xl text-purple-200 mb-2">{t.system.reboot}</h3>
                 <p className="text-purple-300 text-sm mb-4 leading-relaxed">
                   {t.system.rebootDesc}
                 </p>
                 
                 <div className="bg-black/30 p-3 rounded mb-4 flex justify-between items-center">
                   <span className="text-purple-200 text-sm">Current Fragments:</span>
                   <span className="text-xl font-bold text-white">{formatNumber(gameState.dataFragments)}</span>
                 </div>
                 
                 <div className="bg-black/30 p-3 rounded mb-4 flex justify-between items-center border border-purple-500/30">
                   <span className="text-purple-200 text-sm">Fragments on Reboot:</span>
                   <span className="text-xl font-bold text-green-400">+{formatNumber(calculatePrestigeFragments())}</span>
                 </div>

                 <button 
                   onClick={performReboot}
                   className="w-full bg-purple-600 hover:bg-purple-500 text-white font-bold py-3 rounded shadow-[0_0_15px_rgba(147,51,234,0.5)] transition-all active:scale-95"
                 >
                   {t.system.rebootConfirm}
                 </button>
              </div>

              <div className="text-center text-xs text-slate-600 font-mono mt-8">
                 NEON NEXUS V1.1.0 - TACTICAL UPDATE
              </div>

            </div>
          )}
        </div>
      </div>
    </div>
  );
}
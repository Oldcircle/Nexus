import { Language } from './types';

export const TRANSLATIONS = {
  en: {
    title: "NEON NEXUS",
    credits: "CREDITS",
    fragments: "FRAGMENTS",
    dps: "DPS",
    clickDmg: "Click Dmg",
    level: "LEVEL",
    zone: "ZONE",
    boss: "BOSS DETECTED",
    attack: "ATTACK",
    tabs: {
      combat: "Combat",
      upgrades: "Cybernetics",
      drones: "Drone Bay",
      system: "System"
    },
    system: {
      save: "Save Game",
      reset: "Hard Reset",
      reboot: "SYSTEM REBOOT (Prestige)",
      rebootDesc: "Reset progress to earn Data Fragments based on total earnings. Fragments multiply all damage by 10%.",
      rebootConfirm: "Reboot System?",
      lang: "Language / 语言"
    },
    tutorial: {
      title: "Welcome, Operator",
      body: "Hack the mainframe by defeating cyber-defense entities. Buy Cybernetics to boost manual attacks, and Drones to automate destruction. Use Skills to overcome firewalls."
    }
  },
  cn: {
    title: "霓虹枢纽",
    credits: "信用点",
    fragments: "数据碎片",
    dps: "秒伤",
    clickDmg: "点击伤害",
    level: "等级",
    zone: "区域",
    boss: "检测到BOSS",
    attack: "攻击",
    tabs: {
      combat: "战斗",
      upgrades: "义体",
      drones: "无人机库",
      system: "系统"
    },
    system: {
      save: "保存游戏",
      reset: "重置存档",
      reboot: "系统重启 (转生)",
      rebootDesc: "重置进度以根据总收益获得数据碎片。每个碎片增加10%的所有伤害。",
      rebootConfirm: "确认重启系统？",
      lang: "语言 / Language"
    },
    tutorial: {
      title: "欢迎, 操作员",
      body: "通过击败网络防御实体来入侵主机。购买义体增强点击攻击，部署无人机实现自动化。使用技能突破防火墙。"
    }
  }
};

export const ZONE_NAMES: Record<number, { en: string; cn: string }> = {
  1: { en: "Slums Sector 7", cn: "贫民窟第七区" },
  2: { en: "Neon Market", cn: "霓虹市场" },
  3: { en: "Data Highway", cn: "数据高速公路" },
  4: { en: "Corporate Plaza", cn: "企业广场" },
  5: { en: "The Cloud Core", cn: "云端核心" },
};

export const ENEMY_NAMES: Record<number, { en: string[]; cn: string[] }> = {
  1: { 
    en: ["Scrap Bot", "Rat Drone", "Glitch Mite"], 
    cn: ["废铁机器人", "老鼠无人机", "故障螨虫"] 
  },
  2: { 
    en: ["Security Guard", "Market Thief", "Neon Viper"], 
    cn: ["安保卫兵", "市场窃贼", "霓虹毒蛇"] 
  },
  3: {
    en: ["Data Leech", "Firewall Sentry", "Code Breaker"],
    cn: ["数据水蛭", "防火墙哨兵", "代码破坏者"]
  }
};
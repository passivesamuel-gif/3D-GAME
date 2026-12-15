import { LightingPreset } from './arenaConfig';

export interface PPVEventConfig {
  id: string;
  name: string;
  tagline: string;
  venueSubtitle: string;
  primaryHex: string;
  secondaryHex: string;
  lightingMood: LightingPreset;
  badgeText: string;
  isCustom?: boolean;
}

const PPV_STORAGE_KEY = 'apex_custom_ppv_events_v1';

export const BUILTIN_PPV_EVENTS: PPVEventConfig[] = [
  {
    id: 'apex_weekly',
    name: 'Monday Night APEX',
    tagline: 'FLAGSHIP WEEKLY TELEVISION BROADCAST',
    venueSubtitle: 'APEX WRESTLING CHAMPIONSHIP SERIES',
    primaryHex: '#10b981',
    secondaryHex: '#cbd5e1',
    lightingMood: 'weekly',
    badgeText: 'WEEKLY SHOW',
  },
  {
    id: 'apex_wrestlemania',
    name: 'APEX WrestleMania',
    tagline: 'THE GRANDEST STAGE OF THEM ALL',
    venueSubtitle: 'WRESTLEMANIA STADIUM SPECTACULAR',
    primaryHex: '#f59e0b',
    secondaryHex: '#fef3c7',
    lightingMood: 'ple',
    badgeText: 'FLAGSHIP PLE',
  },
  {
    id: 'apex_royal_rumble',
    name: 'APEX Royal Rumble',
    tagline: 'ROAD TO THE MAIN EVENT BEGINS',
    venueSubtitle: 'ROYAL RUMBLE PREMIUM LIVE EVENT',
    primaryHex: '#3b82f6',
    secondaryHex: '#e0f2fe',
    lightingMood: 'ple',
    badgeText: 'STADIUM PLE',
  },
  {
    id: 'apex_summerslam',
    name: 'APEX SummerSlam',
    tagline: 'THE BIGGEST EVENT OF THE SUMMER',
    venueSubtitle: 'SUMMERSLAM COASTAL ARENA',
    primaryHex: '#06b6d4',
    secondaryHex: '#fde047',
    lightingMood: 'ple',
    badgeText: 'SUMMER PLE',
  },
  {
    id: 'apex_survivor_series',
    name: 'APEX Survivor Series',
    tagline: 'WARGAMES & TEAM SUPREMACY',
    venueSubtitle: 'SURVIVOR SERIES BROADCAST',
    primaryHex: '#a855f7',
    secondaryHex: '#f1f5f9',
    lightingMood: 'ple',
    badgeText: 'TEAM CLASSIC',
  },
  {
    id: 'apex_mitb',
    name: 'APEX Money in the Bank',
    tagline: 'CLIMB THE LADDER · CASH IN ANYTIME',
    venueSubtitle: 'MONEY IN THE BANK LADDER SHOWDOWN',
    primaryHex: '#22c55e',
    secondaryHex: '#facc15',
    lightingMood: 'ple',
    badgeText: 'LADDER PLE',
  },
  {
    id: 'apex_night_of_champions',
    name: 'APEX Night of Champions',
    tagline: 'EVERY GOLD TITLE ON THE LINE',
    venueSubtitle: 'NIGHT OF CHAMPIONS GALA',
    primaryHex: '#eab308',
    secondaryHex: '#f8fafc',
    lightingMood: 'ple',
    badgeText: 'GOLD EDITION',
  },
  {
    id: 'apex_judgment_day',
    name: 'APEX Judgment Day',
    tagline: 'NO ESCAPE · NO FORGIVENESS',
    venueSubtitle: 'JUDGMENT DAY DARK ARENA',
    primaryHex: '#6366f1',
    secondaryHex: '#c7d2fe',
    lightingMood: 'ple',
    badgeText: 'DARK PLE',
  },
  {
    id: 'apex_no_mercy',
    name: 'APEX No Mercy',
    tagline: 'UNRELENTING CHAMPIONSHIP VIOLENCE',
    venueSubtitle: 'NO MERCY ARENA BROADCAST',
    primaryHex: '#f97316',
    secondaryHex: '#f8fafc',
    lightingMood: 'ple',
    badgeText: 'HARDCORE PLE',
  },
  {
    id: 'apex_extreme_rules',
    name: 'APEX Extreme Rules',
    tagline: 'STEEL, TABLES & ZERO LIMITS',
    venueSubtitle: 'EXTREME RULES STADIUM SHOW',
    primaryHex: '#ef4444',
    secondaryHex: '#e2e8f0',
    lightingMood: 'ple',
    badgeText: 'EXTREME PLE',
  },
  {
    id: 'apex_crown_jewel',
    name: 'APEX Crown Jewel',
    tagline: 'GLOBAL CHAMPIONSHIP SHOWCASE',
    venueSubtitle: 'CROWN JEWEL INTERNATIONAL PLE',
    primaryHex: '#d97706',
    secondaryHex: '#fde68a',
    lightingMood: 'ple',
    badgeText: 'GLOBAL PLE',
  },
];

function loadCustomPPVs(): PPVEventConfig[] {
  try {
    const raw = window.localStorage.getItem(PPV_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as PPVEventConfig[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveCustomPPVs(list: PPVEventConfig[]): void {
  try {
    window.localStorage.setItem(PPV_STORAGE_KEY, JSON.stringify(list));
  } catch {
    // Ignore storage quota warnings
  }
}

export function getAllPPVEvents(): PPVEventConfig[] {
  const custom = loadCustomPPVs();
  const merged = [...BUILTIN_PPV_EVENTS];
  for (const c of custom) {
    const idx = merged.findIndex((e) => e.id === c.id);
    if (idx >= 0) merged[idx] = c;
    else merged.push(c);
  }
  return merged;
}

export function saveCustomPPVEvent(event: PPVEventConfig): PPVEventConfig[] {
  const list = loadCustomPPVs();
  const nextItem: PPVEventConfig = { ...event, isCustom: true };
  const idx = list.findIndex((e) => e.id === nextItem.id);
  if (idx >= 0) list[idx] = nextItem;
  else list.push(nextItem);
  saveCustomPPVs(list);
  return getAllPPVEvents();
}

export function deleteCustomPPVEvent(id: string): PPVEventConfig[] {
  const list = loadCustomPPVs().filter((e) => e.id !== id);
  saveCustomPPVs(list);
  return getAllPPVEvents();
}

export function getPPVEventById(id: string): PPVEventConfig {
  return getAllPPVEvents().find((e) => e.id === id) ?? BUILTIN_PPV_EVENTS[0];
}

const posterCache = new Map<string, string>();

/**
 * Generates an offline broadcast-quality PPV event poster card via Canvas2D.
 */
export function getPPVPosterDataUrl(event: PPVEventConfig): string {
  const key = `${event.id}:${event.name}:${event.primaryHex}:${event.secondaryHex}:${event.tagline}`;
  const cached = posterCache.get(key);
  if (cached) return cached;

  const canvas = document.createElement('canvas');
  canvas.width = 480;
  canvas.height = 220;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 480, 220);
  grad.addColorStop(0, '#05080c');
  grad.addColorStop(0.55, '#0f172a');
  grad.addColorStop(1, '#04060a');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 480, 220);

  const glow = ctx.createRadialGradient(240, 108, 12, 240, 108, 220);
  glow.addColorStop(0, `${event.primaryHex}66`);
  glow.addColorStop(0.6, `${event.primaryHex}18`);
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 480, 220);

  // Diagonal architectural strips
  ctx.fillStyle = `${event.primaryHex}24`;
  for (let x = -40; x < 520; x += 48) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + 18, 0);
    ctx.lineTo(x - 36, 220);
    ctx.lineTo(x - 54, 220);
    ctx.closePath();
    ctx.fill();
  }

  ctx.strokeStyle = event.primaryHex;
  ctx.lineWidth = 4;
  ctx.strokeRect(8, 8, 464, 204);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = event.primaryHex;
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillText(event.badgeText.toUpperCase(), 240, 42);

  ctx.fillStyle = '#ffffff';
  ctx.font = '900 34px Impact, "Arial Black", sans-serif';
  ctx.fillText(event.name.toUpperCase(), 240, 106);

  ctx.fillStyle = event.secondaryHex;
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.fillText(event.tagline.toUpperCase(), 240, 158);

  const url = canvas.toDataURL('image/png');
  posterCache.set(key, url);
  return url;
}

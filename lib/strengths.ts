// The 34 CliftonStrengths themes and the four domains they sort into.
// Descriptions are short, neutral summaries written for this hub (not Gallup copy).
// Every theme is equally valuable: nothing here ranks one theme above another.

export type DomainId = 'executing' | 'influencing' | 'relationship' | 'strategic';

export interface Domain {
  id: DomainId;
  name: string;
  short: string;
  colour: string;
  soft: string;
  blurb: string;
}

export interface Theme {
  name: string;
  domain: DomainId;
  colour: string;
  blurb: string;
}

export const DOMAINS: Domain[] = [
  {
    id: 'executing',
    name: 'Executing',
    short: 'Executing',
    colour: '#7C3AED',
    soft: '#F1EAFE',
    blurb: 'Making things happen: turning ideas into finished work.',
  },
  {
    id: 'influencing',
    name: 'Influencing',
    short: 'Influencing',
    colour: '#F06A10',
    soft: '#FFF0E5',
    blurb: 'Taking charge, speaking up and helping ideas reach further.',
  },
  {
    id: 'relationship',
    name: 'Relationship Building',
    short: 'Relationship',
    colour: '#0A8FD8',
    soft: '#E5F4FD',
    blurb: 'Building the connections that hold a team together.',
  },
  {
    id: 'strategic',
    name: 'Strategic Thinking',
    short: 'Strategic',
    colour: '#0E9F6E',
    soft: '#E3F7EF',
    blurb: 'Absorbing and analysing information to shape better decisions.',
  },
];

export const THEMES: Theme[] = [
  // Executing
  { name: 'Achiever', domain: 'executing', colour: '#6E44FF', blurb: 'Steady stamina and a love of getting things done.' },
  { name: 'Arranger', domain: 'executing', colour: '#8B5CF6', blurb: 'Organises people and pieces into the best configuration.' },
  { name: 'Belief', domain: 'executing', colour: '#A23BEC', blurb: 'Guided by enduring core values and a clear sense of purpose.' },
  { name: 'Consistency', domain: 'executing', colour: '#5B3CC4', blurb: 'Values fairness, balance and clear, even-handed rules.' },
  { name: 'Deliberative', domain: 'executing', colour: '#9F7AEA', blurb: 'Takes care to weigh decisions and anticipate risks.' },
  { name: 'Discipline', domain: 'executing', colour: '#C026D3', blurb: 'Brings structure, routine and order to the work.' },
  { name: 'Focus', domain: 'executing', colour: '#D946EF', blurb: 'Sets direction, follows through and stays on course.' },
  { name: 'Responsibility', domain: 'executing', colour: '#7E22CE', blurb: 'Takes ownership and does what they say they will do.' },
  { name: 'Restorative', domain: 'executing', colour: '#E0459B', blurb: 'Enjoys finding what is wrong and solving it.' },
  // Influencing
  { name: 'Activator', domain: 'influencing', colour: '#FF6B00', blurb: 'Turns thoughts into action and gets things moving.' },
  { name: 'Command', domain: 'influencing', colour: '#E8411E', blurb: 'Brings presence, takes control and makes decisions.' },
  { name: 'Communication', domain: 'influencing', colour: '#FF8C42', blurb: 'Puts thoughts into words that people remember.' },
  { name: 'Competition', domain: 'influencing', colour: '#F4511E', blurb: 'Measures progress against others and strives to win.' },
  { name: 'Maximizer', domain: 'influencing', colour: '#F59E0B', blurb: 'Takes something strong and makes it excellent.' },
  { name: 'Self-Assurance', domain: 'influencing', colour: '#FF5E5B', blurb: 'Confident in their own judgement and abilities.' },
  { name: 'Significance', domain: 'influencing', colour: '#EAA000', blurb: 'Wants to make an impact that others recognise.' },
  { name: 'Woo', domain: 'influencing', colour: '#FFB020', blurb: 'Loves meeting new people and winning them over.' },
  // Relationship Building
  { name: 'Adaptability', domain: 'relationship', colour: '#00B4D8', blurb: 'Goes with the flow and responds well in the moment.' },
  { name: 'Connectedness', domain: 'relationship', colour: '#0096C7', blurb: 'Sees the links between people and events.' },
  { name: 'Developer', domain: 'relationship', colour: '#3A86FF', blurb: 'Sees potential in people and enjoys their growth.' },
  { name: 'Empathy', domain: 'relationship', colour: '#38BDF8', blurb: 'Senses how others feel and sees through their eyes.' },
  { name: 'Harmony', domain: 'relationship', colour: '#4D7CFE', blurb: 'Looks for common ground and practical agreement.' },
  { name: 'Includer', domain: 'relationship', colour: '#0077B6', blurb: 'Makes sure everyone feels part of the group.' },
  { name: 'Individualization', domain: 'relationship', colour: '#06A6E0', blurb: 'Notices what makes each person unique.' },
  { name: 'Positivity', domain: 'relationship', colour: '#22CCEE', blurb: 'Brings contagious enthusiasm and energy.' },
  { name: 'Relator', domain: 'relationship', colour: '#2563EB', blurb: 'Builds deep, genuine, lasting relationships.' },
  // Strategic Thinking
  { name: 'Analytical', domain: 'strategic', colour: '#10B981', blurb: 'Searches for reasons, causes and evidence.' },
  { name: 'Context', domain: 'strategic', colour: '#059669', blurb: 'Looks to the past to understand the present.' },
  { name: 'Futuristic', domain: 'strategic', colour: '#84CC16', blurb: 'Inspired by what could be, and shares that picture.' },
  { name: 'Ideation', domain: 'strategic', colour: '#22C55E', blurb: 'Fascinated by ideas and fresh connections.' },
  { name: 'Input', domain: 'strategic', colour: '#14B8A6', blurb: 'Curious collector of information and resources.' },
  { name: 'Intellection', domain: 'strategic', colour: '#0D9488', blurb: 'Enjoys thinking deeply and reflecting.' },
  { name: 'Learner', domain: 'strategic', colour: '#65A30D', blurb: 'Loves the process of learning something new.' },
  { name: 'Strategic', domain: 'strategic', colour: '#16A34A', blurb: 'Quickly spots patterns and the best way forward.' },
];

export const THEME_NAMES = THEMES.map((t) => t.name);

const BY_NAME = new Map(THEMES.map((t) => [t.name.toLowerCase(), t]));
const DOMAIN_BY_ID = new Map(DOMAINS.map((d) => [d.id, d]));

export function theme(name: string): Theme {
  const t = BY_NAME.get(name.toLowerCase());
  if (!t) throw new Error(`Unknown theme: ${name}`);
  return t;
}

export function findTheme(name: string): Theme | undefined {
  return BY_NAME.get(name.trim().toLowerCase().replace(/\s*-\s*/g, '-'));
}

export function domain(id: DomainId): Domain {
  return DOMAIN_BY_ID.get(id)!;
}

export function themeColour(name: string): string {
  return findTheme(name)?.colour ?? '#64748B';
}

export function themesInDomain(id: DomainId): Theme[] {
  return THEMES.filter((t) => t.domain === id);
}

/** Validates and normalises a ranking: known themes, no duplicates, 5 to 34 entries. */
export function normaliseRanking(input: unknown): string[] | null {
  if (!Array.isArray(input)) return null;
  const out: string[] = [];
  for (const raw of input) {
    if (typeof raw !== 'string') return null;
    const t = findTheme(raw);
    if (!t || out.includes(t.name)) return null;
    out.push(t.name);
  }
  if (out.length < 5 || out.length > 34) return null;
  return out;
}

// Read from the <script id="hub-config"> block in the page. The plugin's
// make_page.py writes that block, so one built page serves every dashboard.
import type { CardSpec } from './cards';

export interface HubConfig {
  mode: 'demo' | 'live';
  /** The Drive connector's name exactly as it appears in Claude. */
  connector: string;
  tools: { search: string; read: string };
  folderId: string;
  /** Title of the register spreadsheet inside the folder. */
  register: string;
  refreshMinutes: number;
  /** Set for a single-purpose dashboard: just a title and these cards. */
  dashboard: { title: string; subtitle?: string; cards: CardSpec[] } | null;
}

export const DEFAULTS: HubConfig = {
  mode: 'demo',
  connector: 'Google Drive',
  tools: { search: 'search_files', read: 'read_file_content' },
  folderId: '',
  register: 'Strengths Register',
  refreshMinutes: 5,
  dashboard: null,
};

export function readConfig(): HubConfig {
  try {
    const raw = JSON.parse(document.getElementById('hub-config')?.textContent ?? '{}');
    return { ...DEFAULTS, ...raw, tools: { ...DEFAULTS.tools, ...raw.tools } };
  } catch {
    return DEFAULTS;
  }
}

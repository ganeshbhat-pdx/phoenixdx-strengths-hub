// A messy, made-up folder and a made-up org chart file, for trying the admin tools without real data.
import type { FolderFile } from '../lib/folder';
import { base } from './org';
import { VISITOR } from './store';
import { pdf, RANKING, report, shuffled } from './sample-report';

export function sampleFolder(): FolderFile[] {
  const layla = base[28];
  const other = (name: string) => new File(['Made up'], name);
  const list: [string, File][] = [
    ['', other('Office photo.jpg')],
    ['', report('Alex Morgan CliftonStrengths 34.pdf', VISITOR.name, '11-16-2026', RANKING)],
    ['', pdf('Catering invoice.pdf', 'Invoice 1042', null, ['Lunch for twelve', 'Fruit platter', 'Total paid'])],
    ['Old reports', report('A Morgan strengths 2021.pdf', VISITOR.name, '03-22-2021', shuffled(RANKING, [[19, 0], [7, 3], [2, 6], [4, 9], [25, 4]]))],
    ['', other('Leave tracker.xlsx')],
    ['', report('Bea_Fairley_Top5.pdf', 'Bea Fairley', '08-04-2026', ['Woo', 'Activator', 'Positivity', 'Includer', 'Communication'])],
    ['', report('Dev Malhotra.pdf', 'Dev Malhotra', '05-12-2022', shuffled(base[7].ranking, [[4, 0], [9, 2]]))],
    ['Scans', report('scan_0042.pdf', null, null, shuffled(base[17].ranking, [[6, 1], [12, 3]]))],
    ['', report('Layla Tanaka 2026.pdf', layla.name, '12-01-2026', shuffled(layla.ranking, [[7, 1], [2, 5], [11, 4]]))],
    ['', other('Onboarding checklist.docx')],
    ['', new File(['Name,Email,Role,Team,Chapter,Manager\nBea Fairley,bea.fairley@example.com,Account Executive,Sales & Presales,Sales,Mia Wilson\nDev Malhotra,dev.malhotra@example.com,Developer,OutSystems Delivery,Dev: Mobile,Jun Kim\n'], 'Staff list.csv')],
  ];
  return list.map(([dir, file]) => ({ file, path: `Strengths reports/${dir ? dir + '/' : ''}${file.name}` }));
}

/** An export with three moves in it: two people change manager and one changes chapter. */
export function sampleOrgFile(): string {
  const name = (email = '') => base.find((p) => p.email === email)?.name ?? '';
  const rows = base.map((p) => {
    const manager = p.name === 'Finn Brown' ? 'Hana Taylor' : p.name === 'Omar Walker' ? 'Kai Kaur' : name(p.manager);
    const chapter = p.name === 'Ava Chen' ? 'Dev: Mobile' : p.chapter;
    return `${p.name},${p.email},"${p.role}","${p.team}",${chapter},${manager}`;
  });
  return ['Name,Email,Role,Team,Chapter,Reports to', ...rows].join('\n');
}

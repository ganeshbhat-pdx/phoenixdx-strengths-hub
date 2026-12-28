import 'server-only';
import { listEmployees } from './db';
import type { Person } from './stats';

/** Everything the client views need, and nothing more (no file names, no user ids). */
export async function listPeople(): Promise<Person[]> {
  return (await listEmployees()).map((e) => ({
    id: e.id,
    name: e.name,
    email: e.email,
    role: e.role,
    team: e.team,
    testDate: e.testDate,
    ranking: e.ranking,
    hasReport: e.hasReport,
    photo: e.photo,
    chapter: e.chapter,
    manager: e.manager,
  }));
}

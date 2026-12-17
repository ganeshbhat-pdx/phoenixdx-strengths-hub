import { listPeople } from '@/lib/people';
import HubView from './HubView';

export default async function HubPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  return <HubView people={listPeople()} initial={{ view: sp.view, theme: sp.theme, domain: sp.domain }} />;
}

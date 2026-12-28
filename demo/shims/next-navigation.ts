import { navigate, useRoute } from './router';
const router = { push: navigate, replace: navigate, refresh() {} };
export const useRouter = () => router;
export const usePathname = () => useRoute().path.split('?')[0];

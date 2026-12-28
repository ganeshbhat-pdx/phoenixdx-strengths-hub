// Stand-in for Firebase sign-in: nothing is checked, stored or sent anywhere.
export type User = { emailVerified: boolean; displayName: string; reload(): Promise<void>; getIdToken(force?: boolean): Promise<string> };
let who = '';
const user: User = { emailVerified: true, displayName: 'Demo', reload: async () => {}, getIdToken: async () => who };
const wait = () => new Promise((r) => setTimeout(r, 450));
export const signInWithEmailAndPassword = async (_auth: unknown, email: string, _password: string) => ((who = email), await wait(), { user });
export const createUserWithEmailAndPassword = async (..._: unknown[]) => (await wait(), { user });
export const updateProfile = async (..._: unknown[]) => {};
export const sendEmailVerification = async (..._: unknown[]) => {};
export const sendPasswordResetEmail = async (..._: unknown[]) => wait();
export const signOut = async (..._: unknown[]) => {};
export const clientAuth = () => ({});

// Session tokens: shared by the middleware (edge runtime) and the server (node runtime).
import { SignJWT, jwtVerify } from 'jose';

export const SESSION_COOKIE = 'pdx_hub_session';
export const SESSION_DAYS = 14;

export interface SessionClaims {
  uid: number;
  name: string;
  admin: boolean;
}

function key(): Uint8Array {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('SESSION_SECRET must be set to at least 32 characters in production.');
    }
    return new TextEncoder().encode('dev-only-secret-change-me-dev-only-secret-change-me');
  }
  return new TextEncoder().encode(secret);
}

export async function signSession(claims: SessionClaims): Promise<string> {
  return new SignJWT({ ...claims })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_DAYS}d`)
    .sign(key());
}

export async function verifySession(token: string | undefined): Promise<SessionClaims | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, key());
    if (typeof payload.uid !== 'number') return null;
    return { uid: payload.uid, name: String(payload.name ?? ''), admin: !!payload.admin };
  } catch {
    return null;
  }
}

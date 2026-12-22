import { applyActionCode, checkActionCode, type Auth } from 'firebase/auth';
import { verificationCode } from '../features/account/verification.ts';

function mismatch(): never {
  throw Object.assign(new Error('Invalid verification link'), { code: 'verification/mismatch' });
}

export async function verifyEmailLink(auth: Auth, text: string) {
  const user = auth.currentUser;
  const { projectId, apiKey } = auth.app.options;
  if (!user?.email || !projectId || !apiKey) return mismatch();
  const code = verificationCode(text, projectId, apiKey);
  if (!code) return mismatch();
  const info = await checkActionCode(auth, code);
  if (
    auth.currentUser !== user ||
    info.operation !== 'VERIFY_EMAIL' ||
    info.data.email?.toLowerCase() !== user.email.toLowerCase()
  )
    return mismatch();
  await applyActionCode(auth, code);
}

import { readTurnstileSecret } from './environment.js';

type SiteverifyResponse = {
  success: boolean;
  'error-codes'?: string[];
};

/** Redeems a registration token once, before the account is written. */
export async function verifyTurnstileToken(token: string): Promise<boolean> {
  const response = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
    method: 'POST',
    body: new URLSearchParams({ secret: readTurnstileSecret(), response: token }),
    signal: AbortSignal.timeout(5000),
  });

  if (!response.ok) {
    throw new Error(`Turnstile Siteverify returned HTTP ${response.status}`);
  }

  const result = (await response.json()) as SiteverifyResponse | null;
  if (typeof result?.success !== 'boolean') {
    throw new Error('Turnstile Siteverify returned an invalid response');
  }

  const codes = result['error-codes'];
  if (codes?.includes('internal-error') || codes?.includes('invalid-input-secret')) {
    throw new Error('Turnstile Siteverify could not verify the token');
  }

  return result.success;
}

import { type FormEvent, useCallback, useEffect, useRef, useState } from 'react';
import { supabase } from '@/lib/supabase';

interface PrivilegedMfaProps {
  mode: 'enroll' | 'challenge';
  factorId?: string;
  unverifiedFactorIds: string[];
  onVerified: () => void;
  onLogout: () => Promise<void>;
}

interface Enrollment {
  factorId: string;
  qrCode: string;
  secret: string;
}

export function PrivilegedMfa({
  mode,
  factorId,
  unverifiedFactorIds,
  onVerified,
  onLogout,
}: PrivilegedMfaProps) {
  const [enrollment, setEnrollment] = useState<Enrollment | null>(null);
  const [challengeId, setChallengeId] = useState<string | null>(null);
  const [challengeExpiresAt, setChallengeExpiresAt] = useState<number | null>(null);
  const [code, setCode] = useState('');
  const [staleFactorIds, setStaleFactorIds] = useState(unverifiedFactorIds);
  const [busy, setBusy] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const challengeStartedFor = useRef<string | null>(null);

  const startChallenge = useCallback(async (requestedFactorId = factorId) => {
    if (!requestedFactorId) return;
    setBusy(true);
    setError(null);
    setCode('');
    setChallengeId(null);
    try {
      const { data, error: challengeError } = await supabase.auth.mfa.challenge({ factorId: requestedFactorId });
      if (challengeError) throw challengeError;
      setChallengeId(data.id);
      setChallengeExpiresAt(data.expires_at);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Unable to start MFA verification.');
    } finally {
      setBusy(false);
    }
  }, [factorId]);

  useEffect(() => {
    if (mode === 'challenge' && factorId && challengeStartedFor.current !== factorId) {
      challengeStartedFor.current = factorId;
      void startChallenge();
    }
  }, [mode, factorId, startChallenge]);

  const startEnrollment = async () => {
    setBusy(true);
    setError(null);
    setEnrollment(null);
    setCode('');
    try {
      const { data, error: enrollError } = await supabase.auth.mfa.enroll({
        factorType: 'totp',
      });
      if (enrollError) throw enrollError;
      setEnrollment({
        factorId: data.id,
        qrCode: data.totp.qr_code,
        secret: data.totp.secret,
      });
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Unable to begin MFA enrollment.');
    } finally {
      setBusy(false);
    }
  };

  const restartEnrollment = async () => {
    setBusy(true);
    setError(null);
    try {
      for (const staleFactorId of staleFactorIds) {
        const { error: unenrollError } = await supabase.auth.mfa.unenroll({ factorId: staleFactorId });
        if (unenrollError) throw unenrollError;
        setStaleFactorIds((current) => current.filter((id) => id !== staleFactorId));
      }
      await startEnrollment();
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Unable to restart MFA enrollment.');
      setBusy(false);
    }
  };

  const verifyCode = async (event: FormEvent) => {
    event.preventDefault();
    const currentFactorId = mode === 'enroll' ? enrollment?.factorId : factorId;
    if (!currentFactorId || !challengeId || code.length !== 6) return;

    if (challengeExpiresAt && Date.now() >= challengeExpiresAt * 1000) {
      setChallengeId(null);
      setError('This verification challenge expired. Request a new code and try again.');
      return;
    }

    setBusy(true);
    setError(null);
    try {
      const { error: verifyError } = await supabase.auth.mfa.verify({
        factorId: currentFactorId,
        challengeId,
        code,
      });
      if (verifyError) throw verifyError;

      const { data, error: assuranceError } =
        await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
      if (assuranceError) throw assuranceError;
      if (data.currentLevel !== 'aal2') {
        throw new Error('MFA verification did not establish the required assurance level.');
      }

      setEnrollment(null);
      setCode('');
      onVerified();
    } catch (verifyError) {
      setCode('');
      setChallengeId(null);
      setError(verifyError instanceof Error ? verifyError.message : 'MFA verification failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleLogout = async () => {
    setLoggingOut(true);
    setError(null);
    try {
      await onLogout();
    } catch (logoutError) {
      setError(logoutError instanceof Error ? logoutError.message : 'Unable to log out.');
      setLoggingOut(false);
    }
  };

  const currentFactorId = mode === 'enroll' ? enrollment?.factorId : factorId;
  const canVerify = Boolean(currentFactorId && challengeId && code.length === 6 && !busy);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900 px-4 py-10">
      <div className="w-full max-w-lg bg-white dark:bg-gray-800 rounded-xl shadow-lg border border-gray-100 dark:border-gray-700 p-6 sm:p-8">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
          {mode === 'enroll' ? 'Set up authenticator MFA' : 'Verify your authenticator'}
        </h1>
        <p className="text-sm text-gray-600 dark:text-gray-300 mb-6">
          {mode === 'enroll'
            ? 'Content Studio access requires a verified authenticator app.'
            : 'Enter the current six-digit code from your authenticator app to continue.'}
        </p>

        {error && (
          <div role="alert" className="mb-5 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {mode === 'enroll' && staleFactorIds.length > 0 && !enrollment && (
          <div className="mb-5 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
            An incomplete authenticator setup was found. Restarting removes only those unverified setup factors; verified factors are never removed.
          </div>
        )}

        {mode === 'enroll' && !enrollment && (
          <button
            type="button"
            onClick={() => { void (staleFactorIds.length > 0 ? restartEnrollment() : startEnrollment()); }}
            disabled={busy}
            className="w-full rounded-lg bg-indigo-600 px-4 py-3 font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
          >
            {busy ? 'Preparing authenticator setup…' : staleFactorIds.length > 0 ? 'Restart setup' : 'Begin setup'}
          </button>
        )}

        {mode === 'enroll' && enrollment && (
          <div className="space-y-5">
            <div className="flex justify-center rounded-lg border border-gray-200 bg-white p-3">
              <img src={enrollment.qrCode} alt="Authenticator setup QR code" className="h-52 w-52" />
            </div>
            <div>
              <label htmlFor="totp-secret" className="block text-sm font-semibold text-gray-700 dark:text-gray-200 mb-2">
                Manual setup key
              </label>
              <code id="totp-secret" className="block break-all rounded-lg bg-gray-100 p-3 text-sm text-gray-900">
                {enrollment.secret}
              </code>
            </div>
            {!challengeId ? (
              <button
                type="button"
                onClick={() => { void startChallenge(enrollment.factorId); }}
                disabled={busy}
                className="w-full rounded-lg bg-indigo-600 px-4 py-3 font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
              >
                {busy ? 'Starting verification…' : 'Continue to verification'}
              </button>
            ) : null}
          </div>
        )}

        {mode === 'challenge' && !challengeId && (
          <button
            type="button"
            onClick={() => { void startChallenge(); }}
            disabled={busy}
            className="mb-5 w-full rounded-lg bg-indigo-600 px-4 py-3 font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
          >
            {busy ? 'Starting verification…' : 'Request a verification challenge'}
          </button>
        )}

        {(mode === 'challenge' || (mode === 'enroll' && enrollment)) && challengeId && (
          <form onSubmit={verifyCode} className="space-y-4">
            <label htmlFor="totp-code" className="block text-sm font-semibold text-gray-700 dark:text-gray-200">
              Six-digit authenticator code
            </label>
            <input
              id="totp-code"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern="[0-9]{6}"
              maxLength={6}
              required
              value={code}
              onChange={(event) => setCode(event.target.value.replace(/\D/g, '').slice(0, 6))}
              className="w-full rounded-lg border border-gray-300 px-4 py-3 text-center text-xl tracking-[0.4em] text-gray-900 focus:border-indigo-500 focus:outline-none"
            />
            <button
              type="submit"
              disabled={!canVerify}
              className="w-full rounded-lg bg-indigo-600 px-4 py-3 font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
            >
              {busy ? 'Verifying…' : 'Verify and continue'}
            </button>
            {mode === 'challenge' && (
              <button
                type="button"
                onClick={() => { void startChallenge(); }}
                disabled={busy}
                className="w-full rounded-lg border border-gray-300 px-4 py-2.5 font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-50 dark:text-gray-200 dark:hover:bg-gray-700"
              >
                Request a new challenge
              </button>
            )}
          </form>
        )}

        <button
          type="button"
          onClick={() => { void handleLogout(); }}
          disabled={busy || loggingOut}
          className="mt-6 w-full rounded-lg border border-gray-300 px-4 py-2.5 font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-50 dark:text-gray-200 dark:hover:bg-gray-700"
        >
          {loggingOut ? 'Logging out…' : 'Log out'}
        </button>
      </div>
    </div>
  );
}

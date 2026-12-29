import {
  signInWithPopup,
  signOut,
  onAuthStateChanged,
  onIdTokenChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  updateProfile,
  sendEmailVerification,
  sendPasswordResetEmail,
  applyActionCode,
  verifyPasswordResetCode,
  confirmPasswordReset,
  fetchSignInMethodsForEmail,
  linkWithCredential,
  GithubAuthProvider,
  GoogleAuthProvider,
  getAdditionalUserInfo,
} from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { auth, googleProvider, githubProvider, db } from '../src/firebase.js';
import { trackSignUp } from '../src/tracking.js';

const METHOD_LABELS = {
  'google.com': 'Google',
  'github.com': 'GitHub',
  password: 'email and password',
};

// Short, user-facing text for the Firebase errors people actually hit. Returns null for
// errors that need no message (the user closed the popup themselves).
export const friendlyAuthError = (error) => {
  switch (error?.code) {
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
    case 'auth/user-cancelled':
      return null;
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
    case 'auth/invalid-login-credentials':
    case 'auth/user-not-found':
      return 'Wrong email or password. Signed up with Google or GitHub? Use Forgot password to set one.';
    case 'auth/invalid-email':
      return 'That email address does not look right.';
    case 'auth/missing-password':
      return 'Enter your password.';
    case 'auth/email-already-in-use':
      return 'An account with this email already exists. Sign in instead, or reset your password.';
    case 'auth/weak-password':
      return 'Use a password of at least 6 characters.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Wait a few minutes and try again.';
    case 'auth/popup-blocked':
      return 'Your browser blocked the sign-in popup. Allow popups for this site and try again.';
    case 'auth/network-request-failed':
      return 'Network error. Check your connection and try again.';
    case 'auth/user-disabled':
      return 'This account has been disabled.';
    case 'auth/operation-not-allowed':
      return 'This sign-in method is not enabled yet.';
    case 'auth/account-exists-with-different-credential':
      return 'An account with this email already exists. Sign in the way you did before.';
    default:
      return 'Sign-in failed. Please try again.';
  }
};

// A popup sign-in whose email already belongs to an account made another way. We keep its
// credential here and attach it once the person signs in with their original method, so
// both methods then open the same account.
let pendingLink = null;

const credentialFromError = (providerId, error) => (
  providerId === 'github.com'
    ? GithubAuthProvider.credentialFromError(error)
    : GoogleAuthProvider.credentialFromError(error)
);

// Attach a held credential to the account that just signed in, if it is the same email.
const linkPendingCredential = async (user) => {
  if (!pendingLink || !user) return;
  const { credential, email } = pendingLink;
  if (email && user.email && email.toLowerCase() !== user.email.toLowerCase()) return;
  pendingLink = null;
  try {
    await linkWithCredential(user, credential);
  } catch (error) {
    // Already linked, or the credential expired. Sign-in itself still succeeded.
    console.warn('[auth] could not link the pending credential: %s', error?.code || error?.message);
  }
};

// Builds the error thrown for account-exists-with-different-credential: holds the credential
// for linking and names the method the email already uses where Firebase will say. The error
// carries `email` so the form can prefill it; Google's popup is pointed at the same address.
const accountExistsError = async (providerId, error) => {
  const email = error?.customData?.email || null;
  const credential = credentialFromError(providerId, error);
  if (credential) pendingLink = { credential, email, providerId };
  if (email) googleProvider.setCustomParameters({ login_hint: email });

  let methods = [];
  if (email) {
    try {
      // Empty when email enumeration protection is on; we then fall back to a generic hint.
      methods = await fetchSignInMethodsForEmail(auth, email);
    } catch {
      methods = [];
    }
  }
  // With email enumeration protection on, Firebase will not say which method; suggest the others.
  const known = methods.map((m) => METHOD_LABELS[m]).filter(Boolean);
  const others = Object.keys(METHOD_LABELS).filter((m) => m !== providerId).map((m) => METHOD_LABELS[m]);
  const via = (known.length ? known : others).join(' or ');
  const linked = METHOD_LABELS[providerId] || 'this method';
  const err = new Error(
    `${email || 'This email'} already has a Roleberry account. Sign in with ${via} and we will link ${linked} to it.`
  );
  err.code = error.code;
  err.friendly = err.message;
  err.email = email;
  return err;
};

// Firebase treats GitHub emails as unverified. Ask our server to confirm the address with
// GitHub itself, then refresh so the new token says email_verified. Never blocks sign-in.
const verifyEmailWithGithub = async (result) => {
  const user = result?.user;
  if (!user || user.emailVerified) return;
  const accessToken = GithubAuthProvider.credentialFromResult(result)?.accessToken;
  if (!accessToken) return;
  try {
    const response = await fetch('/api/auth/github-verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${await user.getIdToken()}` },
      body: JSON.stringify({ accessToken }),
    });
    const data = await response.json().catch(() => ({}));
    if (response.ok && data.verified) {
      await user.reload();
      await user.getIdToken(true);
    }
  } catch (error) {
    console.warn('[auth] could not confirm the email with GitHub: %s', error?.message || error);
  }
};

const popupSignIn = async (provider, providerId) => {
  try {
    const result = await signInWithPopup(auth, provider);
    if (provider === googleProvider) googleProvider.setCustomParameters({});
    await linkPendingCredential(result.user);
    if (providerId === 'github.com') await verifyEmailWithGithub(result);
    trackSignUp(getAdditionalUserInfo(result)?.isNewUser, providerId === 'github.com' ? 'github' : 'google', result.user);
    return result.user;
  } catch (error) {
    if (error?.code === 'auth/account-exists-with-different-credential') {
      throw await accountExistsError(providerId, error);
    }
    throw error;
  }
};

// Sign in with Google
export const signInWithGoogle = () => popupSignIn(googleProvider, 'google.com');

// Sign in with GitHub
export const signInWithGithub = () => popupSignIn(githubProvider, 'github.com');

// Sign in with an email and password
export const signInWithEmail = async (email, password) => {
  const result = await signInWithEmailAndPassword(auth, email.trim(), password);
  await linkPendingCredential(result.user);
  return result.user;
};

// Create an email and password account and send the verification email. The account exists even if
// that email could not be sent; VerifyEmail then says so and offers Try again.
export const signUpWithEmail = async (email, password, displayName) => {
  const result = await createUserWithEmailAndPassword(auth, email.trim(), password);
  trackSignUp(true, 'email', result.user);
  const name = (displayName || '').trim();
  if (name) await updateProfile(result.user, { displayName: name });
  await sendVerificationEmail(result.user);
  return result.user;
};

// Our branded email (server/core/authEmails.js) links to /auth/action on roleberry.app. If the
// server cannot send it (Brevo down, local dev), Firebase sends its own plain email instead, so
// nobody is left without a link.
const postEmailAction = async (action, { token = null, body = {}, timeoutMs = 0 } = {}) => {
  const controller = timeoutMs ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;
  try {
    const headers = { 'Content-Type': 'application/json' };
    if (token) headers.Authorization = `Bearer ${token}`;
    const response = await fetch(`/api/email?action=${action}`, { method: 'POST', headers, body: JSON.stringify(body), signal: controller?.signal });
    const data = await response.json().catch(() => ({}));
    return { status: response.status, data };
  } catch (error) {
    return { status: 0, data: { code: error?.message || 'network' } };
  } finally {
    clearTimeout(timer);
  }
};

// One verification email a minute, matching the server's cooldown. When the last one went is
// kept in this browser so the Resend button can count down instead of failing.
export const VERIFY_COOLDOWN_S = 60;
const VERIFY_SENT_KEY = 'rb_verify_sent_at';

const markVerificationSent = (secondsAgo = 0) => {
  try {
    window.localStorage.setItem(VERIFY_SENT_KEY, String(Date.now() - secondsAgo * 1000));
  } catch {
    // Not remembered; the button just starts without a countdown.
  }
};

// Seconds until Resend may be pressed again, 0 when it may be pressed now.
export const verificationCooldownLeft = () => {
  try {
    const last = Number(window.localStorage.getItem(VERIFY_SENT_KEY));
    if (!last) return 0;
    return Math.max(0, Math.ceil(VERIFY_COOLDOWN_S - (Date.now() - last) / 1000));
  } catch {
    return 0;
  }
};

// Where the latest verification email stands: 'sending', 'sent' or 'failed'. Sign-up sends it while
// VerifyEmail is already on screen, so that screen subscribes. A failure is kept in this browser
// with the account it belongs to, so a refresh does not go back to saying an email was sent.
const VERIFY_FAILED_KEY = 'rb_verify_failed';
const VERIFY_TIMEOUT_MS = 20 * 1000;
let sendingFor = null;
let failedFor = null;
try {
  failedFor = window.localStorage.getItem(VERIFY_FAILED_KEY);
} catch {
  failedFor = null;
}
const verifyListeners = new Set();

const setVerificationState = (uid, state) => {
  sendingFor = state === 'sending' ? uid : null;
  if (state !== 'sending') {
    failedFor = state === 'failed' ? uid : null;
    try {
      if (failedFor) window.localStorage.setItem(VERIFY_FAILED_KEY, failedFor);
      else window.localStorage.removeItem(VERIFY_FAILED_KEY);
    } catch {
      // Still right until the page is reloaded.
    }
  }
  verifyListeners.forEach((listener) => listener());
};

export const verificationState = (uid) => {
  if (uid && sendingFor === uid) return 'sending';
  return uid && failedFor === uid ? 'failed' : 'sent';
};

export const onVerificationState = (listener) => {
  verifyListeners.add(listener);
  return () => verifyListeners.delete(listener);
};

// Sends through our server, then through Firebase. Throws when neither took the email.
const trySendVerification = async (user, token) => {
  const { status, data } = await postEmailAction('verify', { token, timeoutMs: VERIFY_TIMEOUT_MS });
  if (status === 200) {
    markVerificationSent();
    return;
  }
  if (status === 429) {
    // One went out less than a minute ago: start the countdown where the server says it is.
    const wait = Math.min(VERIFY_COOLDOWN_S, Math.max(1, Number(data?.retryAfter) || VERIFY_COOLDOWN_S));
    markVerificationSent(VERIFY_COOLDOWN_S - wait);
    return;
  }
  console.warn('[auth] branded verification email not sent (%s); using Firebase', data?.code || status);
  // Any Firebase error counts as a failure, auth/too-many-requests included: it also means Firebase
  // is refusing this address or network, not only that an email just went out.
  await sendEmailVerification(user);
  markVerificationSent();
};

// Returns whether an email went out. Never throws.
const sendVerificationEmail = async (user) => {
  setVerificationState(user.uid, 'sending');
  let token = null;
  try {
    token = await user.getIdToken();
    await trySendVerification(user, token);
    setVerificationState(user.uid, 'sent');
    return true;
  } catch (error) {
    const code = error?.code || 'unknown';
    console.warn('[auth] verification email not sent: %s', code);
    setVerificationState(user.uid, 'failed');
    // Only the browser knows Firebase failed too, so it tells the server, which alerts us.
    if (token) postEmailAction('verify-failed', { token, body: { code } });
    return false;
  }
};

// Send a password reset email.
export const sendPasswordReset = async (email) => {
  const { status, data } = await postEmailAction('reset', { body: { email: email.trim() } });
  if (status === 200) return;
  console.warn('[auth] branded reset email not sent (%s); using Firebase', data?.code || status);
  await sendPasswordResetEmail(auth, email.trim());
};

// Send the verification email again to the signed-in user. Returns whether it went out.
export const resendVerification = async () => {
  if (!auth.currentUser) throw new Error('You must be signed in to do this.');
  return sendVerificationEmail(auth.currentUser);
};

// The /auth/action page (components/AuthActionPage.jsx), where the email links land.
// Waits for Firebase to restore any saved sign-in, so currentUser is known.
export const waitForAuthReady = () => auth.authStateReady();

// Marks the email verified. If that person is signed in here, refreshes their token so the app
// and the server both see the verified address. Returns whether someone is signed in.
export const applyEmailVerification = async (code) => {
  await applyActionCode(auth, code);
  const current = auth.currentUser;
  if (!current) return false;
  await current.reload();
  await current.getIdToken(true);
  return true;
};

// The email a reset code belongs to. Throws if the code is expired or already used.
export const checkPasswordResetCode = (code) => verifyPasswordResetCode(auth, code);

// Sets the new password, then signs in with it so the person lands in the app.
export const finishPasswordReset = async (code, email, password) => {
  await confirmPasswordReset(auth, code, password);
  try {
    await signInWithEmailAndPassword(auth, email, password);
    return true;
  } catch (error) {
    console.warn('[auth] sign-in after reset failed: %s', error?.code || error?.message);
    return false;
  }
};

// Re-read the signed-in user after they clicked the link in their inbox. Forces a fresh ID
// token so the server sees email_verified. Returns true once the email is verified.
export const refreshEmailVerified = async () => {
  const current = auth.currentUser;
  if (!current) return false;
  await current.reload();
  if (current.emailVerified) await current.getIdToken(true);
  return auth.currentUser?.emailVerified === true;
};

// Password accounts must confirm their email before using the app; the server refuses their
// tokens until they do.
export const needsEmailVerification = (user) => (
  !!user && !user.emailVerified && (user.providerData || []).some((p) => p.providerId === 'password')
);

// Sign out
export const signOutUser = async () => {
  try {
    await signOut(auth);
  } catch (error) {
    console.error('Error signing out:', error);
    throw error;
  }
};

// Listen to auth state changes
export const onAuthStateChange = (callback) => {
  return onAuthStateChanged(auth, callback);
};

// Fires when the ID token is refreshed, e.g. after an email is verified.
export const onIdTokenChange = (callback) => onIdTokenChanged(auth, callback);

// Firebase ID token for the current user, used as the API bearer token.
// Returns null when nobody is signed in.
export const getIdToken = async () => {
  const current = auth.currentUser;
  if (!current) return null;
  return current.getIdToken();
};

// Authorization header for API calls. Throws if the user is not signed in,
// since every API route now requires a verified token.
export const getAuthHeaders = async () => {
  const token = await getIdToken();
  if (!token) throw new Error('You must be signed in to do this.');
  return { Authorization: `Bearer ${token}` };
};

// Save user data to Firestore
export const saveUserData = async (userId, userData) => {
  try {
    const userRef = doc(db, 'users', userId);
    await setDoc(userRef, userData, { merge: true });
    console.log('User data saved successfully');
  } catch (error) {
    console.error('Error saving user data:', error);
    throw error;
  }
};

// Get user data from Firestore
export const getUserData = async (userId) => {
  try {
    const userRef = doc(db, 'users', userId);
    const userSnap = await getDoc(userRef);
    
    if (userSnap.exists()) {
      return userSnap.data();
    } else {
      console.log('No user data found');
      return null;
    }
  } catch (error) {
    console.error('Error getting user data:', error);
    throw error;
  }
};

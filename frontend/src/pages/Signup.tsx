import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { createUserWithEmailAndPassword, signInWithPopup, updateProfile } from "firebase/auth";
import { AuthLayout } from "../components/auth/AuthLayout";
import { usePageMeta } from "../hooks/usePageMeta";
import { auth, googleProvider } from "../firebase";

export function Signup() {
  usePageMeta({
    title: "Create account",
    description: "Open a Ganga Jamuna Wholesale buyer account to order in bulk with trade pricing and doorstep delivery.",
  });
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleEmailSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!name.trim()) {
      setError("Please enter your full name.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }

    setLoading(true);
    try {
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      await updateProfile(userCredential.user, { displayName: name });
      
      // Force refresh token so backend gets the updated name
      await userCredential.user.getIdToken(true);
      
      navigate("/");
    } catch (err: any) {
      setError(mapFirebaseError(err.code));
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignup = async () => {
    setError("");
    setLoading(true);
    try {
      await signInWithPopup(auth, googleProvider);
      navigate("/");
    } catch (err: any) {
      setError(mapFirebaseError(err.code));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout title="Create account" subtitle="Get started with Ganga Jamuna">

    {/* Error Alert */}
    {error && (
      <div className="mb-6 p-4 bg-[#F6E1DC] border border-bad/30 rounded-ctl flex items-start gap-3">
        <svg className="h-5 w-5 text-bad flex-shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
        <p className="text-sm text-bad">{error}</p>
      </div>
    )}

    {/* Signup Form */}
    <form onSubmit={handleEmailSignup} className="space-y-5">
      <div>
        <label htmlFor="name" className="block text-sm font-medium text-ink mb-2">
          Full Name
        </label>
        <input
          id="name"
          type="text"
          placeholder="John Doe"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
          className="w-full px-4 h-11 text-ink bg-paper border border-line rounded-ctl focus:ring-2 focus:ring-forest/30 focus:border-transparent transition-all outline-none"
        />
      </div>

      <div>
        <label htmlFor="email" className="block text-sm font-medium text-ink mb-2">
          Email address
        </label>
        <input
          id="email"
          type="email"
          placeholder="you@company.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          className="w-full px-4 h-11 text-ink bg-paper border border-line rounded-ctl focus:ring-2 focus:ring-forest/30 focus:border-transparent transition-all outline-none"
        />
      </div>

      <div>
        <label htmlFor="password" className="block text-sm font-medium text-ink mb-2">
          Password
        </label>
        <input
          id="password"
          type="password"
          placeholder="At least 6 characters"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          className="w-full px-4 h-11 text-ink bg-paper border border-line rounded-ctl focus:ring-2 focus:ring-forest/30 focus:border-transparent transition-all outline-none"
        />
      </div>

      <div>
        <label htmlFor="confirm-password" className="block text-sm font-medium text-ink mb-2">
          Confirm password
        </label>
        <input
          id="confirm-password"
          type="password"
          placeholder="Repeat your password"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          required
          className="w-full px-4 h-11 text-ink bg-paper border border-line rounded-ctl focus:ring-2 focus:ring-forest/30 focus:border-transparent transition-all outline-none"
        />
      </div>

      <button
        type="submit"
        disabled={loading}
        className="w-full py-2.5 px-4 bg-forest hover:bg-forest-2 text-white font-medium rounded-ctl transition-all duration-200 disabled:opacity-60 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-forest/30 focus:ring-offset-2"
      >
        {loading ? (
          <span className="flex items-center justify-center gap-2">
            <svg className="animate-spin h-5 w-5" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
            </svg>
            Creating account...
          </span>
        ) : (
          "Create account"
        )}
      </button>
    </form>

    {/* Divider */}
    <div className="relative my-6">
      <div className="absolute inset-0 flex items-center">
        <div className="w-full border-t border-line" />
      </div>
      <div className="relative flex justify-center text-sm">
        <span className="px-4 bg-surface text-ink-2">or</span>
      </div>
    </div>

    {/* Google Sign In */}
    <button
      type="button"
      onClick={handleGoogleSignup}
      disabled={loading}
      className="w-full py-2.5 px-4 bg-surface hover:bg-paper text-ink font-medium border border-line rounded-ctl transition-all duration-200 disabled:opacity-60 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-ink-3 focus:ring-offset-2 flex items-center justify-center gap-3"
    >
      <svg width="18" height="18" viewBox="0 0 48 48">
        <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
        <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
        <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
        <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
      </svg>
      Continue with Google
    </button>

    {/* Footer */}
    <div className="mt-6 text-center text-sm text-ink-2">
      Already have an account?{" "}
      <Link to="/login" className="font-medium text-forest hover:text-forest-2 hover:underline transition-colors">
        Sign in
      </Link>
    </div>
    </AuthLayout>
  );
}

function mapFirebaseError(code: string): string {
  switch (code) {
    case "auth/email-already-in-use": return "An account with this email already exists.";
    case "auth/invalid-email": return "Invalid email address.";
    case "auth/weak-password": return "Password is too weak. Use at least 6 characters.";
    case "auth/popup-closed-by-user": return "Google sign-in was cancelled.";
    case "auth/unauthorized-domain": return "This domain is not authorized. Add localhost to Firebase Authorized Domains.";
    default: return "An error occurred. Please try again.";
  }
}

import { useState } from "react";
import { Link } from "react-router-dom";
import { sendPasswordResetEmail } from "firebase/auth";
import { AuthLayout } from "../components/auth/AuthLayout";
import { usePageMeta } from "../hooks/usePageMeta";
import { auth } from "../firebase";

export function ForgotPassword() {
  usePageMeta({
    title: "Reset password",
    description: "Reset your Ganga Jamuna Wholesale password by email.",
  });
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setMessage("");
    setLoading(true);
    try {
      await sendPasswordResetEmail(auth, email);
      setMessage("Password reset email sent! Check your inbox.");
    } catch (err: any) {
      setError(err.code === "auth/user-not-found"
        ? "No account found with this email."
        : "Failed to send reset email. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout title="Reset password" subtitle="Enter your email and we'll send you a reset link">

    {/* Error Alert */}
    {error && (
      <div className="mb-6 p-4 bg-[#F6E1DC] border border-bad/30 rounded-ctl flex items-start gap-3">
        <svg className="h-5 w-5 text-bad flex-shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
        <p className="text-sm text-bad">{error}</p>
      </div>
    )}

    {/* Success Alert */}
    {message && (
      <div className="mb-6 p-4 bg-[#E3F1EA] border border-ok/30 rounded-ctl flex items-start gap-3">
        <svg className="h-5 w-5 text-ok flex-shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
        <p className="text-sm text-[#1B5A3F]">{message}</p>
      </div>
    )}

    {/* Reset Form */}
    <form onSubmit={handleReset} className="space-y-5">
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
            Sending...
          </span>
        ) : (
          "Send reset link"
        )}
      </button>
    </form>

    {/* Footer */}
    <div className="mt-6 text-center">
      <Link to="/login" className="text-sm font-medium text-forest hover:text-forest-2 hover:underline transition-colors inline-flex items-center gap-1">
        <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
        </svg>
        Back to sign in
      </Link>
    </div>
    </AuthLayout>
  );
}

import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import AnimatedHeading from './AnimatedHeading';
import VideoBackground from './VideoBackground';

const SignInPage: React.FC = () => {
  const navigate = useNavigate();
  const [isSignUp, setIsSignUp] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmed, setConfirmed] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setConfirmed(false);

    try {
      if (isSignUp) {
        const { error: signUpError } = await supabase.auth.signUp({
          email,
          password,
          options: { data: { name } },
        });
        if (signUpError) throw signUpError;

        // Check if session exists (email confirmation may be required)
        const { data: { session } } = await supabase.auth.getSession();
        if (session) {
          navigate('/dashboard');
        } else {
          // Email confirmation required — show success message
          setConfirmed(true);
        }
      } else {
        const { error: signInError, data: { session } } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (signInError) throw signInError;
        if (session) {
          navigate('/dashboard');
        } else {
          setError('Sign in failed. Please try again.');
        }
      }
    } catch (err: any) {
      setError(err.message ?? 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  };

  // Show confirmation success screen
  if (confirmed) {
    return (
      <div className="relative min-h-screen w-full overflow-x-hidden bg-background text-foreground">
        <VideoBackground />
        <div className="fixed top-0 left-0 right-0 z-50 px-4 sm:px-6 md:px-12 lg:px-16 pt-6">
          <div className="liquid-glass rounded-xl px-3 md:px-4 py-2 flex items-center max-w-7xl mx-auto">
            <Link
              to="/"
              className="text-xl sm:text-2xl font-semibold tracking-tight no-underline text-white flex-shrink-0"
              style={{ fontFamily: 'Inter, sans-serif' }}
            >
              TerraPulse
            </Link>
            <div className="flex-1" />
            <Link
              to="/"
              className="inline-block px-3 sm:px-5 py-1.5 rounded-lg text-xs sm:text-sm font-medium text-white border border-white/20 hover:bg-white/10 transition-all duration-200 no-underline whitespace-nowrap"
              style={{ fontFamily: 'Inter, sans-serif' }}
            >
              Back to Home
            </Link>
          </div>
        </div>
        <main className="relative z-10 flex flex-col min-h-screen">
          <div className="flex-1 flex flex-col items-center justify-center px-4 text-center">
            <h2
              className="text-3xl md:text-4xl font-normal mb-4"
              style={{ fontFamily: '"Instrument Serif", serif', color: '#ffffff' }}
            >
              Check your email
            </h2>
            <p
              className="text-sm text-gray-300 max-w-sm leading-relaxed"
              style={{ fontFamily: 'Inter, sans-serif' }}
            >
              We sent a confirmation link to{' '}
              <span className="text-white font-medium">{email}</span>.
              Click the link to activate your account, then sign in.
            </p>
            <button
              onClick={() => { setIsSignUp(false); setConfirmed(false); }}
              className="mt-8 text-sm text-white/70 hover:text-white underline underline-offset-2 transition-colors bg-transparent border-0 cursor-pointer"
              style={{ fontFamily: 'Inter, sans-serif' }}
            >
              Go to sign in
            </button>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="relative min-h-screen w-full overflow-x-hidden bg-background text-foreground">
      <VideoBackground />

      {/* Navbar */}
      <div className="fixed top-0 left-0 right-0 z-50 px-4 sm:px-6 md:px-12 lg:px-16 pt-6">
        <div className="liquid-glass rounded-xl px-3 md:px-4 py-2 flex items-center max-w-7xl mx-auto">
          <Link
            to="/"
            className="text-xl sm:text-2xl font-semibold tracking-tight no-underline text-white flex-shrink-0"
            style={{ fontFamily: 'Inter, sans-serif' }}
          >
            TerraPulse
          </Link>
          <div className="flex-1" />
          <Link
            to="/"
            className="inline-block px-3 sm:px-5 py-1.5 rounded-lg text-xs sm:text-sm font-medium text-white border border-white/20 hover:bg-white/10 transition-all duration-200 no-underline whitespace-nowrap"
            style={{ fontFamily: 'Inter, sans-serif' }}
          >
            Back to Home
          </Link>
        </div>
      </div>

      {/* Main Content */}
      <main className="relative z-10 flex flex-col min-h-screen">
        <div className="h-20 flex-shrink-0" />

        <div className="flex-1 flex flex-col items-center justify-center px-4 sm:px-6 md:px-12 lg:px-16">
          {/* Heading */}
          <AnimatedHeading
            text={isSignUp ? 'Join' : 'Welcome'}
            className="text-2xl sm:text-3xl md:text-4xl font-normal mb-3 text-center"
            style={{
              fontFamily: '"Instrument Serif", serif',
              color: '#ffffff',
              lineHeight: 1.2,
              letterSpacing: '-0.02em',
            }}
            charDelay={15}
            initialDelay={50}
            transitionDuration={400}
          />

          {/* Error */}
          {error && (
            <p
              className="text-xs text-red-400 mb-4 max-w-xs text-center leading-relaxed"
              style={{ fontFamily: 'Inter, sans-serif' }}
            >
              {error}
            </p>
          )}

          {/* Subheading */}
          <p
            className="text-xs sm:text-sm text-gray-300 mb-6 max-w-xs text-center leading-relaxed"
            style={{ fontFamily: 'Inter, sans-serif' }}
          >
            {isSignUp
              ? 'Start tracking your environmental impact.'
              : 'Continue your journey with TerraPulse.'}
          </p>

          {/* Form Card */}
          <div className="liquid-glass rounded-2xl p-5 sm:p-6 w-full max-w-xs mx-auto">
            <form onSubmit={handleSubmit} className="space-y-3.5">
              {/* Name Field (Sign Up only) */}
              {isSignUp && (
                <div>
                  <label
                    htmlFor="name"
                    className="block text-xs font-medium text-gray-300 mb-1"
                    style={{ fontFamily: 'Inter, sans-serif' }}
                  >
                    Full Name
                  </label>
                  <input
                    id="name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Your name"
                    required
                    className="w-full px-3 py-2.5 rounded-xl bg-black/40 border border-white/15 text-white placeholder-gray-500 text-xs sm:text-sm focus:outline-none focus:border-white/40 focus:ring-1 focus:ring-white/30 transition-all duration-200"
                    style={{ fontFamily: 'Inter, sans-serif' }}
                  />
                </div>
              )}

              {/* Email Field */}
              <div>
                <label
                  htmlFor="email"
                  className="block text-xs font-medium text-gray-300 mb-1"
                  style={{ fontFamily: 'Inter, sans-serif' }}
                >
                  Email
                </label>
                <input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  required
                  className="w-full px-3 py-2.5 rounded-xl bg-black/40 border border-white/15 text-white placeholder-gray-500 text-xs sm:text-sm focus:outline-none focus:border-white/40 focus:ring-1 focus:ring-white/30 transition-all duration-200"
                  style={{ fontFamily: 'Inter, sans-serif' }}
                />
              </div>

              {/* Password Field with peek */}
              <div>
                <label
                  htmlFor="password"
                  className="block text-xs font-medium text-gray-300 mb-1"
                  style={{ fontFamily: 'Inter, sans-serif' }}
                >
                  Password
                </label>
                <div className="relative">
                  <input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={isSignUp ? 'Create a password' : 'Your password'}
                    required
                    minLength={isSignUp ? 8 : undefined}
                    className="w-full px-3 py-2.5 pr-9 rounded-xl bg-black/40 border border-white/15 text-white placeholder-gray-500 text-xs sm:text-sm focus:outline-none focus:border-white/40 focus:ring-1 focus:ring-white/30 transition-all duration-200"
                    style={{ fontFamily: 'Inter, sans-serif' }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white transition-colors bg-transparent border-0 p-0 cursor-pointer"
                    tabIndex={-1}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? (
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
                        <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
                        <line x1="1" y1="1" x2="23" y2="23" />
                        <path d="M14.12 14.12a3 3 0 1 1-4.24-4.24" />
                      </svg>
                    ) : (
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                        <circle cx="12" cy="12" r="3" />
                      </svg>
                    )}
                  </button>
                </div>
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 rounded-xl text-sm font-medium !text-black !bg-white hover:bg-gray-200 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-300 mt-1"
                style={{ fontFamily: 'Inter, sans-serif' }}
              >
                {loading ? 'Please wait...' : isSignUp ? 'Create Account' : 'Sign In'}
              </button>
            </form>

            {/* Toggle Sign In / Sign Up */}
            <div className="mt-4 text-center">
              <p
                className="text-xs sm:text-sm text-gray-400"
                style={{ fontFamily: 'Inter, sans-serif' }}
              >
                {isSignUp ? 'Already have an account?' : "Don't have an account?"}{' '}
                <button
                  type="button"
                  onClick={() => { setIsSignUp(!isSignUp); setError(null); }}
                  className="text-white/70 hover:text-white underline underline-offset-2 transition-colors duration-200 bg-transparent border-0 p-0 cursor-pointer"
                  style={{ fontFamily: 'Inter, sans-serif' }}
                >
                  {isSignUp ? 'Sign In' : 'Sign Up'}
                </button>
              </p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default SignInPage;

import React, { useState } from 'react';
import { supabase } from '../services/supabaseClient';

interface LoginProps {
  onLogin: () => void;
  onSwitchToRegister: () => void;
}

const Login: React.FC<LoginProps> = ({ onLogin, onSwitchToRegister }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      if (error.message.includes('Email not confirmed')) {
        setError('Email confirmation required. Please check your email and click the confirmation link, or disable email confirmation in Supabase settings.');
      } else {
        setError(error.message);
      }
    } else if (data?.user) {
      // Check if email is confirmed (though this might not be reliable)
      if (!data.user.email_confirmed_at) {
        setError('Email confirmation required. Please check your email and click the confirmation link, or disable email confirmation in Supabase settings.');
      } else {
        setError('');
        onLogin();
      }
    }
    setLoading(false);
  };

  const handleTryAutoConfirm = async () => {
    setLoading(true);
    setError('');
    
    try {
      // Try to sign up again with auto-confirmation flags
      const { error: signUpError } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            email_confirm: true
          },
          emailRedirectTo: undefined // No redirect
        }
      });

      if (signUpError) {
        if (signUpError.message.includes('already registered')) {
          // User exists, try to sign in
          const { error: signInError } = await supabase.auth.signInWithPassword({
            email,
            password,
          });

          if (signInError) {
            setError(signInError.message);
          } else {
            onLogin();
          }
        } else {
          setError(signUpError.message);
        }
      } else {
        // Try to sign in immediately
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email,
          password,
        });

        if (signInError) {
          setError('Account created! Please check your email for confirmation link, or try signing in again in a moment.');
        } else {
          onLogin();
        }
      }
    } catch (err: any) {
      setError(err.message || 'An unexpected error occurred');
    }
    
    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-slate-900 flex items-center justify-center px-4">
      <div className="max-w-md w-full bg-slate-800 rounded-xl shadow-lg p-8 border border-slate-700">
        <div className="text-center mb-8">
          <div className="bg-emerald-600 text-white p-3 rounded-full inline-block mb-4">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M10 2a4 4 0 00-4 4v1H5a1 1 0 00-.994.89l-1 9A1 1 0 004 18h12a1 1 0 001-1.11l-1-9A1 1 0 0015 7h-1V6a4 4 0 00-4-4zm2 5V6a2 2 0 10-4 0v1h4zm-6 3a1 1 0 112 0 1 1 0 01-2 0zm7-1a1 1 0 100 2 1 1 0 000-2z" clipRule="evenodd" />
            </svg>
          </div>
          <h1 className="text-2xl font-bold text-white">Welcome to SmartPantry</h1>
          <p className="text-slate-400 mt-2">Sign in to your account</p>
        </div>

        <form onSubmit={handleLogin} className="space-y-6">
          <div>
            <label htmlFor="email" className="block text-sm font-medium text-slate-300 mb-2">
              Email
            </label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="w-full px-4 py-3 rounded-xl border border-slate-600 focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-slate-700 text-white placeholder-slate-400"
              placeholder="Enter your email"
            />
          </div>

          <div>
            <label htmlFor="password" className="block text-sm font-medium text-slate-300 mb-2">
              Password
            </label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className="w-full px-4 py-3 rounded-xl border border-slate-600 focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-slate-700 text-white placeholder-slate-400"
              placeholder="Enter your password"
            />
          </div>

          {error && (
            <div className="text-red-400 text-sm text-center bg-red-900/20 p-3 rounded-lg border border-red-800">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-emerald-600 text-white py-3 rounded-xl font-semibold hover:bg-emerald-700 disabled:opacity-50 transition-colors"
          >
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <div className="mt-6 text-center">
          <p className="text-slate-400">
            Don't have an account?{' '}
            <button
              onClick={onSwitchToRegister}
              className="text-emerald-400 font-semibold hover:text-emerald-300"
            >
              Sign up
            </button>
          </p>
        </div>

        {error && error.includes('Email not confirmed') && (
          <div className="mt-4 p-4 bg-amber-900/20 border border-amber-800 rounded-lg">
            <p className="text-sm text-amber-400 font-medium mb-2">Having email confirmation issues?</p>
            <button
              onClick={handleTryAutoConfirm}
              disabled={loading}
              className="w-full bg-amber-600 text-white py-2 rounded-lg font-medium hover:bg-amber-700 disabled:opacity-50 transition-colors text-sm"
            >
              {loading ? 'Trying to auto-confirm...' : 'Try Auto-Confirm'}
            </button>
          </div>
        )}  
      </div>
    </div>
  );
};

export default Login;

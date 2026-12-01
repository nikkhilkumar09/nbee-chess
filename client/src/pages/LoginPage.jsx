import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { signin, signup, googleSignin, guestLogin } from '../services/authService';
import useAuthStore from '../store/useAuthStore';

const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID;

export default function LoginPage() {
  const [isSignup, setIsSignup] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const googleBtnRef = useRef(null);
  const setAuth = useAuthStore((s) => s.setAuth);
  const navigate = useNavigate();

  useEffect(() => {
    if (!GOOGLE_CLIENT_ID || !window.google?.accounts?.id || !googleBtnRef.current) return;

    window.google.accounts.id.initialize({
      client_id: GOOGLE_CLIENT_ID,
      callback: async ({ credential }) => {
        setError('');
        try {
          const data = await googleSignin({ credential });
          setAuth(data.user, data.token);
          navigate('/');
        } catch (err) {
          setError(err.response?.data?.message || 'Google sign-in failed');
        }
      },
    });

    window.google.accounts.id.renderButton(googleBtnRef.current, {
      theme: 'filled_black',
      size: 'large',
      width: 336,
      text: 'continue_with',
    });
  }, [setAuth, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const data = isSignup ? await signup(form) : await signin(form);
      setAuth(data.user, data.token);
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.message || 'Authentication failed');
    }
  };

  const handleGuest = async () => {
    setError('');
    try {
      const data = await guestLogin();
      setAuth(data.user, data.token);
      navigate('/');
    } catch {
      setError('Guest login failed');
    }
  };

  return (
    <div className="flex-1 flex items-center justify-center bg-gray-950 text-white p-4">
      <div className="w-full max-w-sm bg-gray-900 p-6 rounded-xl border border-gray-800 space-y-4">
        <h1 className="text-2xl font-bold text-center">NBee Chess</h1>
        {error && <p className="text-red-400 text-sm text-center">{error}</p>}

        <form onSubmit={handleSubmit} className="space-y-3">
          {isSignup && (
            <input
              type="text"
              placeholder="Name"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full p-2.5 rounded bg-gray-800 border border-gray-700 outline-none"
              required
            />
          )}
          <input
            type="email"
            placeholder="Email"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            className="w-full p-2.5 rounded bg-gray-800 border border-gray-700 outline-none"
            required
          />
          <input
            type="password"
            placeholder="Password"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            className="w-full p-2.5 rounded bg-gray-800 border border-gray-700 outline-none"
            required
          />
          <button className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-500 rounded font-semibold cursor-pointer">
            {isSignup ? 'Sign Up' : 'Sign In'}
          </button>
        </form>

        <div className="flex items-center gap-2 text-xs text-gray-500">
          <span className="flex-1 h-px bg-gray-800" />
          <span>OR</span>
          <span className="flex-1 h-px bg-gray-800" />
        </div>

        {GOOGLE_CLIENT_ID ? (
          <div ref={googleBtnRef} className="flex justify-center" />
        ) : (
          <button
            type="button"
            onClick={() => setError('Set VITE_GOOGLE_CLIENT_ID in client/.env to enable Google Sign-In')}
            className="w-full py-2.5 bg-white text-gray-900 hover:bg-gray-100 rounded font-medium flex items-center justify-center gap-2 cursor-pointer"
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24">
              <path
                fill="#4285F4"
                d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
              />
              <path
                fill="#FBBC05"
                d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
              />
              <path
                fill="#EA4335"
                d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
              />
            </svg>
            Continue with Google
          </button>
        )}

        <button
          onClick={handleGuest}
          className="w-full py-2.5 bg-gray-800 hover:bg-gray-700 rounded font-medium cursor-pointer"
        >
          Play as Guest
        </button>

        <p className="text-sm text-center text-gray-400">
          {isSignup ? 'Already have an account?' : "Don't have an account?"}{' '}
          <button
            type="button"
            onClick={() => setIsSignup(!isSignup)}
            className="text-emerald-400 hover:underline cursor-pointer"
          >
            {isSignup ? 'Sign In' : 'Sign Up'}
          </button>
        </p>
      </div>
    </div>
  );
}

import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Link, useNavigate } from 'react-router-dom';
import useAuth from '../hooks/useAuth';
import FormInput from '../components/FormInput';
import { Mail, Lock, ShieldAlert, LogIn } from 'lucide-react';
import toast from 'react-hot-toast';

const loginSchema = z.object({
  email: z
    .string()
    .min(1, { message: 'Email is required' })
    .email({ message: 'Invalid email address' }),
  password: z
    .string()
    .min(1, { message: 'Password is required' }),
});

const Login = () => {
  const { login: authenticate } = useAuth();
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  });

  const onSubmit = async (data) => {
    setSubmitting(true);
    try {
      const result = await authenticate(data.email, data.password);

      // Check if Multi-Factor is configured
      if (result && result.requires2FA) {
        toast.loading('Two-Factor Authentication required. Redirecting...', { duration: 1500 });
        
        // Pass userId securely via state to verify-2fa view
        setTimeout(() => {
          navigate('/verify-2fa', { state: { userId: result.userId } });
        }, 1200);
        return;
      }

      toast.success('Sign in successful!');
      navigate('/dashboard');
    } catch (error) {
      console.error('[Login Page] Error:', error);
      toast.error(error.message || 'Invalid email or password');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-md w-full mx-auto my-16 px-4 relative">
      {/* Background glow effects */}
      <div className="glow-secondary -bottom-12 -right-12"></div>
      
      <div className="glass-panel p-8 rounded-2xl relative z-10 shadow-2xl border border-slate-900 animate-fade-in-up">
        {/* Title */}
        <div className="flex flex-col items-center mb-8">
          <div className="bg-brand-500/10 p-3 rounded-2xl border border-brand-500/20 mb-3">
            <LogIn size={32} className="text-brand-400" />
          </div>
          <h2 className="text-2xl font-bold bg-gradient-to-r from-white to-slate-300 bg-clip-text text-transparent">
            Secure Portal Login
          </h2>
          <p className="text-xs text-slate-400 mt-1.5 text-center">
            Provide your registered email & credentials to authorize access
          </p>
        </div>

        {/* Login Form */}
        <form onSubmit={handleSubmit(onSubmit)}>
          <FormInput
            label="Email Address"
            name="email"
            type="email"
            placeholder="john@example.com"
            register={register}
            error={errors.email}
            icon={Mail}
          />

          <FormInput
            label="Password"
            name="password"
            type="password"
            placeholder="••••••••"
            register={register}
            error={errors.password}
            icon={Lock}
          />

          {/* Secure details reminder banner */}
          <div className="flex items-start gap-2 bg-slate-900/40 p-3 rounded-lg border border-slate-800/80 mb-5 text-[11px] text-slate-400">
            <ShieldAlert size={14} className="text-brand-400 shrink-0 mt-0.5" />
            <span>
              This session uses encrypted short-lived HTTP-only session cookies with rigid CSRF & anti-sniff headers active.
            </span>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full bg-brand-600 hover:bg-brand-500 text-white rounded-lg py-2.5 font-semibold text-sm transition-all duration-200 cursor-pointer shadow-lg shadow-brand-600/20 hover:shadow-brand-500/35 border border-brand-400/20 hover:border-brand-400/40 flex items-center justify-center gap-2"
          >
            {submitting ? (
              <>
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                Authenticating...
              </>
            ) : (
              'Sign In'
            )}
          </button>
        </form>

        <p className="text-xs text-center text-slate-400 mt-6">
          New to the portal?{' '}
          <Link to="/register" className="text-brand-400 hover:text-brand-300 font-semibold transition-colors">
            Register Here
          </Link>
        </p>
      </div>
    </div>
  );
};

export default Login;

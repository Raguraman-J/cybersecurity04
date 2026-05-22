import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Link, useNavigate } from 'react-router-dom';
import useAuth from '../hooks/useAuth';
import FormInput from '../components/FormInput';
import { User, Mail, Lock, CheckSquare, ShieldCheck } from 'lucide-react';
import toast from 'react-hot-toast';

// Client-side validation schema matching MERN Backend restrictions
const registerSchema = z
  .object({
    name: z
      .string()
      .min(3, { message: 'Name must be at least 3 characters long' }),
    email: z
      .string()
      .min(1, { message: 'Email is required' })
      .email({ message: 'Invalid email address' }),
    password: z
      .string()
      .min(8, { message: 'Password must be at least 8 characters long' })
      .regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/, {
        message:
          'Password must contain at least one uppercase letter, one lowercase letter, one number, and one special character (@$!%*?&)',
      }),
    confirmPassword: z
      .string()
      .min(1, { message: 'Confirm password is required' }),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

const Register = () => {
  const { register: registerUser } = useAuth();
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      name: '',
      email: '',
      password: '',
      confirmPassword: '',
    },
  });

  const onSubmit = async (data) => {
    setSubmitting(true);
    try {
      await registerUser(data.name, data.email, data.password, data.confirmPassword);
      toast.success('Registration successful! Please log in.');
      navigate('/login');
    } catch (error) {
      console.error('[Register Page] Error:', error);
      
      // If server returns specific field errors, map them
      if (error.errors) {
        Object.keys(error.errors).forEach((field) => {
          setError(field, { type: 'server', message: error.errors[field] });
        });
      } else {
        toast.error(error.message || 'Registration failed');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-md w-full mx-auto my-12 px-4 relative">
      {/* Visual background glows */}
      <div className="glow-primary -top-12 -left-12"></div>
      
      <div className="glass-panel p-8 rounded-2xl relative z-10 shadow-2xl border border-slate-900 animate-fade-in-up">
        {/* Header Icon */}
        <div className="flex flex-col items-center mb-8">
          <div className="bg-brand-500/10 p-3 rounded-2xl border border-brand-500/20 mb-3">
            <ShieldCheck size={32} className="text-brand-400" />
          </div>
          <h2 className="text-2xl font-bold bg-gradient-to-r from-white to-slate-300 bg-clip-text text-transparent">
            Create an Account
          </h2>
          <p className="text-xs text-slate-400 mt-1.5 text-center">
            Sign up below to access our highly secured MERN portal
          </p>
        </div>

        {/* Register Form */}
        <form onSubmit={handleSubmit(onSubmit)}>
          <FormInput
            label="Full Name"
            name="name"
            placeholder="John Doe"
            register={register}
            error={errors.name}
            icon={User}
          />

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

          <FormInput
            label="Confirm Password"
            name="confirmPassword"
            type="password"
            placeholder="••••••••"
            register={register}
            error={errors.confirmPassword}
            icon={CheckSquare}
          />

          <button
            type="submit"
            disabled={submitting}
            className="w-full bg-brand-600 hover:bg-brand-500 text-white rounded-lg py-2.5 mt-2 font-semibold text-sm transition-all duration-200 cursor-pointer shadow-lg shadow-brand-600/20 hover:shadow-brand-500/35 border border-brand-400/20 hover:border-brand-400/40 flex items-center justify-center gap-2"
          >
            {submitting ? (
              <>
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                Creating Account...
              </>
            ) : (
              'Create Account'
            )}
          </button>
        </form>

        <p className="text-xs text-center text-slate-400 mt-6">
          Already have an account?{' '}
          <Link to="/login" className="text-brand-400 hover:text-brand-300 font-semibold transition-colors">
            Sign In
          </Link>
        </p>
      </div>
    </div>
  );
};

export default Register;

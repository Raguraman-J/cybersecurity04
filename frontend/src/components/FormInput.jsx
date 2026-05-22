import React from 'react';

const FormInput = ({
  label,
  name,
  register,
  error,
  type = 'text',
  placeholder,
  icon: Icon,
  ...rest
}) => {
  return (
    <div className="mb-5 animate-fade-in-up">
      {label && (
        <label
          htmlFor={name}
          className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2"
        >
          {label}
        </label>
      )}
      <div className="relative rounded-lg shadow-sm">
        {Icon && (
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
            <Icon size={18} className="transition-colors duration-250" />
          </div>
        )}
        <input
          id={name}
          type={type}
          placeholder={placeholder}
          className={`w-full text-sm rounded-lg glass-input py-2.5 ${
            Icon ? 'pl-10' : 'px-4'
          } pr-4 text-slate-100 placeholder-slate-500 transition-all duration-200 ${
            error
              ? 'border-rose-500/50 focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20'
              : 'border-slate-800 focus:border-brand-500'
          }`}
          {...register(name)}
          {...rest}
        />
      </div>
      {error && (
        <p className="mt-1.5 text-xs text-rose-400 font-medium flex items-center gap-1 animate-pulse-subtle">
          <span>⚠️</span> {error.message}
        </p>
      )}
    </div>
  );
};

export default FormInput;

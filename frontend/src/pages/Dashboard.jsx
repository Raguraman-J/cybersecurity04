import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import useAuth from '../hooks/useAuth';
import FormInput from '../components/FormInput';
import { ShieldCheck, ShieldAlert, Copy, RefreshCw, KeyRound, Check, Award, Layout, CheckCircle2, User, Mail, ShieldCheck as ShieldIcon } from 'lucide-react';
import toast from 'react-hot-toast';

const setup2FASchema = z.object({
  token: z
    .string()
    .min(1, { message: 'Code is required' })
    .length(6, { message: 'Code must be exactly 6 digits' })
    .regex(/^\d+$/, { message: 'Code must contain numbers only' }),
});

const Dashboard = () => {
  const { user, enable2FA, confirm2FA } = useAuth();
  
  // 2FA Flow state controls
  const [showQR, setShowQR] = useState(false);
  const [qrCodeData, setQrCodeData] = useState(null);
  const [secretKey, setSecretKey] = useState('');
  const [enrolling, setEnrolling] = useState(false);
  const [verifying, setVerifying] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(setup2FASchema),
    defaultValues: {
      token: '',
    },
  });

  const handleStart2FASetup = async () => {
    setEnrolling(true);
    try {
      const data = await enable2FA();
      if (data.success) {
        setQrCodeData(data.qrCode);
        setSecretKey(data.secret);
        setShowQR(true);
        toast.success('2FA initialized. Scan QR code to proceed.');
      }
    } catch (error) {
      console.error('[Dashboard 2FA Initiation] Error:', error);
      toast.error(error.message || 'Failed to start 2FA configuration');
    } finally {
      setEnrolling(false);
    }
  };

  const handleVerify2FASetup = async (data) => {
    setVerifying(true);
    try {
      await confirm2FA(data.token);
      toast.success('2FA successfully enabled on your account!');
      setShowQR(false);
      setQrCodeData(null);
      setSecretKey('');
      reset();
    } catch (error) {
      console.error('[Dashboard 2FA Verification] Error:', error);
      toast.error(error.message || 'Verification failed. Try again.');
    } finally {
      setVerifying(false);
    }
  };

  const copySecretToClipboard = () => {
    navigator.clipboard.writeText(secretKey);
    toast.success('Secret key copied to clipboard!');
  };

  return (
    <div className="max-w-6xl w-full mx-auto my-10 px-6 relative">
      {/* Absolute backgrounds */}
      <div className="glow-primary top-0 left-0"></div>
      <div className="glow-secondary bottom-0 right-0"></div>

      <div className="relative z-10 animate-fade-in-up">
        {/* Welcome Banner */}
        <div className="glass-panel p-8 rounded-2xl border border-slate-900 mb-8 flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
          <div className="flex items-center gap-4">
            <div className="bg-brand-500/10 p-3 rounded-2xl border border-brand-500/20 text-brand-400">
              <Layout size={36} />
            </div>
            <div>
              <h1 className="text-3xl font-extrabold bg-gradient-to-r from-white via-slate-100 to-slate-400 bg-clip-text text-transparent">
                Welcome back, {user.name}
              </h1>
              <p className="text-xs text-slate-400 mt-1">
                Authorized dashboard session • {user.role === 'admin' ? 'Administrative Access' : 'Standard Account'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 bg-slate-950/70 border border-slate-900 px-4 py-2 rounded-xl text-xs">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></span>
            <span className="text-slate-400 font-semibold uppercase tracking-wider">Session Active</span>
          </div>
        </div>

        {/* Dashboard Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* Profile Details Panel */}
          <div className="glass-panel p-6 rounded-2xl border border-slate-900 flex flex-col justify-between">
            <div>
              <h3 className="text-lg font-bold text-slate-200 mb-6 flex items-center gap-2">
                <User size={18} className="text-brand-400" />
                Profile Identity
              </h3>

              <div className="space-y-4">
                <div className="bg-slate-950/45 p-3 rounded-xl border border-slate-900">
                  <div className="text-[10px] uppercase font-bold text-slate-500 tracking-widest mb-0.5">Account ID</div>
                  <div className="text-xs font-mono text-slate-300 select-all">{user.id}</div>
                </div>

                <div className="bg-slate-950/45 p-3 rounded-xl border border-slate-900">
                  <div className="text-[10px] uppercase font-bold text-slate-500 tracking-widest mb-0.5">Full Name</div>
                  <div className="text-sm font-semibold text-slate-200 flex items-center gap-2">
                    <User size={14} className="text-slate-400" />
                    {user.name}
                  </div>
                </div>

                <div className="bg-slate-950/45 p-3 rounded-xl border border-slate-900">
                  <div className="text-[10px] uppercase font-bold text-slate-500 tracking-widest mb-0.5">Email Address</div>
                  <div className="text-sm font-semibold text-slate-200 flex items-center gap-2">
                    <Mail size={14} className="text-slate-400" />
                    {user.email}
                  </div>
                </div>

                <div className="bg-slate-950/45 p-3 rounded-xl border border-slate-900">
                  <div className="text-[10px] uppercase font-bold text-slate-500 tracking-widest mb-0.5">Privileges Level</div>
                  <div className="text-sm font-semibold text-slate-200 flex items-center gap-2">
                    <Award size={14} className="text-slate-400" />
                    <span className="capitalize">{user.role}</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-8 pt-4 border-t border-slate-900/80 flex justify-between items-center text-xs text-slate-500 font-semibold">
              <span>Security Tier: </span>
              <span className={user.twoFactorEnabled ? "text-emerald-400" : "text-amber-500"}>
                {user.twoFactorEnabled ? "High Security" : "Medium Security"}
              </span>
            </div>
          </div>

          {/* Security & 2FA Configuration Panel */}
          <div className="glass-panel p-6 rounded-2xl border border-slate-900 lg:col-span-2">
            <h3 className="text-lg font-bold text-slate-200 mb-4 flex items-center gap-2">
              <ShieldIcon size={18} className="text-brand-400" />
              Advanced Account Protection
            </h3>

            {/* 2FA Configuration State */}
            {user.twoFactorEnabled ? (
              <div className="bg-emerald-500/5 rounded-2xl border border-emerald-500/20 p-8 flex flex-col items-center text-center animate-fade-in-up">
                <div className="bg-emerald-500/10 p-3 rounded-full border border-emerald-500/20 text-emerald-400 mb-4">
                  <CheckCircle2 size={36} />
                </div>
                <h4 className="text-xl font-bold text-emerald-300">2FA Active & Running</h4>
                <p className="text-xs text-slate-400 max-w-sm mt-2 leading-relaxed">
                  Your identity is fully secured with Google Authenticator TOTP token prompts enforced upon every subsequent sign-in attempt.
                </p>
                <div className="mt-6 flex items-center gap-1.5 text-xs text-emerald-400 bg-emerald-500/5 px-3 py-1.5 rounded-lg border border-emerald-500/20">
                  <ShieldCheck size={14} />
                  <span>High Security Cleared</span>
                </div>
              </div>
            ) : (
              <div className="space-y-6">
                {!showQR ? (
                  <div className="bg-slate-900/40 rounded-xl border border-slate-800 p-6">
                    <div className="flex gap-4">
                      <div className="bg-amber-500/10 p-2.5 rounded-xl border border-amber-500/20 text-amber-400 h-10 shrink-0">
                        <ShieldAlert size={20} />
                      </div>
                      <div>
                        <h4 className="text-sm font-bold text-slate-200">Two-Factor Authentication is Disabled</h4>
                        <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                          Secure your portal access immediately by adding an extra validation layer. Once active, signing in will require providing temporary 6-digit codes generated by standard authentication applications.
                        </p>
                        <button
                          onClick={handleStart2FASetup}
                          disabled={enrolling}
                          className="mt-4 bg-brand-600 hover:bg-brand-500 text-white text-xs font-semibold px-4 py-2.5 rounded-lg cursor-pointer transition-colors flex items-center gap-2 border border-brand-400/20"
                        >
                          {enrolling ? (
                            <>
                              <RefreshCw size={14} className="animate-spin" />
                              Initializing...
                            </>
                          ) : (
                            <>
                              <KeyRound size={14} />
                              Enable Two-Factor (2FA)
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="bg-slate-900/45 rounded-xl border border-slate-800 p-6 animate-fade-in-up">
                    <h4 className="text-sm font-bold text-slate-200 mb-4 flex items-center gap-1.5">
                      <KeyRound size={16} className="text-brand-400 animate-pulse" />
                      Configure Authenticator App
                    </h4>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
                      {/* Left: QR Code Display */}
                      <div className="flex flex-col items-center bg-slate-950 p-4 rounded-xl border border-slate-900">
                        {qrCodeData ? (
                          <img
                            src={qrCodeData}
                            alt="MFA Setup QR Code"
                            className="w-40 h-40 bg-white p-2.5 rounded-lg border border-slate-800 shadow-inner"
                          />
                        ) : (
                          <div className="w-40 h-40 flex items-center justify-center border border-dashed border-slate-800 rounded-lg">
                            <RefreshCw className="text-slate-600 animate-spin" />
                          </div>
                        )}
                        <span className="text-[10px] text-slate-400 uppercase tracking-widest mt-3 font-semibold">
                          Scan QR Code
                        </span>
                      </div>

                      {/* Right: Secret Key & OTP verification */}
                      <div className="space-y-4">
                        <div className="text-xs text-slate-400 leading-relaxed">
                          Scan the QR code with an authenticator application (Google Authenticator, Microsoft Authenticator, Authy). If you cannot scan, manually enter this secret setup key:
                        </div>
                        
                        <div className="flex items-center justify-between bg-slate-950 p-2.5 rounded-lg border border-slate-900 font-mono text-xs text-brand-300 tracking-wide select-all">
                          <span className="truncate pr-2">{secretKey}</span>
                          <button
                            onClick={copySecretToClipboard}
                            className="p-1 hover:bg-slate-900 rounded text-slate-400 hover:text-slate-200 transition-colors"
                            title="Copy Secret Key"
                          >
                            <Copy size={14} />
                          </button>
                        </div>

                        {/* Verification form */}
                        <form onSubmit={handleSubmit(handleVerify2FASetup)}>
                          <FormInput
                            label="Verify Authenticator Code"
                            name="token"
                            placeholder="000000"
                            maxLength={6}
                            register={register}
                            error={errors.token}
                            icon={ShieldCheck}
                          />

                          <div className="flex items-center gap-3 mt-2">
                            <button
                              type="submit"
                              disabled={verifying}
                              className="flex-1 bg-brand-600 hover:bg-brand-500 text-white rounded-lg py-2.5 font-semibold text-xs transition-colors cursor-pointer flex items-center justify-center gap-1.5"
                            >
                              {verifying ? (
                                <>
                                  <RefreshCw size={12} className="animate-spin" />
                                  Verifying...
                                </>
                              ) : (
                                <>
                                  <Check size={12} />
                                  Confirm Code
                                </>
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setShowQR(false);
                                setQrCodeData(null);
                                reset();
                              }}
                              className="px-4 py-2.5 border border-slate-800 text-slate-400 hover:text-slate-200 hover:bg-slate-900 rounded-lg text-xs font-semibold transition-colors cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        </form>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* General Best Security Practices */}
            <div className="mt-8 border-t border-slate-900/80 pt-6">
              <h4 className="text-xs uppercase font-bold text-slate-400 tracking-wider mb-3">Security Best Practices</h4>
              <ul className="text-xs text-slate-500 space-y-2 list-disc list-inside">
                <li>Never share your credentials or your 2FA backup/secret keys.</li>
                <li>Make sure to sign out if using a public computer workstation.</li>
                <li>Verify the domain name in the address bar is genuine before filling any passphrases.</li>
              </ul>
            </div>

          </div>

        </div>
      </div>
    </div>
  );
};

export default Dashboard;

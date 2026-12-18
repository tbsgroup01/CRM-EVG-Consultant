import React, { useContext, useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import axios from 'axios';
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  ArrowLeft,
  ShieldCheck,
  Rocket,
  Shield,
  TrendingUp,

} from 'lucide-react';
import { AuthContext } from '../App';

import globe from '../assets/globe.png'

const schema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters')
});

const Login = () => {
  const { login } = useContext(AuthContext);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [mode, setMode] = useState('login'); // 'login' | 'forgot' | 'reset' | '2fa'
  const [forgotEmail, setForgotEmail] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [twoFactorToken, setTwoFactorToken] = useState('');
  const [twoFactorEmail, setTwoFactorEmail] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [brandLogo, setBrandLogo] = useState('');
  const [logoError, setLogoError] = useState(false);

  const getImageUrl = (path) => {
    if (!path) return '';
    if (path.startsWith('blob:') || path.startsWith('data:') || path.startsWith('http://') || path.startsWith('https://')) {
      return path;
    }
    const baseUrl = import.meta.env.VITE_API_URL || 'http://localhost:5505';
    return `${baseUrl}${path.startsWith('/') ? '' : '/'}${path}`;
  };

  useEffect(() => {
    axios
      .get('/api/v1/settings/branding')
      .then((res) => {
        if (res.data?.success && res.data?.data) {
          const logo = res.data.data.logo_icon || res.data.data.favicon_icon || '';
          if (logo) {
            setBrandLogo(logo);
            setLogoError(false);
          }
        }
      })
      .catch(() => { });
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const token = params.get('reset_token');
    if (token) {
      setResetToken(token);
      setMode('reset');
    }
  }, []);

  const { register, handleSubmit, formState: { errors } } = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      email: '',
      password: ''
    }
  });

  const onSubmit = async (data) => {
    setLoading(true);
    setErrorMsg('');
    setSuccessMsg('');
    try {
      const res = await axios.post('/api/v1/auth/login', data);
      if (res.data?.requires2FA) {
        setTwoFactorToken(res.data.twoFactorToken);
        setTwoFactorEmail(res.data.email || data.email);
        setOtpCode('');
        setSuccessMsg(res.data.message || 'A 6-digit verification code has been sent to your email.');
        setMode('2fa');
        return;
      }
      const user = res.data.data.user;
      const token = res.data.data.token;
      login(user, token);
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Login failed. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  const handleForgotSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');
    if (!forgotEmail.trim()) {
      setErrorMsg('Please enter your corporate email address.');
      return;
    }
    setLoading(true);
    try {
      const res = await axios.post('/api/v1/auth/forgot-password', { email: forgotEmail.trim() });
      setSuccessMsg(res.data?.message || 'Password reset link has been sent to your email.');
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Failed to send password reset email.');
    } finally {
      setLoading(false);
    }
  };

  const handleResetSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');
    if (newPassword.length < 6) {
      setErrorMsg('Password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setErrorMsg('Passwords do not match.');
      return;
    }
    setLoading(true);
    try {
      const res = await axios.post('/api/v1/auth/reset-password', {
        token: resetToken,
        password: newPassword
      });
      setSuccessMsg(res.data?.message || 'Password reset completed successfully.');
      setNewPassword('');
      setConfirmPassword('');
      window.history.replaceState({}, document.title, window.location.pathname);
      setMode('login');
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Invalid or expired reset link.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerify2FA = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');
    if (!/^\d{6}$/.test(otpCode.trim())) {
      setErrorMsg('Please enter the 6-digit verification code.');
      return;
    }
    setLoading(true);
    try {
      const res = await axios.post('/api/v1/auth/verify-2fa', {
        twoFactorToken,
        otp: otpCode.trim()
      });
      const user = res.data.data.user;
      const token = res.data.data.token;
      login(user, token);
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Invalid or expired verification code.');
    } finally {
      setLoading(false);
    }
  };

  const handleResend2FA = async () => {
    setErrorMsg('');
    setSuccessMsg('');
    setLoading(true);
    try {
      const res = await axios.post('/api/v1/auth/resend-2fa', { twoFactorToken });
      if (res.data?.twoFactorToken) {
        setTwoFactorToken(res.data.twoFactorToken);
      }
      setSuccessMsg(res.data?.message || 'A new 6-digit verification code has been sent.');
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Failed to resend verification code.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full relative flex flex-col lg:flex-row bg-gradient-to-br from-sky-50 via-white to-blue-50 font-sans text-slate-900 selection:bg-blue-500 selection:text-white overflow-hidden">

      {/* LEFT SIDE: Bright Sky + Dubai Skyline Vector Showcase (Desktop) */}
      <div className="hidden lg:flex relative lg:w-[56%] xl:w-[58%] bg-gradient-to-b from-sky-100/90 via-sky-200/70 to-blue-500/80 flex-col justify-center px-12 xl:px-16 py-12 overflow-hidden min-h-screen">

        {/* Left-to-right soft white fade so text is always super crisp */}
        <div className="absolute inset-0 bg-gradient-to-r from-white/90 via-white/55 to-transparent z-[1] pointer-events-none" />

        {/* Architectural Dubai / Burj Khalifa Skyline SVG */}
        <svg
          className="absolute bottom-8 right-0 w-[92%] h-[78%] text-sky-600/20 pointer-events-none z-0"
          viewBox="0 0 900 700"
          fill="none"
          preserveAspectRatio="xMaxYMax slice"
        >
          <defs>
            <linearGradient id="towerGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#0284c7" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#1d4ed8" stopOpacity="0.75" />
            </linearGradient>
            <linearGradient id="waterGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#1d4ed8" stopOpacity="0.85" />
            </linearGradient>
          </defs>
          {/* Side skyscrapers */}
          <rect x="190" y="390" width="42" height="190" rx="3" fill="url(#towerGrad)" opacity="0.55" />
          <rect x="242" y="340" width="48" height="240" rx="4" fill="url(#towerGrad)" opacity="0.65" />
          <rect x="300" y="410" width="38" height="170" rx="3" fill="url(#towerGrad)" opacity="0.5" />
          <rect x="350" y="300" width="52" height="280" rx="4" fill="url(#towerGrad)" opacity="0.7" />
          <rect x="415" y="365" width="45" height="215" rx="3" fill="url(#towerGrad)" opacity="0.6" />
          {/* Burj Khalifa silhouette */}
          <path
            d="M540 580 L540 430 L552 430 L552 340 L562 340 L562 245 L571 245 L571 140 L578 140 L580 35 L582 140 L589 140 L589 245 L598 245 L598 340 L608 340 L608 430 L620 430 L620 580 Z"
            fill="url(#towerGrad)"
          />
          {/* Right skyscrapers */}
          <rect x="640" y="325" width="56" height="255" rx="4" fill="url(#towerGrad)" opacity="0.72" />
          <rect x="708" y="280" width="50" height="300" rx="4" fill="url(#towerGrad)" opacity="0.65" />
          <rect x="770" y="355" width="58" height="225" rx="4" fill="url(#towerGrad)" opacity="0.58" />
          <rect x="838" y="400" width="44" height="180" rx="3" fill="url(#towerGrad)" opacity="0.5" />
          {/* Waterfront */}
          <rect x="0" y="575" width="900" height="125" fill="url(#waterGrad)" />
        </svg>

        {/* Bottom Blue Flowing Waves */}
        <svg className="absolute bottom-0 left-0 w-full h-44 pointer-events-none z-[2]" viewBox="0 0 1440 320" preserveAspectRatio="none">
          <path fill="#1d4ed8" fillOpacity="0.85" d="M0,192L80,208C160,224,320,256,480,245.3C640,235,800,181,960,176C1120,171,1280,213,1360,234.7L1440,256L1440,320L0,320Z" />
          <path fill="#2563eb" fillOpacity="0.92" d="M0,240L90,229.3C180,219,360,197,540,202.7C720,208,900,240,1080,245.3C1260,251,1350,229,1440,213.3L1440,320L0,320Z" />
        </svg>

        {/* Curved White Divider Wave on Right Edge */}
        <svg className="absolute top-0 right-0 h-full w-40 text-white pointer-events-none z-[3]" viewBox="0 0 160 900" preserveAspectRatio="none">
          <path fill="currentColor" fillOpacity="0.55" d="M120,0 C30,220 20,620 110,900 L160,900 L160,0 Z" />
          <path fill="currentColor" d="M145,0 C70,240 65,640 135,900 L160,900 L160,0 Z" />
        </svg>

        {/* Foreground Content */}
        <div className="relative z-10 max-w-md space-y-6">
          {/* <div>
                    <h2 className="text-xl font-black text-slate-900 tracking-tight leading-none">EVG CRM</h2>
                    <span className="text-[11px] font-bold uppercase tracking-widest text-blue-600">Lead to Success</span>
                    <div className="w-10 h-0.5 bg-blue-500/60 mt-2 rounded-full" />
                  </div> */}

          <div>
            <h1 className="text-4xl xl:text-[42px] font-extrabold text-slate-900 tracking-tight leading-tight">
              Welcome Back!
            </h1>
            <p className="text-slate-600 text-sm xl:text-base mt-3 leading-relaxed">
              Sign in to your EVG CRM account and continue managing leads, cases and grow your business.
            </p>
          </div>

          {/* White Frosted Feature Pills */}
          <div className="space-y-3 pt-2">
            <div className="flex items-center gap-3.5 p-3 rounded-2xl bg-white/85 backdrop-blur-md border border-white shadow-[0_8px_24px_rgba(15,23,42,0.06)]">
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-sky-500 to-blue-600 text-white flex items-center justify-center shadow-sm shrink-0">
                <Rocket className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-slate-900 leading-snug">Smart Lead Management</h4>
                <p className="text-xs text-slate-500 leading-tight mt-0.5">Track, manage and convert leads efficiently.</p>
              </div>
            </div>

            <div className="flex items-center gap-3.5 p-3 rounded-2xl bg-white/85 backdrop-blur-md border border-white shadow-[0_8px_24px_rgba(15,23,42,0.06)]">
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-sky-500 to-blue-600 text-white flex items-center justify-center shadow-sm shrink-0">
                <Shield className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-slate-900 leading-snug">Secure &amp; Reliable</h4>
                <p className="text-xs text-slate-500 leading-tight mt-0.5">Your data is protected with enterprise-grade security.</p>
              </div>
            </div>

            <div className="flex items-center gap-3.5 p-3 rounded-2xl bg-white/85 backdrop-blur-md border border-white shadow-[0_8px_24px_rgba(15,23,42,0.06)]">
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-sky-500 to-blue-600 text-white flex items-center justify-center shadow-sm shrink-0">
                <TrendingUp className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-slate-900 leading-snug">Real-time Insights</h4>
                <p className="text-xs text-slate-500 leading-tight mt-0.5">Get real-time reports and insights to make better decisions.</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* RIGHT SIDE: Floating Login Card */}
      <div className="relative flex-1 flex flex-col justify-center items-center px-4 py-8 sm:p-10 bg-white lg:bg-gradient-to-br lg:from-white lg:to-sky-50/40 min-h-screen">

        {/* Mobile-only subtle top glow */}
        <div className="lg:hidden absolute -top-20 -right-20 w-72 h-72 bg-sky-200/40 rounded-full blur-3xl pointer-events-none" />
        <div className="lg:hidden absolute -bottom-20 -left-20 w-72 h-72 bg-blue-200/40 rounded-full blur-3xl pointer-events-none" />

        {/* Center Login Card Container */}
        <div className="w-full max-w-md relative z-10">
          <div className="bg-white rounded-3xl shadow-[0_20px_60px_rgba(15,23,42,0.08)] border border-slate-100 p-6 sm:p-9 transition-all">

            {/* Card Header & Brand Logo */}
            <div className="flex flex-col items-center text-center mb-8">
              <div className="h-16 w-full flex items-center justify-center mb-4">
                <img
                  src={brandLogo && !logoError ? getImageUrl(brandLogo) : globe}
                  alt="EVG CRM Logo"
                  className={
                    brandLogo && !logoError
                      ? 'h-16 w-16 object-contain animate-[globeLeftRight_3.5s_ease-in-out_infinite] hover:[animation-play-state:paused]'
                      : 'w-16 h-16 rounded-full object-contain shadow-inner animate-[globeLeftRight_3.5s_ease-in-out_infinite] hover:[animation-play-state:paused]'
                  }
                  onError={() => setLogoError(true)}
                />
              </div>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                {mode === 'login' && 'EVG CRM Portal'}
                {mode === 'forgot' && 'Forgot Password'}
                {mode === 'reset' && 'Reset Password'}
                {mode === '2fa' && 'Two-Factor Verification'}
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 mt-1.5">
                {mode === 'login' && 'Sign in to your corporate workspace'}
                {mode === 'forgot' && 'Enter your email to receive a password reset link'}
                {mode === 'reset' && 'Enter your new password below'}
                {mode === '2fa' && `Enter the 6-digit code sent to ${twoFactorEmail || 'your email'}`}
              </p>
            </div>

            {/* Error Notification */}
            {errorMsg && (
              <div className="mb-6 p-3.5 bg-red-50 border border-red-200 text-red-700 text-xs sm:text-sm rounded-xl flex items-start gap-2.5 animate-fadeIn">
                <span className="shrink-0 text-red-500 font-bold">⚠️</span>
                <span>{errorMsg}</span>
              </div>
            )}

            {/* Success Notification */}
            {successMsg && (
              <div className="mb-6 p-3.5 bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs sm:text-sm rounded-xl flex items-start gap-2.5 animate-fadeIn">
                <span className="shrink-0 text-emerald-600 font-bold">✓</span>
                <span>{successMsg}</span>
              </div>
            )}

            {mode === 'forgot' && (
              <form onSubmit={handleForgotSubmit} className="space-y-5">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                    Corporate Email Address
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-blue-600">
                      <Mail className="w-4 h-4" />
                    </div>
                    <input
                      type="email"
                      value={forgotEmail}
                      onChange={(e) => setForgotEmail(e.target.value)}
                      placeholder="name@evgcrm.com"
                      required
                      className="w-full pl-10 pr-4 py-3 bg-slate-50/70 border border-slate-200 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:ring-2 focus:border-blue-500 focus:ring-blue-100 transition-all"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3.5 px-4 bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white font-semibold rounded-xl shadow-lg shadow-blue-500/25 flex items-center justify-center gap-2 transition-all disabled:opacity-70 disabled:cursor-not-allowed cursor-pointer"
                >
                  {loading ? (
                    <>
                      <div className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full" />
                      <span>Sending Reset Link...</span>
                    </>
                  ) : (
                    <>
                      <span>Send Reset Link</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setErrorMsg('');
                    setSuccessMsg('');
                    setMode('login');
                  }}
                  className="w-full py-2 text-xs sm:text-sm font-semibold text-slate-600 hover:text-blue-600 flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Back to Sign In</span>
                </button>
              </form>
            )}

            {mode === 'reset' && (
              <form onSubmit={handleResetSubmit} className="space-y-5">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                    New Password
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-blue-600">
                      <Lock className="w-4 h-4" />
                    </div>
                    <input
                      type="password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Minimum 6 characters"
                      required
                      className="w-full pl-10 pr-4 py-3 bg-slate-50/70 border border-slate-200 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:ring-2 focus:border-blue-500 focus:ring-blue-100 transition-all"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                    Confirm New Password
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-blue-600">
                      <Lock className="w-4 h-4" />
                    </div>
                    <input
                      type="password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Re-enter new password"
                      required
                      className="w-full pl-10 pr-4 py-3 bg-slate-50/70 border border-slate-200 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:ring-2 focus:border-blue-500 focus:ring-blue-100 transition-all"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3.5 px-4 bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white font-semibold rounded-xl shadow-lg shadow-blue-500/25 flex items-center justify-center gap-2 transition-all disabled:opacity-70 disabled:cursor-not-allowed cursor-pointer"
                >
                  {loading ? (
                    <>
                      <div className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full" />
                      <span>Resetting Password...</span>
                    </>
                  ) : (
                    <>
                      <span>Reset Password</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setErrorMsg('');
                    setSuccessMsg('');
                    window.history.replaceState({}, document.title, window.location.pathname);
                    setMode('login');
                  }}
                  className="w-full py-2 text-xs sm:text-sm font-semibold text-slate-600 hover:text-blue-600 flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Back to Sign In</span>
                </button>
              </form>
            )}

            {mode === '2fa' && (
              <form onSubmit={handleVerify2FA} className="space-y-5">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                    6-Digit Verification Code
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-blue-600">
                      <ShieldCheck className="w-4 h-4" />
                    </div>
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      value={otpCode}
                      onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
                      placeholder="••••••"
                      required
                      className="w-full pl-10 pr-4 py-3 bg-slate-50/70 border border-slate-200 rounded-xl text-center text-lg font-bold tracking-[0.5em] text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:ring-2 focus:border-blue-500 focus:ring-blue-100 transition-all"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3.5 px-4 bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white font-semibold rounded-xl shadow-lg shadow-blue-500/25 flex items-center justify-center gap-2 transition-all disabled:opacity-70 disabled:cursor-not-allowed cursor-pointer"
                >
                  {loading ? (
                    <>
                      <div className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full" />
                      <span>Verifying...</span>
                    </>
                  ) : (
                    <>
                      <span>Verify &amp; Sign In</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>

                <div className="flex items-center justify-between text-xs sm:text-sm pt-1">
                  <button
                    type="button"
                    disabled={loading}
                    onClick={handleResend2FA}
                    className="font-semibold text-blue-600 hover:text-blue-700 transition-colors cursor-pointer disabled:opacity-50"
                  >
                    Resend Code
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setErrorMsg('');
                      setSuccessMsg('');
                      setTwoFactorToken('');
                      setOtpCode('');
                      setMode('login');
                    }}
                    className="font-semibold text-slate-600 hover:text-blue-600 flex items-center gap-1 transition-colors cursor-pointer"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    <span>Back to Sign In</span>
                  </button>
                </div>
              </form>
            )}

            {/* Login Form */}
            {mode === 'login' && (
              <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" autoComplete="off">

                {/* Field 1: Email Address */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Email Address
                  </label>
                  <div className="relative group">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400 group-focus-within:text-blue-600 transition-colors">
                      <Mail className="w-4 h-4" />
                    </div>
                    <input
                      id="email"
                      type="email"
                      {...register('email')}
                      placeholder="Enter your email address"
                      className={`w-full pl-10 pr-4 py-3 bg-slate-50/90 border rounded-2xl text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:ring-2 transition-all ${errors.email
                        ? 'border-red-400 ring-2 ring-red-100'
                        : 'border-slate-200/80 focus:border-blue-500 focus:ring-blue-100'
                        }`}
                    />
                  </div>
                  {errors.email && (
                    <p className="mt-1.5 text-xs text-red-500 font-medium">{errors.email.message}</p>
                  )}
                </div>

                {/* Field 2: Password */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Password
                  </label>
                  <div className="relative group">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400 group-focus-within:text-blue-600 transition-colors">
                      <Lock className="w-4 h-4" />
                    </div>
                    <input
                      id="password"
                      type={showPassword ? 'text' : 'password'}
                      {...register('password')}
                      placeholder="Enter your password"
                      className={`w-full pl-10 pr-11 py-3 bg-slate-50/90 border rounded-2xl text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:ring-2 transition-all ${errors.password
                        ? 'border-red-400 ring-2 ring-red-100'
                        : 'border-slate-200/80 focus:border-blue-500 focus:ring-blue-100'
                        }`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  {errors.password && (
                    <p className="mt-1.5 text-xs text-red-500 font-medium">{errors.password.message}</p>
                  )}
                </div>

                {/* Options Row: Remember Me & Forgot Password */}
                <div className="flex items-center justify-between text-xs sm:text-sm pt-0.5">
                  <label className="flex items-center gap-2 cursor-pointer text-slate-600 select-none">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="w-4 h-4 rounded text-blue-600 border-slate-300 focus:ring-blue-500 accent-blue-600"
                    />
                    <span>Remember me</span>
                  </label>
                  <a
                    href="#forgot-password"
                    onClick={(e) => {
                      e.preventDefault();
                      setErrorMsg('');
                      setSuccessMsg('');
                      setMode('forgot');
                    }}
                    className="font-semibold text-blue-600 hover:text-blue-700 transition-colors"
                  >
                    Forgot Password?
                  </a>
                </div>

                {/* Main Submit Button */}
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3.5 px-4 bg-gradient-to-r from-sky-500 via-blue-600 to-blue-700 hover:from-sky-600 hover:to-blue-800 text-white font-semibold rounded-full shadow-[0_10px_25px_-5px_rgba(37,99,235,0.45)] flex items-center justify-center gap-2 transition-all hover:scale-[1.01] active:scale-[0.99] disabled:opacity-70 disabled:cursor-not-allowed cursor-pointer"
                >
                  {loading ? (
                    <>
                      <div className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full" />
                      <span>Authenticating...</span>
                    </>
                  ) : (
                    <>
                      <span>Sign In</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>

              </form>
            )}

            {/* Divider */}
            <div className="relative my-6">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-slate-100" />
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-white px-3 text-slate-400 font-medium">or</span>
              </div>
            </div>



            {/* Footer Support Text */}
            <p className="text-center text-xs text-slate-500 mt-6">
              Don't have an account?{' '}
              <a
                href="#admin"
                onClick={(e) => {
                  e.preventDefault();
                  setErrorMsg('Please contact your administrator at admin@evgcrm.com to register a new user account.');
                }}
                className="font-semibold text-blue-600 hover:text-blue-700 transition-colors"
              >
                Contact Administrator
              </a>
            </p>

          </div>
        </div>



      </div>

    </div>
  );
};

export default Login;


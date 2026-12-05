'use client';

import Link from 'next/link';
import { useState, type FormEvent } from 'react';
import { BrandMark } from '@/components/ui/brand-mark';
import { Icon } from '@/components/ui/icon';
import { authService } from '@/services/auth.service';

export function AuthForm({ mode }: { mode: 'login' | 'register' }) {
  const isRegister = mode === 'register';
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setError('');
    const formData = new FormData(event.currentTarget);
    try {
      if (isRegister) {
        await authService.register({
          name: String(formData.get('name') ?? ''),
          email: String(formData.get('email') ?? ''),
          password: String(formData.get('password') ?? ''),
        });
      } else {
        await authService.login({
          email: String(formData.get('email') ?? ''),
          password: String(formData.get('password') ?? ''),
        });
      }
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Something went wrong. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return <div className="auth-layout">
    <section className="auth-story"><BrandMark /><div className="auth-story-copy"><span className="eyebrow eyebrow-dark">A BETTER WAY TO BOX</span><h1>Train sharp.<br />Think <span>faster.</span></h1><p>Your corner for better boxing — smart training, honest progress, and a coach in your pocket.</p><div className="auth-story-note"><span className="story-line" /><span>Built for the work between the rounds.</span></div></div><span className="auth-story-foot">PUNCHIQ · TRAIN WITH PURPOSE</span><div className="auth-story-glove" aria-hidden="true">P</div></section>
    <section className="auth-form-side"><div className="auth-form-wrap"><div className="auth-mobile-brand"><BrandMark /></div><div className="auth-heading"><span className="eyebrow">{isRegister ? 'START YOUR JOURNEY' : 'WELCOME BACK'}</span><h2>{isRegister ? 'Your corner is ready.' : 'Good to have you back.'}</h2><p>{isRegister ? 'Create your account and take the first round.' : 'Log in to pick up where you left off.'}</p></div>
      <form className="auth-form" onSubmit={handleSubmit}>
        {isRegister && <label className="field-label">Your name<input autoComplete="name" name="name" placeholder="Jordan Davis" required /></label>}
        <label className="field-label">Email address<input autoComplete="email" name="email" placeholder="you@example.com" required type="email" /></label>
        <label className="field-label">Password<input autoComplete={isRegister ? 'new-password' : 'current-password'} minLength={8} name="password" placeholder="At least 8 characters" required type="password" /></label>
        {!isRegister && <div className="auth-form-meta"><label className="remember-label"><input type="checkbox" /> Remember me</label><span className="muted-label">Keep your account secure</span></div>}
        {error && <div className="form-error" role="alert"><Icon name="activity" size={17} />{error}</div>}
        <button className="button button-dark button-wide auth-submit" disabled={submitting} type="submit">{submitting ? 'Please wait…' : isRegister ? 'Create your account' : 'Log in'} {!submitting && <Icon name="arrowRight" size={17} />}</button>
      </form>
      <div className="auth-switch">{isRegister ? 'Already have an account?' : 'New to PunchIQ?'} <Link href={isRegister ? '/login' : '/register'}>{isRegister ? 'Log in' : 'Create an account'}</Link></div>
      <p className="auth-disclaimer">By continuing, you agree to train with intention. Your account data stays yours.</p>
    </div></section>
  </div>;
}

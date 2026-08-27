'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import styles from '@/styles/login.module.css';

export default function LoginPage() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  // Check if already logged in, redirect to dashboard if yes
  useEffect(() => {
    const checkSession = async () => {
      try {
        const res = await fetch('/api/auth/session');
        if (res.ok) {
          router.push('/');
        }
      } catch (err) {
        // Ignore session check errors
      }
    };
    checkSession();
  }, [router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !password) {
      setError('請填寫帳號與密碼');
      return;
    }

    try {
      setLoading(true);
      setError('');

      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: username.trim(),
          password,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || '登入失敗，請檢查帳號密碼');
      }

      router.push('/');
    } catch (err: any) {
      setError(err.message || '連線錯誤，請稍後再試');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={`${styles.loginContainer} aurora-bg`}>
      <div className={styles.starryOverlay} />

      <div className={`${styles.loginCard} glass`}>
        <h2 className={styles.logoTitle}>
          <span>Trip</span>
          <img src="/logo-puppy.png" className={styles.logoIcon} alt="Logo Puppy" />
          <span>Puppy</span>
        </h2>
        <p className={styles.logoSub}>2026 荷蘭芬蘭冬季探索之旅</p>

        {error && (
          <div className={styles.errorAlert}>
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <circle cx="12" cy="12" r="10" />
              <line x1="12" y1="8" x2="12" y2="12" />
              <line x1="12" y1="16" x2="12.01" y2="16" />
            </svg>
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className={styles.formGroup}>
            <label htmlFor="username">使用者帳號 (User)</label>
            <div className={styles.inputWrapper}>
              <input
                type="text"
                id="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="輸入 vada 或 fang"
                className={styles.inputField}
                autoComplete="username"
                required
              />
            </div>
          </div>

          <div className={styles.formGroup}>
            <label htmlFor="password">登入密碼 (Password)</label>
            <div className={styles.inputWrapper}>
              <input
                type="password"
                id="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="密碼"
                className={styles.inputField}
                autoComplete="current-password"
                required
              />
            </div>
          </div>

          <button
            type="submit"
            className={styles.submitButton}
            disabled={loading}
          >
            {loading ? '登入中...' : '進入旅程規劃'}
          </button>
        </form>

        <div className={styles.usersHint}>
          編輯帳號請輸入 <code>vada</code> 或 <code>fang</code><br />
        </div>
      </div>
    </div>
  );
}

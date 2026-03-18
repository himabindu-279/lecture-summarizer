import { useState } from 'react';
import { BookOpenText, Mail, Lock, User, ArrowRight } from 'lucide-react';

export interface UserData {
  name: string;
  email: string;
  mobile: string;
  address: string;
}

interface LandingProps {
  onLoginSuccess: (user: UserData) => void;
}

type Page = 'home' | 'login' | 'signup';

type StoredUser = UserData & { password: string };

const USERS_STORAGE_KEY = 'lectureai_users';

function getStoredUsers(): StoredUser[] {
  const raw = localStorage.getItem(USERS_STORAGE_KEY);

  if (!raw) {
    return [];
  }

  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveStoredUsers(users: StoredUser[]): void {
  localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(users));
}

function normalizeEmail(emailValue: string): string {
  return emailValue.trim().toLowerCase();
}

function isValidEmail(emailValue: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(emailValue);
}

function isValidMobile(mobileValue: string): boolean {
  const digits = mobileValue.replace(/\D/g, '');
  return digits.length >= 10;
}

export function Landing({ onLoginSuccess }: LandingProps) {
  const [currentPage, setCurrentPage] = useState<Page>('home');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [mobile, setMobile] = useState('');
  const [address, setAddress] = useState('');
  const [error, setError] = useState('');

  function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setError('');

    const normalizedEmail = normalizeEmail(email);

    if (!normalizedEmail || !password.trim()) {
      setError('Please fill in all fields');
      return;
    }

    if (!isValidEmail(normalizedEmail)) {
      setError('Please enter a valid email');
      return;
    }

    const users = getStoredUsers();
    const matchedUser = users.find((storedUser) => storedUser.email === normalizedEmail);

    if (!matchedUser) {
      setError('Account not found. Please sign up first.');
      return;
    }

    if (matchedUser.password !== password) {
      setError('Incorrect password.');
      return;
    }

    const userData: UserData = {
      name: matchedUser.name,
      email: matchedUser.email,
      mobile: matchedUser.mobile,
      address: matchedUser.address,
    };

    localStorage.setItem('lectureai_user', JSON.stringify(userData));
    onLoginSuccess(userData);
  }

  function handleSignup(e: React.FormEvent) {
    e.preventDefault();
    setError('');

    const normalizedEmail = normalizeEmail(email);

    if (!name.trim() || !normalizedEmail || !password.trim() || !mobile.trim() || !address.trim()) {
      setError('Please fill in all fields');
      return;
    }

    if (!isValidEmail(normalizedEmail)) {
      setError('Please enter a valid email');
      return;
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters');
      return;
    }

    if (!isValidMobile(mobile)) {
      setError('Please enter a valid mobile number');
      return;
    }

    const users = getStoredUsers();
    const alreadyExists = users.some((storedUser) => storedUser.email === normalizedEmail);

    if (alreadyExists) {
      setError('An account with this email already exists. Please login.');
      return;
    }

    const storedUser: StoredUser = {
      name: name.trim(),
      email: normalizedEmail,
      mobile: mobile.trim(),
      address: address.trim(),
      password,
    };

    saveStoredUsers([storedUser, ...users]);

    const userData: UserData = {
      name: storedUser.name,
      email: storedUser.email,
      mobile: storedUser.mobile,
      address: storedUser.address,
    };

    localStorage.setItem('lectureai_user', JSON.stringify(userData));
    onLoginSuccess(userData);
  }

  if (currentPage === 'home') {
    return (
      <div className="landing-shell">
        <header className="landing-header">
          <div className="landing-brand">
            <div className="landing-logo">
              <BookOpenText size={28} />
            </div>
            <span>LectureAI</span>
          </div>
          <div className="landing-nav">
            <button className="auth-btn secondary" onClick={() => setCurrentPage('login')}>
              Login
            </button>
            <button className="auth-btn primary" onClick={() => setCurrentPage('signup')}>
              Sign Up
            </button>
          </div>
        </header>

        <main className="landing-main">
          <section className="landing-hero">
            <h1>Transform Your Lectures into Smart Notes</h1>
            <p>
              Upload videos, audio files, URLs, or paste text. Get AI-powered summaries, structured study notes,
              key terms, and PDF exports—all in your preferred language.
            </p>

            <div className="hero-features">
              <div className="feature-card">
                <div className="feature-icon">📚</div>
                <h3>AI Summarization</h3>
                <p>Get concise, accurate summaries of your lectures</p>
              </div>
              <div className="feature-card">
                <div className="feature-icon">⚡</div>
                <h3>Fast Processing</h3>
                <p>Process lectures instantly with deep learning</p>
              </div>
              <div className="feature-card">
                <div className="feature-icon">🌍</div>
                <h3>Multilingual</h3>
                <p>Generate notes in 7+ languages</p>
              </div>
              <div className="feature-card">
                <div className="feature-icon">📄</div>
                <h3>PDF Export</h3>
                <p>Download professional PDF documents</p>
              </div>
            </div>

            <button className="cta-button" onClick={() => setCurrentPage('signup')}>
              Get Started Free <ArrowRight size={18} />
            </button>
          </section>
        </main>
      </div>
    );
  }

  if (currentPage === 'login') {
    return (
      <div className="auth-shell">
        <header className="auth-header">
          <div className="auth-brand">
            <div className="auth-logo">
              <BookOpenText size={24} />
            </div>
            <span>LectureAI</span>
          </div>
          <button className="auth-back" onClick={() => setCurrentPage('home')}>
            ← Back
          </button>
        </header>

        <div className="auth-container">
          <div className="auth-box">
            <h2>Welcome Back</h2>
            <p>Login to continue to LectureAI</p>

            <form onSubmit={handleLogin}>
              <div className="form-group">
                <label>Email</label>
                <div className="input-wrapper">
                  <Mail size={18} />
                  <input
                    type="email"
                    placeholder="your@email.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
              </div>

              <div className="form-group">
                <label>Password</label>
                <div className="input-wrapper">
                  <Lock size={18} />
                  <input
                    type="password"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                </div>
              </div>

              {error && <p className="error-message">{error}</p>}

              <button type="submit" className="submit-button">
                Login
              </button>
            </form>

            <p className="auth-footer">
              Don't have an account?{' '}
              <button className="link-button" onClick={() => setCurrentPage('signup')}>
                Sign up
              </button>
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="auth-shell">
      <header className="auth-header">
        <div className="auth-brand">
          <div className="auth-logo">
            <BookOpenText size={24} />
          </div>
          <span>LectureAI</span>
        </div>
        <button className="auth-back" onClick={() => setCurrentPage('home')}>
          ← Back
        </button>
      </header>

      <div className="auth-container">
        <div className="auth-box">
          <h2>Create Account</h2>
          <p>Join LectureAI to start taking smart notes</p>

          <form onSubmit={handleSignup}>
            <div className="form-group">
              <label>Full Name</label>
              <div className="input-wrapper">
                <User size={18} />
                <input
                  type="text"
                  placeholder="Your Name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>
            </div>

            <div className="form-group">
              <label>Email</label>
              <div className="input-wrapper">
                <Mail size={18} />
                <input
                  type="email"
                  placeholder="your@email.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
            </div>

            <div className="form-group">
              <label>Mobile Number</label>
              <div className="input-wrapper">
                <input
                  type="tel"
                  placeholder="+1234567890"
                  value={mobile}
                  onChange={(e) => setMobile(e.target.value)}
                />
              </div>
            </div>

            <div className="form-group">
              <label>Address</label>
              <div className="input-wrapper">
                <input
                  type="text"
                  placeholder="123 Main St, City, Country"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                />
              </div>
            </div>

            <div className="form-group">
              <label>Password</label>
              <div className="input-wrapper">
                <Lock size={18} />
                <input
                  type="password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>
            </div>

            {error && <p className="error-message">{error}</p>}

            <button type="submit" className="submit-button">
              Create Account
            </button>
          </form>

          <p className="auth-footer">
            Already have an account?{' '}
            <button className="link-button" onClick={() => setCurrentPage('login')}>
              Login
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}

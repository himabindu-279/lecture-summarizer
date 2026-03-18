import { useEffect, useMemo, useState } from 'react';
import {
  BookOpenText,
  Download,
  FileAudio,
  FileText,
  Globe,
  Languages,
  Link2,
  LoaderCircle,
  LogOut,
  Sparkles,
  Upload,
  Video,
  User,
} from 'lucide-react';
import { Landing, type UserData } from './components/Landing';
import { Profile } from './components/Profile';
import { downloadPdf, fetchHistory, fetchLecture, processLecture, type HistoryItem, type LectureResult, type SourceType } from './lib/api';

const languageOptions = [
  { label: 'English', value: 'English', tag: 'GB' },
  { label: 'Hindi', value: 'Hindi', tag: 'IN' },
  { label: 'Telugu', value: 'Telugu', tag: 'IN' },
  { label: 'Tamil', value: 'Tamil', tag: 'IN' },
  { label: 'Español', value: 'Spanish', tag: 'ES' },
  { label: 'Français', value: 'French', tag: 'FR' },
  { label: 'Deutsch', value: 'German', tag: 'DE' },
  { label: 'Italiano', value: 'Italian', tag: 'IT' },
  { label: 'Português', value: 'Portuguese', tag: 'PT' },
  { label: 'Русский', value: 'Russian', tag: 'RU' },
  { label: 'العربية', value: 'Arabic', tag: 'AR' },
  { label: '中文', value: 'Chinese', tag: 'CN' },
  { label: '日本語', value: 'Japanese', tag: 'JP' },
  { label: '한국어', value: 'Korean', tag: 'KR' },
];

const tabs = ['Summary', 'Structured Notes', 'Keywords'] as const;

function formatRelativeDate(dateString: string): string {
  const date = new Date(dateString);
  const diff = Date.now() - date.getTime();
  const hours = Math.floor(diff / (1000 * 60 * 60));

  if (hours < 1) {
    return 'just now';
  }

  if (hours < 24) {
    return `${hours} hour${hours === 1 ? '' : 's'} ago`;
  }

  const days = Math.floor(hours / 24);
  return `${days} day${days === 1 ? '' : 's'} ago`;
}

function isValidHttpUrl(value: string): boolean {
  try {
    const parsed = new URL(value.trim());
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export default function App() {
  // Auth state
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [user, setUser] = useState<UserData | null>(null);
  const [showProfile, setShowProfile] = useState(false);
  const [showLanguageModal, setShowLanguageModal] = useState(false);

  // Main app state
  const [sourceType, setSourceType] = useState<SourceType>('file');
  const [selectedLanguage, setSelectedLanguage] = useState('English');
  const [selectedTab, setSelectedTab] = useState<(typeof tabs)[number]>('Summary');
  const [urlValue, setUrlValue] = useState('');
  const [textValue, setTextValue] = useState('');
  const [titleValue, setTitleValue] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [result, setResult] = useState<LectureResult | null>(null);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  // Check for stored auth on mount
  useEffect(() => {
    const stored = localStorage.getItem('lectureai_user');
    const registeredUsersRaw = localStorage.getItem('lectureai_users');

    if (stored) {
      try {
        const userData: UserData = JSON.parse(stored);

        if (registeredUsersRaw) {
          const registeredUsers = JSON.parse(registeredUsersRaw);
          const exists = Array.isArray(registeredUsers)
            && registeredUsers.some(
              (registered) => registered && typeof registered.email === 'string'
                && registered.email.toLowerCase() === userData.email.toLowerCase(),
            );

          if (!exists) {
            localStorage.removeItem('lectureai_user');
            return;
          }
        }

        setUser(userData);
        setIsLoggedIn(true);
      } catch {
        localStorage.removeItem('lectureai_user');
      }
    }
  }, []);

  useEffect(() => {
    fetchHistory().then(setHistory).catch(() => undefined);
  }, []);

  useEffect(() => {
    setErrorMessage('');

    if (sourceType !== 'url') {
      setUrlValue('');
    }

    if (sourceType !== 'text') {
      setTextValue('');
    }

    if (sourceType !== 'file') {
      setSelectedFile(null);
    }
  }, [sourceType]);

  async function handleHistorySelect(id: string) {
    setErrorMessage('');

    try {
      const lecture = await fetchLecture(id);
      setResult(lecture);
      setSelectedTab('Summary');
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Unable to load lecture details.');
    }
  }

  const sourceLabel = useMemo(() => {
    if (sourceType === 'url') {
      return urlValue || 'Paste a lecture URL';
    }

    if (sourceType === 'text') {
      return titleValue || 'Pasted lecture text';
    }

    return selectedFile?.name || 'Upload lecture file';
  }, [selectedFile?.name, sourceType, titleValue, urlValue]);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage('');

    if (sourceType === 'url') {
      const normalizedUrl = urlValue.trim();

      if (!normalizedUrl) {
        setErrorMessage('Please paste a lecture URL.');
        return;
      }

      if (!isValidHttpUrl(normalizedUrl)) {
        setErrorMessage('Please enter a valid URL that starts with http:// or https://.');
        return;
      }
    }

    if (sourceType === 'file' && !selectedFile) {
      setErrorMessage('Please choose a lecture file to upload.');
      return;
    }

    if (sourceType === 'text' && textValue.trim().length < 20) {
      setErrorMessage('Please paste more lecture text (at least 20 characters).');
      return;
    }

    if (!titleValue.trim()) {
      setErrorMessage('Please enter a lecture title.');
      return;
    }

    setIsLoading(true);

    try {
      const lecture = await processLecture({
        sourceType,
        file: sourceType === 'file' ? selectedFile : null,
        url: sourceType === 'url' ? urlValue.trim() : undefined,
        text: sourceType === 'text' ? textValue.trim() : undefined,
        title: titleValue.trim(),
        language: selectedLanguage,
      });

      setResult(lecture);
      setSelectedTab('Summary');

      const nextHistory = [lecture, ...history].slice(0, 5).map((item) => ({
        id: item.id,
        title: item.title,
        sourceLabel: item.sourceLabel,
        createdAt: item.createdAt,
        language: item.language,
      }));

      setHistory(nextHistory);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Something went wrong.');
    } finally {
      setIsLoading(false);
    }
  }

  // Show landing page if not logged in
  if (!isLoggedIn) {
    return (
      <Landing
        onLoginSuccess={(userData) => {
          setUser(userData);
          setIsLoggedIn(true);
        }}
      />
    );
  }

  // Main app for logged-in users
  return (
    <div className="shell">
      <header className="topbar">
        <div className="brand">
          <div className="brand-mark">
            <BookOpenText size={20} />
          </div>
          <div>
            <h1>LectureAI</h1>
            <p>Smart Notes Generator</p>
          </div>
        </div>
        <div className="topbar-right">
          <button type="button" className="lang-button" onClick={() => setShowLanguageModal(!showLanguageModal)}>
            <Globe size={16} />
            {selectedLanguage}
          </button>
          <button type="button" className="profile-button" onClick={() => setShowProfile(!showProfile)}>
            <User size={18} />
            {user?.name}
          </button>
        </div>
      </header>

      <section className="hero">
        <h2>
          Transform Lectures into <span>Smart Notes</span>
        </h2>
        <p>
          Upload audio, video, URL, or text lectures and get AI-generated summaries, structured notes, keywords,
          and PDF exports in your preferred language.
        </p>
        <div className="hero-tags">
          <span>AI Summarization</span>
          <span>Fast Processing</span>
          <span>Multilingual</span>
          <span>PDF Export</span>
        </div>
      </section>

      <main className="workspace">
        <aside className="sidebar">
          <form className="panel input-panel" onSubmit={handleSubmit}>
            <div className="source-switcher">
              <button type="button" className={sourceType === 'file' ? 'active' : ''} onClick={() => setSourceType('file')}>
                <Upload size={14} />
                Upload File
              </button>
              <button type="button" className={sourceType === 'url' ? 'active' : ''} onClick={() => setSourceType('url')}>
                <Link2 size={14} />
                Paste URL
              </button>
              <button type="button" className={sourceType === 'text' ? 'active' : ''} onClick={() => setSourceType('text')}>
                <FileText size={14} />
                Paste Text
              </button>
            </div>

            <label className="title-field">
              <span>Lecture Title</span>
              <input
                value={titleValue}
                onChange={(event) => setTitleValue(event.target.value)}
                placeholder="Give this lecture a title"
              />
            </label>

            {sourceType === 'file' ? (
              <label className="dropzone">
                <input
                  type="file"
                  accept="audio/*,video/*,.txt,.md,.srt,.vtt"
                  onChange={(event) => setSelectedFile(event.target.files?.[0] ?? null)}
                />
                <div className="dropzone-icon">
                  <Upload size={24} />
                </div>
                <strong>{selectedFile?.name ?? 'Drop your lecture file here'}</strong>
                <p>or click to browse from your computer</p>
                <div className="support-tags">
                  <span><FileAudio size={12} /> Audio</span>
                  <span><Video size={12} /> Video</span>
                  <span><FileText size={12} /> Text</span>
                </div>
              </label>
            ) : null}

            {sourceType === 'url' ? (
              <label className="url-card">
                <span>Lecture URL</span>
                <textarea
                  rows={4}
                  value={urlValue}
                  onChange={(event) => setUrlValue(event.target.value)}
                  placeholder="https://www.youtube.com/watch?v=..."
                />
              </label>
            ) : null}

            {sourceType === 'text' ? (
              <label className="url-card">
                <span>Lecture Text</span>
                <textarea
                  rows={7}
                  value={textValue}
                  onChange={(event) => setTextValue(event.target.value)}
                  placeholder="Paste lecture transcript or notes here..."
                />
              </label>
            ) : null}

            <button className="primary-action" type="submit" disabled={isLoading}>
              {isLoading ? <LoaderCircle size={18} className="spin" /> : <Sparkles size={18} />}
              Generate Summary & Notes
            </button>

            {errorMessage ? <p className="error-banner">{errorMessage}</p> : null}
          </form>



          <section className="panel history-panel">
            <h3>Recent Summaries</h3>
            {history.length === 0 ? <p className="muted">No summaries yet.</p> : null}
            <div className="history-list">
              {history.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className="history-item"
                  onClick={() => handleHistorySelect(item.id)}
                >
                  <div>
                    <strong>{item.title}</strong>
                    <p>{item.sourceLabel}</p>
                    <span>completed {formatRelativeDate(item.createdAt)}</span>
                  </div>
                </button>
              ))}
            </div>
          </section>
        </aside>

        <section className="content-column">
          <section className="panel result-panel">
            <div className="tabs">
              {tabs.map((tab) => (
                <button key={tab} type="button" className={selectedTab === tab ? 'active' : ''} onClick={() => setSelectedTab(tab)}>
                  {tab}
                </button>
              ))}
            </div>

            {!result ? (
              <div className="empty-state">
                <BookOpenText size={42} />
                <h3>No Lecture Selected</h3>
                <p>Upload a new lecture file or select a recent item to view generated notes.</p>
              </div>
            ) : (
              <div className="result-content">
                <div className="result-header">
                  <div>
                    <h3>{result.title}</h3>
                    <p>
                      <Globe size={14} />
                      {result.language}
                      <span className="separator">•</span>
                      {result.sourceLabel}
                    </p>
                  </div>
                  <button type="button" className="ghost-button" onClick={() => navigator.clipboard.writeText(result.summary)}>
                    Copy
                  </button>
                </div>

                {selectedTab === 'Summary' ? <p className="summary-copy">{result.summary}</p> : null}

                {selectedTab === 'Structured Notes' ? (
                  <div className="note-sections">
                    {result.structuredNotes.map((section) => (
                      <section key={section.heading} className="note-section">
                        <h4>{section.heading}</h4>
                        <ul>
                          {section.bullets.map((bullet) => (
                            <li key={bullet}>{bullet}</li>
                          ))}
                        </ul>
                      </section>
                    ))}
                  </div>
                ) : null}

                {selectedTab === 'Keywords' ? (
                  <div className="keyword-grid">
                    {result.keywords.map((keyword) => (
                      <span key={keyword}>{keyword}</span>
                    ))}
                  </div>
                ) : null}

                {result.transcript ? (
                  <details className="transcript-panel">
                    <summary>Show Original Transcript</summary>
                    <p>{result.transcript}</p>
                  </details>
                ) : null}
              </div>
            )}
          </section>

          <section className="download-card">
            <div className="download-copy">
              <div className="panel-icon green">
                <Download size={20} />
              </div>
              <div>
                <h3>Download Notes</h3>
                <p>Get your formatted PDF document</p>
              </div>
            </div>
            <div className="download-list">
              <p>Your PDF will include:</p>
              <ul>
                <li>Lecture Summary</li>
                <li>Structured Notes</li>
                <li>Key Terms</li>
                <li>Language-specific output</li>
              </ul>
            </div>
            <button type="button" className="download-button" disabled={!result} onClick={() => result && downloadPdf(result.pdfUrl)}>
              <Download size={18} />
              Download PDF
            </button>
          </section>
        </section>
      </main>

      {showProfile && user && (
        <Profile
          user={user}
          onClose={() => setShowProfile(false)}
          onLogout={() => {
            localStorage.removeItem('lectureai_user');
            setIsLoggedIn(false);
            setUser(null);
            setShowProfile(false);
          }}
        />
      )}

      {showLanguageModal && (
        <div className="modal-overlay" onClick={() => setShowLanguageModal(false)}>
          <div className="language-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Select Language</h3>
              <button type="button" className="close-button" onClick={() => setShowLanguageModal(false)}>✕</button>
            </div>
            <div className="language-grid">
              {languageOptions.map((language) => (
                <button
                  key={language.value}
                  type="button"
                  className={selectedLanguage === language.value ? 'active' : ''}
                  onClick={() => {
                    setSelectedLanguage(language.value);
                    setShowLanguageModal(false);
                  }}
                >
                  <span>{language.tag}</span>
                  {language.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
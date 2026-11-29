import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import './index.css'

// Apply saved theme palette before initial render to prevent flash
try {
  const saved = localStorage.getItem('alaap_theme_palette');
  const savedTheme = (saved === 'forest-moss' || saved === 'midnight-ink') ? saved : 'forest-moss';
  document.documentElement.setAttribute('data-theme', savedTheme);
} catch (e) {
  // Ignore storage errors
}

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error("Alaap Uncaught UI Error:", error, errorInfo);
  }

  handleReset = () => {
    localStorage.clear();
    sessionStorage.clear();
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.getRegistrations().then(registrations => {
        registrations.forEach(r => r.unregister());
      });
    }
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div style={{
          height: '100vh',
          width: '100vw',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          background: '#060d1f',
          color: '#f8fafc',
          fontFamily: 'Outfit, system-ui, -apple-system, sans-serif',
          padding: '20px',
          textAlign: 'center'
        }}>
          <h2 style={{ fontSize: '1.8rem', marginBottom: '12px', fontWeight: 700 }}>Something went wrong loading Alaap</h2>
          <div style={{ 
            background: 'rgba(15, 32, 68, 0.55)', 
            backdropFilter: 'blur(20px)',
            border: '1px solid rgba(239, 68, 68, 0.35)',
            padding: '16px 20px', 
            borderRadius: '14px', 
            marginBottom: '24px', 
            maxWidth: '560px', 
            textAlign: 'left', 
            width: '100%' 
          }}>
            <p style={{ color: '#f87171', fontWeight: 600, margin: '0 0 8px 0', fontSize: '0.95rem' }}>
              Error: {this.state.error?.message || 'An unexpected runtime error occurred.'}
            </p>
            {this.state.error?.stack && (
              <pre style={{ 
                color: '#94a3b8', 
                fontSize: '0.75rem', 
                margin: 0, 
                whiteSpace: 'pre-wrap', 
                wordBreak: 'break-all', 
                maxHeight: '120px', 
                overflowY: 'auto',
                background: 'rgba(2, 8, 23, 0.45)',
                padding: '8px 12px',
                borderRadius: '6px'
              }}>
                {this.state.error.stack}
              </pre>
            )}
          </div>
          <button 
            onClick={this.handleReset}
            style={{
              padding: '12px 24px',
              background: '#0d9488',
              color: '#ffffff',
              border: '1px solid #0d9488',
              borderRadius: '10px',
              cursor: 'pointer',
              fontWeight: 500,
              fontSize: '0.95rem',
              boxShadow: 'none'
            }}
          >
            Reset Session & Reload App
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
console.log("Service Worker Version: 1.1.6");

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </React.StrictMode>,
)


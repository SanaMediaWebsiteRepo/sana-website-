import React, { Suspense, lazy } from 'react';
import { Routes, Route, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';

const SanaMedia = lazy(() => import('./pages/SanaMedia'));
const SanaMart = lazy(() => import('./pages/SanaMart'));
const PreLaunch = lazy(() => import('./pages/PreLaunch'));

class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error?: Error }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error('App Error caught by boundary:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div style={{
          minHeight: '100vh',
          width: '100vw',
          background: '#0a0a0c',
          color: '#ffffff',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '24px',
          textAlign: 'center',
          fontFamily: 'system-ui, -apple-system, sans-serif'
        }}>
          <img
            src="/icon-512.png"
            alt="Sana Media"
            style={{ width: '48px', height: '48px', marginBottom: '20px' }}
          />
          <h2 style={{ fontSize: '20px', fontWeight: 700, marginBottom: '8px', letterSpacing: '-0.02em' }}>
            Something went wrong
          </h2>
          <p style={{ color: 'rgba(255,255,255,0.6)', fontSize: '14px', maxWidth: '380px', marginBottom: '24px', lineHeight: 1.5 }}>
            An unexpected error occurred while loading this view.
          </p>
          <button
            onClick={() => {
              this.setState({ hasError: false });
              window.location.reload();
            }}
            style={{
              padding: '12px 24px',
              borderRadius: '9999px',
              background: '#FF5C2F',
              color: '#ffffff',
              border: 'none',
              fontWeight: 600,
              fontSize: '13px',
              cursor: 'pointer',
              letterSpacing: '0.05em',
              textTransform: 'uppercase'
            }}
          >
            Reload Page
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  const location = useLocation();

  return (
    <ErrorBoundary>
      <AnimatePresence mode="wait">
        <motion.div key={location.pathname} initial={{opacity:0,y:16}} animate={{opacity:1,y:0}} exit={{opacity:0,y:-16}} transition={{duration:0.35,ease:[0.16,1,0.3,1]}}>
          <Suspense fallback={
            <div style={{
              background: '#000000',
              height: '100vh',
              width: '100vw',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexDirection: 'column',
              gap: '24px',
            }}>
              <img
                src="/icon-512.png"
                alt="Sana Media"
                style={{
                  width: '64px',
                  height: '64px',
                  animation: 'pulse 1.4s ease-in-out infinite',
                }}
              />
              <style>{`
                @keyframes pulse {
                  0%, 100% { opacity: 1; transform: scale(1); }
                  50% { opacity: 0.4; transform: scale(0.92); }
                }
              `}</style>
            </div>
          }>
            <Routes location={location}>
              <Route path="/" element={<SanaMedia />} />
              <Route path="/mart/*" element={<SanaMart />} />
              <Route path="/prelaunch" element={<PreLaunch onExplore={() => {}} />} />
            </Routes>
          </Suspense>
        </motion.div>
      </AnimatePresence>
    </ErrorBoundary>
  );
}

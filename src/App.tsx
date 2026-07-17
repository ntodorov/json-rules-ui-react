import { useState, useEffect } from 'react';
import { Toaster } from 'react-hot-toast';
import { Workspace } from './components/workspace';
import { useEngine } from './hooks/useEngine';

function App() {
  const [isDarkMode, setIsDarkMode] = useState(() => {
    if (typeof window !== 'undefined') {
      return (
        localStorage.getItem('darkMode') === 'true' ||
        (!localStorage.getItem('darkMode') &&
          window.matchMedia('(prefers-color-scheme: dark)').matches)
      );
    }
    return false;
  });

  const { loadFromStorage } = useEngine();

  useEffect(() => {
    loadFromStorage();
  }, [loadFromStorage]);

  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    localStorage.setItem('darkMode', String(isDarkMode));
  }, [isDarkMode]);

  return (
    <>
      <Workspace
        isDarkMode={isDarkMode}
        onToggleDarkMode={() => setIsDarkMode((v) => !v)}
      />
      <Toaster
        position="top-right"
        toastOptions={{
          className: 'text-sm',
          duration: 2800,
        }}
      />
    </>
  );
}

export default App;

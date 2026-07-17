import { useState } from 'react';
import {
  Download,
  Upload,
  Moon,
  Sun,
  RotateCcw,
  Workflow,
  FileCode2,
  FolderDown,
} from 'lucide-react';
import { Button, Modal } from '../common';
import { useEngine } from '../../hooks/useEngine';
import { exportEngineRules, exportProject } from '../../lib/export';
import toast from 'react-hot-toast';

interface AppHeaderProps {
  isDarkMode: boolean;
  onToggleDarkMode: () => void;
}

export function AppHeader({ isDarkMode, onToggleDarkMode }: AppHeaderProps) {
  const { facts, rules, exportData, importData, reset } = useEngine();
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [showExportMenu, setShowExportMenu] = useState(false);

  const downloadJson = (data: unknown, filename: string) => {
    const blob = new Blob([JSON.stringify(data, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleImport = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    input.onchange = async (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (!file) return;
      try {
        const text = await file.text();
        const data = JSON.parse(text);
        if (!Array.isArray(data.facts) || !Array.isArray(data.rules)) {
          throw new Error('Invalid file format');
        }
        importData({ facts: data.facts, rules: data.rules });
        toast.success('Project imported');
      } catch {
        toast.error('Invalid project file');
      }
    };
    input.click();
  };

  return (
    <header className="sticky top-0 z-50 border-b bg-background/95 backdrop-blur">
      <div className="flex h-14 items-center justify-between gap-3 px-4">
        <div className="flex min-w-0 items-center gap-2">
          <Workflow className="h-5 w-5 shrink-0 text-primary" />
          <div className="min-w-0">
            <h1 className="truncate text-base font-semibold sm:text-lg">
              JSON Rules Engine
            </h1>
            <p className="hidden text-xs text-muted-foreground sm:block">
              Author readable rules · test live · export clean JSON
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1 sm:gap-2">
          <Button
            variant="outline"
            size="icon"
            onClick={handleImport}
            aria-label="Import project"
            title="Import project"
          >
            <Upload className="h-4 w-4" />
          </Button>

          <div className="relative">
            <Button
              variant="outline"
              size="icon"
              onClick={() => setShowExportMenu((v) => !v)}
              aria-label="Export"
              title="Export"
            >
              <Download className="h-4 w-4" />
            </Button>
            {showExportMenu && (
              <>
                <button
                  type="button"
                  className="fixed inset-0 z-40 cursor-default"
                  aria-label="Close export menu"
                  onClick={() => setShowExportMenu(false)}
                />
                <div className="absolute right-0 top-full z-50 mt-1 w-56 rounded-md border bg-background p-1 shadow-lg">
                  <button
                    type="button"
                    className="flex w-full items-center gap-2 rounded-sm px-3 py-2 text-left text-sm hover:bg-accent"
                    onClick={() => {
                      downloadJson(
                        exportProject(facts, rules),
                        `rules-project-${dateStamp()}.json`
                      );
                      setShowExportMenu(false);
                      toast.success('Project exported');
                    }}
                  >
                    <FolderDown className="h-4 w-4" />
                    Project (round-trip)
                  </button>
                  <button
                    type="button"
                    className="flex w-full items-center gap-2 rounded-sm px-3 py-2 text-left text-sm hover:bg-accent"
                    onClick={() => {
                      downloadJson(
                        exportEngineRules(rules),
                        `rules-engine-${dateStamp()}.json`
                      );
                      setShowExportMenu(false);
                      toast.success('Engine JSON exported');
                    }}
                  >
                    <FileCode2 className="h-4 w-4" />
                    Engine JSON only
                  </button>
                  <button
                    type="button"
                    className="flex w-full items-center gap-2 rounded-sm px-3 py-2 text-left text-sm hover:bg-accent"
                    onClick={() => {
                      downloadJson(
                        exportData(),
                        `rules-legacy-${dateStamp()}.json`
                      );
                      setShowExportMenu(false);
                      toast.success('Legacy export downloaded');
                    }}
                  >
                    <Download className="h-4 w-4" />
                    Legacy {`{ facts, rules }`}
                  </button>
                </div>
              </>
            )}
          </div>

          <Button
            variant="outline"
            size="icon"
            onClick={onToggleDarkMode}
            aria-label={isDarkMode ? 'Light mode' : 'Dark mode'}
          >
            {isDarkMode ? (
              <Sun className="h-4 w-4" />
            ) : (
              <Moon className="h-4 w-4" />
            )}
          </Button>

          <Button
            variant="outline"
            size="icon"
            onClick={() => setShowResetConfirm(true)}
            aria-label="Reset"
          >
            <RotateCcw className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <Modal
        isOpen={showResetConfirm}
        onClose={() => setShowResetConfirm(false)}
        title="Reset workspace"
        description="This deletes all facts, rules, and results from this browser."
      >
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="outline" onClick={() => setShowResetConfirm(false)}>
            Cancel
          </Button>
          <Button
            variant="destructive"
            onClick={() => {
              reset();
              setShowResetConfirm(false);
              toast.success('Workspace cleared');
            }}
          >
            Reset all
          </Button>
        </div>
      </Modal>
    </header>
  );
}

function dateStamp() {
  return new Date().toISOString().split('T')[0];
}

import { useMemo, useState } from 'react';
import { Database, PenLine, FlaskConical } from 'lucide-react';
import { AppHeader } from './AppHeader';
import { SchemaSidebar } from './SchemaSidebar';
import { RuleWorkspace } from './RuleWorkspace';
import { LiveTestPanel } from './LiveTestPanel';
import { EmptyWorkspace } from './EmptyWorkspace';
import { useEngine } from '../../hooks/useEngine';
import { useFacts } from '../../hooks/useFacts';
import { cn } from '../../lib/utils';
import type { FactDefinition } from '../../store/types';

type MobileTab = 'schema' | 'rules' | 'test';

interface WorkspaceProps {
  isDarkMode: boolean;
  onToggleDarkMode: () => void;
}

function defaultsFromFacts(facts: FactDefinition[]): Record<string, unknown> {
  const values: Record<string, unknown> = {};
  for (const fact of facts) {
    values[fact.name] =
      fact.defaultValue ??
      (fact.type === 'number'
        ? 0
        : fact.type === 'boolean'
          ? false
          : fact.type === 'array'
            ? []
            : fact.type === 'object'
              ? {}
              : '');
  }
  return values;
}

export function Workspace({ isDarkMode, onToggleDarkMode }: WorkspaceProps) {
  const { rules } = useEngine();
  const { facts } = useFacts();
  const [mobileTab, setMobileTab] = useState<MobileTab>('rules');
  const [highlightCreateFact, setHighlightCreateFact] = useState(false);
  const [factOverrides, setFactOverrides] = useState<Record<string, unknown>>(
    {}
  );

  const factValues = useMemo(() => {
    const defaults = defaultsFromFacts(facts);
    const merged = { ...defaults };
    for (const [key, value] of Object.entries(factOverrides)) {
      if (key in defaults) merged[key] = value;
    }
    return merged;
  }, [facts, factOverrides]);

  const requestCreateFact = () => {
    setHighlightCreateFact(true);
    setMobileTab('schema');
    window.setTimeout(() => setHighlightCreateFact(false), 2500);
  };

  const rulesPane =
    rules.length === 0 ? (
      <EmptyWorkspace />
    ) : (
      <RuleWorkspace
        factValues={factValues}
        onRequestCreateFact={requestCreateFact}
      />
    );

  const testPane = (
    <LiveTestPanel
      factValues={factValues}
      onFactValuesChange={setFactOverrides}
      autoRun
    />
  );

  return (
    <div className="flex h-screen flex-col bg-background">
      <AppHeader
        isDarkMode={isDarkMode}
        onToggleDarkMode={onToggleDarkMode}
      />

      <div className="hidden min-h-0 flex-1 lg:flex">
        <div className="w-72 shrink-0 xl:w-80">
          <SchemaSidebar
            highlightCreate={highlightCreateFact}
            onCreated={() => setHighlightCreateFact(false)}
          />
        </div>
        <main className="min-w-0 flex-1">{rulesPane}</main>
        <div className="w-80 shrink-0 xl:w-96">{testPane}</div>
      </div>

      <div className="min-h-0 flex-1 lg:hidden">
        {mobileTab === 'schema' && (
          <SchemaSidebar
            highlightCreate={highlightCreateFact}
            onCreated={() => {
              setHighlightCreateFact(false);
              setMobileTab('rules');
            }}
          />
        )}
        {mobileTab === 'rules' && rulesPane}
        {mobileTab === 'test' && testPane}
      </div>

      <nav className="flex border-t bg-background lg:hidden">
        {(
          [
            { id: 'schema', label: 'Schema', icon: Database },
            { id: 'rules', label: 'Rules', icon: PenLine },
            { id: 'test', label: 'Test', icon: FlaskConical },
          ] as const
        ).map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setMobileTab(id)}
            className={cn(
              'flex flex-1 flex-col items-center gap-1 py-2 text-xs',
              mobileTab === id ? 'text-primary' : 'text-muted-foreground'
            )}
          >
            <Icon className="h-4 w-4" />
            {label}
          </button>
        ))}
      </nav>
    </div>
  );
}

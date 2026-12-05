import { useState } from 'react';
import { TrendingUp, AlertTriangle, FileText, Sparkles } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/Card';
import { Select } from '../ui/Select';
import type { Project } from '../../types/models';
import type { AIReportType } from '../../services/aiService';

export interface AIInsightsPanelProps {
  projects: Project[];
  disabled?: boolean;
  onSelectQuestion: (question: string) => void;
  onAnalyzeRisks: (project: Project) => void;
  onGenerateReport: (type: AIReportType) => void;
}

const SUGGESTIONS = [
  'Quels projets sont en retard ?',
  'Quelles activités sont bloquées ?',
  'Quels projets terminés ce mois-ci ?',
  'Que dois-je prioriser cette semaine ?',
];

export function AIInsightsPanel({ projects, disabled, onSelectQuestion, onAnalyzeRisks, onGenerateReport }: AIInsightsPanelProps) {
  const [projectId, setProjectId] = useState('');
  const project = projects.find((p) => p.id === projectId);

  const actionClass =
    'flex w-full items-center gap-3 rounded-lg border border-border p-3 text-left transition-colors hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50';

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Sparkles className="h-4 w-4 text-primary" />
            Actions rapides
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          <Select
            aria-label="Projet à analyser"
            value={projectId}
            onChange={(e) => setProjectId(e.target.value)}
            options={[{ value: '', label: 'Choisir un projet…' }, ...projects.map((p) => ({ value: p.id, label: p.name }))]}
          />
          <button type="button" disabled={disabled || !project} onClick={() => project && onAnalyzeRisks(project)} className={actionClass}>
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-warning/10 text-warning">
              <AlertTriangle className="h-4 w-4" />
            </div>
            <span className="text-sm font-medium text-foreground">Analyser les risques du projet</span>
          </button>
          <button type="button" disabled={disabled} onClick={() => onGenerateReport('weekly')} className={actionClass}>
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-info/10 text-info">
              <TrendingUp className="h-4 w-4" />
            </div>
            <span className="text-sm font-medium text-foreground">Résumer la semaine</span>
          </button>
          <button type="button" disabled={disabled} onClick={() => onGenerateReport('productivity')} className={actionClass}>
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-success/10 text-success">
              <FileText className="h-4 w-4" />
            </div>
            <span className="text-sm font-medium text-foreground">Rapport de productivité</span>
          </button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Suggestions</CardTitle>
          <CardDescription>Questions fréquentes</CardDescription>
        </CardHeader>
        <CardContent className="space-y-2">
          {SUGGESTIONS.map((question) => (
            <button
              key={question}
              type="button"
              disabled={disabled}
              onClick={() => onSelectQuestion(question)}
              className="w-full rounded-md border border-border px-3 py-2 text-left text-xs text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50"
            >
              {question}
            </button>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}

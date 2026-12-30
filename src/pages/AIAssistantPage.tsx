import { useCallback, useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import { aiService, type AIMessageType, type AIReport, type AIRiskAnalysis, type AIReportType } from '../services/aiService';
import { authService } from '../services/authService';
import { projectService } from '../services/projectService';
import { ApiError } from '../services/ApiError';
import { Container } from '../components/ui/Container';
import { PageHeader } from '../components/ui/PageHeader';
import { Alert } from '../components/ui/Alert';
import { Button } from '../components/ui/Button';
import { AIChat } from '../components/ai/AIChat';
import { AIInsightsPanel } from '../components/ai/AIInsightsPanel';
import type { Project } from '../types/models';

const NIVEAUX: Record<string, string> = { low: 'faible', medium: 'moyen', high: 'élevé', critical: 'critique' };

function accueil(): AIMessageType[] {
  return [
    {
      id: 'accueil',
      role: 'assistant',
      content:
        "Bonjour ! Je suis votre assistant IA. Je peux vous aider à analyser vos projets, identifier des risques, générer des rapports ou répondre à vos questions. Que puis-je faire pour vous ?",
      createdAt: new Date().toISOString(),
    },
  ];
}

function texteRisques(a: AIRiskAnalysis, projet: string): string {
  const lignes = [`**Analyse des risques — ${projet}**`, `Risque global : **${NIVEAUX[a.overallRisk] ?? a.overallRisk}**`, '', a.summary];
  a.risks.forEach((r, i) => {
    lignes.push('', `${i + 1}. **${r.title}** (${NIVEAUX[r.level] ?? r.level})`, r.description);
    if (r.recommendation) lignes.push(`Recommandation : ${r.recommendation}`);
  });
  return lignes.join('\n');
}

function texteRapport(r: AIReport): string {
  const sections = Object.entries(r.sections ?? {}).map(([titre, texte]) => `**${titre}**\n${texte}`);
  return [`**${r.title}**`, r.content, ...sections].join('\n\n');
}

function messageErreur(error: unknown): string {
  return error instanceof ApiError
    ? `Désolé, l'assistant n'a pas pu répondre : ${error.message}`
    : "Désolé, une erreur est survenue lors de l'appel à l'IA. Veuillez réessayer.";
}

export function AIAssistantPage() {
  const [messages, setMessages] = useState<AIMessageType[]>(accueil);
  const [isLoading, setIsLoading] = useState(false);
  // Identifiant de la conversation côté backend : l'IA garde ainsi le fil de l'échange.
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [enabled, setEnabled] = useState<boolean | null>(null);
  const [configurationError, setConfigurationError] = useState<string | null>(null);
  const [projectsError, setProjectsError] = useState<string | null>(null);
  const [historyError, setHistoryError] = useState<string | null>(null);

  // Au chargement : état de l'assistant, projets, et reprise de la dernière conversation.
  useEffect(() => {
    let actif = true;
    authService.config()
      .then((c) => actif && setEnabled(c.aiAssistantEnabled !== false))
      .catch((error: unknown) => {
        if (!actif) return;
        setEnabled(false);
        setConfigurationError(
          error instanceof ApiError
            ? error.message
            : "Impossible de vérifier la disponibilité de l'assistant IA."
        );
      });
    projectService.listAll()
      .then((p) => actif && setProjects(p))
      .catch((error: unknown) => {
        if (!actif) return;
        setProjectsError(
          error instanceof ApiError
            ? error.message
            : "Impossible de charger les projets pour l'analyse."
        );
      });
    (async () => {
      try {
        const [derniere] = await aiService.conversations(1);
        if (!derniere || !actif) return;
        const historique = await aiService.messages(derniere.id);
        if (actif && historique.length > 0) {
          setConversationId(derniere.id);
          setMessages([...accueil(), ...historique]);
        }
      } catch (error) {
        if (!actif) return;
        setHistoryError(
          error instanceof ApiError
            ? error.message
            : "Impossible de charger l'historique des conversations."
        );
      }
    })();
    return () => {
      actif = false;
    };
  }, []);

  const ajouter = useCallback((role: AIMessageType['role'], content: string) => {
    setMessages((prev) => [...prev, { id: `m-${Date.now()}-${prev.length}`, role, content, createdAt: new Date().toISOString() }]);
  }, []);

  const executer = async (demande: string, tache: () => Promise<string>) => {
    if (enabled !== true) return;
    ajouter('user', demande);
    setIsLoading(true);
    try {
      ajouter('assistant', await tache());
    } catch (error) {
      ajouter('assistant', messageErreur(error));
    } finally {
      setIsLoading(false);
    }
  };

  const handleSend = (content: string) =>
    executer(content, async () => {
      const response = await aiService.chat(content, conversationId);
      setConversationId(response.conversationId);
      return response.message.content;
    });

  const handleAnalyzeRisks = (project: Project) =>
    executer(`Analyse les risques du projet ${project.name}`, async () =>
      texteRisques(await aiService.analyzeRisks(project.id), project.name)
    );

  const handleReport = (type: AIReportType) =>
    executer(type === 'weekly' ? 'Résume la semaine' : 'Génère un rapport de productivité', async () =>
      texteRapport(await aiService.generateReport(type))
    );

  const nouvelleConversation = () => {
    setConversationId(null);
    setMessages(accueil());
  };

  return (
    <Container className="py-6">
      <PageHeader
        title="Assistant IA"
        description="Posez vos questions et obtenez des analyses de vos projets."
        actions={
          <Button variant="outline" size="sm" leftIcon={<Plus className="h-4 w-4" />} onClick={nouvelleConversation} disabled={isLoading}>
            Nouvelle conversation
          </Button>
        }
      />

      {enabled === null && (
        <Alert variant="info" className="mt-4">
          Vérification de la disponibilité de l'assistant IA…
        </Alert>
      )}

      {configurationError && (
        <Alert variant="danger" className="mt-4">
          {configurationError} L'assistant reste désactivé tant que sa disponibilité n'a pas pu être vérifiée.
        </Alert>
      )}

      {enabled === false && !configurationError && (
        <Alert variant="warning" className="mt-4">
          L'assistant IA est désactivé sur la plateforme. Contactez le support pour le réactiver.
        </Alert>
      )}

      {projectsError && (
        <Alert variant="warning" className="mt-4">
          {projectsError} La conversation reste disponible, mais l'analyse des projets peut être limitée.
        </Alert>
      )}

      {historyError && (
        <Alert variant="warning" className="mt-4">
          {historyError} Vous pouvez commencer une nouvelle conversation.
        </Alert>
      )}

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_320px]">
        <AIChat messages={messages} isLoading={isLoading} disabled={enabled !== true} onSend={handleSend} />
        <AIInsightsPanel
          projects={projects}
          disabled={isLoading || enabled !== true}
          onSelectQuestion={handleSend}
          onAnalyzeRisks={handleAnalyzeRisks}
          onGenerateReport={handleReport}
        />
      </div>
    </Container>
  );
}

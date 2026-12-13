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
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [enabled, setEnabled] = useState(true);

<<<<<<< HEAD
  const handleSend = async (content: string) => {
    const userMessage: AIMessageType = {
      id: `m-${Date.now()}-u`,
      role: 'user',
      content,
      createdAt: new Date().toISOString(),
=======
  // Au chargement : état de l'assistant, projets, et reprise de la dernière conversation.
  useEffect(() => {
    let actif = true;
    authService.config().then((c) => actif && setEnabled(c.aiAssistantEnabled !== false)).catch(() => undefined);
    projectService.listAll().then((p) => actif && setProjects(p)).catch(() => undefined);
    (async () => {
      try {
        const [derniere] = await aiService.conversations(1);
        if (!derniere || !actif) return;
        const historique = await aiService.messages(derniere.id);
        if (actif && historique.length > 0) {
          setConversationId(derniere.id);
          setMessages([...accueil(), ...historique]);
        }
      } catch {
        // Pas d'historique disponible : on démarre une conversation vide.
      }
    })();
    return () => {
      actif = false;
>>>>>>> origin/feature/conformite-front
    };
  }, []);

  const ajouter = useCallback((role: AIMessageType['role'], content: string) => {
    setMessages((prev) => [...prev, { id: `m-${Date.now()}-${prev.length}`, role, content, createdAt: new Date().toISOString() }]);
  }, []);

  const executer = async (demande: string, tache: () => Promise<string>) => {
    ajouter('user', demande);
    setIsLoading(true);
    try {
<<<<<<< HEAD
      const response = await aiService.chat(content, conversationId);
      setConversationId(response.conversationId);

      const aiMessage: AIMessageType = {
        id: response.message.id,
        role: 'assistant',
        content: response.message.content,
        createdAt: response.message.createdAt ?? new Date().toISOString(),
      };

      setMessages((prev) => [...prev, aiMessage]);
=======
      ajouter('assistant', await tache());
>>>>>>> origin/feature/conformite-front
    } catch (error) {
      ajouter('assistant', messageErreur(error));
    } finally {
      setIsLoading(false);
    }
  };

<<<<<<< HEAD
  const handleDocumentUpload = async (file: File, prompt?: string) => {
    setIsLoading(true);
    
    const displayContent = prompt ? prompt : `📄 Analyse du document : **${file.name}**`;

    const userMessage: AIMessageType = {
      id: `m-${Date.now()}-u`,
      role: 'user',
      content: displayContent,
      createdAt: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, userMessage]);

    const formData = new FormData();
    formData.append('file', file);
    if (prompt) {
      formData.append('prompt', prompt);
    }

    try {
      const response = await fetch('/api/ai/analyze-document', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) throw new Error(`Erreur HTTP: ${response.status}`);

      const textData = await response.text();
      let finalContent = textData;
      try {
        const jsonData = JSON.parse(textData);
        finalContent = jsonData.summary || jsonData.message || textData;
      } catch (e) {
        console.warn("La réponse n'est pas du JSON valide");
      }
      
      const aiMessage: AIMessageType = {
        id: `m-${Date.now()}-a`,
        role: 'assistant',
        content: finalContent,
        createdAt: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, aiMessage]);

    } catch (error) {
      console.error("Erreur détaillée :", error);
      const errorMessage: AIMessageType = {
        id: `m-${Date.now()}-e`,
        role: 'assistant',
        content: "Désolé, une erreur est survenue lors de l'analyse du document. Veuillez réessayer.",
        createdAt: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  // NOUVELLE FONCTION : Gère l'upload d'image
  const handleImageUpload = async (file: File, prompt?: string) => {
    setIsLoading(true);
    
    const displayContent = prompt ? prompt : `🖼️ Analyse de l'image : **${file.name}**`;

    const userMessage: AIMessageType = {
      id: `m-${Date.now()}-u`,
      role: 'user',
      content: displayContent,
      createdAt: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, userMessage]);

    const formData = new FormData();
    formData.append('file', file);
    if (prompt) {
      formData.append('prompt', prompt);
    }

    try {
      const response = await fetch('/api/ai/analyze-image', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) throw new Error(`Erreur HTTP: ${response.status}`);

      const textData = await response.text();
      let finalContent = textData;
      try {
        const jsonData = JSON.parse(textData);
        finalContent = jsonData.analysis || jsonData.message || textData;
      } catch (e) {
        console.warn("La réponse n'est pas du JSON valide");
      }
      
      const aiMessage: AIMessageType = {
        id: `m-${Date.now()}-a`,
        role: 'assistant',
        content: finalContent,
        createdAt: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, aiMessage]);

    } catch (error) {
      console.error("Erreur détaillée :", error);
      const errorMessage: AIMessageType = {
        id: `m-${Date.now()}-e`,
        role: 'assistant',
        content: "Désolé, une erreur est survenue lors de l'analyse de l'image. Veuillez réessayer.",
        createdAt: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
=======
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
>>>>>>> origin/feature/conformite-front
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

      {!enabled && (
        <Alert variant="warning" className="mt-4">
          L'assistant IA est désactivé sur la plateforme. Contactez le support pour le réactiver.
        </Alert>
      )}

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_320px]">
<<<<<<< HEAD
        <AIChat 
          messages={messages} 
          isLoading={isLoading} 
          onSend={handleSend} 
          onDocumentUpload={handleDocumentUpload}
          onImageUpload={handleImageUpload} // <-- Ajout
        />
        <AIInsightsPanel onSelectQuestion={handleSend} />
=======
        <AIChat messages={messages} isLoading={isLoading} onSend={handleSend} />
        <AIInsightsPanel
          projects={projects}
          disabled={isLoading || !enabled}
          onSelectQuestion={handleSend}
          onAnalyzeRisks={handleAnalyzeRisks}
          onGenerateReport={handleReport}
        />
>>>>>>> origin/feature/conformite-front
      </div>
    </Container>
  );
}

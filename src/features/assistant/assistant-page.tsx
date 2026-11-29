import { useEffect, useMemo, useRef, useState, type SyntheticEvent } from 'react';
import { Bot, Cpu, MapPin, RotateCcw, Send, Sparkles, Square, Trash2, Users } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';
import { TactileButton } from '@/components/ui/tactile-button';
import { PageHeader } from '@/components/shared/page-header';
import { InstrumentCard } from '@/components/shared/instrument-card';
import { StatusIndicator } from '@/components/shared/status-indicator';
import { FreshnessIndicator } from '@/components/shared/freshness-indicator';
import { AssistantMessage } from '@/components/shared/assistant-message';
import { ErrorState, LoadingSkeleton } from '@/components/feedback/state-views';
import { useAirQuality } from '@/hooks/use-air-quality';
import { useAppState } from '@/app/providers/app-state-context';
import {
  MAX_CONVERSATION_MESSAGES,
  MAX_USER_QUESTION_LENGTH,
  buildAIContextPayload,
  sanitizeUserQuestion,
} from '@/services/ai/ai-provider';
import { BrowserNativeAIProvider } from '@/services/ai/browser-native-provider';
import { RulesBasedAssistantProvider } from '@/services/ai/rules-based-provider';
import type {
  AIAvailabilityState,
  AssistantMessage as AssistantMessageType,
} from '@/types/assistant';

const SUGGESTED_QUESTIONS = [
  'Is it advisable for my child to play outdoors today?',
  'When should I schedule my daily walk?',
  'How can I improve indoor air without buying an expensive purifier?',
  'Which commute option reduces emissions without increasing my exposure?',
  'Why is the air quality worse during winter?',
  'Should I open my windows now?',
  'Build a personalized routine for my household.',
];

export default function AssistantPage() {
  const { profile } = useAppState();
  const { data: snapshot, isLoading, isError, isFetching, isStale, refetch } = useAirQuality();

  const browserProvider = useMemo(() => new BrowserNativeAIProvider(), []);
  const rulesProvider = useMemo(() => new RulesBasedAssistantProvider(), []);

  const [nativeStatus, setNativeStatus] = useState<AIAvailabilityState>('unavailable');
  const [nativeDetail, setNativeDetail] = useState<string>('Checking browser AI capability...');
  const [preferNativeAI, setPreferNativeAI] = useState<boolean>(false);
  const [downloadProgress, setDownloadProgress] = useState<number | null>(null);

  const [promptInput, setPromptInput] = useState('');
  const [messages, setMessages] = useState<AssistantMessageType[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [streamPreview, setStreamPreview] = useState<string>('');
  const [liveAnnouncement, setLiveAnnouncement] = useState<string>('');
  const [lastQuestion, setLastQuestion] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const abortControllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    let mounted = true;
    void browserProvider.checkAvailability().then((res) => {
      if (!mounted) return;
      setNativeStatus(res.status);
      setNativeDetail(res.detail);
      if (res.status === 'available') {
        setPreferNativeAI(true);
      }
    });

    return () => {
      mounted = false;
      abortControllerRef.current?.abort();
      browserProvider.destroy();
    };
  }, [browserProvider]);

  if (isLoading) {
    return <LoadingSkeleton label="Preparing BreatheWise AI context..." />;
  }

  if (isError || !snapshot) {
    return <ErrorState onRetry={() => void refetch()} />;
  }

  const runQuestion = async (rawText: string) => {
    const cleanQuestion = sanitizeUserQuestion(rawText);
    if (!cleanQuestion || isGenerating) return;

    setErrorMessage(null);
    setLastQuestion(cleanQuestion);
    setPromptInput('');
    setStreamPreview('');
    setDownloadProgress(null);

    const userMsg: AssistantMessageType = {
      id: `usr-${Date.now()}`,
      role: 'user',
      content: cleanQuestion,
      createdAt: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, userMsg].slice(-MAX_CONVERSATION_MESSAGES));
    setIsGenerating(true);
    setLiveAnnouncement('Generating environmental guidance...');

    const controller = new AbortController();
    abortControllerRef.current = controller;

    const context = buildAIContextPayload({
      question: cleanQuestion,
      snapshot,
      profile,
      isStaleData: isStale,
    });

    const activeProvider =
      preferNativeAI && (nativeStatus === 'available' || nativeStatus === 'downloadable')
        ? browserProvider
        : rulesProvider;

    try {
      const result = await activeProvider.generate({
        question: cleanQuestion,
        context,
        signal: controller.signal,
        onDownloadProgress: (percent) => setDownloadProgress(percent),
        onStreamText: (partial) => setStreamPreview(partial),
      });

      const assistantMsg: AssistantMessageType = {
        id: `ast-${Date.now()}`,
        role: 'assistant',
        providerId: result.providerId,
        providerLabel:
          result.providerId === 'browser-native' ? browserProvider.label : rulesProvider.label,
        fallbackUsed: result.fallbackUsed,
        structured: result.output,
        createdAt: new Date().toISOString(),
      };

      setMessages((prev) => [...prev, assistantMsg].slice(-MAX_CONVERSATION_MESSAGES));
      setLiveAnnouncement('BreatheWise guidance ready.');
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        setLiveAnnouncement('Generation stopped.');
      } else {
        setErrorMessage(
          'Unable to complete response. You can retry or switch to Rules-Based mode.'
        );
        setLiveAnnouncement('Assistant encountered an error.');
      }
    } finally {
      setIsGenerating(false);
      setStreamPreview('');
      setDownloadProgress(null);
      abortControllerRef.current = null;
    }
  };

  const handleSubmit = (event: SyntheticEvent) => {
    event.preventDefault();
    void runQuestion(promptInput);
  };

  const handleStop = () => {
    abortControllerRef.current?.abort();
  };

  const handleClear = () => {
    abortControllerRef.current?.abort();
    setMessages([]);
    setErrorMessage(null);
    setLastQuestion(null);
    setLiveAnnouncement('Conversation cleared.');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="BreatheWise AI Assistant"
        description="Client-side generative and rules-based guidance grounded in your verified air quality telemetry and household profile."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <StatusIndicator
              label={
                preferNativeAI && nativeStatus === 'available'
                  ? 'On-Device AI Ready'
                  : 'Rules-Based Active'
              }
              tone={preferNativeAI && nativeStatus === 'available' ? 'good' : 'neutral'}
            />
            <FreshnessIndicator
              updatedAt={snapshot.updatedAt}
              isFetching={isFetching}
              onRefresh={() => void refetch()}
            />
          </div>
        }
      />

      {/* Context & AI Availability Bar */}
      <InstrumentCard
        title="Active Context & AI Runtime"
        subtitle={nativeDetail}
        headerAction={
          <div className="flex flex-wrap gap-2">
            {nativeStatus === 'downloadable' && !preferNativeAI ? (
              <TactileButton
                type="button"
                size="sm"
                variant="outline"
                onClick={() => setPreferNativeAI(true)}
              >
                <Cpu className="h-4 w-4" aria-hidden="true" />
                <span>Enable On-Device AI</span>
              </TactileButton>
            ) : null}
            {messages.length > 0 ? (
              <TactileButton type="button" size="sm" variant="outline" onClick={handleClear}>
                <Trash2 className="h-4 w-4" aria-hidden="true" />
                <span>Clear Conversation</span>
              </TactileButton>
            ) : null}
          </div>
        }
      >
        <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1.5 rounded-lg border bg-background/70 px-2.5 py-1 text-foreground">
            <MapPin className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
            {snapshot.locationName} ({snapshot.aqi} US AQI)
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-lg border bg-background/70 px-2.5 py-1 text-foreground">
            <Users className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
            {profile.householdSize} members · Budget: {profile.budgetPreference}
          </span>
        </div>

        {downloadProgress !== null ? (
          <div className="mt-3 space-y-1">
            <div className="text-xs font-medium text-foreground">
              Preparing on-device model ({downloadProgress}%)...
            </div>
            <Progress value={downloadProgress} aria-label="On-device model download progress" />
          </div>
        ) : null}
      </InstrumentCard>

      {/* Suggested Question Chips */}
      <InstrumentCard
        title="Suggested Questions"
        subtitle="Select a question or enter your own below."
        headerAction={<Sparkles className="h-5 w-5 text-primary" aria-hidden="true" />}
      >
        <div className="flex flex-wrap gap-2">
          {SUGGESTED_QUESTIONS.map((question) => (
            <TactileButton
              key={question}
              type="button"
              variant="outline"
              size="sm"
              disabled={isGenerating}
              onClick={() => void runQuestion(question)}
              className="h-auto min-h-[44px] whitespace-normal py-2 text-left"
            >
              {question}
            </TactileButton>
          ))}
        </div>
      </InstrumentCard>

      {/* Accessible Non-Intrusive Live Status Announcement */}
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {liveAnnouncement}
      </div>

      {/* Conversation Thread */}
      <div className="space-y-4">
        {messages.length === 0 && !isGenerating ? (
          <InstrumentCard recessed>
            <div className="flex flex-col items-center justify-center gap-2 py-8 text-center">
              <Bot className="h-9 w-9 text-[hsl(var(--instrument-fg))]" aria-hidden="true" />
              <p className="max-w-lg text-sm text-[hsl(var(--instrument-muted))]">
                Ready to advise your{' '}
                <strong className="text-[hsl(var(--instrument-fg))]">
                  {profile.householdSize}-member household
                </strong>{' '}
                for{' '}
                <strong className="text-[hsl(var(--instrument-fg))]">
                  {snapshot.locationName}
                </strong>{' '}
                ({snapshot.aqi} US AQI). Pick a suggested question or type below.
              </p>
            </div>
          </InstrumentCard>
        ) : (
          messages.map((msg) => (
            <AssistantMessage
              key={msg.id}
              message={msg}
              onSelectFollowUp={(q) => void runQuestion(q)}
            />
          ))
        )}

        {isGenerating ? (
          <InstrumentCard recessed title="Generating Guidance...">
            <div className="space-y-3">
              <p className="whitespace-pre-wrap text-sm text-[hsl(var(--instrument-muted))]">
                {streamPreview || 'Evaluating verified air quality data and household rules...'}
              </p>
              <TactileButton type="button" size="sm" variant="destructive" onClick={handleStop}>
                <Square className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Stop Generating</span>
              </TactileButton>
            </div>
          </InstrumentCard>
        ) : null}

        {errorMessage && lastQuestion ? (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-destructive/40 bg-destructive/10 p-4 text-sm"
          >
            <span>{errorMessage}</span>
            <TactileButton
              type="button"
              size="sm"
              variant="outline"
              onClick={() => void runQuestion(lastQuestion)}
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>Retry</span>
            </TactileButton>
          </div>
        ) : null}
      </div>

      {/* Input Form */}
      <form onSubmit={handleSubmit} className="space-y-1.5">
        <div className="flex gap-2">
          <label htmlFor="assistant-prompt" className="sr-only">
            Ask BreatheWise AI a question
          </label>
          <Input
            id="assistant-prompt"
            value={promptInput}
            maxLength={MAX_USER_QUESTION_LENGTH}
            onChange={(e) => setPromptInput(e.target.value)}
            placeholder="Ask about outdoor play, walks, indoor air, windows, or commute options..."
            className="min-h-[44px]"
          />
          <TactileButton
            type="submit"
            variant="default"
            disabled={isGenerating || promptInput.trim().length === 0}
            aria-label="Send question"
          >
            <Send className="h-4 w-4" aria-hidden="true" />
            <span className="hidden sm:inline">Send</span>
          </TactileButton>
        </div>
        <div className="text-right text-xs text-muted-foreground tabular-nums">
          {promptInput.length}/{MAX_USER_QUESTION_LENGTH} characters
        </div>
      </form>
    </div>
  );
}

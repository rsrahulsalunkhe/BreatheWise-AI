export interface ImpactDimension {
  metric: string;
  delta: string;
  explanation: string;
}

export interface AssistantActionCard {
  id: string;
  title: string;
  category: 'routine' | 'indoor' | 'commute' | 'community';
  priority: 'critical' | 'recommended' | 'optional';
  directImpact: string;
  impactDimensions: ImpactDimension[];
  targetRoute: string;
}

export type AIProviderId = 'browser-native' | 'rules-based';

export type AIAvailabilityState = 'available' | 'downloadable' | 'downloading' | 'unavailable';

export interface RecommendedActionItem {
  title: string;
  action: string;
  explanation: string;
}

export interface StructuredAssistantOutput {
  summary: string;
  priority: 'P1' | 'P2' | 'P3' | 'P4' | 'P5';
  recommendedActions: RecommendedActionItem[];
  expectedBenefit: string;
  alternatives: string[];
  limitations: string[];
  sourceIds: string[];
  followUpQuestions: string[];
}

export type AssistantMessage =
  | {
      id: string;
      role: 'user';
      content: string;
      createdAt: string;
    }
  | {
      id: string;
      role: 'assistant';
      providerId: AIProviderId;
      providerLabel: string;
      fallbackUsed: boolean;
      structured: StructuredAssistantOutput;
      createdAt: string;
    };

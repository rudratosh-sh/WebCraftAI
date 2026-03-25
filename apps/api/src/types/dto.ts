export interface UserDto {
  id: number;
  name: string;
  email: string;
  role: string;
  status: string;
  avatar: string | null;
  locale: string | null;
  planId: number | null;
  buildCredits: string; // BigInt serialized as string
  referralCreditBalance: string;
  emailVerifiedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface PlanDto {
  id: number;
  name: string;
  slug: string;
  description: string | null;
  price: string;
  billingPeriod: string;
  features: string[] | null;
  isActive: boolean;
  isPopular: boolean;
  monthlyBuildCredits: string;
  maxProjects: number | null;
  enableSubdomains: boolean;
  enableCustomDomains: boolean;
  enableFirebase: boolean;
  enableFileStorage: boolean;
}

export interface SubscriptionDto {
  id: number;
  userId: number;
  planId: number;
  status: string;
  amount: string;
  paymentMethod: string | null;
  startsAt: string | null;
  renewalAt: string | null;
  endsAt: string | null;
  createdAt: string;
}

export interface ProjectDto {
  id: string;
  userId: number;
  name: string;
  description: string | null;
  buildStatus: string;
  subdomain: string | null;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Message {
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp?: string;
}

export interface AiSettingsDto {
  preferredProvider: string;
  preferredModel: string | null;
  hasOpenaiKey: boolean;
  hasAnthropicKey: boolean;
  hasGrokKey: boolean;
  hasDeepseekKey: boolean;
  hasZhipuKey: boolean;
  soundsEnabled: boolean;
  soundStyle: string;
  soundVolume: number;
}

export interface ConsentDto {
  id: string;
  type: string;
  accepted: boolean;
  acceptedAt: string | null;
  version: string;
}

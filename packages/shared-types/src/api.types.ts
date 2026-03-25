export interface ApiResponse<T> {
  data: T;
}

export interface ApiError {
  error: {
    code: string;
    message: string;
  };
}

export interface UserDto {
  id: string;
  name: string;
  email: string;
  createdAt: string;
}

export interface ProjectDto {
  id: string;
  name: string;
  description?: string;
  status: 'idle' | 'running' | 'deploying' | 'error';
  userId: string;
  createdAt: string;
  updatedAt: string;
}

export interface PlanDto {
  id: string;
  name: string;
  price: number;
  features: string[];
}

export interface SubscriptionDto {
  id: string;
  userId: string;
  planId: string;
  status: 'active' | 'cancelled' | 'past_due';
  currentPeriodEnd: string;
}

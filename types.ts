export interface Lead {
  name: string;
  website: string;
  city: string;
  state: string;
  industry: string;
  phone: string;
  email: string;
  notes?: string;
}

export interface SearchState {
  isLoading: boolean;
  error: string | null;
  hasSearched: boolean;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: Date;
}

export type TargetState = 'CA' | 'AZ' | 'TX' | 'FL' | 'NY' | 'NJ' | 'IL' | 'MA';

export const AVAILABLE_STATES: TargetState[] = ['CA', 'AZ', 'TX', 'FL', 'NY', 'NJ' ,'IL', 'MA'];
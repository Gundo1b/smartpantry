export interface InventoryItem {
  id: string;
  name: string;
  addedAt: number;
}

export interface Recipe {
  name: string;
  description: string;
  ingredientsUsed: string[];
  missingIngredients: string[];
  instructions: string[];
  difficulty: 'Easy' | 'Medium' | 'Hard';
  timeMinutes: number;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: number;
}

export enum AppTab {
  INVENTORY = 'inventory',
  CHEF = 'chef',
  CHAT = 'chat',
  SETTINGS = 'settings',
}

export interface User {
  id: string;
  email: string;
}

export interface AuthState {
  user: User | null;
  loading: boolean;
}

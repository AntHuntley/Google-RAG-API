export interface UploadedFile {
  id: string;
  name: string;
  type: string; // 'application/pdf' | 'text/plain' | etc.
  data: string; // base64 encoded string
  size: number;
}

export interface Message {
  id: string;
  role: 'user' | 'model' | 'system';
  text: string;
  timestamp: number;
  isError?: boolean;
}

export interface ChatState {
  isLoading: boolean;
  history: Message[];
  error: string | null;
}

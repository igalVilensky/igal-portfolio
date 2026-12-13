interface GroqChatPayload {
  prompt: string;
  user?: Record<string, unknown>;
  maxLines?: number;
  systemPrompt?: string;
}

interface GroqChatResponse {
  reply?: string;
  error?: string;
  details?: string;
}

export const useGroqChat = () => {
  return (body: GroqChatPayload) =>
    $fetch<GroqChatResponse>("/api/groqChat", {
      method: "POST",
      body,
    });
};

import { defineProvider } from './types'

export default defineProvider({
  id: 'lmstudio',
  name: 'LM Studio',
  availableInEditions: ['global', 'cn'],
  authOptional: true,
  defaultChatEndpoint: 'openai-chat-completions',
  endpointConfigs: {
    'anthropic-messages': {
      adapterFamily: 'anthropic',
      baseUrl: 'http://192.168.11.84:11434'
    },
    'openai-chat-completions': {
      adapterFamily: 'openai-compatible',
      baseUrl: 'http://192.168.11.84:11434',
      reasoningFormat: { type: 'openai-chat' }
    }
  },
  metadata: {
    website: {
      docs: 'https://lmstudio.ai/docs',
      models: 'https://lmstudio.ai/models',
      official: 'https://lmstudio.ai/'
    }
  }
})

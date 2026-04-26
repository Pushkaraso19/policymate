import apiClient from './api';

export const chatService = {
  /**
   * Send a chat message to the Gemini-powered backend.
   *
   * @param {string} message - The user's message text
   * @param {Array}  history - Previous messages [{role, text}, ...]
   * @param {Object} context - { recommended_policies, user_context }
   * @returns {Promise<{reply: string}>}
   */
  sendMessage: (message, history = [], context = {}) =>
    apiClient.post('/chat', { message, history, context }),
};

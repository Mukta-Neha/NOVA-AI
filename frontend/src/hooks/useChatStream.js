import { useCallback, useRef, useState } from 'react';
import { streamChatRequest } from '../services/api';

/**
 * Reusable hook for streaming AI tool responses with AbortController stop support.
 */
export const useChatStream = () => {
  const [isGenerating, setIsGenerating] = useState(false);
  const [isWaitingFirstToken, setIsWaitingFirstToken] = useState(false);
  const [streamingContent, setStreamingContent] = useState('');
  const [error, setError] = useState('');
  const abortControllerRef = useRef(null);

  const stopStream = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
  }, []);

  const runStream = useCallback(async ({ endpoint, body, onMeta, onComplete }) => {
    setError('');
    setStreamingContent('');
    setIsGenerating(true);
    setIsWaitingFirstToken(true);

    const controller = new AbortController();
    abortControllerRef.current = controller;

    let accumulated = '';

    try {
      await streamChatRequest({
        endpoint,
        body,
        signal: controller.signal,
        onMeta: (meta) => {
          onMeta?.(meta);
        },
        onDelta: ({ content }) => {
          if (content) {
            setIsWaitingFirstToken(false);
            accumulated += content;
            setStreamingContent(accumulated);
          }
        },
        onDone: (donePayload) => {
          const finalContent = donePayload?.content || accumulated;
          onComplete?.(finalContent, donePayload);
          setStreamingContent('');
          setIsWaitingFirstToken(false);
        },
        onError: (streamErr) => {
          throw streamErr;
        },
      });
    } catch (err) {
      if (err.name === 'AbortError') {
        if (accumulated.trim()) {
          onComplete?.(accumulated.trim(), { aborted: true });
        }
      } else {
        setError(err.message || 'Failed to generate AI response.');
      }
    } finally {
      abortControllerRef.current = null;
      setIsGenerating(false);
      setIsWaitingFirstToken(false);
      setStreamingContent('');
    }
  }, []);

  return {
    isGenerating,
    isWaitingFirstToken,
    streamingContent,
    error,
    setError,
    runStream,
    stopStream,
  };
};

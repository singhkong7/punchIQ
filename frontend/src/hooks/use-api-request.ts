'use client';

import { useCallback, useState } from 'react';

export function useApiRequest<TInput, TOutput>(
  request: (input: TInput) => Promise<TOutput>,
) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const execute = useCallback(
    async (input: TInput): Promise<TOutput> => {
      setLoading(true);
      setError(null);
      try {
        return await request(input);
      } catch (requestError) {
        const message =
          requestError instanceof Error
            ? requestError.message
            : 'Something went wrong. Please try again.';
        setError(message);
        throw requestError;
      } finally {
        setLoading(false);
      }
    },
    [request],
  );

  return { execute, loading, error };
}

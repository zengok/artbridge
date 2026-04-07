import { useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../services/api';

export const usePostComments = (postId: string) => {
  return useInfiniteQuery({
    queryKey: ['comments', postId],
    queryFn: async ({ pageParam }) => {
      const { data } = await api.get(`/posts/${postId}/comments`, {
        params: { cursor: pageParam }
      });
      return data.data; // { data: Comment[], nextCursor, hasMore }
    },
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) => lastPage.hasMore ? lastPage.nextCursor : undefined,
    staleTime: 60000,
  });
};

export const useCommentReplies = (commentId: string) => {
  return useInfiniteQuery({
    queryKey: ['commentReplies', commentId],
    queryFn: async ({ pageParam }) => {
      const { data } = await api.get(`/comments/${commentId}/replies`, {
        params: { cursor: pageParam }
      });
      return data.data;
    },
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) => lastPage.hasMore ? lastPage.nextCursor : undefined,
    enabled: false, // Manual trigger
  });
};

export const useCreateComment = (postId: string) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ content, parentId }: { content: string, parentId?: string }) => {
      const { data } = await api.post(`/posts/${postId}/comments`, { content, parentId });
      return data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['comments', postId] });
      // Optimistic update of comment count in feed could be done here similar to like
    }
  });
};

export const useDeleteComment = (postId: string) => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (commentId: string) => {
      await api.delete(`/comments/${commentId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['comments', postId] });
    }
  });
};

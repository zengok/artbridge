import { useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../services/api';

interface ToggleLikeVariables {
  postId: string;
}

export const useLikePost = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ postId }: ToggleLikeVariables) => {
      const { data } = await api.post(`/posts/${postId}/like`);
      return data.data; // { liked: boolean, likeCount: number }
    },
    onMutate: async ({ postId }) => {
      // Cancel any outgoing refetches so they don't overwrite our optimistic update
      await queryClient.cancelQueries({ queryKey: ['feed'] });
      await queryClient.cancelQueries({ queryKey: ['explore'] });

      // Helper to update a post in paginated data
      const updatePostInQuery = (queryKey: string[]) => {
        const previousData = queryClient.getQueryData(queryKey);
        
        if (previousData) {
          queryClient.setQueryData(queryKey, (old: any) => {
            if (!old?.pages) return old;
            return {
              ...old,
              pages: old.pages.map((page: any) => ({
                ...page,
                data: page.data.map((post: any) => {
                  if (post.id === postId) {
                    const isLiked = !post.isLiked;
                    const likeCount = Math.max(0, post.likeCount + (isLiked ? 1 : -1));
                    return { ...post, isLiked, likeCount };
                  }
                  return post;
                })
              }))
            };
          });
        }
        return previousData;
      };

      const prevFeed = updatePostInQuery(['feed']);
      const prevExplore = updatePostInQuery(['explore']);

      return { prevFeed, prevExplore };
    },
    onError: (err, { postId }, context) => {
      if (context?.prevFeed) {
        queryClient.setQueryData(['feed'], context.prevFeed);
      }
      if (context?.prevExplore) {
        queryClient.setQueryData(['explore'], context.prevExplore);
      }
    },
    onSettled: () => {
      // We don't invalidate completely to avoid jumpy UI, optimistic update is usually enough
      // But we could invalidate specific post if needed
    }
  });
};

import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as userService from '../services/user.service';

export const useMyProfile = (enabled = true) => {
  return useQuery({
    queryKey: ['myProfile'],
    queryFn: () => userService.getMyProfile(),
    staleTime: 5 * 60 * 1000, // 5 dk
    enabled
  });
};

export const useUserProfile = (id: string, enabled = true) => {
  return useQuery({
    queryKey: ['userProfile', id],
    queryFn: () => userService.getUserProfile(id),
    staleTime: 5 * 60 * 1000,
    enabled
  });
};

export const useUpdateProfile = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: (data: any) => userService.updateProfile(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['myProfile'] });
    }
  });
};

export const useFollow = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: (id: string) => userService.followUser(id),
    onSuccess: (_, id) => {
      queryClient.invalidateQueries({ queryKey: ['userProfile', id] });
      queryClient.invalidateQueries({ queryKey: ['myProfile'] });
      queryClient.invalidateQueries({ queryKey: ['feed'] });
    }
  });
};

export const useUnfollow = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: (id: string) => userService.unfollowUser(id),
    onSuccess: (_, id) => {
      queryClient.invalidateQueries({ queryKey: ['userProfile', id] });
      queryClient.invalidateQueries({ queryKey: ['myProfile'] });
      queryClient.invalidateQueries({ queryKey: ['feed'] });
    }
  });
};

export const useInfiniteUserPosts = (userId: string) => {
  return useInfiniteQuery({
    queryKey: ['userPosts', userId],
    queryFn: ({ pageParam }) => userService.getUserPosts(userId, pageParam),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) => lastPage.nextCursor,
    staleTime: 5 * 60 * 1000,
  });
};

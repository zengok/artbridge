import { create } from 'zustand';
import { ArtCategory } from '../types';

interface PostState {
  selectedCategory: ArtCategory | null;
  isCreating: boolean;
  setSelectedCategory: (category: ArtCategory | null) => void;
  setIsCreating: (value: boolean) => void;
}

export const usePostStore = create<PostState>((set) => ({
  selectedCategory: null,
  isCreating: false,
  setSelectedCategory: (category) => set({ selectedCategory: category }),
  setIsCreating: (value) => set({ isCreating: value }),
}));

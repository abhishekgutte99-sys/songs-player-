import { useLibrary } from '../context/LibraryContext';

export function useMusic() {
  return useLibrary();
}

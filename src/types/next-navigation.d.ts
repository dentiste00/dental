declare module 'next/navigation' {
  import { ComponentType } from 'react';
  
  export function useRouter(): {
    push: (url: string) => void;
    back: () => void;
    replace: (url: string) => void;
    refresh: () => void;
    prefetch: (url: string) => void;
  };

  export function useParams(): Record<string, string | string[]>;
  
  export function useSearchParams(): URLSearchParams;
  
  export function usePathname(): string;
  
  export function useSelectedLayoutSegment(parallelRoutesKey?: string): string | null;
  
  export function useSelectedLayoutSegments(parallelRoutesKey?: string): string[];
  
  export function redirect(path: string): never;
  
  export function notFound(): never;
  
  export function useServerInsertedHTML(
    callback: () => React.ReactNode
  ): void;
  
  export function useRouter(): {
    push: (href: string) => void;
    replace: (href: string) => void;
    back: () => void;
    prefetch: (href: string) => void;
  };
}

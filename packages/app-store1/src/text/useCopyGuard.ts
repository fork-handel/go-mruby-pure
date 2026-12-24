import { useEffect, type RefObject } from 'react';

/** The host may forbid copying out of the file (DisableCopy): the field then swallows copy and cut. */
export function useCopyGuard(field: RefObject<unknown>, disabled: boolean) {
  useEffect(() => {
    const node = field.current as HTMLElement | null;
    if (!disabled || !node?.addEventListener) return;
    const block = (e: Event) => e.preventDefault();
    node.addEventListener('copy', block);
    node.addEventListener('cut', block);
    return () => {
      node.removeEventListener('copy', block);
      node.removeEventListener('cut', block);
    };
  }, [field, disabled]);
}

import { useEffect, useRef, type KeyboardEvent } from 'react';
import { Platform, type Text, type View } from 'react-native';
import { useIsFocused } from '@react-navigation/native';

// React Native Web handles Enter on Pressable, but only buttons get Space.
// Each group contains just its own radio or tab siblings, in visual order.
export function groupKeys(
  role: 'radio' | 'tab',
  index: number,
  tabStop: boolean,
  select: (index: number) => void,
  disabled = false,
) {
  if (Platform.OS !== 'web') return {};
  return {
    tabIndex: (tabStop && !disabled ? 0 : -1) as 0 | -1,
    onKeyDown(event: KeyboardEvent<HTMLElement>) {
      if (disabled || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      const items = event.currentTarget.parentElement?.querySelectorAll<HTMLElement>('[role=' + role + ']');
      if (!items?.length) return;
      let next = index;
      switch (event.key) {
        case 'ArrowUp':
          if (role === 'tab') return;
          next--;
          break;
        case 'ArrowDown':
          if (role === 'tab') return;
          next++;
          break;
        case 'ArrowLeft':
          next--;
          break;
        case 'ArrowRight':
          next++;
          break;
        case 'Home':
          next = 0;
          break;
        case 'End':
          next = items.length - 1;
          break;
        case ' ':
          break;
        default:
          return;
      }
      event.preventDefault();
      next = (next + items.length) % items.length;
      items[next].focus();
      select(next);
    },
  };
}

// Read the new context before the next control, without adding a Tab stop.
export function useWebFocus<T extends Text | View>(active: boolean) {
  const ref = useRef<T>(null);
  useEffect(() => {
    if (Platform.OS === 'web' && active) ref.current?.focus();
  }, [active]);
  return Platform.OS === 'web' ? { ref, tabIndex: -1 as const } : {};
}

// Remember the trigger before the stack hides it. A completed review may
// remove its trigger, in which case return to the selected navigation tab.
export function useReturnFocus() {
  const focused = useIsFocused();
  const trigger = useRef<HTMLElement | null>(null);
  useEffect(() => {
    if (!focused || !trigger.current) return;
    const node = trigger.current;
    trigger.current = null;
    if (node.isConnected) node.focus();
    else document.querySelector<HTMLElement>('[role=tab][aria-selected=true]')?.focus();
  }, [focused]);
  return () => {
    if (Platform.OS === 'web' && document.activeElement instanceof HTMLElement) {
      trigger.current = document.activeElement;
    }
  };
}

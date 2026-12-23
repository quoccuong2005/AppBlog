// [TV3] Shared Reduce Motion state: one AccessibilityInfo subscription for the
// whole app instead of one per list row.
import { useSyncExternalStore } from 'react';
import { AccessibilityInfo } from 'react-native';

let current = false;
let override: boolean | null = null;
let started = false;
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach(listener => listener());
}

function update(value: boolean) {
  if (current !== value) {
    current = value;
    emit();
  }
}

function start() {
  if (started) {
    return;
  }
  started = true;
  AccessibilityInfo.isReduceMotionEnabled()
    .then(value => update(Boolean(value)))
    .catch(() => undefined);
  AccessibilityInfo.addEventListener('reduceMotionChanged', value =>
    update(Boolean(value)),
  );
}

function subscribe(listener: () => void) {
  start();
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function snapshot() {
  return override ?? current;
}

/** True when the user turned on Settings → Accessibility → Motion → Reduce Motion. */
export function useReducedMotion(): boolean {
  return useSyncExternalStore(subscribe, snapshot, snapshot);
}

/** Test hook: force the value (null restores the system value). */
export function setReducedMotionOverride(value: boolean | null) {
  override = value;
  emit();
}

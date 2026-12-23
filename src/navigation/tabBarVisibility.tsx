import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  AccessibilityInfo,
  Keyboard,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';

/**
 * The reader tab bar floats over the screens so the Home feed can slide it
 * away while reading (Threads-style) and show a round "+" instead.
 *
 * Three small contexts keep re-renders local: toggling the bar re-renders the
 * bar only, not the feed.
 *  - control: stable setters, used by the feed and the bar.
 *  - hidden: read by the bar only.
 *  - inset: the bar's height, so screens keep their content above it.
 */
type Control = {
  setHidden: (hidden: boolean) => void;
  setBarHeight: (height: number) => void;
};
const noop = () => {};
const ControlContext = createContext<Control>({
  setHidden: noop,
  setBarHeight: noop,
});
const HiddenContext = createContext(false);
/** Height of the floating tab bar; 0 outside the reader tabs. */
export const TabBarInsetContext = createContext(0);

export function TabBarVisibilityProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [hidden, setHidden] = useState(false);
  const [barHeight, setBarHeight] = useState(0);
  const [keyboard, setKeyboard] = useState(false);
  const [screenReader, setScreenReader] = useState(false);

  useEffect(() => {
    let alive = true;
    AccessibilityInfo.isScreenReaderEnabled()
      .then(on => alive && setScreenReader(on))
      .catch(() => {});
    const reader = AccessibilityInfo.addEventListener(
      'screenReaderChanged',
      setScreenReader,
    );
    // The bar hides itself while typing; give that space back to the form.
    const show = Keyboard.addListener('keyboardWillShow', () =>
      setKeyboard(true),
    );
    const hide = Keyboard.addListener('keyboardWillHide', () =>
      setKeyboard(false),
    );
    return () => {
      alive = false;
      reader.remove();
      show.remove();
      hide.remove();
    };
  }, []);

  const control = useMemo(() => ({ setHidden, setBarHeight }), []);
  return (
    <ControlContext.Provider value={control}>
      {/* VoiceOver users keep the tab bar: it never slides away for them. */}
      <HiddenContext.Provider value={hidden && !screenReader}>
        <TabBarInsetContext.Provider value={keyboard ? 0 : barHeight}>
          {children}
        </TabBarInsetContext.Provider>
      </HiddenContext.Provider>
    </ControlContext.Provider>
  );
}

export const useTabBarControl = () => useContext(ControlContext);
export const useTabBarHidden = () => useContext(HiddenContext);
export const useTabBarInset = () => useContext(TabBarInsetContext);

/** Scroll distance (pt) in one direction before the bar reacts. */
const THRESHOLD = 6;
/** Near the top the bar always shows. */
const TOP_ZONE = 24;

/**
 * `onScroll` for a feed: scrolling down to read hides the tab bar, scrolling
 * back up shows it. Outside the reader tabs (admin "ReaderHome") it does
 * nothing.
 */
export function useHideTabBarOnScroll() {
  const { setHidden } = useTabBarControl();
  const lastY = useRef(0);
  const hiddenRef = useRef(false);

  // Coming back to the screen: the bar was shown again on tab change.
  useFocusEffect(
    useCallback(() => {
      hiddenRef.current = false;
      return () => {
        hiddenRef.current = false;
        setHidden(false);
      };
    }, [setHidden]),
  );

  return useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      const { contentOffset, contentSize, layoutMeasurement } = e.nativeEvent;
      const y = contentOffset.y;
      const dy = y - lastY.current;
      lastY.current = y;
      // Ignore the rubber-band bounce past the end of the list.
      const pastEnd = y + layoutMeasurement.height > contentSize.height - 1;
      let next = hiddenRef.current;
      if (y <= TOP_ZONE) {
        next = false;
      } else if (pastEnd && contentSize.height > layoutMeasurement.height) {
        return;
      } else if (dy > THRESHOLD) {
        next = true;
      } else if (dy < -THRESHOLD) {
        next = false;
      }
      if (next !== hiddenRef.current) {
        hiddenRef.current = next;
        setHidden(next);
      }
    },
    [setHidden],
  );
}

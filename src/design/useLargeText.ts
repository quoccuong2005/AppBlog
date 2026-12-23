// [TV3] True at accessibility text sizes, so horizontal layouts (cover + text,
// label + action) can stack vertically instead of squeezing the text.
import { useWindowDimensions } from 'react-native';

export const LARGE_TEXT_SCALE = 1.5;

export function isLargeText(fontScale: number): boolean {
  return fontScale >= LARGE_TEXT_SCALE;
}

export function useLargeText(): boolean {
  return isLargeText(useWindowDimensions().fontScale);
}

/** Props for a moderation list shown inside the admin "Kiểm duyệt" tab. */
export interface EmbeddedModerationProps {
  /** Drop the screen's own title bar: the host screen draws it. */
  embedded?: boolean;
  /** Called after an action changes what is waiting for review. */
  onChanged?: () => void;
}

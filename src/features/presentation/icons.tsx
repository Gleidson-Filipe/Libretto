import {
  AppWindow, ArrowLeft, ArrowLeftRight, ArrowRight, ArrowUp, AudioWaveform, BellRing, BookmarkPlus, CalendarX2, ChartNoAxesColumn, CheckCheck,
  CircleCheck, CircleDashed, CircleGauge, Clapperboard, ClockArrowUp, Columns2, Crop, DoorOpen, Ellipsis, Eraser, ExternalLink,
  Film, Hand, Hash, History, Image, LayoutTemplate, Link, ListChecks, ListTree, MessageCircle, MessageSquare,
  MessageSquarePlus, MousePointer2, Pause, PenTool, Play, Quote, Repeat, Scale, Scissors, Search, Share2, Shuffle, SmilePlus,
  Smartphone, Sparkle, Sparkles, Spline, Square, SquareCheck, StickyNote, Timer, Type, Upload, UserRound, VolumeX,
  Wallpaper, Workflow, X, type LucideIcon, type LucideProps,
} from "lucide-react";

/** Nome do ícone lucide no pen → componente. */
const map: Record<string, LucideIcon> = {
  "app-window": AppWindow, "arrow-left": ArrowLeft, "arrow-left-right": ArrowLeftRight, "arrow-right": ArrowRight, "arrow-up": ArrowUp, "audio-waveform": AudioWaveform,
  "bell-ring": BellRing, "bookmark-plus": BookmarkPlus, "calendar-x-2": CalendarX2,
  "chart-no-axes-column": ChartNoAxesColumn, "check-check": CheckCheck, "circle-check": CircleCheck,
  "circle-dashed": CircleDashed, "circle-gauge": CircleGauge, clapperboard: Clapperboard, "clock-arrow-up": ClockArrowUp,
  "columns-2": Columns2, crop: Crop, "door-open": DoorOpen, ellipsis: Ellipsis, eraser: Eraser, "external-link": ExternalLink,
  film: Film, hand: Hand, hash: Hash, history: History, image: Image, "layout-template": LayoutTemplate, link: Link,
  "list-checks": ListChecks, "list-tree": ListTree, "message-circle": MessageCircle, "message-square": MessageSquare,
  "message-square-plus": MessageSquarePlus, "mouse-pointer-2": MousePointer2, "pen-tool": PenTool, pause: Pause, play: Play,
  quote: Quote, repeat: Repeat, scale: Scale, scissors: Scissors, search: Search, "share-2": Share2, shuffle: Shuffle,
  "smile-plus": SmilePlus, smartphone: Smartphone, sparkle: Sparkle, sparkles: Sparkles, spline: Spline,
  square: Square, "square-check": SquareCheck, "sticky-note": StickyNote, timer: Timer, type: Type, upload: Upload,
  "user-round": UserRound, "volume-x": VolumeX, wallpaper: Wallpaper, workflow: Workflow, x: X,
};

export function Icon({ name, ...rest }: { name: string } & LucideProps) {
  const C = map[name];
  return C ? <C aria-hidden="true" {...rest} /> : null;
}

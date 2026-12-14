import React, {
  lazy,
  MediaHTMLAttributes,
  ReactNode,
  Suspense,
  useLayoutEffect,
  useState,
  useSyncExternalStore,
} from "react";
import "@vidstack/react/player/styles/default/theme.css";
import "@vidstack/react/player/styles/default/layouts/video.css";
import {
  DASHSrc,
  HLSSrc,
  isDASHProvider,
  isHLSProvider,
  isHLSSrc,
  MediaPlayer,
  MediaProvider,
  MediaProviderAdapter,
  useMediaRemote,
  useMediaState,
  VideoSrc,
} from "@vidstack/react";
import { defaultLayoutIcons, DefaultVideoLayout } from "@vidstack/react/player/layouts/default";
import "./videoplayer.css";
import { Spinner } from "@heroui/react";
import cx from "classnames";
import { TextIcon } from "@/components/teletext/icons";

declare global {
  interface Window {
    dashjs?: typeof import("dashjs");
  }
}

// Vidstack loads dash.js and hls.js off jsDelivr by default; serve them from our own bundle
// instead, so the Content-Security-Policy can keep scripts to our own origin.
// Each only ends up in a chunk the browser fetches once a source of its kind is selected.
const loadDashjs = async () => {
  const dashjs = (await import("dashjs")).default;
  // The UMD build only assigns `window.dashjs` when loaded through a <script> tag,
  // and vidstack reads that global to check for Media Source support.
  window.dashjs ??= dashjs;
  return { default: dashjs };
};

const loadHlsjs = () => import("hls.js");

const onProviderChange = (provider: MediaProviderAdapter | null) => {
  if (isDASHProvider(provider)) provider.library = loadDashjs;
  if (isHLSProvider(provider)) provider.library = loadHlsjs;
};

// Safari is the only browser that can AirPlay, and only a stream it plays itself: through
// (Managed)MediaSource the page builds the stream, there is no URL for an Apple TV to fetch, and
// hls.js and dash.js both switch remote playback off, which hides the AirPlay button. iOS 17+ has
// ManagedMediaSource, so left to itself vidstack would choose hls.js or dash.js there. On a
// browser that can AirPlay, HLS goes first and plays natively; that also hands seeking to the
// system player. Everywhere else nothing changes: DASH (with AV1) stays first and live keeps hls.js.
const canAirPlay = () => "WebKitPlaybackTargetAvailabilityEvent" in window;
const noSubscription = () => () => {};

export const useCanAirPlay = () => useSyncExternalStore(noSubscription, canAirPlay, () => false);

// False while rendering on the server and during hydration, true from then on.
const useHydrated = () =>
  useSyncExternalStore(
    noSubscription,
    () => true,
    () => false,
  );

type PlayerSource = VideoSrc | DASHSrc | HLSSrc;

export const hlsFirst = (src: string | PlayerSource | PlayerSource[]) =>
  Array.isArray(src)
    ? [...src.filter(isHLSSrc), ...src.filter((source) => !isHLSSrc(source))]
    : src;

// Next keeps the last few pages in the document, hidden, rather than
// unmounting them (React Activity), so a player left behind by a navigation
// would go on playing out of sight. Hiding runs layout-effect cleanups, so
// pause there; coming back shows it paused where it was.
const PauseWhenHidden = () => {
  const remote = useMediaRemote();
  useLayoutEffect(() => () => remote.pause(), [remote]);
  return null;
};

// With `load="play"` vidstack only renders its load layout — a small centre play button — until
// playback starts, and its click-to-play gestures don't exist yet. Cover the whole poster so any
// click starts the video. The real play button stays on top for keyboard and screen reader users.
const StartOnClick = () => {
  const started = useMediaState("started");
  const remote = useMediaRemote();

  if (started) return null;

  return (
    <div
      aria-hidden
      className="absolute inset-0 z-40 cursor-pointer"
      onPointerUp={(event) => {
        if (event.button !== 0) return;
        remote.play(event.nativeEvent);
      }}
    />
  );
};

// Anything drawn over the still frame - the schedule listing on the front page -
// belongs to the poster, not to the stream: once playback starts it goes away and
// leaves the picture and vidstack's own controls alone.
const BeforePlayback = ({ children }: { children: ReactNode }) => {
  const started = useMediaState("started");

  if (started) return null;

  return <>{children}</>;
};

export const UnsupportedVideoMessage = ({ mediaPending = false }: { mediaPending?: boolean }) => {
  const error = useMediaState("error");

  if (mediaPending || error?.code !== 4) return null;

  return (
    <div
      role="alert"
      className="pointer-events-none absolute inset-0 z-[5] flex items-center justify-center bg-black/80 px-6 pb-16 text-center text-white"
    >
      <p className="max-w-xl text-base leading-relaxed sm:text-lg">
        Vi beklager, men denne videoen er ikke tilgjengelig i et format støttet av din nettleser. Vi
        jobber med å utbedre problemet.
      </p>
    </div>
  );
};

// vidstack's own <Poster> renders its <img> without a src on the server and only fills it in
// once the player has hydrated, so on a video page the largest image - the browser's LCP
// candidate - couldn't start loading until all the player's JavaScript had run (about 2.7 s
// of load delay on a mid-range phone). This one carries its src in the server HTML, so the
// browser's preload scanner finds it straight away. Like vidstack's, it gives way once
// playback starts.
const ServerPoster = ({ src, blurred }: { src: string; blurred: boolean }) => {
  const started = useMediaState("started");

  if (started) return null;

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      alt=""
      src={src}
      fetchPriority="high"
      decoding="async"
      className={cx(
        "pointer-events-none absolute inset-0 z-[1] size-full object-contain select-none",
        { "blur-md": blurred },
      )}
    />
  );
};

// Teletext is an easter egg: the button is all a page load pays for. The viewer, its
// decoder and font, and the connection to the teletext feed load on the first press.
const TeletextViewer = lazy(() => import("@/components/teletext/TeletextViewer"));

const TeletextButton = ({ onPress }: { onPress: () => void }) => (
  <button
    type="button"
    className="vds-button"
    aria-label="Tekst-TV"
    title="Tekst-TV"
    onClick={onPress}
  >
    <TextIcon className="vds-icon" />
  </button>
);

type VideoPlayerProps = {
  title: string;
  src: string | PlayerSource | PlayerSource[];
  poster?: string;
  mediaPending?: boolean;
  overlay?: ReactNode;
  startTime?: number;
  /**
   * How much the browser may fetch before playback. vidstack's default, "metadata", is cheap
   * for a file, but for a live HLS stream played natively (Safari, and Chromium since it gained
   * native HLS) it means fetching the playlist and the first segments of every rendition: about
   * 1 MB on each front-page visit, before anyone has pressed play.
   */
  preload?: "none" | "metadata" | "auto";
  /** Show the teletext button (the live player). */
  teletext?: boolean;
};

// vidstack's React components destroy their player when React runs their effect cleanups, and
// crash ("can't access property set") if React renders them again afterwards. Next keeps the
// last few pages hidden in the document (React Activity), and hiding a page runs exactly those
// cleanups, so going from the front page to the archive and back crashed the page. Take the
// player out while its page is hidden and build a fresh one when the page comes back.
export const VideoPlayer = (props: VideoPlayerProps) => {
  const [shown, setShown] = useState(true);
  useLayoutEffect(() => {
    // Runs again when a hidden page is shown; the one extra render is the point.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setShown(true);
    return () => setShown(false);
  }, []);

  if (!shown) return <div className="aspect-video w-full bg-black" />;

  return <Player {...props} />;
};

const Player = ({
  title,
  src,
  poster,
  mediaPending,
  overlay,
  startTime,
  preload,
  teletext,
}: VideoPlayerProps) => {
  const airPlay = useCanAirPlay();
  const hydrated = useHydrated();
  const [teletextOpen, setTeletextOpen] = useState(false);
  // vidstack types mediaProps as plain HTMLAttributes but spreads it onto the <video>.
  const mediaProps: MediaHTMLAttributes<HTMLMediaElement> | undefined = preload
    ? { preload }
    : undefined;

  return (
    <MediaPlayer
      title={title}
      src={airPlay ? hlsFirst(src) : src}
      preferNativeHLS={airPlay}
      poster={poster}
      aspectRatio="16/9"
      load="play"
      // iPhone Safari otherwise hands the video to its own fullscreen player on play,
      // and none of these controls (the teletext button among them) are shown there.
      playsInline
      preload={preload}
      currentTime={startTime}
      onProviderChange={onProviderChange}
      // The teletext viewer takes the keyboard: digits key in pages there.
      keyDisabled={teletextOpen}
    >
      {mediaPending && (
        <div className="absolute z-50 inset-0 bg-default-800/20 flex flex-col items-center justify-center gap-8">
          <h2>Vennligst vent mens vi behandler din video...</h2>
          <Spinner size={"lg"} />
          <p>Det kan drøye en stund.</p>
        </div>
      )}
      <UnsupportedVideoMessage mediaPending={mediaPending} />
      <StartOnClick />
      <PauseWhenHidden />
      {overlay && <BeforePlayback>{overlay}</BeforePlayback>}
      {/* vidstack's first client render puts the sources in the <video> as <source> children
          (meant for server rendering). Without preload="none" on the element itself the
          browser starts fetching them on its own the moment they appear, load="play" or not. */}
      <MediaProvider mediaProps={mediaProps}>
        {poster ? <ServerPoster src={poster} blurred={!!mediaPending} /> : null}
      </MediaProvider>
      {teletextOpen && (
        <Suspense fallback={null}>
          <TeletextViewer onClose={() => setTeletextOpen(false)} />
        </Suspense>
      )}
      {/* vidstack's tooltips can't be rendered on the server: their constructor reaches for
          `window`. The layout draws them whenever it knows the source is a plain video file
          (WebM, Ogg), so on most video pages the server render threw, React gave up on the
          page's Suspense boundary (minified error #419) and the page was built in the browser
          instead. The controls do nothing before hydration anyway; the poster above is what
          the server HTML needs. */}
      {hydrated && (
        <DefaultVideoLayout
          icons={defaultLayoutIcons}
          colorScheme={"system"}
          slots={
            teletext
              ? { beforeFullscreenButton: <TeletextButton onPress={() => setTeletextOpen(true)} /> }
              : undefined
          }
        />
      )}
    </MediaPlayer>
  );
};

export default VideoPlayer;


import { useEffect, useRef, useState } from "react";

interface TeleprompterProps {
  script: string;
  onClose: () => void;
  onSettings: () => void;
  textSize: number;
  onTextSizeChange: (value: number) => void;
  speed: number;
  onSpeedChange: (value: number) => void;
  margin: number;
  onMarginChange: (value: number) => void;
  mirrorText: boolean;
  fullScreen: boolean;
  onFullScreenChange: (value: boolean) => void;
  isLight: boolean;
}

function splitIntoSentences(text: string): string[] {
  const sentences: string[] = [];
  let sentenceStart = 0;

  for (let index = 0; index < text.length; index += 1) {
    if (!/[.!?]/.test(text[index])) continue;

    let end = index + 1;

    while (end < text.length && /[.!?]/.test(text[end])) {
      end += 1;
    }

    while (end < text.length && /["'”’)}\]]/.test(text[end])) {
      end += 1;
    }

    if (end === text.length || /\s/.test(text[end])) {
      while (end < text.length && /\s/.test(text[end])) {
        end += 1;
      }

      sentences.push(text.slice(sentenceStart, end));
      sentenceStart = end;
      index = end - 1;
    }
  }

  if (sentenceStart < text.length) {
    sentences.push(text.slice(sentenceStart));
  }

  return sentences.filter((sentence) => sentence.length > 0);
}

export default function Teleprompter({
  script,
  onClose,
  onSettings,
  textSize,
  onTextSizeChange,
  speed,
  onSpeedChange,
  margin,
  onMarginChange,
  mirrorText,
  fullScreen,
  onFullScreenChange,
  isLight,
}: TeleprompterProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [verticalPadding, setVerticalPadding] = useState(0);
  const [showShortcuts, setShowShortcuts] = useState(false);
  const [countdownDuration, setCountdownDuration] = useState(3);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [controlsVisible, setControlsVisible] = useState(true);
  const [activeSentenceIndex, setActiveSentenceIndex] = useState(0);

  const scrollRef = useRef<HTMLDivElement>(null);
  const paragraphRef = useRef<HTMLParagraphElement>(null);
  const scrollPositionRef = useRef(0);
  const hideControlsTimeoutRef = useRef<number | null>(null);

  // Highlight the sentence closest to the centre of the reading area.
  const updateActiveSentence = () => {
    const container = scrollRef.current;
    const paragraph = paragraphRef.current;

    if (!container || !paragraph) return;

    const wordElements = Array.from(
      paragraph.querySelectorAll<HTMLElement>("[data-word-index]")
    );

    if (wordElements.length === 0) {
      setActiveSentenceIndex(0);
      return;
    }

    const containerRect = container.getBoundingClientRect();
    const readingPosition = containerRect.top + container.clientHeight / 2;

    let closestDistance = Number.POSITIVE_INFINITY;
    let closestSentenceIndex = 0;

    wordElements.forEach((wordElement) => {
      const rect = wordElement.getBoundingClientRect();
      const wordCenter = rect.top + rect.height / 2;
      const distance = Math.abs(wordCenter - readingPosition);

      if (distance < closestDistance) {
        const sentenceElement = wordElement.closest("[data-sentence-index]");
        const sentenceIndex = sentenceElement?.getAttribute("data-sentence-index");

        if (sentenceIndex !== null && sentenceIndex !== undefined) {
          closestDistance = distance;
          closestSentenceIndex = Number(sentenceIndex);
        }
      }
    });

    setActiveSentenceIndex((current) =>
      current === closestSentenceIndex ? current : closestSentenceIndex
    );
  };

  // Adjust vertical padding to position the first line near the centre.
  useEffect(() => {
    const container = scrollRef.current;
    if (!container) return;

    const updatePadding = () => {
      const height = container.clientHeight;
      const lineHeight = textSize * 1.55;
      setVerticalPadding(Math.max(0, (height - lineHeight) / 2));
    };

    updatePadding();

    const observer = new ResizeObserver(updatePadding);
    observer.observe(container);

    return () => observer.disconnect();
  }, [textSize, fullScreen]);

  // Reset playback when the script changes.
  useEffect(() => {
    setIsPlaying(false);
    setCountdown(null);
    setProgress(0);
    setControlsVisible(true);
    setActiveSentenceIndex(0);
    scrollPositionRef.current = 0;

    if (scrollRef.current) {
      scrollRef.current.scrollTop = 0;
    }
  }, [script]);

  // Set the initial highlighted sentence after the script is rendered.
  useEffect(() => {
    updateActiveSentence();
  }, [script]);

  // Auto-hide controls after 3 seconds during playback or full-screen mode.
  useEffect(() => {
    if (hideControlsTimeoutRef.current !== null) {
      window.clearTimeout(hideControlsTimeoutRef.current);
      hideControlsTimeoutRef.current = null;
    }

    if ((!isPlaying && !fullScreen) || countdown !== null) {
      setControlsVisible(true);
      return;
    }

    setControlsVisible(true);

    hideControlsTimeoutRef.current = window.setTimeout(() => {
      setControlsVisible(false);
      hideControlsTimeoutRef.current = null;
    }, 3000);

    return () => {
      if (hideControlsTimeoutRef.current !== null) {
        window.clearTimeout(hideControlsTimeoutRef.current);
        hideControlsTimeoutRef.current = null;
      }
    };
  }, [isPlaying, countdown, fullScreen]);

  // Show controls again when the user interacts with the screen.
  const handleUserActivity = () => {
    setControlsVisible(true);

    if (hideControlsTimeoutRef.current !== null) {
      window.clearTimeout(hideControlsTimeoutRef.current);
      hideControlsTimeoutRef.current = null;
    }

    if ((isPlaying || fullScreen) && countdown === null) {
      hideControlsTimeoutRef.current = window.setTimeout(() => {
        setControlsVisible(false);
        hideControlsTimeoutRef.current = null;
      }, 3000);
    }
  };

  // Countdown before playback starts.
  useEffect(() => {
    if (countdown === null) return;

    if (countdown === 0) {
      setCountdown(null);
      setIsPlaying(true);
      return;
    }

    const timeout = window.setTimeout(() => {
      setCountdown((current) =>
        current === null ? null : current - 1
      );
    }, 1000);

    return () => window.clearTimeout(timeout);
  }, [countdown]);

  // Word-based scrolling: each visual line gets reading time
  // based on the number of words it contains.
  useEffect(() => {
    if (!isPlaying) return;

    const container = scrollRef.current;
    const paragraph = paragraphRef.current;

    if (!container || !paragraph) return;

    const wordElements = Array.from(
      paragraph.querySelectorAll<HTMLElement>("[data-word-index]")
    );

    if (wordElements.length === 0) {
      setIsPlaying(false);
      return;
    }

    const containerRect = container.getBoundingClientRect();
    const lineMap = new Map<number, { top: number; words: number }>();

    // Measure each word and group words that share the same visual line.
    wordElements.forEach((wordElement) => {
      const rect = wordElement.getBoundingClientRect();
      const lineTop = Math.round(rect.top);
      const existingLine = lineMap.get(lineTop);

      if (existingLine) {
        existingLine.words += 1;
      } else {
        lineMap.set(lineTop, {
          top: rect.top - containerRect.top + container.scrollTop,
          words: 1,
        });
      }
    });

    const lines = [...lineMap.values()].sort(
      (a, b) => a.top - b.top
    );

    if (lines.length === 0) {
      setIsPlaying(false);
      return;
    }

    const maxScroll = container.scrollHeight - container.clientHeight;

    if (maxScroll <= 0) {
      setIsPlaying(false);
      return;
    }

    // Scroll each line into the same reading position, then reach the end.
    const firstLineTop = lines[0].top;

    const targets = lines.map((line) =>
      Math.min(line.top - firstLineTop, maxScroll)
    );

    targets.push(maxScroll);

    let segment = 0;
    let startPosition = container.scrollTop;
    let segmentStartTime = 0;
    let animationFrame = 0;

    // Find the line matching the current position when playback starts/resumes.
    while (
      segment < lines.length - 1 &&
      targets[segment + 1] <= startPosition
    ) {
      segment += 1;
    }

    const scroll = (time: number) => {
      if (segment >= lines.length) {
        setProgress(100);
        setIsPlaying(false);
        return;
      }

      const segmentStart = targets[segment];
      const targetPosition = targets[segment + 1];
      const fullDistance = targetPosition - segmentStart;

      // Skip lines whose targets overlap because the script is short.
      if (targetPosition <= startPosition || fullDistance <= 0) {
        segment += 1;
        startPosition = container.scrollTop;
        segmentStartTime = 0;
        animationFrame = requestAnimationFrame(scroll);
        return;
      }

      if (segmentStartTime === 0) {
        segmentStartTime = time;
      }

      const remainingDistance = targetPosition - startPosition;
      const remainingFraction = remainingDistance / fullDistance;

      const duration =
        (lines[segment].words / speed) *
        60 *
        1000 *
        remainingFraction;

      const elapsed = time - segmentStartTime;
      const fraction =
        duration > 0 ? Math.min(elapsed / duration, 1) : 1;

      const currentPosition =
        startPosition + remainingDistance * fraction;

      container.scrollTop = currentPosition;
      scrollPositionRef.current = currentPosition;

      if (fraction >= 1) {
        container.scrollTop = targetPosition;
        scrollPositionRef.current = targetPosition;

        segment += 1;
        startPosition = targetPosition;
        segmentStartTime = 0;
      }

      if (container.scrollTop >= maxScroll) {
        setProgress(100);
        setIsPlaying(false);
        return;
      }

      animationFrame = requestAnimationFrame(scroll);
    };

    animationFrame = requestAnimationFrame(scroll);

    return () => cancelAnimationFrame(animationFrame);
  }, [isPlaying, speed, textSize, margin, fullScreen]);

  // Update the progress bar and active sentence when the script scrolls.
  const handleScroll = () => {
    const container = scrollRef.current;
    if (!container) return;

    const maxScroll = container.scrollHeight - container.clientHeight;

    if (maxScroll <= 0) {
      setProgress(0);
    } else {
      const percentage = (container.scrollTop / maxScroll) * 100;
      setProgress(Math.max(0, Math.min(100, Math.round(percentage))));
    }

    updateActiveSentence();
  };

  const handleReset = () => {
    setIsPlaying(false);
    setCountdown(null);
    scrollPositionRef.current = 0;

    if (scrollRef.current) {
      scrollRef.current.scrollTop = 0;
    }

    setProgress(0);
    setControlsVisible(true);
    setActiveSentenceIndex(0);
  };

  const togglePlayback = () => {
    if (countdown !== null) {
      setCountdown(null);
      return;
    }

    if (isPlaying) {
      setIsPlaying(false);
      return;
    }

    if (progress >= 100) {
      handleReset();
    }

    if (progress > 0 && progress < 100) {
      setIsPlaying(true);
    } else if (countdownDuration === 0) {
      setIsPlaying(true);
    } else {
      setCountdown(countdownDuration);
    }
  };

  const adjustTextSize = (amount: number) => {
    onTextSizeChange(Math.min(60, Math.max(16, textSize + amount)));
  };

  const adjustSpeed = (amount: number) => {
    onSpeedChange(Math.min(300, Math.max(40, speed + amount)));
  };

  const adjustMargin = (amount: number) => {
    onMarginChange(Math.min(250, Math.max(0, margin + amount)));
  };

  // Keyboard shortcuts.
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;

      // Don't trigger shortcuts while typing.
      if (
        target?.closest(
          'input, textarea, select, [contenteditable="true"]'
        )
      ) {
        return;
      }

      switch (event.key) {
        case " ":
          event.preventDefault();
          togglePlayback();
          break;

        case "ArrowUp":
          event.preventDefault();
          adjustSpeed(10);
          break;

        case "ArrowDown":
          event.preventDefault();
          adjustSpeed(-10);
          break;

        case "+":
        case "=":
          event.preventDefault();
          adjustTextSize(1);
          break;

        case "-":
          event.preventDefault();
          adjustTextSize(-1);
          break;

        case "r":
        case "R":
          event.preventDefault();
          handleReset();
          break;

        case "Escape":
          if (fullScreen) {
            event.preventDefault();
            onFullScreenChange(false);
          }
          break;

        default:
          break;
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [
    fullScreen,
    onFullScreenChange,
    isPlaying,
    progress,
    textSize,
    speed,
    countdown,
    countdownDuration,
  ]);

  const mutedText = isLight ? "text-[#777080]" : "text-gray-400";

  const controlButton = isLight
    ? "bg-[#EAE5F0] text-[#62576F] hover:bg-[#DED5E9] active:bg-[#D5CBDF]"
    : "bg-[#292932] text-gray-200 hover:bg-[#393943] active:bg-[#454550]";

  // Estimate the total reading time using the script word count and selected WPM.
  const wordCount = script.trim()
    ? script.trim().split(/\s+/).filter(Boolean).length
    : 0;

  const estimatedReadingMinutes =
    wordCount > 0 ? Math.max(1, Math.ceil(wordCount / speed)) : 0;

  const estimatedReadingTime =
    estimatedReadingMinutes >= 60
      ? `${Math.floor(estimatedReadingMinutes / 60)}h ${
          estimatedReadingMinutes % 60
        }m`
      : `${estimatedReadingMinutes} min`;

  const sentenceParts = splitIntoSentences(script);
  let wordIndex = 0;

  return (
    <main
      onPointerMove={handleUserActivity}
      onPointerDown={handleUserActivity}
      className={`relative flex h-full min-h-0 flex-col overflow-hidden ${
        isLight
          ? "bg-[#F4F1F8] text-[#302B38]"
          : "bg-[#111217] text-white"
      }`}
    >
      {/* Header */}
      {!fullScreen && (
        <header
          className={`flex shrink-0 items-center justify-between px-3 py-3 transition-opacity duration-300 ${
            controlsVisible
              ? "opacity-100"
              : "pointer-events-none opacity-0"
          }`}
        >
          <button
            onClick={onClose}
            aria-label="Close teleprompter"
            className={`flex h-9 w-9 items-center justify-center rounded-full text-2xl ${
              isLight
                ? "text-[#62576F] hover:bg-[#EAE5F0]"
                : "text-gray-300 hover:bg-[#25252D]"
            }`}
          >
            ×
          </button>

          <div className="flex items-center gap-1">
            {/* Keyboard shortcuts help - desktop only */}
            <div className="relative hidden sm:block">
              <button
                onClick={() => setShowShortcuts((prev) => !prev)}
                aria-label="Show keyboard shortcuts"
                aria-expanded={showShortcuts}
                className={`flex h-9 items-center gap-1 rounded-full px-2 text-sm ${
                  isLight
                    ? "text-[#62576F] hover:bg-[#EAE5F0]"
                    : "text-gray-300 hover:bg-[#25252D]"
                }`}
              >
                <span aria-hidden="true">⌨</span>
                <span className="text-xs font-semibold">?</span>
              </button>

              {showShortcuts && (
                <div
                  className={`absolute right-0 top-11 z-40 w-64 rounded-xl border p-3 shadow-xl ${
                    isLight
                      ? "border-[#DED5E9] bg-white text-[#302B38]"
                      : "border-[#393943] bg-[#1D1D25] text-white"
                  }`}
                >
                  <div className="mb-2 flex items-center justify-between">
                    <h3 className="text-sm font-semibold">
                      Keyboard Shortcuts
                    </h3>
                    <button
                      onClick={() => setShowShortcuts(false)}
                      aria-label="Close keyboard shortcuts"
                      className={`rounded px-2 py-1 text-sm ${
                        isLight
                          ? "hover:bg-[#EAE5F0]"
                          : "hover:bg-[#292932]"
                      }`}
                    >
                      ×
                    </button>
                  </div>

                  <div className="space-y-2 text-xs">
                    {[
                      ["Space", "Play / Pause"],
                      ["↑ / ↓", "Adjust scrolling speed"],
                      ["+ / =", "Increase text size"],
                      ["−", "Decrease text size"],
                      ["R", "Reset script"],
                      ["Esc", "Exit full screen"],
                    ].map(([key, action]) => (
                      <div
                        key={key}
                        className="flex items-center justify-between gap-3"
                      >
                        <span className="font-medium">{action}</span>
                        <kbd
                          className={`shrink-0 rounded-md px-2 py-1 font-mono ${
                            isLight
                              ? "bg-[#F0ECF4] text-[#62576F]"
                              : "bg-[#30303A] text-gray-200"
                          }`}
                        >
                          {key}
                        </kbd>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <button
              onClick={onSettings}
              aria-label="Open settings"
              className={`flex h-9 w-9 items-center justify-center rounded-full text-lg ${
                isLight
                  ? "text-[#62576F] hover:bg-[#EAE5F0]"
                  : "text-gray-300 hover:bg-[#25252D]"
              }`}
            >
              ⚙
            </button>
          </div>
        </header>
      )}

      {/* Full-screen controls */}
      {fullScreen && (
        <div
          className={`absolute right-4 top-4 z-30 transition-opacity duration-300 ${
            controlsVisible
              ? "opacity-100"
              : "pointer-events-none opacity-0"
          }`}
        >
          <button
            onClick={() => onFullScreenChange(false)}
            className="rounded-full bg-[#76658F] px-4 py-2 text-sm text-white shadow-lg"
          >
            Exit Full Screen
          </button>
        </div>
      )}

      {/* Reading Area */}
      <section className="relative min-h-0 flex-1 overflow-hidden">
        <div
          ref={scrollRef}
          onScroll={handleScroll}
          className="h-full overflow-y-auto"
          style={{
            scrollbarWidth: "none",
            paddingTop: `${verticalPadding}px`,
            paddingBottom: `${verticalPadding}px`,
            paddingLeft: `${20 + margin}px`,
            paddingRight: `${20 + margin}px`,
          }}
        >
          <p
            ref={paragraphRef}
            className={`whitespace-pre-wrap ${
              isLight ? "text-[#38323F]" : "text-gray-400"
            }`}
            style={{
              fontSize: `${textSize}px`,
              lineHeight: 1.55,
              transform: mirrorText ? "scaleX(-1)" : "none",
            }}
          >
            {sentenceParts.map((sentence, sentenceIndex) => (
              <span
                key={sentenceIndex}
                data-sentence-index={sentenceIndex}
                className={`rounded-sm transition-colors duration-150 ${
                  activeSentenceIndex === sentenceIndex
                    ? isLight
                      ? "bg-[#E2D8EE] text-[#302B38]"
                      : "bg-[#514466] text-white"
                    : ""
                }`}
              >
                {sentence.split(/(\s+)/).map((token, tokenIndex) => {
                  if (/^\s+$/.test(token)) {
                    return token;
                  }

                  const currentWordIndex = wordIndex;
                  wordIndex += 1;

                  return (
                    <span
                      key={`${sentenceIndex}-${tokenIndex}`}
                      data-word-index={currentWordIndex}
                    >
                      {token}
                    </span>
                  );
                })}
              </span>
            ))}
          </p>
        </div>

        {/* Countdown Overlay */}
        {countdown !== null && (
          <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-black/60 backdrop-blur-sm">
            <p className="mb-3 text-sm font-medium tracking-wide text-white">
              GET READY
            </p>

            <span className="text-7xl font-bold tabular-nums text-white">
              {countdown}
            </span>

            <button
              onClick={() => setCountdown(null)}
              className="mt-6 rounded-full border border-white/50 px-5 py-2 text-sm font-medium text-white hover:bg-white/10"
            >
              Cancel
            </button>
          </div>
        )}
      </section>

      {/* Footer */}
      <footer
        className={`shrink-0 px-3 pb-3 pt-2 ${
          fullScreen
            ? "flex justify-center"
            : `transition-opacity duration-300 ${
                isLight ? "bg-[#F4F1F8]" : "bg-[#111217]"
              } ${
                controlsVisible
                  ? "opacity-100"
                  : "pointer-events-none opacity-0"
              }`
        }`}
      >
        {!fullScreen && (
          <>
            {/* Live Adjustment Controls */}
            <div className="mb-3 grid grid-cols-3 gap-2">
              {/* Text Size */}
              <div className="flex min-w-0 flex-col items-center gap-1">
                <span
                  className={`text-[9px] font-medium uppercase tracking-wide ${mutedText}`}
                >
                  Text Size
                </span>

                <div className="flex items-center gap-1">
                  <button
                    onClick={() => adjustTextSize(-1)}
                    disabled={textSize <= 16}
                    aria-label="Decrease text size"
                    className={`flex h-7 w-7 items-center justify-center rounded-md text-sm disabled:opacity-30 ${controlButton}`}
                  >
                    −
                  </button>

                  <span className="min-w-[36px] text-center text-[11px] font-medium tabular-nums">
                    {textSize}px
                  </span>

                  <button
                    onClick={() => adjustTextSize(1)}
                    disabled={textSize >= 60}
                    aria-label="Increase text size"
                    className={`flex h-7 w-7 items-center justify-center rounded-md text-sm disabled:opacity-30 ${controlButton}`}
                  >
                    +
                  </button>
                </div>
              </div>

              {/* Scroll Speed */}
              <div className="flex min-w-0 flex-col items-center gap-1">
                <span
                  className={`text-[9px] font-medium uppercase tracking-wide ${mutedText}`}
                >
                  Speed
                </span>

                <div className="flex items-center gap-1">
                  <button
                    onClick={() => adjustSpeed(-10)}
                    disabled={speed <= 40}
                    aria-label="Decrease scroll speed"
                    className={`flex h-7 w-7 items-center justify-center rounded-md text-sm disabled:opacity-30 ${controlButton}`}
                  >
                    −
                  </button>

                  <span className="min-w-[42px] text-center text-[11px] font-medium tabular-nums">
                    {speed}
                  </span>

                  <button
                    onClick={() => adjustSpeed(10)}
                    disabled={speed >= 300}
                    aria-label="Increase scroll speed"
                    className={`flex h-7 w-7 items-center justify-center rounded-md text-sm disabled:opacity-30 ${controlButton}`}
                  >
                    +
                  </button>
                </div>
              </div>

              {/* Text Margins */}
              <div className="flex min-w-0 flex-col items-center gap-1">
                <span
                  className={`text-[9px] font-medium uppercase tracking-wide ${mutedText}`}
                >
                  Margins
                </span>

                <div className="flex items-center gap-1">
                  <button
                    onClick={() => adjustMargin(-10)}
                    disabled={margin <= 0}
                    aria-label="Decrease text margins"
                    className={`flex h-7 w-7 items-center justify-center rounded-md text-sm disabled:opacity-30 ${controlButton}`}
                  >
                    −
                  </button>

                  <span className="min-w-[36px] text-center text-[11px] font-medium tabular-nums">
                    {margin}px
                  </span>

                  <button
                    onClick={() => adjustMargin(10)}
                    disabled={margin >= 250}
                    aria-label="Increase text margins"
                    className={`flex h-7 w-7 items-center justify-center rounded-md text-sm disabled:opacity-30 ${controlButton}`}
                  >
                    +
                  </button>
                </div>
              </div>
            </div>

            {/* Progress Bar */}
            <div
              className={`mb-3 h-1.5 overflow-hidden rounded-full ${
                isLight ? "bg-[#E3DDEB]" : "bg-[#292932]"
              }`}
            >
              <div
                className="h-full rounded-full bg-[#76658F] transition-all"
                style={{ width: `${progress}%` }}
              />
            </div>

            {/* Countdown Duration */}
            <div className="mb-3 flex items-center justify-center gap-3">
              <span className={`text-xs ${mutedText}`}>Countdown</span>

              <div
                className={`flex items-center gap-1 rounded-full p-1 ${
                  isLight ? "bg-[#EAE5F0]" : "bg-[#292932]"
                }`}
              >
                {[
                  { label: "None", value: 0 },
                  { label: "3s", value: 3 },
                  { label: "5s", value: 5 },
                  { label: "10s", value: 10 },
                ].map((option) => (
                  <button
                    key={option.value}
                    onClick={() => setCountdownDuration(option.value)}
                    disabled={isPlaying || countdown !== null}
                    aria-label={
                      option.value === 0
                        ? "No countdown"
                        : `${option.value} second countdown`
                    }
                    aria-pressed={countdownDuration === option.value}
                    className={`rounded-full px-3 py-1 text-xs font-medium transition-colors disabled:opacity-50 ${
                      countdownDuration === option.value
                        ? "bg-[#76658F] text-white"
                        : isLight
                          ? "text-[#62576F] hover:bg-[#DED5E9]"
                          : "text-gray-300 hover:bg-[#393943]"
                    }`}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </div>
          </>
        )}

        {/* Playback Controls */}
        <div
          className={`flex items-center ${
            fullScreen ? "justify-center" : "justify-between"
          }`}
        >
          {!fullScreen && (
            <button
              onClick={handleReset}
              aria-label="Reset teleprompter"
              className={`rounded-lg px-3 py-2 text-sm ${
                isLight
                  ? "text-[#62576F] hover:bg-[#EAE5F0]"
                  : "text-gray-300 hover:bg-[#25252D]"
              }`}
            >
              ↺ Reset
            </button>
          )}

          <button
            onClick={togglePlayback}
            aria-label={
              isPlaying
                ? "Pause"
                : countdown !== null
                  ? "Cancel countdown"
                  : "Play"
            }
            className="flex h-12 w-12 items-center justify-center rounded-full bg-[#76658F] text-xl text-white shadow-md hover:bg-[#68577F]"
          >
            {isPlaying ? "Ⅱ" : "▶"}
          </button>

          {!fullScreen && (
            <div className="text-right">
              <p className={`text-sm ${mutedText}`}>
                ◴ {speed} WPM
              </p>
              <p
                className={`text-[10px] ${mutedText}`}
                aria-label={`Estimated total reading time: ${estimatedReadingTime}`}
              >
                Est. {estimatedReadingTime}
              </p>
            </div>
          )}
        </div>
      </footer>
    </main>
  );
}

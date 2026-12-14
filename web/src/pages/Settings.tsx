
import { useState } from "react";

interface SettingsProps {
  textSize: number;
  onTextSizeChange: (value: number) => void;
  speed: number;
  onSpeedChange: (value: number) => void;
  margin: number;
  onMarginChange: (value: number) => void;
  showGuide: boolean;
  onShowGuideChange: (value: boolean) => void;
  mirrorText: boolean;
  onMirrorTextChange: (value: boolean) => void;
  fullScreen: boolean;
  onFullScreenChange: (value: boolean) => void;
  isLight: boolean;
  onThemeChange: (value: boolean) => void;
  hasUnsavedChanges: boolean;
  onBack: () => void;
  onDone: () => void;
  onReset: () => void;
}

export default function Settings({
  textSize,
  onTextSizeChange,
  speed,
  onSpeedChange,
  margin,
  onMarginChange,
  showGuide,
  onShowGuideChange,
  mirrorText,
  onMirrorTextChange,
  fullScreen,
  onFullScreenChange,
  isLight,
  onThemeChange,
  hasUnsavedChanges,
  onBack,
  onDone,
  onReset,
}: SettingsProps) {
  const [showDiscardConfirmation, setShowDiscardConfirmation] =
    useState(false);

  const handleBack = () => {
    if (hasUnsavedChanges) {
      setShowDiscardConfirmation(true);
    } else {
      onBack();
    }
  };

  const handleDiscard = () => {
    setShowDiscardConfirmation(false);
    onBack();
  };

  const Toggle = ({
    label,
    description,
    checked,
    onChange,
  }: {
    label: string;
    description: string;
    checked: boolean;
    onChange: (value: boolean) => void;
  }) => (
    <div className="flex flex-1 items-center justify-between gap-4 py-3">
      <div className="min-w-0">
        <h3
          className={`text-sm font-medium ${
            isLight ? "text-[#38323F]" : "text-white"
          }`}
        >
          {label}
        </h3>
        <p
          className={`mt-1 text-xs ${
            isLight ? "text-[#817989]" : "text-gray-500"
          }`}
        >
          {description}
        </p>
      </div>

      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${
          checked
            ? isLight
              ? "bg-[#89779F]"
              : "bg-[#a58af0]"
            : "bg-[#777783]"
        }`}
      >
        <span
          className={`absolute left-1 top-1 h-4 w-4 rounded-full bg-white transition-transform ${
            checked ? "translate-x-5" : "translate-x-0"
          }`}
        />
      </button>
    </div>
  );

  const sliderAccent = isLight
    ? "accent-[#89779F]"
    : "accent-[#a58af0]";

  const mutedText = isLight
    ? "text-[#817989]"
    : "text-gray-500";

  const valueText = isLight
    ? "text-[#76658F]"
    : "text-[#b69aff]";

  return (
    <main
      className={`relative flex h-full min-h-0 flex-col overflow-hidden px-5 py-3 ${
        isLight
          ? "bg-[#F4F1F8] text-[#302B38]"
          : "bg-[#111217] text-white"
      }`}
    >
      {/* Header */}
      <header className="flex shrink-0 items-center justify-between">
        <button
          onClick={handleBack}
          aria-label="Go back"
          className={`flex h-9 w-9 items-center justify-center rounded-lg text-lg ${
            isLight
              ? "bg-[#E9E3F0] text-[#76658F] hover:bg-[#DED5E9]"
              : "bg-[#20212a] text-gray-300 hover:bg-[#30303d]"
          }`}
        >
          ←
        </button>

        <h1 className="text-base font-semibold">Settings</h1>

        <div className="w-9" />
      </header>

      <p
        className={`mb-3 mt-2 shrink-0 text-center text-xs ${
          mutedText
        }`}
      >
        Customise your teleprompter experience
      </p>

      {/* Settings Preferences */}
      <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto py-3">

        {/* Reading Preferences */}
        <section
          className={`shrink-0 rounded-xl p-4 ${
            isLight ? "bg-[#FBF9FC]" : "bg-[#191a21]"
          }`}
        >
          <h2
            className={`mb-4 text-sm font-semibold ${
              valueText
            }`}
          >
            Reading Preferences
          </h2>

          {/* Text Size */}
          <div className="mb-5">
            <div className="mb-3 flex items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-medium">Text Size</h3>
                <p className={`mt-1 text-xs ${mutedText}`}>
                  Adjust the script text size
                </p>
              </div>

              <span className={`shrink-0 text-sm ${valueText}`}>
                {textSize}px
              </span>
            </div>

            <input
              type="range"
              min="16"
              max="60"
              step="1"
              value={textSize}
              onChange={(e) =>
                onTextSizeChange(Number(e.target.value))
              }
              aria-label="Text size"
              className={`w-full cursor-pointer ${sliderAccent}`}
            />

            <div className={`flex justify-between text-[10px] ${mutedText}`}>
              <span>Small</span>
              <span>Extra Large</span>
            </div>
          </div>

          {/* Scroll Speed */}
          <div className="mb-5">
            <div className="mb-3 flex items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-medium">Scroll Speed</h3>
                <p className={`mt-1 text-xs ${mutedText}`}>
                  Control automatic scrolling speed
                </p>
              </div>

              <span className={`shrink-0 text-sm ${valueText}`}>
                {speed} WPM
              </span>
            </div>

            <input
              type="range"
              min="40"
              max="300"
              step="10"
              value={speed}
              onChange={(e) =>
                onSpeedChange(Number(e.target.value))
              }
              aria-label="Scroll speed"
              className={`w-full cursor-pointer ${sliderAccent}`}
            />

            <div className={`flex justify-between text-[10px] ${mutedText}`}>
              <span>Slow</span>
              <span>Fast</span>
            </div>
          </div>

          {/* Text Margins */}
          <div>
            <div className="mb-3 flex items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-medium">Text Margins</h3>
                <p className={`mt-1 text-xs ${mutedText}`}>
                  Adjust the width of the reading area
                </p>
              </div>

              <span className={`shrink-0 text-sm ${valueText}`}>
                {margin}px
              </span>
            </div>

            <input
              type="range"
              min="0"
              max="100"
              step="4"
              value={margin}
              onChange={(e) =>
                onMarginChange(Number(e.target.value))
              }
              aria-label="Text margins"
              className={`w-full cursor-pointer ${sliderAccent}`}
            />

            <div className={`flex justify-between text-[10px] ${mutedText}`}>
              <span>Wide</span>
              <span>Narrow</span>
            </div>
          </div>
        </section>

        {/* Display Preferences */}
        <section
          className={`flex flex-1 shrink-0 flex-col rounded-xl px-4 ${
            isLight ? "bg-[#FBF9FC]" : "bg-[#191a21]"
          }`}
        >
          <h2
            className={`shrink-0 pt-3 text-sm font-semibold ${valueText}`}
          >
            Display Preferences
          </h2>

          <Toggle
            label="Reading Guide"
            description="Show the reading highlight"
            checked={showGuide}
            onChange={onShowGuideChange}
          />

          <div
            className={`shrink-0 border-t ${
              isLight ? "border-[#E4DDEB]" : "border-[#30303a]"
            }`}
          />

          <Toggle
            label="Mirror Text"
            description="Flip text horizontally"
            checked={mirrorText}
            onChange={onMirrorTextChange}
          />

          <div
            className={`shrink-0 border-t ${
              isLight ? "border-[#E4DDEB]" : "border-[#30303a]"
            }`}
          />

          <Toggle
            label="Full-Screen Mode"
            description="Use the full screen for reading"
            checked={fullScreen}
            onChange={onFullScreenChange}
          />

          <div
            className={`shrink-0 border-t ${
              isLight ? "border-[#E4DDEB]" : "border-[#30303a]"
            }`}
          />

          <Toggle
            label="Light Mode"
            description="Switch between light and dark appearance"
            checked={isLight}
            onChange={onThemeChange}
          />
        </section>
      </div>

      {/* Fixed Bottom Buttons */}
      <div
        className={`shrink-0 border-t pt-2 ${
          isLight
            ? "border-[#DED5E9] bg-[#F4F1F8]"
            : "border-[#292b34] bg-[#111217]"
        }`}
      >
        <button
          onClick={onReset}
          className={`w-full py-2 text-center text-sm ${
            isLight
              ? "text-[#817989] hover:text-[#302B38]"
              : "text-gray-400 hover:text-white"
          }`}
        >
          Reset to Default Settings
        </button>

        <button
          onClick={onDone}
          className={`mt-1 w-full rounded-lg py-3 text-sm font-semibold transition ${
            isLight
              ? "bg-[#76658F] text-white hover:bg-[#68577F]"
              : "bg-[#a58af0] text-[#171321] hover:bg-[#b69df9]"
          }`}
        >
          Done
        </button>
      </div>

      {/* Discard Confirmation Popup */}
      {showDiscardConfirmation && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/70 px-5">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="discard-title"
            className={`w-full max-w-sm rounded-2xl border p-5 shadow-xl ${
              isLight
                ? "border-[#DED5E9] bg-[#FBF9FC] text-[#302B38]"
                : "border-[#343541] bg-[#191a21] text-white"
            }`}
          >
            <h2
              id="discard-title"
              className="text-base font-semibold"
            >
              Unsaved Changes
            </h2>

            <p className={`mt-2 text-sm leading-relaxed ${mutedText}`}>
              You have unsaved changes. Are you sure you want to leave
              without saving?
            </p>

            <div className="mt-6 flex gap-3">
              <button
                onClick={() => setShowDiscardConfirmation(false)}
                className={`flex-1 rounded-lg border py-2.5 text-sm font-medium transition ${
                  isLight
                    ? "border-[#DED5E9] text-[#665B72] hover:bg-[#EEE8F3]"
                    : "border-[#383a45] text-gray-300 hover:bg-[#292a35]"
                }`}
              >
                Stay
              </button>

              <button
                onClick={handleDiscard}
                className={`flex-1 rounded-lg py-2.5 text-sm font-semibold transition ${
                  isLight
                    ? "bg-[#76658F] text-white hover:bg-[#68577F]"
                    : "bg-[#a58af0] text-[#171321] hover:bg-[#b69df9]"
                }`}
              >
                Discard Changes
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}

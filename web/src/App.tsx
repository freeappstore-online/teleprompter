
import { useEffect, useState } from "react";
import { initApp } from "@freeappstore/sdk";
import { type NavItem, Shell } from "@freeappstore/sdk/ui";

import Home from "./pages/Home";
import Teleprompter from "./pages/Teleprompter";
import Settings from "./pages/Settings";

export const fas = initApp({ appId: "teleprompter" });

const NAV: NavItem[] = [
  { label: "Home", href: "/", title: "Teleprompter" },
];

type Settings = {
  textSize: number;
  speed: number;
  margin: number;
  mirrorText: boolean;
  fullScreen: boolean;
};

const DEFAULT_SETTINGS: Settings = {
  textSize: 22,
  speed: 120,
  margin: 0,
  mirrorText: false,
  fullScreen: false,
};

const getSavedTheme = () =>
  localStorage.getItem("teleprompter-theme") === "light";

const getSavedSettings = (): Settings => {
  const storedSettings = localStorage.getItem("teleprompter-settings");

  if (storedSettings) {
    try {
      const parsed = JSON.parse(storedSettings);

      return {
        textSize: parsed.textSize ?? DEFAULT_SETTINGS.textSize,
        speed: parsed.speed ?? DEFAULT_SETTINGS.speed,
        margin: parsed.margin ?? DEFAULT_SETTINGS.margin,
        mirrorText: parsed.mirrorText ?? DEFAULT_SETTINGS.mirrorText,
        fullScreen: parsed.fullScreen ?? DEFAULT_SETTINGS.fullScreen,
      };
    } catch {
      return DEFAULT_SETTINGS;
    }
  }

  return DEFAULT_SETTINGS;
};

const getSavedScript = () =>
  sessionStorage.getItem("teleprompter-script") || "";

export default function App() {
  const [path, setPath] = useState(() => window.location.pathname);
  const [previousPath, setPreviousPath] = useState("/");
  const [currentScript, setCurrentScript] = useState(getSavedScript);

  const [isLight, setIsLight] = useState(getSavedTheme);
  const [draftIsLight, setDraftIsLight] = useState(getSavedTheme);

  const [savedSettings, setSavedSettings] =
    useState<Settings>(getSavedSettings);
  const [draftSettings, setDraftSettings] =
    useState<Settings>(getSavedSettings);

  useEffect(() => {
    const sync = () => setPath(window.location.pathname);

    window.addEventListener("popstate", sync);
    return () => window.removeEventListener("popstate", sync);
  }, []);

  const navigate = (href: string) => {
    window.history.pushState(null, "", href);
    setPath(window.location.pathname);
  };

  const updateSetting = (
    key: keyof Settings,
    value: number | boolean
  ) => {
    setSavedSettings((prev) => {
      const updated = { ...prev, [key]: value };
      localStorage.setItem(
        "teleprompter-settings",
        JSON.stringify(updated)
      );
      return updated;
    });

    setDraftSettings((prev) => ({ ...prev, [key]: value }));
  };

  const handleOpenSettings = () => {
    setPreviousPath(path);
    setDraftSettings({ ...savedSettings });
    setDraftIsLight(isLight);
    navigate("/settings");
  };

  const handleSaveSettings = () => {
    localStorage.setItem(
      "teleprompter-settings",
      JSON.stringify(draftSettings)
    );

    localStorage.setItem(
      "teleprompter-theme",
      draftIsLight ? "light" : "dark"
    );

    setSavedSettings({ ...draftSettings });
    setIsLight(draftIsLight);

    navigate(previousPath);
  };

  const handleReset = () => {
    setDraftSettings({ ...DEFAULT_SETTINGS });
    setDraftIsLight(false);
  };

  const handleStart = (script: string) => {
    setCurrentScript(script);
    sessionStorage.setItem("teleprompter-script", script);
    navigate("/teleprompter");
  };

  const hasUnsavedChanges =
    draftSettings.textSize !== savedSettings.textSize ||
    draftSettings.speed !== savedSettings.speed ||
    draftSettings.margin !== savedSettings.margin ||
    draftSettings.mirrorText !== savedSettings.mirrorText ||
    draftSettings.fullScreen !== savedSettings.fullScreen ||
    draftIsLight !== isLight;

  return (
    <Shell
      app={fas}
      appName="Teleprompter"
      nav={NAV}
      onNavigate={navigate}
    >
      <div className="h-[calc(100dvh-70px)] min-h-0 overflow-hidden">
        {path === "/settings" ? (
          <Settings
            textSize={draftSettings.textSize}
            onTextSizeChange={(value) =>
              setDraftSettings((prev) => ({
                ...prev,
                textSize: value,
              }))
            }
            speed={draftSettings.speed}
            onSpeedChange={(value) =>
              setDraftSettings((prev) => ({
                ...prev,
                speed: value,
              }))
            }
            margin={draftSettings.margin}
            onMarginChange={(value) =>
              setDraftSettings((prev) => ({
                ...prev,
                margin: value,
              }))
            }
            mirrorText={draftSettings.mirrorText}
            onMirrorTextChange={(value) =>
              setDraftSettings((prev) => ({
                ...prev,
                mirrorText: value,
              }))
            }
            fullScreen={draftSettings.fullScreen}
            onFullScreenChange={(value) =>
              setDraftSettings((prev) => ({
                ...prev,
                fullScreen: value,
              }))
            }
            isLight={draftIsLight}
            onThemeChange={setDraftIsLight}
            hasUnsavedChanges={hasUnsavedChanges}
            onBack={() => navigate(previousPath)}
            onDone={handleSaveSettings}
            onReset={handleReset}
          />
        ) : path === "/teleprompter" ? (
          <Teleprompter
            script={currentScript}
            onClose={() => navigate("/")}
            onSettings={handleOpenSettings}
            textSize={savedSettings.textSize}
            onTextSizeChange={(value) =>
              updateSetting("textSize", value)
            }
            speed={savedSettings.speed}
            onSpeedChange={(value) =>
              updateSetting("speed", value)
            }
            margin={savedSettings.margin}
            onMarginChange={(value) =>
              updateSetting("margin", value)
            }
            mirrorText={savedSettings.mirrorText}
            fullScreen={savedSettings.fullScreen}
            onFullScreenChange={(value) =>
              updateSetting("fullScreen", value)
            }
            isLight={isLight}
          />
        ) : (
          <Home
            onStart={handleStart}
            onSettings={handleOpenSettings}
            isLight={isLight}
          />
        )}
      </div>
    </Shell>
  );
}

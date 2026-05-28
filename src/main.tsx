import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import {
  CometChatUIKit,
  UIKitSettingsBuilder,
} from "@cometchat/chat-uikit-react";
import { ensureDemoUsers } from "./cometchat/ensureDemoUsers.ts";
import "./index.css";
import App from "./App.tsx";

const COMETCHAT_CONSTANTS = {
  APP_ID: import.meta.env.VITE_COMETCHAT_APP_ID as string,
  REGION: import.meta.env.VITE_COMETCHAT_REGION as string,
  AUTH_KEY: import.meta.env.VITE_COMETCHAT_AUTH_KEY as string,
};

const rootEl = document.getElementById("root");
if (!rootEl) {
  throw new Error("Root element #root not found");
}

const root = createRoot(rootEl);

function renderLoading(message = "Connecting to CometChat…") {
  root.render(
    <div className="boot-screen">
      <p>{message}</p>
    </div>,
  );
}

function renderError(message: string) {
  root.render(
    <div className="boot-screen boot-screen--error">
      <h1>CometChat failed to start</h1>
      <pre>{message}</pre>
      <p>
        Check <code>.env</code> for <code>VITE_COMETCHAT_APP_ID</code>,{" "}
        <code>VITE_COMETCHAT_REGION</code>, and{" "}
        <code>VITE_COMETCHAT_AUTH_KEY</code>, then restart{" "}
        <code>npm run dev</code>.
      </p>
    </div>,
  );
}

function renderApp() {
  root.render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}

async function bootstrap() {
  renderLoading();

  if (
    !COMETCHAT_CONSTANTS.APP_ID ||
    !COMETCHAT_CONSTANTS.REGION ||
    !COMETCHAT_CONSTANTS.AUTH_KEY
  ) {
    renderError("Missing CometChat credentials in .env");
    return;
  }

  const settings = new UIKitSettingsBuilder()
    .setAppId(COMETCHAT_CONSTANTS.APP_ID)
    .setRegion(COMETCHAT_CONSTANTS.REGION)
    .setAuthKey(COMETCHAT_CONSTANTS.AUTH_KEY)
    .subscribePresenceForAllUsers()
    .build();

  const initResult = CometChatUIKit.init(settings);
  if (!initResult) {
    renderError(
      "CometChatUIKit.init() returned no promise — check app ID and region.",
    );
    return;
  }

  await initResult;
  await ensureDemoUsers(COMETCHAT_CONSTANTS.AUTH_KEY);

  const user = await CometChatUIKit.getLoggedinUser();
  if (!user) {
    await CometChatUIKit.login("cometchat-uid-1");
  }

  renderApp();
}

bootstrap().catch((error: unknown) => {
  const message =
    error instanceof Error ? error.message : String(error ?? "Unknown error");
  console.error("[CometChat] bootstrap failed:", error);
  renderError(message);
});

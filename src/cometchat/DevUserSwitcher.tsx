import { useState } from "react";
import { CometChatUIKit } from "@cometchat/chat-uikit-react";

export const DEMO_USERS = [
  { uid: "cometchat-uid-1", label: "User 1" },
  { uid: "cometchat-uid-2", label: "User 2" },
] as const;

interface DevUserSwitcherProps {
  activeUid: string;
  onUserChanged: () => void;
}

export function DevUserSwitcher({
  activeUid,
  onUserChanged,
}: DevUserSwitcherProps) {
  const [switching, setSwitching] = useState(false);

  async function switchUser(uid: string) {
    if (uid === activeUid || switching) return;
    setSwitching(true);
    try {
      await CometChatUIKit.logout();
      await CometChatUIKit.login(uid);
      onUserChanged();
    } finally {
      setSwitching(false);
    }
  }

  return (
    <div className="dev-user-switcher" role="toolbar" aria-label="Demo users">
      <span className="dev-user-switcher__label">Signed in as</span>
      {DEMO_USERS.map(({ uid, label }) => (
        <button
          key={uid}
          type="button"
          className={
            uid === activeUid
              ? "dev-user-switcher__btn dev-user-switcher__btn--active"
              : "dev-user-switcher__btn"
          }
          disabled={switching}
          onClick={() => switchUser(uid)}
        >
          {label}
        </button>
      ))}
      <span className="dev-user-switcher__hint">
        Open a second browser window as the other user to test messaging.
      </span>
    </div>
  );
}

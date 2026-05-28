import { useEffect, useMemo, useState } from "react";
import { CometChat } from "@cometchat/chat-sdk-javascript";
import {
  CometChatConversations,
  CometChatUIKitLoginListener,
  CometChatUsers,
} from "@cometchat/chat-uikit-react";
import { DEMO_USER_PROFILES } from "./ensureDemoUsers";

type SelectorTab = "chats" | "users";

interface SelectorProps {
  onSelectorItemClicked?: (
    input: CometChat.Conversation | CometChat.User | CometChat.Group,
    type: string
  ) => void;
}

export const CometChatSelector = ({
  onSelectorItemClicked = () => {},
}: SelectorProps) => {
  const [tab, setTab] = useState<SelectorTab>("users");
  const [loggedInUser, setLoggedInUser] = useState<CometChat.User | null>(null);
  const [activeConversation, setActiveConversation] = useState<
    CometChat.Conversation | undefined
  >();

  const demoUsersRequestBuilder = useMemo(() => {
    const otherUids = DEMO_USER_PROFILES.map((u) => u.uid).filter(
      (uid) => uid !== loggedInUser?.getUid()
    );
    return new CometChat.UsersRequestBuilder()
      .setLimit(30)
      .setUIDs(otherUids)
      .searchIn(["name", "uid"])
      .friendsOnly(false);
  }, [loggedInUser]);

  useEffect(() => {
    const user = CometChatUIKitLoginListener.getLoggedInUser();
    setLoggedInUser(user);
    setActiveConversation(undefined);
  }, []);

  return (
    <div className="selector-panel">
      <div className="selector-tabs" role="tablist" aria-label="Chat navigation">
        <button
          type="button"
          role="tab"
          aria-selected={tab === "users"}
          className={
            tab === "users" ? "selector-tabs__btn selector-tabs__btn--active" : "selector-tabs__btn"
          }
          onClick={() => setTab("users")}
        >
          Users
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "chats"}
          className={
            tab === "chats" ? "selector-tabs__btn selector-tabs__btn--active" : "selector-tabs__btn"
          }
          onClick={() => setTab("chats")}
        >
          Chats
        </button>
      </div>

      {loggedInUser && tab === "users" && (
        <CometChatUsers
          usersRequestBuilder={demoUsersRequestBuilder}
          searchRequestBuilder={demoUsersRequestBuilder}
          onItemClick={(user) => {
            onSelectorItemClicked(user, "user");
          }}
        />
      )}

      {loggedInUser && tab === "chats" && (
        <CometChatConversations
          showSearchBar
          activeConversation={activeConversation}
          onItemClick={(e) => {
            setActiveConversation(e);
            onSelectorItemClicked(e, "updateSelectedItem");
          }}
        />
      )}
    </div>
  );
};

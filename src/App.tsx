import { useEffect, useState } from "react";
import {
  CometChatMessageComposer,
  CometChatMessageHeader,
  CometChatMessageList,
  CometChatUIKitLoginListener,
} from "@cometchat/chat-uikit-react";
import { CometChat } from "@cometchat/chat-sdk-javascript";
import { CometChatSelector } from "./cometchat/CometChatSelector";
import { DevUserSwitcher } from "./cometchat/DevUserSwitcher";
import "./App.css";

function App() {
  const [sessionKey, setSessionKey] = useState(0);
  const [activeUid, setActiveUid] = useState("cometchat-uid-1");
  const [selectedUser, setSelectedUser] = useState<
    CometChat.User | undefined
  >();
  const [selectedGroup, setSelectedGroup] = useState<
    CometChat.Group | undefined
  >();

  useEffect(() => {
    const user = CometChatUIKitLoginListener.getLoggedInUser();
    if (user?.getUid()) {
      setActiveUid(user.getUid());
    }
  }, [sessionKey]);

  return (
    <div className="chat-app" key={sessionKey}>
      <DevUserSwitcher
        activeUid={activeUid}
        onUserChanged={() => {
          setSelectedUser(undefined);
          setSelectedGroup(undefined);
          setSessionKey((k) => k + 1);
        }}
      />
    <div className="conversations-with-messages">
      <div className="conversations-wrapper">
        <CometChatSelector
          key={sessionKey}
          onSelectorItemClicked={(activeItem) => {
            const item =
              activeItem instanceof CometChat.Conversation
                ? activeItem.getConversationWith()
                : activeItem;
            if (item instanceof CometChat.User) {
              setSelectedUser(item);
              setSelectedGroup(undefined);
            } else if (item instanceof CometChat.Group) {
              setSelectedUser(undefined);
              setSelectedGroup(item);
            }
          }}
        />
      </div>
      {selectedUser || selectedGroup ? (
        <div className="messages-wrapper">
          {selectedUser && <CometChatMessageHeader user={selectedUser} />}
          {selectedGroup && <CometChatMessageHeader group={selectedGroup} />}
          {selectedUser && <CometChatMessageList user={selectedUser} />}
          {selectedGroup && <CometChatMessageList group={selectedGroup} />}
          {selectedUser && <CometChatMessageComposer user={selectedUser} />}
          {selectedGroup && <CometChatMessageComposer group={selectedGroup} />}
        </div>
      ) : (
        <div className="empty-conversation">
          Open the Users tab, pick a demo user, then send a message
        </div>
      )}
    </div>
    </div>
  );
}
export default App;

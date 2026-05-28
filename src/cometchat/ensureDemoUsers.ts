import { CometChat } from "@cometchat/chat-sdk-javascript";

export const DEMO_USER_PROFILES = [
  { uid: "cometchat-uid-1", name: "User 1" },
  { uid: "cometchat-uid-2", name: "User 2" },
] as const;

function isAlreadyExistsError(error: unknown): boolean {
  const err = error as { code?: string; message?: string };
  const text = `${err?.code ?? ""} ${err?.message ?? ""}`.toLowerCase();
  return (
    text.includes("already") ||
    text.includes("exists") ||
    text.includes("err_uid")
  );
}

/**
 * Ensures demo users exist in the CometChat app (Auth Key API).
 * Users only appear in user search after they are created server-side.
 */
export async function ensureDemoUsers(authKey: string): Promise<void> {
  await Promise.all(
    DEMO_USER_PROFILES.map(async ({ uid, name }) => {
      const user = new CometChat.User(uid);
      user.setName(name);

      try {
        await CometChat.createUser(user, authKey);
      } catch (error) {
        if (!isAlreadyExistsError(error)) {
          console.warn(`[CometChat] Could not create demo user ${uid}:`, error);
          return;
        }
        try {
          await CometChat.updateUser(user, authKey);
        } catch (updateError) {
          console.warn(`[CometChat] Could not update demo user ${uid}:`, updateError);
        }
      }
    }),
  );
}

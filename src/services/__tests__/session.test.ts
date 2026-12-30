const mockGetSession = jest.fn();
jest.mock("@/services/auth", () => ({ supabase: () => ({ auth: { getSession: mockGetSession } }) }));

// eslint-disable-next-line @typescript-eslint/no-require-imports
const { signedInUserId } = require("@/services/session") as typeof import("@/services/session");
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { accountActions } = require("@/state/actions/account") as typeof import("@/state/actions/account");
// eslint-disable-next-line @typescript-eslint/no-require-imports
const core = require("@/state/core") as typeof import("@/state/core");

const session = (id: string, email: string) => mockGetSession.mockResolvedValue({ data: { session: { user: { id, email } } } });

beforeEach(() => core.setState(() => core.DEFAULT_STATE));

describe("signedInUserId", () => {
  it("is the session's user when it matches the account, whatever case the email was typed in", async () => {
    accountActions.login("Parent@Gmail.com");
    session("user-1", "parent@gmail.com");
    await expect(signedInUserId()).resolves.toBe("user-1");
  });

  it("is null for someone else's session, so a family is never saved to another account", async () => {
    accountActions.login("parent@gmail.com");
    session("stranger", "stranger@gmail.com");
    await expect(signedInUserId()).resolves.toBeNull();
    expect(core.getSnapshot().account?.userId).toBeUndefined();
  });

  it("still refuses a stranger after the id is remembered", async () => {
    accountActions.login("parent@gmail.com");
    session("user-1", "parent@gmail.com");
    await signedInUserId();
    session("stranger", "parent@gmail.com");
    await expect(signedInUserId()).resolves.toBeNull();
  });

  it("keeps working when the email was changed on another phone", async () => {
    accountActions.login("parent@gmail.com");
    session("user-1", "parent@gmail.com");
    await signedInUserId();
    session("user-1", "new@gmail.com");
    await expect(signedInUserId()).resolves.toBe("user-1");
  });

  it("is null when nobody is signed in on this phone, or there is no session", async () => {
    session("user-1", "parent@gmail.com");
    await expect(signedInUserId()).resolves.toBeNull();
    accountActions.login("parent@gmail.com");
    mockGetSession.mockResolvedValue({ data: { session: null } });
    await expect(signedInUserId()).resolves.toBeNull();
  });
});

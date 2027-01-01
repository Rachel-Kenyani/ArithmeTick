import { supabase } from "@/services/auth";
import { accountKey } from "@/state/actions/account";
import { getSnapshot, setState } from "@/state/core";

/**
 * The signed-in parent's user id, or null when there is no session or it belongs to someone other than the account this
 * phone shows. Everything that reads or writes a family on the server goes through here, so one parent's children can
 * never be saved to another account. The first match is by email; after that the id is remembered with the account, so
 * changing the email on another phone doesn't stop saving on this one.
 */
export async function signedInUserId(): Promise<string | null> {
  const { data } = await supabase().auth.getSession();
  const user = data.session?.user;
  const account = getSnapshot().account;
  if (!user || !account) return null;
  if (account.userId) return account.userId === user.id ? user.id : null;

  const key = accountKey(account.identifier);
  const isSamePerson = accountKey(user.email ?? "") === key || (Boolean(user.phone) && `+${user.phone}` === key);
  if (!isSamePerson) return null;
  setState((s) => (s.account && accountKey(s.account.identifier) === key ? { ...s, account: { ...s.account, userId: user.id } } : s));
  return user.id;
}

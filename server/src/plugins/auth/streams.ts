import { createWardIdentities } from "../../../vendor/ward/ward-auth.js";
import type { Accounts } from "../../../vendor/ward/ward-auth.js";
import { DEFAULT_ROLE } from "./constants.ts";

interface StreamKeys {
  usernames(): string[];
}

const WARD_SUBJECT = /^[0-9a-f]{32}$/;

export async function linkWardStreams(store: StreamKeys, accounts: Accounts): Promise<string[]> {
  const identities = createWardIdentities({ accounts });
  const linked: string[] = [];
  for (const key of store.usernames()) {
    if (!WARD_SUBJECT.test(key)) continue;
    if ((await identities.findUserBySubject(key)) !== undefined) continue;
    if ((await accounts.findUserById(key)) !== undefined) continue;
    if ((await accounts.findUserByUsername(key)) !== undefined) continue;
    await identities.createLinkedUser({
      subject: key,
      id: key,
      username: key,
      role: DEFAULT_ROLE,
    });
    linked.push(key);
  }
  return linked;
}

export async function orphanStreamNames(store: StreamKeys, accounts: Accounts): Promise<string[]> {
  const orphans: string[] = [];
  for (const username of store.usernames()) {
    if ((await accounts.findUserByUsername(username)) === undefined) orphans.push(username);
  }
  return orphans;
}

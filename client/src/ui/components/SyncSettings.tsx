import { useState } from "react";
import { useForm } from "react-hook-form";
import type { StateDoc, SyncSettings as SyncTarget } from "@sports-app/shared/types.ts";
import type { SyncStatus } from "../../persistence/sync.ts";
import { useBackupNow, useSaveSync, useSyncCheck } from "../document.ts";
import { AlertBanner } from "./AlertBanner.tsx";
import { QuietButton, SecondaryButton } from "./Buttons.tsx";
import { FIELD_DESCRIPTION, FieldControl, FieldDescription, FieldError, FieldLabel, FieldRoot } from "./ui/Field.tsx";
import { Eyebrow, SectionHeading } from "./Shell.tsx";

interface SyncValues {
  readonly baseUrl: string;
  readonly secret: string;
}

function validateBaseUrl(value: string): true | string {
  const trimmed = value.trim();
  if (trimmed === "") return true;
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return "That is not a full address. Use something like http://192.168.1.20:8787, or leave it empty to use this app’s own origin.";
  }
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    return `The address has to start with http:// or https://, not ${parsed.protocol}`;
  }
  return true;
}

function describeStatus(status: SyncStatus): {
  readonly label: string;
  readonly text: string;
  readonly canBackUp: boolean;
} {
  switch (status.kind) {
    case "not-configured":
      return {
        label: "Not syncing",
        text: "Nothing is configured, so this device keeps its training history to itself.",
        canBackUp: false,
      };
    case "failed":
      return { label: "No answer", text: status.error, canBackUp: false };
    case "remote-empty":
      return {
        label: "Reached, and empty",
        text: "The service answered and has nothing stored for this account yet. Backing up now is safe — there is nothing there to lose.",
        canBackUp: true,
      };
    case "adopt-remote":
      return {
        label: "Only the service has a history",
        text: `The service holds ${sessionWord(status.remoteSessions)} and this device holds none that could be read.`,
        canBackUp: false,
      };
    case "in-sync":
      return {
        label: "In sync",
        text: `Both this device and the service hold ${sessionWord(status.sessions)}.`,
        canBackUp: false,
      };
    case "local-ahead":
      return {
        label: "This device is ahead",
        text: `This device holds ${sessionWord(status.localSessions)}; the service holds ${sessionWord(status.remoteSessions)}. Backing up now overwrites the service copy with this one and loses nothing.`,
        canBackUp: true,
      };
    case "conflict":
      return {
        label: "The service is ahead",
        text:
          `The service holds ${sessionWord(status.remoteSessions)} and this device holds ` +
          `${sessionWord(status.localSessions)}, so training happened somewhere else. ` +
          `Nothing was changed and nothing will be: uploading would bury those sessions ` +
          `and downloading would discard these. Train on one device, or merge the two ` +
          `documents by hand — both are plain JSON.`,
        canBackUp: false,
      };
  }
}

function sessionWord(count: number): string {
  return count === 1 ? "1 session" : `${count} sessions`;
}

export function SyncSettings({ doc, username }: { readonly doc: StateDoc; readonly username: string }) {
  const stored = doc.settings.sync;
  const saveSync = useSaveSync(username);
  const check = useSyncCheck();
  const backup = useBackupNow();
  const [status, setStatus] = useState<SyncStatus | null>(null);

  const {
    register,
    handleSubmit,
    getValues,
    reset,
    trigger,
    formState: { errors },
  } = useForm<SyncValues>({
    mode: "onBlur",
    reValidateMode: "onBlur",
    defaultValues: { baseUrl: stored?.baseUrl ?? "", secret: "" },
  });

  function targetFromForm(): SyncTarget | null {
    const values = getValues();
    const baseUrl = values.baseUrl.trim();
    const typed = values.secret.trim();
    if (stored === null && baseUrl === "" && typed === "") return null;
    return { baseUrl, secret: typed === "" ? (stored?.secret ?? "") : typed };
  }

  function submit(): void {
    const target = targetFromForm();
    setStatus(null);
    backup.reset();
    saveSync.mutate({ doc, sync: target }, { onSuccess: () => reset({ baseUrl: target?.baseUrl ?? "", secret: "" }) });
  }

  async function runCheck(): Promise<void> {
    if (!(await trigger("baseUrl"))) return;
    setStatus(null);
    backup.reset();
    check.mutate({ username, doc, sync: targetFromForm() }, { onSuccess: setStatus });
  }

  function stopSyncing(): void {
    setStatus(null);
    backup.reset();
    saveSync.mutate({ doc, sync: null }, { onSuccess: () => reset({ baseUrl: "", secret: "" }) });
  }

  const described = status === null ? null : describeStatus(status);
  const hasSecret = stored !== null && stored.secret !== "";

  return (
    <form onSubmit={(event) => void handleSubmit(submit)(event)} noValidate>
      <SectionHeading>Backup</SectionHeading>
      <p className="text-body text-tx2">
        Training history is saved on this device first and always. If a state service is running, each finished session
        is also uploaded to it — the app never waits for that, and a failed upload never blocks a session.
      </p>

      <div className="mt-[var(--sp-3)] flex flex-col gap-[var(--sp-3)]">
        <FieldRoot invalid={errors.baseUrl !== undefined}>
          <FieldLabel>Service address</FieldLabel>
          <FieldControl
            type="url"
            inputMode="url"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            {...register("baseUrl", { validate: validateBaseUrl })}
          />
          <FieldDescription>
            Something like <span className="font-mono text-tx2">http://192.168.1.20:8787</span>. Leave it empty to use
            this app&rsquo;s own origin, under the same path you sign in through, which is what a co-hosted service and
            the dev proxy both want.
          </FieldDescription>
          {errors.baseUrl === undefined ? null : <FieldError match>{errors.baseUrl.message}</FieldError>}
        </FieldRoot>

        {!hasSecret ? null : (
          <p className={FIELD_DESCRIPTION}>
            This device still has an old sync secret saved from before the service had accounts. It is no longer sent
            anywhere and no longer does anything; it will be dropped from the saved document by a later update.
          </p>
        )}
      </div>

      {saveSync.error === null ? null : <AlertBanner label="Not saved" text={saveSync.error.message} />}
      {backup.error === null ? null : <AlertBanner label="Not uploaded" text={backup.error.message} />}

      {described === null ? null : (
        <div
          data-testid="sync-status"
          className="mt-[var(--sp-3)] rounded border border-line bg-s1 p-[var(--sp-3)] shadow-1"
        >
          <Eyebrow>{described.label}</Eyebrow>
          <p className="mt-[2px] text-body text-tx2">{described.text}</p>
        </div>
      )}
      {backup.isSuccess ? (
        <div className="mt-[var(--sp-3)] rounded border border-line bg-s1 p-[var(--sp-3)] shadow-1">
          <Eyebrow>Uploaded</Eyebrow>
          <p className="mt-[2px] text-body text-tx2">The service now holds this device&rsquo;s history.</p>
        </div>
      ) : null}

      {check.error === null ? null : <AlertBanner label="Check failed" text={check.error.message} />}

      <div className="mt-[var(--sp-3)] flex items-center gap-[var(--sp-2)]">
        <SecondaryButton type="submit">{saveSync.isPending ? "Saving…" : "Save"}</SecondaryButton>
        <SecondaryButton onClick={() => void runCheck()}>
          {check.isPending ? "Checking…" : "Check connection"}
        </SecondaryButton>
      </div>

      {described?.canBackUp === true ? (
        <div className="mt-[var(--sp-2)]">
          <SecondaryButton onClick={() => backup.mutate(doc)}>
            {backup.isPending ? "Uploading…" : "Back up now"}
          </SecondaryButton>
        </div>
      ) : null}

      {stored === null ? null : (
        <div className="mt-[var(--sp-2)]">
          <QuietButton onClick={stopSyncing}>Stop syncing</QuietButton>
        </div>
      )}
    </form>
  );
}

import { useEffect, useRef } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { SessionResult, StateDoc, SyncSettings } from "@sports-app/shared/types.ts";
import type { Prescription } from "../domain/schedule.ts";
import { recordSession, toSessionResult } from "../domain/schedule.ts";
import { emptyDoc, isReadOnly, load, readOnlyReason, requestPersistentStorage, save } from "../persistence/store.ts";
import { checkSync, push, saveAndPush } from "../persistence/sync.ts";
import type { SyncStatus } from "../persistence/sync.ts";
import { nowIso } from "../session/useSession.ts";

export const DOCUMENT_QUERY_ROOT = "state-document";

export function documentQueryKey(username: string): readonly [string, string] {
  return [DOCUMENT_QUERY_ROOT, username];
}

export interface DocumentSnapshot {
  readonly doc: StateDoc | null;
  readonly pendingLegacy: StateDoc | null;
  readonly readOnly: string | null;
  readonly error: string | null;
  readonly rawText: string | null;
}

function usable(username: string, doc: StateDoc, error: string | null = null): DocumentSnapshot {
  return {
    doc,
    pendingLegacy: null,
    readOnly: isReadOnly(username) ? readOnlyReason(username) : null,
    error,
    rawText: null,
  };
}

export function readDocument(username: string): DocumentSnapshot {
  const result = load(username);
  switch (result.status) {
    case "loaded":
      return usable(username, result.doc);

    case "recovered": {
      const saved = save(result.doc);
      return usable(username, result.doc, saved.ok ? null : saved.error);
    }

    case "empty": {
      const fresh = emptyDoc(username);
      const saved = save(fresh);
      return usable(username, fresh, saved.ok ? null : saved.error);
    }

    case "migrated":
      return {
        doc: null,
        pendingLegacy: result.doc,
        readOnly: null,
        error: null,
        rawText: null,
      };

    case "corrupt":
      return {
        doc: null,
        pendingLegacy: null,
        readOnly: readOnlyReason(username),
        error: result.error,
        rawText: result.rawText,
      };

    case "unavailable":
      return {
        doc: emptyDoc(username),
        pendingLegacy: null,
        readOnly: readOnlyReason(username) ?? result.error,
        error: result.error,
        rawText: null,
      };
  }
}

export function useDocument(username: string) {
  return useQuery({
    queryKey: documentQueryKey(username),
    queryFn: () => readDocument(username),
    initialData: () => readDocument(username),
    staleTime: Infinity,
    gcTime: Infinity,
    refetchOnWindowFocus: false,
    retry: false,
  });
}

export type SessionLogs = ReadonlyMap<number, readonly number[]>;

export interface CompleteSessionInput {
  readonly doc: StateDoc;
  readonly prescription: Prescription;
  readonly logs?: SessionLogs;
}

export function attachLogs(result: SessionResult, prescription: Prescription, logs: SessionLogs): SessionResult {
  if (logs.size === 0) return result;
  const exerciseItemIndices = prescription.items.flatMap((item, index) => (item.type === "exercise" ? [index] : []));
  return {
    ...result,
    exercises: result.exercises.map((exercise, nth) => {
      const itemIndex = exerciseItemIndices[nth];
      const logged = itemIndex === undefined ? undefined : logs.get(itemIndex);
      return logged === undefined ? exercise : { ...exercise, logged };
    }),
  };
}

export function useCompleteSession(username: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ doc, prescription, logs }: CompleteSessionInput) => {
      const result = attachLogs(toSessionResult(prescription, nowIso()), prescription, logs ?? new Map());
      const next = recordSession(doc, result);
      const saved = saveAndPush(next);
      if (!saved.ok) throw new Error(saved.error);
      return next;
    },
    onSuccess: (next) => {
      queryClient.setQueryData(documentQueryKey(username), usable(username, next));
      void queryClient.invalidateQueries({ queryKey: [DOCUMENT_QUERY_ROOT] });
    },
  });
}

export function useAdoptLegacy(username: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ doc, keep }: { readonly doc: StateDoc; readonly keep: boolean }) => {
      const target = keep ? doc : emptyDoc(username);
      const saved = save(target);
      if (!saved.ok) throw new Error(saved.error);
      return target;
    },
    onSuccess: (doc) => {
      queryClient.setQueryData(documentQueryKey(username), usable(username, doc));
      void queryClient.invalidateQueries({ queryKey: [DOCUMENT_QUERY_ROOT] });
    },
  });
}

export function useSaveSync(username: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ doc, sync }: { readonly doc: StateDoc; readonly sync: SyncSettings | null }) => {
      const next: StateDoc = { ...doc, settings: { ...doc.settings, sync } };
      const saved = save(next);
      if (!saved.ok) throw new Error(saved.error);
      return next;
    },
    onSuccess: (next) => {
      queryClient.setQueryData(documentQueryKey(username), usable(username, next));
    },
  });
}

export function useSyncCheck() {
  return useMutation({
    mutationFn: ({
      username,
      doc,
      sync,
    }: {
      readonly username: string;
      readonly doc: StateDoc | null;
      readonly sync: SyncSettings | null;
    }): Promise<SyncStatus> => checkSync(username, doc, sync),
  });
}

export function useBackupNow() {
  return useMutation({
    mutationFn: async (doc: StateDoc) => {
      const outcome = await push(doc);
      if (!outcome.ok) throw new Error(outcome.error);
      return outcome;
    },
  });
}

export function useStartFresh(username: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const fresh = emptyDoc(username);
      const saved = save(fresh, { allowOverwriteCorrupt: true });
      if (!saved.ok) throw new Error(saved.error);
      return fresh;
    },
    onSuccess: (fresh) => {
      queryClient.setQueryData(documentQueryKey(username), usable(username, fresh));
      void queryClient.invalidateQueries({ queryKey: [DOCUMENT_QUERY_ROOT] });
    },
  });
}

export function useRequestPersistence(username: string, doc: StateDoc | null): void {
  const queryClient = useQueryClient();
  const asked = useRef(false);

  useEffect(() => {
    if (doc === null || doc.settings.persistGranted !== null || asked.current) return;
    asked.current = true;
    void requestPersistentStorage(doc).then((outcome) => {
      if (!outcome.changed) return;
      const saved = save(outcome.doc);
      if (saved.ok) {
        queryClient.setQueryData(documentQueryKey(username), usable(username, outcome.doc));
      }
    });
  }, [doc, queryClient, username]);
}

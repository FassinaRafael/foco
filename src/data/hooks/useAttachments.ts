import { useLiveQuery } from "dexie-react-hooks";
import { useEffect, useState } from "react";
import { db } from "../db";
import { getAttachmentData } from "../repositories/attachmentsRepo";
import type { Attachment, AttachmentOwner, ID } from "../types";
import { ownerKey } from "../../domain/attachments";

/** Descriptions of every attachment (no bytes), for counts on the lists and Ajustes. */
export function useAttachments(): Attachment[] | undefined {
  return useLiveQuery(() => db.attachments.toArray(), []);
}

/** The files of a task, a project or a note, in the order they were added. */
export function useOwnerAttachments(owner: AttachmentOwner): Attachment[] | undefined {
  const [field, ownerId] = ownerKey(owner);
  return useLiveQuery(
    () => db.attachments.where(field).equals(ownerId).sortBy("createdAt"),
    [field, ownerId],
  );
}

/** A task's attachments in the order they were added. */
export function useTaskAttachments(taskId: ID): Attachment[] | undefined {
  return useOwnerAttachments({ taskId });
}

/**
 * Object URLs for the given attachments (photos as thumbnails, files to open). Each URL is
 * made once and freed when the attachment leaves the list or the page closes.
 */
export function useAttachmentUrls(attachments: readonly Attachment[]): Map<ID, string> {
  const [urls, setUrls] = useState<Map<ID, string>>(() => new Map());
  const key = attachments.map((item) => item.id).join(",");

  useEffect(() => {
    let cancelled = false;
    const made: string[] = [];
    const items = attachments;
    // No object URLs (tests): the block shows file icons instead of thumbnails.
    if (typeof URL.createObjectURL !== "function") return;
    void (async () => {
      const next = new Map<ID, string>();
      for (const item of items) {
        const data = await getAttachmentData(item.id);
        if (cancelled) return;
        if (!data) continue;
        const url = URL.createObjectURL(new Blob([data], { type: item.type }));
        made.push(url);
        next.set(item.id, url);
      }
      if (!cancelled) setUrls(next);
    })();
    return () => {
      cancelled = true;
      made.forEach((url) => URL.revokeObjectURL(url));
    };
    // The ids say which files are shown; a new array with the same ids changes nothing.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return urls;
}

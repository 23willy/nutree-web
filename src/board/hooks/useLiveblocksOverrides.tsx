"use client";

import { useMemo, type ReactNode } from "react";
import type { Overrides } from "@liveblocks/react-ui";

import { useLocale, useTranslation } from "@/core/settings/hooks/useTranslation";
import { LOCALE_META } from "@/locales/registry";

// liveblocks comment ui strings (composer, threads, reactions, emoji picker) from the boards locale: plural keys pick one/other by count, and {list} templates split around the rendered user list.
export function useLiveblocksOverrides(): Partial<Overrides> {
  const locale = useLocale();
  const { t } = useTranslation("boards");

  return useMemo(() => {
    const plural = (key: string, count: number, vars?: Record<string, string | number>) =>
      t(`liveblocks.${key}.${count === 1 ? "one" : "other"}`, { count, ...vars });

    const aroundList = (template: string, list: ReactNode) => {
      const [before, after = ""] = template.split("{list}");
      return <>{before}{list}{after}</>;
    };

    return {
      locale: LOCALE_META[locale].tag,
      USER_SELF: t("liveblocks.you"),
      USER_UNKNOWN: t("liveblocks.unknownUser"),
      COPY_TO_CLIPBOARD: t("liveblocks.copy"),
      LIST_REMAINING: (count) => t("liveblocks.remaining", { count }),
      LIST_REMAINING_USERS: (count) => plural("remainingUsers", count),
      LIST_REMAINING_COMMENTS: (count) => plural("remainingComments", count),
      EMOJI_PICKER_SEARCH_PLACEHOLDER: t("liveblocks.emojiSearch"),
      EMOJI_PICKER_EMPTY: t("liveblocks.emojiEmpty"),
      EMOJI_PICKER_ERROR: () => t("liveblocks.emojiError"),
      EMOJI_PICKER_CHANGE_SKIN_TONE: t("liveblocks.skinTone"),
      ATTACHMENT_TOO_LARGE: (maxSize) => maxSize ? t("liveblocks.attachmentTooLarge", { size: maxSize }) : t("liveblocks.attachmentTooLargeNoSize"),
      ATTACHMENT_ERROR: () => t("liveblocks.attachmentError"),
      COMPOSER_INSERT_MENTION: t("liveblocks.mention"),
      COMPOSER_INSERT_EMOJI: t("liveblocks.emoji"),
      COMPOSER_ATTACH_FILES: t("liveblocks.attach"),
      COMPOSER_REMOVE_ATTACHMENT: t("liveblocks.removeAttachment"),
      COMPOSER_PLACEHOLDER: t("liveblocks.composerPlaceholder"),
      COMPOSER_SEND: t("liveblocks.send"),
      COMPOSER_TOGGLE_MARK: (mark) => t(`liveblocks.marks.${mark}`),
      COMMENT_EDITED: t("liveblocks.edited"),
      COMMENT_DELETED: t("liveblocks.deleted"),
      COMMENT_MORE: t("liveblocks.more"),
      COMMENT_EDIT: t("liveblocks.edit"),
      COMMENT_EDIT_COMPOSER_PLACEHOLDER: t("liveblocks.editPlaceholder"),
      COMMENT_EDIT_COMPOSER_CANCEL: t("liveblocks.cancel"),
      COMMENT_EDIT_COMPOSER_SAVE: t("liveblocks.save"),
      COMMENT_DELETE: t("liveblocks.delete"),
      COMMENT_DELETE_ATTACHMENT: t("liveblocks.deleteAttachment"),
      COMMENT_ADD_REACTION: t("liveblocks.addReaction"),
      COMMENT_REACTION_LIST: (list, emoji) => aroundList(t("liveblocks.reactionList", { emoji }), list),
      COMMENT_REACTION_DESCRIPTION: (emoji, count) => plural("reactionDescription", count, { emoji }),
      THREAD_RESOLVE: t("liveblocks.resolve"),
      THREAD_UNRESOLVE: t("liveblocks.unresolve"),
      THREAD_SUBSCRIBE: t("liveblocks.subscribe"),
      THREAD_UNSUBSCRIBE: t("liveblocks.unsubscribe"),
      THREAD_NEW_INDICATOR: t("liveblocks.new"),
      THREAD_NEW_INDICATOR_DESCRIPTION: t("liveblocks.newDescription"),
      THREAD_SHOW_MORE_COMMENTS: (count) => plural("showMoreReplies", count),
      THREAD_COMPOSER_PLACEHOLDER: t("liveblocks.replyPlaceholder"),
      THREAD_COMPOSER_SEND: t("liveblocks.reply"),
    } satisfies Partial<Overrides>;
  }, [locale, t]);
}

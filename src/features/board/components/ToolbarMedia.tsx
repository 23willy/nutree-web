// modified from the Liveblocks Tiptap example (Apache-2.0) - https://github.com/liveblocks/liveblocks
import { Editor } from "@tiptap/react";
import { useId, useState } from "react";
import { ImageIcon } from "@/features/board/icons";
import { normalizeUrl } from "@/features/board/utils/normalizeUrl";
import { useTranslation } from "@/features/settings/hooks/useTranslation";
import { Input } from "@/features/board/primitives/Input";
import { Popover } from "@/features/board/primitives/Popover";
import { ToolbarButton, ToolbarPopoverButton } from "./ToolbarPopoverButton";
import styles from "./Toolbar.module.css";

type Props = {
  editor: Editor | null;
};

export function ToolbarMedia({ editor }: Props) {
  const { t } = useTranslation("boards");

  // inserts the image at the cursor, returns false for empty or unsafe urls
  function addImage(input: string) {
    const src = normalizeUrl(input);

    if (!src) {
      return false;
    }

    editor?.chain().setImage({ src }).run();
    return true;
  }

  return (
    <>
      <Popover content={<MediaPopover onSubmit={addImage} />}>
        <ToolbarButton
          name={t("editor.image.button")}
          icon={<ImageIcon />}
          active={editor?.isActive("image") ?? false}
          disabled={!editor?.can().chain().setImage({ src: "" }).run()}
        />
      </Popover>
    </>
  );
}

type MediaPopoverProps = {
  onSubmit: (url: string) => boolean;
};

function MediaPopover({ onSubmit }: MediaPopoverProps) {
  const { t } = useTranslation("boards");
  const [value, setValue] = useState("");
  const [invalid, setInvalid] = useState(false);
  const inputId = useId();

  return (
    <form
      className={styles.toolbarPopover}
      onSubmit={(e) => {
        e.preventDefault();
        setInvalid(!onSubmit(value));
      }}
    >
      <label className={styles.toolbarPopoverLabel} htmlFor={inputId}>
        {t("editor.image.label")}
      </label>
      <div className={styles.toolbarPopoverBar}>
        <Input
          id={inputId}
          aria-invalid={invalid || undefined}
          className={styles.toolbarPopoverInput}
          value={value}
          onChange={(e) => { setValue(e.target.value); setInvalid(false); }}
        />
        <ToolbarPopoverButton type="submit" primary>
          {t("editor.image.add")}
        </ToolbarPopoverButton>
      </div>
    </form>
  );
}

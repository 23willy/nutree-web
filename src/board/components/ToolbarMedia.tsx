import { Toolbar } from "@liveblocks/react-tiptap";
import { Editor } from "@tiptap/react";
import { useId, useState } from "react";
import { ImageIcon } from "@/board/icons";
import { normalizeUrl } from "@/board/normalizeUrl";
import { Input } from "@/board/primitives/Input";
import { Popover } from "@/board/primitives/Popover";
import { ToolbarPopoverButton } from "./ToolbarPopoverButton";
import styles from "./Toolbar.module.css";

type Props = {
  editor: Editor | null;
};

export function ToolbarMedia({ editor }: Props) {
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
        <Toolbar.Toggle
          name="Image"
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
        Add image URL
      </label>
      <div className={`lb-root ${styles.toolbarPopoverBar}`}>
        <Input
          id={inputId}
          aria-invalid={invalid || undefined}
          className={styles.toolbarPopoverInput}
          value={value}
          onChange={(e) => { setValue(e.target.value); setInvalid(false); }}
        />
        <ToolbarPopoverButton type="submit" primary>
          Add
        </ToolbarPopoverButton>
      </div>
    </form>
  );
}

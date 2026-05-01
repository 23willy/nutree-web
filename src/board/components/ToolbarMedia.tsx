import { Toolbar } from "@liveblocks/react-tiptap";
import { Editor } from "@tiptap/react";
import { useState } from "react";
import { ImageIcon } from "@/board/icons";
import { Button } from "@/board/primitives/Button";
import { Input } from "@/board/primitives/Input";
import { Popover } from "@/board/primitives/Popover";
import styles from "./Toolbar.module.css";

type Props = {
  editor: Editor | null;
};

export function ToolbarMedia({ editor }: Props) {
  function addImage(url: string) {
    if (!url.length || !editor) {
      return;
    }

    editor.chain().setImage({ src: url }).run();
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
  onSubmit: (url: string) => void;
};

function MediaPopover({ onSubmit }: MediaPopoverProps) {
  const [value, setValue] = useState("");

  return (
    <form
      className={styles.toolbarPopover}
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit(value);
      }}
    >
      <label className={styles.toolbarPopoverLabel} htmlFor="">
        Add image URL
      </label>
      <div className={styles.toolbarPopoverBar}>
        <Input
          className={styles.toolbarPopoverInput}
          value={value}
          onChange={(e) => setValue(e.target.value)}
        />
        <Button className={styles.toolbarPopoverButton}>
          Add image
        </Button>
      </div>
    </form>
  );
}

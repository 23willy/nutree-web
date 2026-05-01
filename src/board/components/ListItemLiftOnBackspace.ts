import { Extension } from "@tiptap/core";
import { liftEmptyBlock } from "@tiptap/pm/commands";
import { Transaction } from "@tiptap/pm/state";

export const ListItemLiftOnBackspace = Extension.create({
  name: "listItemLiftOnBackspace",

  addKeyboardShortcuts() {
    return {
      Backspace: () => {
        const { state, view } = this.editor;
        const { $from, empty } = state.selection;

        if (!empty || $from.pos !== $from.start()) return false;

        const listItemDepth = $from.depth - 1;
        if (listItemDepth < 0) return false;
        if ($from.node(listItemDepth).type.name !== "listItem") return false;
        if ($from.parent.content.size !== 0) return false;

        const listDepth = listItemDepth - 1;
        const orderedList =
          listDepth >= 0 &&
          $from.node(listDepth).type.name === "orderedList"
            ? $from.node(listDepth)
            : null;

        const emptyItemIndex = orderedList ? $from.index(listDepth) : -1;
        const listStartAttr: number = orderedList?.attrs.start ?? 1;

        // Capture the lift transaction instead of dispatching immediately
        let captured: Transaction | null = null;
        if (!liftEmptyBlock(state, (tr) => { captured = tr; })) return false;
        if (!captured) return false;
        let liftTr: Transaction = captured;

        // If splitting an ordered list, extend the same transaction to fix
        // the start attribute of the second fragment before dispatching
        if (orderedList) {
          const liftedState = state.apply(liftTr);
          const { $from: $cur } = liftedState.selection;
          const posAfter = $cur.after();
          const nextNode = liftedState.doc.nodeAt(posAfter);

          if (nextNode?.type.name === "orderedList") {
            const expectedStart = listStartAttr + emptyItemIndex;
            if ((nextNode.attrs.start ?? 1) !== expectedStart) {
              liftTr = liftTr.setNodeMarkup(posAfter, undefined, {
                ...nextNode.attrs,
                start: expectedStart,
              });
            }
          }
        }

        view.dispatch(liftTr);
        return true;
      },
    };
  },
});
import type { Element, ElementContent, Root, RootContent } from "hast";

function isElement(node: RootContent | ElementContent, tagName?: string): node is Element {
    return node.type === "element" && (!tagName || node.tagName === tagName);
}

function textOf(node: RootContent | ElementContent): string {
    if (node.type === "text") return node.value;
    return isElement(node) ? node.children.map(textOf).join("") : "";
}

function descendants(node: Element, tagName: string): Element[] {
    return node.children.filter((child) => isElement(child)).flatMap((child) => [
        ...(child.tagName === tagName ? [child] : []),
        ...descendants(child, tagName)
    ]);
}

function element(tagName: string, children: ElementContent[], properties: Element["properties"] = {}): Element {
    return { type: "element", tagName, properties, children };
}

// the header texts on every body cell as data-label, so the stacked rows on narrow screens can still name each value.
function labelCells(table: Element) {
    const headers = descendants(table, "th").map(textOf);

    for (const row of descendants(table, "tr")) {
        row.children.filter((child) => isElement(child, "td")).forEach((cell, index) => {
            cell.properties = { ...cell.properties, dataLabel: headers[index] };
        });
    }
}

function splitLines(children: ElementContent[]): ElementContent[][] {
    const lines: ElementContent[][] = [[]];

    for (const child of children) {
        if (child.type !== "text") {
            lines[lines.length - 1].push(child);
            continue;
        }

        child.value.split("\n").forEach((part, index) => {
            if (index > 0) lines.push([]);
            if (part) lines[lines.length - 1].push({ type: "text", value: part });
        });
    }

    return lines.filter((line) => line.length > 0);
}

function labelOf(line: ElementContent[]): string | null {
    const text = isElement(line[0], "strong") ? textOf(line[0]).trim() : "";
    return text.endsWith(":") ? text.slice(0, -1) : null;
}

function valueOf(line: ElementContent[]): ElementContent[] {
    const [first, ...rest] = line.slice(1);
    if (first?.type !== "text") return line.slice(1);

    const value = first.value.trimStart();
    return value ? [{ type: "text", value }, ...rest] : rest;
}

function toLabelGrid(paragraph: Element): Element | null {
    const lines = splitLines(paragraph.children);
    const labels = lines.map(labelOf);
    if (labels[0] === null || labels.filter((label) => label !== null).length < 2) return null;

    const rows = lines.map((line, index) => {
        const label = labels[index];
        return element("div", [
            element("dt", label === null ? [] : [{ type: "text", value: label }]),
            element("dd", label === null ? line : valueOf(line))
        ]);
    });

    return element("dl", rows, { className: ["content-labels"] });
}

function transform(parent: Root | Element) {
    parent.children.forEach((child, index) => {
        if (!isElement(child)) return;

        if (child.tagName === "table") labelCells(child);
        const grid = child.tagName === "p" ? toLabelGrid(child) : null;

        if (grid) parent.children[index] = grid;
        else transform(child);
    });
}

// content-page markdown into label/value structure: table cells learn their header (data-label) for the stacked narrow layout, and a paragraph that opens with **Label:** lines becomes a label grid (dl), lines without a label kept as rows under the values.
export function rehypeContentGrid() {
    return (tree: Root) => transform(tree);
}

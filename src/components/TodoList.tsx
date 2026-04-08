"use client";

import { useState } from "react";
import { Reorder, useDragControls } from "motion/react";
import { GripVertical, Search, Tag, X, Plus } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { cn } from "@/lib/utils";

// ─── Types ────────────────────────────────────────────────────────────────────

interface Task {
    id: string;
    title: string;
    completed: boolean;
    tags: string[];
}

// ─── Sample data ──────────────────────────────────────────────────────────────

const INITIAL_TASKS: Task[] = [
    { id: "1", title: "Complete project documentation", completed: false, tags: ["work", "urgent", "documentation"] },
    { id: "2", title: "Purchase Shadcn blocks from shadcnblocks.com", completed: false, tags: ["work", "code-review"] },
    { id: "3", title: "Buy groceries", completed: false, tags: ["personal", "shopping"] },
    { id: "4", title: "Morning workout routine", completed: true, tags: ["health", "fitness"] },
    { id: "5", title: "Read React documentation", completed: false, tags: ["learning", "work"] },
];

// ─── Tag pill ─────────────────────────────────────────────────────────────────

function TaskTag({ label, onRemove }: { label: string; onRemove: () => void }) {
    return (
        <span className="inline-flex items-center gap-1 rounded-full bg-secondary px-2.5 py-0.5 text-xs font-medium text-secondary-foreground">
            {label}
            <button
                onClick={onRemove}
                className="ml-0.5 rounded-full p-0.5 hover:bg-black/10 dark:hover:bg-white/10 transition-colors"
                aria-label={`Remove tag ${label}`}
            >
                <X className="size-2.5" strokeWidth={2.5} />
            </button>
        </span>
    );
}

// ─── Add-tag inline input ─────────────────────────────────────────────────────

function AddTagButton({ onAdd }: { onAdd: (tag: string) => void }) {
    const [open, setOpen] = useState(false);
    const [value, setValue] = useState("");

    const commit = () => {
        const trimmed = value.trim().toLowerCase().replace(/\s+/g, "-");
        if (trimmed) onAdd(trimmed);
        setValue("");
        setOpen(false);
    };

    if (!open) {
        return (
            <button
                onClick={() => setOpen(true)}
                className="inline-flex items-center gap-0.5 rounded-full border border-dashed border-border px-2 py-0.5 text-xs text-muted-foreground hover:border-foreground/40 hover:text-foreground transition-colors"
            >
                <Plus className="size-3" strokeWidth={2} />
                <Tag className="size-3" strokeWidth={1.5} />
            </button>
        );
    }

    return (
        <input
            autoFocus
            value={value}
            onChange={(e) => setValue(e.target.value)}
            onKeyDown={(e) => {
                if (e.key === "Enter") commit();
                if (e.key === "Escape") { setValue(""); setOpen(false); }
            }}
            onBlur={commit}
            placeholder="tag name…"
            className="h-5 w-24 rounded-full border border-border bg-background px-2.5 text-xs outline-none focus:border-ring focus:ring-1 focus:ring-ring/30"
        />
    );
}

// ─── Task row ─────────────────────────────────────────────────────────────────

function TaskRow({
    task,
    draggable,
    onToggle,
    onRemoveTag,
    onAddTag,
}: {
    task: Task;
    draggable: boolean;
    onToggle: (id: string) => void;
    onRemoveTag: (id: string, tag: string) => void;
    onAddTag: (id: string, tag: string) => void;
}) {
    const controls = useDragControls();

    const inner = (
        <div
            className={cn(
                "flex items-start gap-3 rounded-lg px-3 py-3 transition-colors",
                task.completed ? "bg-muted/60" : "hover:bg-accent/30"
            )}
        >
            {/* Drag handle */}
            <div
                className={cn(
                    "mt-0.5 shrink-0",
                    draggable ? "cursor-grab active:cursor-grabbing touch-none" : "cursor-default opacity-0 pointer-events-none"
                )}
                onPointerDown={draggable ? (e) => controls.start(e) : undefined}
            >
                <GripVertical className="size-4 text-muted-foreground/40" strokeWidth={1.5} />
            </div>

            {/* Checkbox */}
            <Checkbox
                className="mt-0.5 shrink-0"
                checked={task.completed}
                onCheckedChange={() => onToggle(task.id)}
            />

            {/* Content */}
            <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                <span
                    className={cn(
                        "text-sm font-medium leading-snug",
                        task.completed && "line-through text-muted-foreground"
                    )}
                >
                    {task.title}
                </span>
                <div className="flex flex-wrap items-center gap-1.5">
                    {task.tags.map((tag) => (
                        <TaskTag
                            key={tag}
                            label={tag}
                            onRemove={() => onRemoveTag(task.id, tag)}
                        />
                    ))}
                    <AddTagButton onAdd={(tag) => onAddTag(task.id, tag)} />
                </div>
            </div>
        </div>
    );

    if (!draggable) {
        return <div key={task.id}>{inner}</div>;
    }

    return (
        <Reorder.Item
            value={task}
            dragListener={false}
            dragControls={controls}
            className="list-none"
            whileDrag={{ scale: 1.01, boxShadow: "0 4px 16px rgba(0,0,0,0.08)" }}
        >
            {inner}
        </Reorder.Item>
    );
}

// ─── Main component ───────────────────────────────────────────────────────────

export function TodoList() {
    const [tasks, setTasks] = useState<Task[]>(INITIAL_TASKS);
    const [search, setSearch] = useState("");
    const [activeFilterTags, setActiveFilterTags] = useState<string[]>([]);

    // ── Derived ──────────────────────────────────────────────────────────────

    const allTags = Array.from(
        new Set(tasks.flatMap((t) => t.tags))
    ).sort();

    const isFiltering = search.trim() !== "" || activeFilterTags.length > 0;

    const filteredTasks = isFiltering
        ? tasks.filter((task) => {
              const matchesSearch = task.title.toLowerCase().includes(search.trim().toLowerCase());
              const matchesTags =
                  activeFilterTags.length === 0 ||
                  activeFilterTags.every((ft) => task.tags.includes(ft));
              return matchesSearch && matchesTags;
          })
        : tasks;

    // ── Handlers ─────────────────────────────────────────────────────────────

    const toggleTask = (id: string) =>
        setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t)));

    const removeTag = (id: string, tag: string) =>
        setTasks((prev) =>
            prev.map((t) => (t.id === id ? { ...t, tags: t.tags.filter((tg) => tg !== tag) } : t))
        );

    const addTag = (id: string, tag: string) =>
        setTasks((prev) =>
            prev.map((t) =>
                t.id === id && !t.tags.includes(tag) ? { ...t, tags: [...t.tags, tag] } : t
            )
        );

    const toggleFilterTag = (tag: string) =>
        setActiveFilterTags((prev) =>
            prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
        );

    // ── Render ────────────────────────────────────────────────────────────────

    return (
        <div className="flex flex-col gap-4">

            {/* Search */}
            <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" strokeWidth={1.5} />
                <input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search tasks..."
                    className="w-full rounded-md border border-input bg-background py-2 pl-9 pr-3 text-sm outline-none placeholder:text-muted-foreground focus:border-ring focus:ring-2 focus:ring-ring/20 transition-shadow"
                />
            </div>

            {/* Tag filters */}
            <div className="flex flex-wrap items-center gap-2">
                <span className="shrink-0 text-xs text-muted-foreground">Filter by tags:</span>
                {allTags.map((tag) => {
                    const active = activeFilterTags.includes(tag);
                    return (
                        <button
                            key={tag}
                            onClick={() => toggleFilterTag(tag)}
                            className={cn(
                                "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs transition-colors",
                                active
                                    ? "border-foreground/40 bg-foreground/5 text-foreground font-medium"
                                    : "border-border bg-background text-foreground/70 hover:border-foreground/30 hover:text-foreground"
                            )}
                        >
                            <Tag className="size-3" strokeWidth={1.5} />
                            {tag}
                        </button>
                    );
                })}
            </div>

            {/* Task list */}
            <div className="flex flex-col">
                {isFiltering ? (
                    <div className="flex flex-col">
                        {filteredTasks.map((task) => (
                            <TaskRow
                                key={task.id}
                                task={task}
                                draggable={false}
                                onToggle={toggleTask}
                                onRemoveTag={removeTag}
                                onAddTag={addTag}
                            />
                        ))}
                    </div>
                ) : (
                    <Reorder.Group
                        axis="y"
                        values={tasks}
                        onReorder={setTasks}
                        className="flex flex-col p-0"
                    >
                        {tasks.map((task) => (
                            <TaskRow
                                key={task.id}
                                task={task}
                                draggable={true}
                                onToggle={toggleTask}
                                onRemoveTag={removeTag}
                                onAddTag={addTag}
                            />
                        ))}
                    </Reorder.Group>
                )}

                {isFiltering && filteredTasks.length === 0 && (
                    <p className="py-6 text-center text-sm text-muted-foreground">No tasks match your search.</p>
                )}
            </div>
        </div>
    );
}

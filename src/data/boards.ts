export interface Board {
    slug: string
    title: string
    description: string
    lastEdited: string
    shared: boolean
    wordCount: number
    characterCount: number
}

export const BOARDS: Board[] = [
    {
        slug: "weekly-planning",
        title: "Weekly Planning",
        description: "Meal plan, macro targets, grocery list, and prep schedule for the current week.",
        lastEdited: "May 17, 2026",
        shared: false,
        wordCount: 842,
        characterCount: 4891,
    },
    {
        slug: "research",
        title: "Research",
        description: "Notes on protein synthesis, supplement stack, and nutrition science reading.",
        lastEdited: "May 15, 2026",
        shared: true,
        wordCount: 1204,
        characterCount: 7318,
    },
]
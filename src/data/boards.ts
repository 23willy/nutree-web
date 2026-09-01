export interface Board {
    slug: string
    title: string
    description: string
    lastEdited: string
    shared: boolean
    wordCount: number
    characterCount: number
}

// TODO: remove dummy data entirely

export const BOARDS: Board[] = [
    {
        slug: "weekly-planning",
        title: "Weekly Planning",
        description: "Meal plan, macro targets, grocery list, and prep schedule for the current week.",
        lastEdited: "May 17, 2026",
        shared: false,
        wordCount: 0,
        characterCount: 0,
    },
    {
        slug: "research",
        title: "Research",
        description: "Notes on protein synthesis, supplement stack, and nutrition science reading.",
        lastEdited: "May 15, 2026",
        shared: true,
        wordCount: 0,
        characterCount: 0,
    },
]
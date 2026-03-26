import {useForm, type DefaultValues} from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"

export function useZodForm<T extends z.ZodType<Record<string, unknown>>>(
    schema: T,
    defaultValues?: DefaultValues<z.infer<T>>
) {
    return useForm<z.infer<T>>({
        resolver: zodResolver(schema as any),
        defaultValues,
    })
}
import {useForm, type DefaultValues} from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"

// unavoidable type mismatch with zodResolver, maybe find diff. approach achieving the same + type safety

export function useZodForm<T extends z.ZodType<any>>(
    schema: T,
    defaultValues?: DefaultValues<z.infer<T>>
) {
    return useForm<z.infer<T>>({
        resolver: zodResolver(schema as any),
        defaultValues,
    })
}
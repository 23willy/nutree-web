import {useEffect} from "react"
import {useForm, type DefaultValues, type FieldValues, type Resolver} from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"

// zodResolver's inferred Resolver type doesn't line up generically with a
// wrapper hook's own type param (react-hook-form expects the *input* type,
// zod infers the *output* type) — assert to the exact resolver shape useForm expects.
export function useZodForm<T extends z.ZodType<FieldValues, FieldValues>>(
    schema: T,
    defaultValues?: DefaultValues<z.infer<T>>
) {
    const form = useForm<z.infer<T>>({
        resolver: zodResolver(schema) as unknown as Resolver<z.infer<T>>,
        defaultValues,
    })

    useEffect(() => {
        const subscription = form.watch((_values, { name }) => {
            if (name && form.getFieldState(name).error) {
                form.trigger(name)
            }
        })
        return () => subscription.unsubscribe()
    }, [form])

    return form
}
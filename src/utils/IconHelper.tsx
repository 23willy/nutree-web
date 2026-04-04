"use client";

import icons from "@/data/icons.json"
import React from "react";
import { z } from "zod";

const IconPathSchema = z.object({
    d: z.string(),
    fill: z.string().optional(),
    stroke: z.string().optional(),
    strokeWidth: z.coerce.number().optional(),
});

const IconDefSchema = z.object({
    viewBox: z.string().optional(),
    fill: z.string(),
    paths: z.array(IconPathSchema),
});

type IconDef = z.infer<typeof IconDefSchema>;
type IconPath = z.infer<typeof IconPathSchema>;

const ICONS: Record<string, IconDef> = z.record(z.string(), IconDefSchema).parse(icons);

// todo: fix stroke width for icons that have it defined in the svg, or add a prop to disable it

export type IconProps = Omit<React.SVGProps<SVGSVGElement>, "children"> & {
    name: string;
    size?: number | string;
    title?: string;
    strokeWidth?: string | number;
}

export function Icon({
    name,
    size = 24,
    title,
    fill = "currentColor",
    strokeWidth = 2.5,
    ...svgProps
}: IconProps) {
    const def = ICONS[name];
    if (!def) return null;

    const px = typeof size === "number" ? `${size}px` : size;

    return (
        <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox={def.viewBox ?? "0 0 24 24"}
            fill={fill}
            stroke="currentColor"
            strokeWidth={strokeWidth}
            width={px}
            height={px}
            aria-hidden={title ? undefined : true}
            role={title ? "img" : "presentation"}
            {...svgProps}
        >
            {title ? <title>{title}</title> : null}
            {def.paths.map((path, index) => (
                <path
                    key={index}
                    d={path.d}
                    fill={path.fill ?? def.fill}
                    stroke={path.stroke}
                    strokeWidth={path.strokeWidth}
                    strokeLinecap="round"
                    strokeLinejoin="round">
                </path>
            ))}
        </svg>
    );
}

// Function for receiving an icon as an element type  based on icons.json name attribute
export function getIconElementType(
    name: string): React.ElementType<React.SVGProps<SVGSVGElement>> {
    const Component: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
        <Icon name={name} {...(props as any)}></Icon>);
    return Component;
}



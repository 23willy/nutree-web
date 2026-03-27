"use client";

import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { SidebarTrigger, useSidebar } from "@/components/ui/sidebar";

import contentData from "@/data/views/imprint/content.json";
import RenderContentItem from "@/components/RenderContentItem";
import { ContentItem } from "./RenderContentItem";

import {useTranslation} from "@/settings/hooks/useTranslation";
import {Skeleton} from "@/components/ui/skeleton";

interface Section {
    id: string;
    header: {
        title: string;
        subTitle: string;
    };
    footer: string;
    subSections: SubSection[];
}

interface SubSection {
    id: string;
    title: string;
    content: ContentItem[];
}

export default function ImprintContent() {
    const { isMobile } = useSidebar();

    const { t: tImprint, isLoading } = useTranslation("imprint");

    const sections = contentData.sections as Section[];

    return (
        <div className="flex-1 min-w-0 space-y-8">
            {sections.map((section, sIndex) => (
                <Card key={section.id} id={section.id} className="flex-1 overflow-y-auto p-6 mx-auto">
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            {/* Sidebar trigger only for the first section and also only on mobile */}
                            {isMobile && sIndex === 0 && <SidebarTrigger />}
                            {isLoading ? (
                                <Skeleton className="h-6 w-48 rounded-md"></Skeleton>
                            ): (
                                <h1>{tImprint(section.header.title)}</h1>
                            )}
                        </CardTitle>
                        <CardDescription>{tImprint(section.header.subTitle)}</CardDescription>
                    </CardHeader>

                    <CardContent className="space-y-8">
                        {section.subSections.map((sub) => (
                            <section key={sub.id} id={sub.id}>
                                {tImprint(sub.title) && (
                                    <h2 className="text-xl font-bold mb-4 border-b pb-2">
                                        {tImprint(sub.title)}
                                    </h2>
                                )}
                                <div>
                                    {sub.content.map((item, idx) => (
                                        <RenderContentItem key={idx} item={item} t={tImprint} />
                                    ))}
                                </div>
                            </section>
                        ))}
                    </CardContent>

                    {tImprint(section.footer) && (
                        <CardFooter className="text-sm text-muted-foreground mt-4 pt-4 border-t">
                            {tImprint(section.footer)}
                        </CardFooter>
                    )}
                </Card>
            ))}
        </div>
    );
}
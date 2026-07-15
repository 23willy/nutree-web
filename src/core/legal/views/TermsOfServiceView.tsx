"use client";

import RenderContentItem, {ContentItem} from "@/components/RenderContentItem";
import contentData from "@/data/views/terms-of-service/content.json";
import {SidebarTrigger, useSidebar} from "@/components/ui/sidebar";
import {useTranslation} from "@/core/settings/hooks/useTranslation";
import {Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle} from "@/components/ui/card";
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

export default function TermsOfServiceView() {

    const { isMobile } = useSidebar();

    const { t: tTermsOfService, isLoading } = useTranslation("termsOfService");

    const sections = contentData.sections as Section[];

    return (
        <div className="flex-1 min-w-0 space-y-8">
            {sections.map((section) => (
                <Card key={section.id} id={section.id} className="flex-1 overflow-y-auto p-6 mx-auto">
                    <CardHeader>
                        <CardTitle className="flex items-center">
                            {isMobile && <SidebarTrigger className="mr-2" />}
                            {isLoading ? (
                                <Skeleton className="h-6 w-48 rounded-md"></Skeleton>
                            ): (
                                <h1>{tTermsOfService(section.header.title)}</h1>
                            )}
                        </CardTitle>
                        <CardDescription>{tTermsOfService(section.header.subTitle)}</CardDescription>
                    </CardHeader>

                    <CardContent className="space-y-8">
                        {section.subSections.map((sub) => (
                            <section key={sub.id} id={sub.id}>
                                {tTermsOfService(sub.title) && (
                                    <h2 className="text-xl font-bold mb-4 border-b pb-2">
                                        {tTermsOfService(sub.title)}
                                    </h2>
                                )}
                                <div>
                                    {sub.content.map((item, idx) => (
                                        <RenderContentItem key={idx} item={item} t={tTermsOfService} />
                                    ))}
                                </div>
                            </section>
                        ))}
                    </CardContent>

                    {tTermsOfService(section.footer) && (
                        <CardFooter className="text-sm text-muted-foreground mt-4 pt-4 border-t">
                            {tTermsOfService(section.footer)}
                        </CardFooter>
                    )}
                </Card>
            ))}
        </div>
    )

}
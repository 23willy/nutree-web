import {SidebarProvider} from "@/components/ui/sidebar";
import {AppSidebar} from "@/components/ui/app-sidebar";
import ImprintContent from "@/components/ImprintContent";

import sidebarData from "@/data/views/imprint/sidebar.json";
import breadcrumbData from "@/data/views/imprint/breadcrumb.json";

export default function ImprintPage() {


    return (
        <div>
           <SidebarProvider>
               <AppSidebar data={sidebarData} breadcrumb={breadcrumbData}>
               </AppSidebar>
               <ImprintContent>
               </ImprintContent>
           </SidebarProvider>
        </div>
    )
}
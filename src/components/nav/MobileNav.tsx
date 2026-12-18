// Efferd - https://efferd.com by Shaban
import { cn } from "@/lib/utils";
import React from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Portal, PortalBackdrop } from "@/components/nav/Portal";
import { type NavAuth, navLinks} from "@/components/nav/Header";
import { XIcon, MenuIcon } from "lucide-react";
import {useSettingsStore} from "@/features/settings/stores/SettingsStore";
import {useIsMobile} from "@/hooks/useMobile";
import { useTranslation } from "@/features/settings/hooks/useTranslation";

export function MobileNav({ current, loading, logout }: NavAuth) {
	const [open, setOpen] = React.useState(false);

	const { setSettingsDialogOpened } = useSettingsStore();
	const { translations } = useTranslation("common");
	const { translations: boards } = useTranslation("boards");
	const tm = translations.userMenu;

	const close = () => setOpen(false);

	const isMobile = useIsMobile();

	if (open && !isMobile) {
		setOpen(false);
	}

	return (
		<div className="md:hidden">
			<Button
				aria-controls="mobile-menu"
				aria-expanded={open}
				aria-label={tm?.navigation}
				className="md:hidden"
				onClick={() => setOpen(!open)}
				size="icon"
				variant="outline"
			>
				{open ? (
					<XIcon className="size-4.5" />
				) : (
					<MenuIcon className="size-4.5" />
				)}
			</Button>
			{open && (
				<Portal className="top-14" id="mobile-menu">
					<PortalBackdrop className="top-14"></PortalBackdrop>
					<div
						className={cn(
							"data-[slot=open]:zoom-in-97 ease-out data-[slot=open]:animate-in",
							"size-full p-4"
						)}
						data-slot={open ? "open" : "closed"}
					>
						<div className="grid gap-y-2">
							{navLinks.map((link) => (
								<Button
									asChild
									className="justify-start"
									key={link.label}
									variant="ghost"
								>
									<Link href={link.href}>{link.label}</Link>
								</Button>
							))}
						</div>
						{!loading && (
							<div className="mt-12 flex flex-col gap-2">
								{current ? (
									<>
										<div className="mb-2 px-1">
											<p className="truncate text-sm font-medium text-foreground/90">{current.name || tm?.fallbackName}</p>
											<p className="truncate text-xs text-foreground/40">{current.email}</p>
										</div>
										<Button className="w-full" variant="outline" onClick={() => { close(); setSettingsDialogOpened(); }}>
											{tm?.settings}
										</Button>
										<Button asChild className="w-full" variant="outline" onClick={close}>
											<Link href="/your-profile">{tm?.profile}</Link>
										</Button>
										<Button asChild className="w-full" variant="outline" onClick={close}>
											<Link href="/your-data">{tm?.yourData}</Link>
										</Button>
										<Button className="w-full" variant="destructive" onClick={() => { close(); void logout(); }}>
											{tm?.logout}
										</Button>
									</>
								) : (
									<>
										<Button asChild className="w-full" variant="outline" onClick={close}>
											<Link href="/login">{boards.invitePage?.login}</Link>
										</Button>
										<Button asChild className="w-full" onClick={close}>
											<Link href="/register">{boards.invitePage?.register}</Link>
										</Button>
									</>
								)}
							</div>
						)}
					</div>
				</Portal>
			)}
		</div>
	);
}
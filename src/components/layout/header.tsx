"use client";

import { usePathname } from "next/navigation";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { MobileSidebar } from "@/components/layout/sidebar";

const PAGE_TITLES: Record<string, string> = {
  "/qa": "지식 Q&A",
  "/ontology": "온톨로지 그래프",
  "/documents": "문서 관리",
  "/dashboard": "대시보드",
};

function getPageTitle(pathname: string): string {
  const match = Object.entries(PAGE_TITLES).find(
    ([path]) => pathname === path || pathname.startsWith(`${path}/`)
  );
  return match?.[1] ?? "TKP";
}

export function Header() {
  const pathname = usePathname();
  const title = getPageTitle(pathname);

  return (
    <header className="flex h-14 shrink-0 items-center gap-3 border-b bg-background px-4">
      <MobileSidebar />
      <h1 className="text-lg font-semibold">{title}</h1>
      <div className="ml-auto">
        <Avatar size="sm">
          <AvatarFallback>관</AvatarFallback>
        </Avatar>
      </div>
    </header>
  );
}

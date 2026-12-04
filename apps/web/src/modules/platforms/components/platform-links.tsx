import { PlatformType } from "@tomato/constants";
import type { PlatformLinkView } from "@tomato/types";
import { Badge, cn } from "@tomato/ui";
import { ExternalLinkIcon } from "lucide-react";
import Image from "next/image";
import { PLATFORM_LABEL } from "../platforms.constants";

interface PlatformLinksProps {
  links: PlatformLinkView[];
  className?: string;
}

/** Logo in `public/` */
const platformLogo = (platformType: PlatformType) => {
  switch (platformType) {
    case PlatformType.JIRA:
      return "/jira.png";
  }
};

/** Tickets created on third-party platforms, as badges opened in a new tab */
export function PlatformLinks({ links, className }: PlatformLinksProps) {
  if (links.length === 0) return null;
  return (
    <span className={cn("flex flex-wrap items-center gap-1.5", className)}>
      {links.map(({ platformType, key, url }) => (
        <Badge
          key={platformType}
          className={cn("rounded-sm bg-slate-200 hover:bg-slate-300 p-2")}
          asChild
        >
          <a
            href={url}
            target="_blank"
            rel="noreferrer"
            title={`Open ${key} in ${PLATFORM_LABEL[platformType]}`}
            className="gap-1 focus-ring"
          >
            <Image
              src={platformLogo(platformType)}
              alt=""
              width={12}
              height={12}
              className="size-3"
            />
            {PLATFORM_LABEL[platformType]}
            <span className="font-mono">{key}</span>
            <ExternalLinkIcon aria-hidden className="size-3" />
          </a>
        </Badge>
      ))}
    </span>
  );
}

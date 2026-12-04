"use client";

import { useLexicalNodeSelection } from "@lexical/react/useLexicalNodeSelection";
import { Badge } from "@tomato/ui";
import type { NodeKey } from "lexical";
import { usePlaceholderExample } from "./template-schema-context";

/** The block of a `TemplatePlaceholderNode` */
export function PlaceholderChip({
  placeholder,
  label,
  nodeKey,
}: {
  placeholder: string;
  label: string;
  nodeKey: NodeKey;
}) {
  const [isSelected] = useLexicalNodeSelection(nodeKey);
  const example = usePlaceholderExample()(placeholder);
  return (
    <Badge
      variant="soft"
      intent="neutral"
      className="mx-0.5 inline overflow-visible bg-inset box-decoration-clone py-0.5 leading-relaxed whitespace-normal wrap-break-word text-muted-foreground data-[selected=true]:outline-2 data-[selected=true]:outline-(--c-focus) rounded-xs"
      data-selected={isSelected}
      title={
        example ? `{{${placeholder}}}, e.g. ${example}` : `{{${placeholder}}}`
      }
    >
      <span className="text-primary font-bold">
        {label}
      </span>
      {example ? (
        <span className="ml-1.5 font-normal">ex: {example}</span>
      ) : null}
    </Badge>
  );
}

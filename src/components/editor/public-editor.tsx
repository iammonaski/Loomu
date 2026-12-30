"use client";

import type { HocuspocusProvider } from "@hocuspocus/provider";
import { withCollaboration } from "@blocknote/core/yjs";
import { useCreateBlockNote } from "@blocknote/react";
import { BlockNoteView } from "@blocknote/shadcn";
import "@blocknote/shadcn/style.css";
import { useTheme } from "next-themes";
import type * as Y from "yjs";

interface PublicEditorProps {
  doc: Y.Doc;
  provider: HocuspocusProvider;
}

function PublicEditorContent({
  doc,
  provider,
  theme,
}: PublicEditorProps & { theme: "light" | "dark" }) {
  const editor = useCreateBlockNote(
    withCollaboration({
      collaboration: {
        fragment: doc.getXmlFragment("document-store"),
        user: {
          name: "Guest",
          color: "#6B7280",
        },
        provider: {
          awareness: provider.awareness ?? undefined,
        },
      },
    }),
    [doc, provider]
  );

  return (
    <BlockNoteView
      editor={editor}
      editable={false}
      comments={false}
      formattingToolbar={false}
      sideMenu={false}
      slashMenu={false}
      className="loomu-editor min-h-[45vh]"
      theme={theme}
    />
  );
}

export function PublicEditor({ doc, provider }: PublicEditorProps) {
  const { resolvedTheme } = useTheme();
  const theme = resolvedTheme === "dark" ? "dark" : "light";

  return <PublicEditorContent doc={doc} provider={provider} theme={theme} />;
}

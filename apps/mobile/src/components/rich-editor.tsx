import type { RichTextDoc } from "@diary/shared";
import {
  BoldBridge,
  BulletListBridge,
  CoreBridge,
  HardBreakBridge,
  HeadingBridge,
  HistoryBridge,
  ItalicBridge,
  ListItemBridge,
  OrderedListBridge,
  PlaceholderBridge,
  RichText,
  StrikeBridge,
  useBridgeState,
  useEditorBridge,
  type EditorBridge,
} from "@10play/tentap-editor";
import { Bold, Heading2, Heading3, Italic, List, ListOrdered, Redo2, Strikethrough, Undo2 } from "lucide-react-native";
import { useEffect } from "react";
import { Pressable, ScrollView, View } from "react-native";
import { LINE, type Colors } from "@/lib/theme";
import { useColors, useI18n } from "@/lib/ui-context";

/** The ruled notebook page inside the editor WebView; mirrors .ruled / .prose-entry on the web. */
function pageCss(c: Colors) {
  return `
  html, body { background: ${c.sheet}; }
  body {
    margin: 0;
    background-image: repeating-linear-gradient(to bottom, transparent 0, transparent ${LINE - 1}px, ${c.rule} ${LINE - 1}px, ${c.rule} ${LINE}px);
  }
  .ProseMirror {
    font-family: Georgia, "Noto Serif", serif;
    font-size: 17px;
    line-height: ${LINE}px;
    color: ${c.text};
    padding: 0 16px ${LINE * 6}px 16px;
    min-height: ${LINE * 14}px;
    caret-color: ${c.pen};
    outline: none;
  }
  .ProseMirror p, .ProseMirror ul, .ProseMirror ol { margin: 0; }
  .ProseMirror h2 { font-size: 21px; line-height: ${LINE}px; margin: ${LINE}px 0 0; color: ${c.ink}; }
  .ProseMirror h3 { font-size: 18px; line-height: ${LINE}px; margin: 0; color: ${c.ink}; }
  .ProseMirror > :first-child { margin-top: 0; }
  .ProseMirror strong { color: ${c.ink}; }
  .ProseMirror ul, .ProseMirror ol { padding-left: 1.4em; }
  .ProseMirror p.is-editor-empty:first-child::before { color: ${c.muted}; }
  `;
}

export function useRichEditor(initial: RichTextDoc, onChange: (doc: RichTextDoc) => void, placeholder: string) {
  const { c } = useColors();
  const editor = useEditorBridge({
    initialContent: initial,
    bridgeExtensions: [
      CoreBridge.configureCSS(pageCss(c)),
      BoldBridge,
      ItalicBridge,
      StrikeBridge,
      HeadingBridge,
      BulletListBridge,
      OrderedListBridge,
      ListItemBridge,
      HardBreakBridge,
      HistoryBridge,
      PlaceholderBridge.configureExtension({ placeholder }),
    ],
    // Cast: RecursivePartial over RN style types is too deep for tsc.
    theme: { webview: { backgroundColor: c.sheet }, webviewContainer: { backgroundColor: c.sheet } } as never,
    onChange: async () => onChange((await (editor as unknown as { getJSON: () => Promise<object> }).getJSON()) as RichTextDoc),
  });
  // Re-skin when the theme changes.
  useEffect(() => {
    (editor as unknown as { injectCSS: (css: string, tag?: string) => void }).injectCSS(pageCss(c), "defter-page");
  }, [editor, c]);
  return editor;
}

export function RichEditor({ editor }: { editor: EditorBridge }) {
  return <RichText editor={editor} />;
}

export function EditorToolbar({ editor }: { editor: EditorBridge }) {
  const { c } = useColors();
  const { t } = useI18n();
  const s = useBridgeState(editor) as unknown as Record<string, unknown>;
  const ed = editor as unknown as Record<string, (...a: unknown[]) => void>;
  const items = [
    { label: t("entry.format.bold"), Icon: Bold, on: s.isBoldActive, run: () => ed.toggleBold() },
    { label: t("entry.format.italic"), Icon: Italic, on: s.isItalicActive, run: () => ed.toggleItalic() },
    { label: t("entry.format.strike"), Icon: Strikethrough, on: s.isStrikeActive, run: () => ed.toggleStrike() },
    { label: t("entry.format.h2"), Icon: Heading2, on: s.headingLevel === 2, run: () => ed.toggleHeading(2) },
    { label: t("entry.format.h3"), Icon: Heading3, on: s.headingLevel === 3, run: () => ed.toggleHeading(3) },
    { label: t("entry.format.bulletList"), Icon: List, on: s.isBulletListActive, run: () => ed.toggleBulletList() },
    { label: t("entry.format.orderedList"), Icon: ListOrdered, on: s.isOrderedListActive, run: () => ed.toggleOrderedList() },
    { label: t("entry.format.undo"), Icon: Undo2, on: false, disabled: !s.canUndo, run: () => ed.undo() },
    { label: t("entry.format.redo"), Icon: Redo2, on: false, disabled: !s.canRedo, run: () => ed.redo() },
  ];
  return (
    <View style={{ borderTopWidth: 1, borderTopColor: c.rule, backgroundColor: c.paper }}>
      <ScrollView horizontal keyboardShouldPersistTaps="always" contentContainerStyle={{ paddingHorizontal: 8, gap: 2 }}>
        {items.map(({ label, Icon, on, disabled, run }) => (
          <Pressable
            key={label}
            accessibilityRole="button"
            accessibilityLabel={label}
            accessibilityState={{ selected: Boolean(on), disabled }}
            disabled={disabled}
            onPress={run}
            style={{ padding: 10, borderRadius: 6, backgroundColor: on ? c.penSoft : "transparent", opacity: disabled ? 0.35 : 1 }}
          >
            <Icon size={20} color={on ? c.pen : c.muted} />
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
}

/** Same notebook palette as the web app (apps/web/src/app/globals.css). */
export const palette = {
  light: {
    paper: "#f6f7fa",
    sheet: "#ffffff",
    ink: "#1c2a5a",
    text: "#262b3d",
    muted: "#646b86",
    pen: "#2f4bc7",
    penSoft: "#e6eaf9",
    onPen: "#ffffff",
    rule: "#d6dceb",
    ruleStrong: "#b9c2da",
    margin: "#d9646a",
    danger: "#c23a3a",
  },
  dark: {
    paper: "#12172a",
    sheet: "#182039",
    ink: "#e4e8f6",
    text: "#d5d9e8",
    muted: "#8e96b5",
    pen: "#92a5ff",
    penSoft: "#232d52",
    onPen: "#12172a",
    rule: "#273050",
    ruleStrong: "#36416a",
    margin: "#b4545a",
    danger: "#ef7676",
  },
};

export type Colors = typeof palette.light;

export const fonts = {
  ui: "InstrumentSans_400Regular",
  uiMedium: "InstrumentSans_500Medium",
  uiSemi: "InstrumentSans_600SemiBold",
  book: "Literata_400Regular",
  bookItalic: "Literata_400Regular_Italic",
  bookSemi: "Literata_600SemiBold",
};

/** One ruled line in the editor and entry views. */
export const LINE = 30;

// Each row follows ANSI order, normal colors first, then bright colors.
const ansi = [
  "black",
  "red",
  "green",
  "yellow",
  "blue",
  "magenta",
  "cyan",
  "white",
];
const keys = [
  ...ansi,
  ...ansi.map((name) => "bright" + name[0].toUpperCase() + name.slice(1)),
];

function palette(
  background,
  foreground,
  cursor,
  selectionBackground,
  normal,
  bright,
) {
  const colors = (normal + " " + bright).split(" ");
  return {
    background,
    foreground,
    cursor,
    cursorAccent: background,
    selectionBackground,
    ...Object.fromEntries(keys.map((key, i) => [key, "#" + colors[i]])),
  };
}

export const themes = {
  WebSSH3: palette(
    "#17171c",
    "#fff3dd",
    "#ff9657",
    "#ffffff40",
    "2e3436 cc0000 4e9a06 c4a000 3465a4 75507b 06989a d3d7cf",
    "555753 ef2929 8ae234 fce94f 729fcf ad7fa8 34e2e2 eeeeec",
  ),
  Dracula: palette(
    "#282a36",
    "#f8f8f2",
    "#f8f8f2",
    "#44475a",
    "21222c ff5555 50fa7b f1fa8c bd93f9 ff79c6 8be9fd f8f8f2",
    "6272a4 ff6e6e 69ff94 ffffa5 d6acff ff92df a4ffff ffffff",
  ),
  "Catppuccin Mocha": palette(
    "#1e1e2e",
    "#cdd6f4",
    "#f5e0dc",
    "#45475a",
    "45475a f38ba8 a6e3a1 f9e2af 89b4fa f5c2e7 94e2d5 bac2de",
    "585b70 f37799 89d88b ebd391 74a8fc f2aede 6bd7ca a6adc8",
  ),
  "Solarized Dark": palette(
    "#002b36",
    "#839496",
    "#93a1a1",
    "#073642",
    "073642 dc322f 859900 b58900 268bd2 d33682 2aa198 eee8d5",
    "002b36 cb4b16 586e75 657b83 839496 6c71c4 93a1a1 fdf6e3",
  ),
  "Gruvbox Dark": palette(
    "#282828",
    "#ebdbb2",
    "#ebdbb2",
    "#504945",
    "282828 cc241d 98971a d79921 458588 b16286 689d6a a89984",
    "928374 fb4934 b8bb26 fabd2f 83a598 d3869b 8ec07c ebdbb2",
  ),
  "Tokyo Night": palette(
    "#1a1b26",
    "#c0caf5",
    "#c0caf5",
    "#283457",
    "15161e f7768e 9ece6a e0af68 7aa2f7 bb9af7 7dcfff a9b1d6",
    "414868 f7768e 9ece6a e0af68 7aa2f7 bb9af7 7dcfff c0caf5",
  ),
};

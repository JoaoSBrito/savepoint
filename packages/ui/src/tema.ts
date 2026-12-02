import { createTheme } from "@mui/material/styles";
import { claro, escuro, fontes, type CoresSavePoint } from "./tokens";

declare module "@mui/material/styles" {
  interface Palette {
    sp: CoresSavePoint;
  }
  interface PaletteOptions {
    sp?: CoresSavePoint;
  }
}

const paletaMui = (c: CoresSavePoint) => ({
  sp: c,
  primary: { main: c.primaria, contrastText: c.sobrePrimaria },
  secondary: { main: c.secundaria },
  error: { main: c.erro, contrastText: c.sobreErro },
  warning: { main: c.alerta },
  success: { main: c.sucesso },
  background: { default: c.fundo, paper: c.superficie },
  text: { primary: c.texto, secondary: c.textoSuave },
  divider: c.borda,
});

/**
 * Tema do Save Point. Claro e escuro trocam por atributo no <html> (data-light / data-dark),
 * então a troca de tema não pisca nem refaz a página.
 */
export const tema = createTheme({
  cssVariables: { colorSchemeSelector: "data" },
  colorSchemes: {
    light: { palette: paletaMui(claro) },
    dark: { palette: paletaMui(escuro) },
  },
  spacing: 4,
  shape: { borderRadius: 0 },
  typography: {
    fontFamily: fontes.texto,
    h1: { fontFamily: fontes.pixel, fontWeight: 700, fontSize: "2rem", lineHeight: 1.2 },
    h2: { fontFamily: fontes.pixel, fontWeight: 600, fontSize: "1.5rem", lineHeight: 1.25 },
    h3: { fontFamily: fontes.pixel, fontWeight: 600, fontSize: "1.125rem", lineHeight: 1.3 },
    button: { textTransform: "none", fontWeight: 700 },
  },
  components: {
    MuiButtonBase: { defaultProps: { disableRipple: true }, styleOverrides: { root: { fontFamily: "inherit" } } },
    MuiButton: { defaultProps: { disableElevation: true } },
    MuiOutlinedInput: {
      styleOverrides: {
        root: ({ theme }) => ({
          backgroundColor: theme.vars.palette.sp.superficie,
          "& .MuiOutlinedInput-notchedOutline": { borderWidth: 2, borderColor: theme.vars.palette.sp.borda },
          "&:hover .MuiOutlinedInput-notchedOutline": { borderColor: theme.vars.palette.sp.textoSuave },
          "&.Mui-focused .MuiOutlinedInput-notchedOutline": { borderWidth: 2, borderColor: theme.vars.palette.sp.primaria },
          "&.Mui-focused": { boxShadow: `0 0 0 3px ${theme.vars.palette.sp.destaque}` },
          "&.Mui-error .MuiOutlinedInput-notchedOutline": { borderColor: theme.vars.palette.sp.erro },
        }),
        input: { paddingTop: 11, paddingBottom: 11 },
      },
    },
    // Rótulo focado na cor do texto: o laranja da marca não tem contraste suficiente no fundo claro.
    MuiFormLabel: { styleOverrides: { root: ({ theme }) => ({ fontWeight: 700, fontSize: 14, "&.Mui-focused": { color: theme.vars.palette.text.primary } }) } },
    MuiFormHelperText: { styleOverrides: { root: { marginLeft: 0, fontWeight: 600 } } },
    MuiSkeleton: { defaultProps: { variant: "rectangular", animation: "pulse" } },
  },
});

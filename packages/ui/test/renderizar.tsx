import { ThemeProvider } from "@mui/material/styles";
import { render } from "@testing-library/react";
import type { ReactElement } from "react";
import { tema } from "../src/tema";

export const renderizar = (ui: ReactElement) => render(<ThemeProvider theme={tema}>{ui}</ThemeProvider>);

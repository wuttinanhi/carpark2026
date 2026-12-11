import { createTheme } from "@mui/material/styles";

/**
 * Shared Material UI theme for the CarPark Admin Dashboard.
 */
export const appTheme = createTheme({
  palette: {
    mode: "light",
    primary: {
      main: "#1b4965",
      light: "#3a6b8a",
      dark: "#102e42",
    },
    secondary: {
      main: "#0d9488",
      light: "#2dd4bf",
      dark: "#0f766e",
    },
    background: {
      default: "#f4f6f9",
      paper: "#ffffff",
    },
    success: {
      main: "#15803d",
    },
    error: {
      main: "#b91c1c",
    },
    warning: {
      main: "#b45309",
    },
  },
  shape: {
    borderRadius: 10,
  },
  typography: {
    fontFamily: [
      "Inter",
      "-apple-system",
      "BlinkMacSystemFont",
      '"Segoe UI"',
      "Roboto",
      "sans-serif",
    ].join(","),
    h4: {
      fontWeight: 700,
    },
    h5: {
      fontWeight: 700,
    },
    h6: {
      fontWeight: 600,
    },
  },
  components: {
    MuiButton: {
      styleOverrides: {
        root: {
          textTransform: "none",
          fontWeight: 600,
        },
      },
    },
    MuiCard: {
      defaultProps: {
        elevation: 0,
      },
      styleOverrides: {
        root: {
          border: "1px solid #e2e8f0",
        },
      },
    },
    MuiPaper: {
      styleOverrides: {
        root: {
          backgroundImage: "none",
        },
      },
    },
    MuiTableCell: {
      styleOverrides: {
        head: {
          fontWeight: 600,
          backgroundColor: "#f8fafc",
        },
      },
    },
  },
});

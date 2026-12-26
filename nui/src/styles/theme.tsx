export default {
  name: 'fivem',
  logo: 'images/txadmin.png',
  palette: {
    mode: "dark",
    primary: {
      main: "#1e9bff",
    },
    success: {
      main: "#00c2ff",
    },
    warning: {
      main: "rgb(255,189,22)",
    },
    error: {
      main: "rgb(194,13,37)",
    },
    info: {
      main: "rgb(9,96,186)",
    },
    background: {
      default: "#06182e",
      paper: "#0a2547",
    },
    action: {
      selected: "rgba(30, 155, 255, 0.28)",
    },
    secondary: {
      main: "#fff",
    },
    text: {
      primary: "#fff",
      secondary: "rgba(190,225,255,0.75)",
    },
  },
  components: {
    MuiListItem: {
      styleOverrides: {
        root: {
          border: "1px solid transparent",
          "&.Mui-selected": {
            backgroundColor: "rgba(30, 155, 255, 0.30)",
            border: "1px solid rgba(80, 190, 255, 0.9)",
            boxShadow: "0 0 14px rgba(30,155,255,0.55), inset 0 0 12px rgba(30,155,255,0.25)",
          },
        },
      },
    },
    MuiListItemButton: {
      styleOverrides: {
        root: {
          border: "1px solid transparent",
          "&.Mui-selected": {
            backgroundColor: "rgba(30, 155, 255, 0.30)",
            border: "1px solid rgba(80, 190, 255, 0.9)",
            boxShadow: "0 0 14px rgba(30,155,255,0.55), inset 0 0 12px rgba(30,155,255,0.25)",
          },
        },
      },
    },
    MuiPaper: {
      styleOverrides: {
        root: {
          backgroundImage: "unset"
        }
      }
    },
  },
} as const;

import React from "react";
import { Box, Collapse, styled, Typography, useTheme } from "@mui/material";
import { PageTabs} from "@nui/src/components/misc/PageTabs";
import { txAdminMenuPage, usePageValue } from "@nui/src/state/page.state";
import { MainPageList } from "@nui/src/components/MainPage/MainPageList";
import { useServerCtxValue } from "@nui/src/state/server.state";
import { useDebounce } from "@nui/src/hooks/useDebouce";

interface TxAdminLogoProps {
  themeName: string;
}

const TxAdminLogo: React.FC<TxAdminLogoProps> = () => {
  return (
    <Box my={1} display="flex" flexDirection="column" alignItems="center">
      <Typography style={{ fontWeight: 900, fontSize: 30, letterSpacing: 1, color: "#fff", textShadow: "0 0 18px rgba(30,155,255,0.95), 0 2px 0 rgba(0,80,180,0.8)" }}>
        Cloud<span style={{ color: "#38b6ff" }}>Core</span>
      </Typography>
      <Typography style={{ fontSize: 11, letterSpacing: 3, color: "#9fd8ff", marginTop: -4 }}>
        PANEL · /cloudcore
      </Typography>
    </Box>
  )
};

const StyledRoot = styled(Box)(({ theme }) => ({
  height: "fit-content",
  background: "linear-gradient(165deg, rgba(10,60,130,0.97) 0%, rgba(6,24,46,0.98) 45%, rgba(4,16,34,0.98) 100%)",
  width: 340,
  borderRadius: 20,
  border: "2px solid rgba(56,182,255,0.95)",
  boxShadow: "0 0 0 1px rgba(160,225,255,0.35), 0 0 28px rgba(30,155,255,0.75), 0 0 70px rgba(0,110,255,0.45), inset 0 0 24px rgba(30,155,255,0.18)",
  display: "flex",
  flexDirection: "column",
  userSelect: "none",
  position: "relative",
  overflow: "hidden",
  "&::before": {
    content: '""',
    position: "absolute",
    top: 0, left: 0, right: 0, height: 5,
    background: "linear-gradient(90deg, transparent, #38b6ff, #bfe9ff, #38b6ff, transparent)",
    boxShadow: "0 0 16px rgba(56,182,255,0.95)",
  },
}));

export const MenuRootContent: React.FC = React.memo(() => {
  const theme = useTheme();
  const serverCtx = useServerCtxValue();
  const curPage = usePageValue()
  const padSize = Math.max(0, 9 - serverCtx.txAdminVersion.length);
  const versionPad = "\u0020\u205F".repeat(padSize);

  // Hack to prevent collapse transition from breaking
  // In some cases, i.e, when setting target player from playerModal
  // Collapse transition can break due to multiple page updates within a short
  // time frame
  const debouncedCurPage = useDebounce(curPage, 50)

  return (
    <StyledRoot p={2} pb={1}>
      <TxAdminLogo themeName={theme.name}/>
      <Typography
        color="textSecondary"
        style={{
          fontWeight: 500,
          marginTop: -20,
          textAlign: "right",
          fontSize: 12,
        }}
      >
        CloudCore v{serverCtx.txAdminVersion} · basiert auf txAdmin (MIT)
        {versionPad}
      </Typography>
      <PageTabs />
      <Collapse
        in={debouncedCurPage === txAdminMenuPage.Main}
        unmountOnExit
        mountOnEnter
      >
        <MainPageList />
      </Collapse>
    </StyledRoot>)
});

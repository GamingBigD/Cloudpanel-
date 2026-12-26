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

const TxAdminLogo: React.FC<TxAdminLogoProps & { branding?: any }> = ({ branding }) => {
  const accent = branding?.accentColor || "#38b6ff";
  return (
    <Box my={1} display="flex" flexDirection="column" alignItems="center">
      {branding?.logo ? (
        <img src={branding.logo} alt="" style={{ width: 64, height: 64, borderRadius: 16, objectFit: "cover", boxShadow: `0 0 18px ${accent}` }} />
      ) : null}
      <Typography style={{ fontWeight: 900, fontSize: 30, letterSpacing: 1, color: "#fff", textShadow: `0 0 18px ${accent}, 0 2px 0 rgba(0,0,0,0.6)`, textAlign: "center" }}>
        {branding?.serverName || <>Cloud<span style={{ color: accent }}>Core</span></>}
      </Typography>
      <Typography style={{ fontSize: 11, letterSpacing: 3, color: accent, marginTop: -4 }}>
        PANEL · /cloudcore
      </Typography>
    </Box>
  )
};

const StyledRoot = styled(Box, { shouldForwardProp: (p) => p !== 'accent' })<{ accent?: string }>(({ accent = '#38b6ff' }) => ({
  height: "fit-content",
  background: `linear-gradient(165deg, color-mix(in srgb, ${accent} 62%, rgba(0,0,0,0.97)) 0%, color-mix(in srgb, ${accent} 28%, rgba(0,0,0,0.98)) 45%, color-mix(in srgb, ${accent} 14%, rgba(0,0,0,0.98)) 100%)`,
  width: 340,
  borderRadius: 20,
  border: `2px solid ${accent}`,
  boxShadow: `0 0 0 1px ${accent}59, 0 0 28px ${accent}bf, 0 0 70px ${accent}73, inset 0 0 24px ${accent}2e`,
  display: "flex",
  flexDirection: "column",
  userSelect: "none",
  position: "relative",
  overflow: "hidden",
  "&::before": {
    content: '""',
    position: "absolute",
    top: 0, left: 0, right: 0, height: 5,
    background: `linear-gradient(90deg, transparent, ${accent}, #ffffff, ${accent}, transparent)`,
    boxShadow: `0 0 16px ${accent}`,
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
    <StyledRoot p={2} pb={1} accent={serverCtx.branding?.accentColor}>
      <TxAdminLogo themeName={theme.name} branding={serverCtx.branding}/>
      <Typography
        color="textSecondary"
        style={{
          fontWeight: 500,
          marginTop: -20,
          textAlign: "right",
          fontSize: 12,
        }}
      >
        © CloudCore Systems · v{serverCtx.txAdminVersion} · txAdmin (MIT)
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

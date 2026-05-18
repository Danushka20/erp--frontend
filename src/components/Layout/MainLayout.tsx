import * as React from "react";
import { styled, useTheme, Theme, CSSObject } from "@mui/material/styles";
import Box from "@mui/material/Box";
import MuiDrawer from "@mui/material/Drawer";
import MuiAppBar, { AppBarProps as MuiAppBarProps } from "@mui/material/AppBar";
import Toolbar from "@mui/material/Toolbar";
import List from "@mui/material/List";
import CssBaseline from "@mui/material/CssBaseline";
import Typography from "@mui/material/Typography";
import Divider from "@mui/material/Divider";
import IconButton from "@mui/material/IconButton";
import MenuIcon from "@mui/icons-material/Menu";
import ChevronLeftIcon from "@mui/icons-material/ChevronLeft";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";
import ListItem from "@mui/material/ListItem";
import ExpandLessIcon from "@mui/icons-material/ExpandLess";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import {
  Alert,
  Badge,
  Button,
  Collapse,
  Drawer as MobileDrawer,
  Stack,
  useMediaQuery,
} from "@mui/material";
import { Link, useLocation, useNavigate } from "react-router";
import { SidebarItem, getSidebarItems } from "./SidebarItems";
import theme from "../../theme";
import useIsMobile from "../../customHooks/useIsMobile";
import LogoutIcon from "@mui/icons-material/Logout";
import DeleteConfirmationModal from "../DeleteConfirmationModal";
import { useMemo, useState } from "react";
import { useSnackbar } from "notistack";
import { PermissionKeysObject } from "../../views/Administration/SectionList";
import useCurrentUser from "../../hooks/useCurrentUser";
import "./MainLayout.css";
import ViewUserContent from "../../views/Administration/ViewUserProfileContent";
import ViewProfileDataDrawer, {
  DrawerProfileHeader,
} from "../ViewProfileDataDrawer";
import ProfileImage from "../ProfileImageComponent";
import { useQuery } from "@tanstack/react-query";
import { getOrganization } from "../../api/OrganizationSettings/organizationSettingsApi";
import { resolveLogoSrc } from "../../utils/logoUrl";

const drawerWidth = 265;

const openedMixin = (theme: Theme): CSSObject => ({
  width: drawerWidth,
  transition: theme.transitions.create("width", {
    easing: theme.transitions.easing.sharp,
    duration: theme.transitions.duration.enteringScreen,
  }),
  overflowX: "hidden",
});

const closedMixin = (theme: Theme): CSSObject => ({
  transition: theme.transitions.create("width", {
    easing: theme.transitions.easing.sharp,
    duration: theme.transitions.duration.leavingScreen,
  }),
  overflowX: "hidden",
  width: 0,
});

const DrawerHeader = styled("div")(({ theme }) => ({
  display: "flex",
  alignItems: "center",
  justifyContent: "flex-end",
  padding: theme.spacing(0, 1),
  ...theme.mixins.toolbar,
}));

interface AppBarProps extends MuiAppBarProps {
  open?: boolean;
}

const AppBar = styled(MuiAppBar, {
  shouldForwardProp: (prop) => prop !== "open",
})<AppBarProps>(({ theme }) => ({
  zIndex: theme.zIndex.drawer + 1,
  transition: theme.transitions.create(["width", "margin"], {
    easing: theme.transitions.easing.sharp,
    duration: theme.transitions.duration.leavingScreen,
  }),
  variants: [
    {
      props: ({ open }) => open,
      style: {
        marginLeft: drawerWidth,
        width: `calc(100% - ${drawerWidth}px)`,
        transition: theme.transitions.create(["width", "margin"], {
          easing: theme.transitions.easing.sharp,
          duration: theme.transitions.duration.enteringScreen,
        }),
      },
    },
  ],
  [theme.breakpoints.down("md")]: {
    width: "100%",
    marginLeft: 0,
  },
}));

const Drawer = styled(MuiDrawer, {
  shouldForwardProp: (prop) => prop !== "open",
})(({ theme }) => ({
  width: drawerWidth,
  flexShrink: 0,
  whiteSpace: "nowrap",
  boxSizing: "border-box",
  variants: [
    {
      props: ({ open }) => open,
      style: {
        ...openedMixin(theme),
        "& .MuiDrawer-paper": openedMixin(theme),
      },
    },
    {
      props: ({ open }) => !open,
      style: {
        ...closedMixin(theme),
        "& .MuiDrawer-paper": closedMixin(theme),
      },
    },
  ],
}));

interface Props {
  children: JSX.Element | JSX.Element[];
}

export default function MainLayout({ children }: Props) {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("md"));
  const [open, setOpen] = React.useState(isMobile ? false : true);
  const { user } = useCurrentUser();
  const [openViewProfileDrawer, setOpenViewProfileDrawer] = useState(false);
  const [logoutDialogOpen, setLogoutDialogOpen] = useState(false);
  const [openEditUserRoleDialog, setOpenEditUserRoleDialog] = useState(false);
  const statusColor = user?.availability ? "#44b700" : "#f44336";
  const openProfileDrawer = () => setOpenViewProfileDrawer(true);
  const { enqueueSnackbar } = useSnackbar();
  const navigate = useNavigate();

  const toggleDrawerOpen = () => {
    setOpen(!open);
  };

  const handleDrawerClose = () => {
    setOpen(false);
  };

  const { data: organizationData } = useQuery({
    queryKey: ["organization"],
    queryFn: getOrganization,
  });

  const logoEntry = useMemo(() => {
    if (organizationData && organizationData?.logoUrl) {
      return Array.isArray(organizationData.logoUrl)
        ? organizationData.logoUrl[0]
        : organizationData.logoUrl;
    }
    return undefined;
  }, [organizationData]);

  return (
    <Box sx={{ display: "flex" }}>
      <CssBaseline />

      <AppBar
        position="fixed"
        open={open}
        elevation={0}
        sx={{ 
          backgroundColor: "rgba(255, 255, 255, 0.8)",
          backdropFilter: "blur(12px)",
          borderBottom: "1px solid rgba(0, 0, 0, 0.05)",
          color: "#000",
        }}
      >
        <Toolbar sx={{ minHeight: "70px" }}>
          <Box
            sx={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              width: "100%",
            }}
          >
            {/* Left: Menu icon + Logo */}
            <Box sx={{ display: "flex", alignItems: "center" }}>
              <IconButton
                aria-label="open drawer"
                onClick={toggleDrawerOpen}
                edge="start"
                sx={[
                  { 
                    color: "#024271", 
                    mr: 2,
                    backgroundColor: "rgba(2, 66, 113, 0.05)",
                    "&:hover": { backgroundColor: "rgba(2, 66, 113, 0.1)" }
                  },
                  open && !isMobile && { display: "none" },
                ]}
              >
                <MenuIcon />
              </IconButton>
              {logoEntry && (
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                  <img
                    src={resolveLogoSrc(logoEntry)}
                    alt="logo"
                    height="40px"
                    style={{ objectFit: 'contain' }}
                  />
                  <Typography variant="h6" sx={{ fontWeight: 800, color: '#024271', mt: 0.5, letterSpacing: "-0.5px", display: { xs: 'none', sm: 'block' } }}>
                    Grow Ledger
                  </Typography>
                </Box>
              )}
            </Box>

            {/* Center: Optional labels */}
            {!isMobile && (
              <Box sx={{ 
                display: "flex", 
                alignItems: "center", 
                background: "linear-gradient(90deg, rgba(2, 66, 113, 0.05) 0%, rgba(2, 66, 113, 0.1) 100%)", 
                padding: "8px 20px", 
                borderRadius: "24px",
                border: "1px solid rgba(2, 66, 113, 0.1)",
                boxShadow: "inset 0 1px 2px rgba(255,255,255,0.5)"
              }}>
                <Typography
                  variant="caption"
                  noWrap
                  component="div"
                  sx={{ 
                    color: "#555", 
                    mr: 2, 
                    fontWeight: 700, 
                    textTransform: "uppercase", 
                    letterSpacing: "0.5px" 
                  }}
                >
                  Monitor & Manage
                </Typography>
                <Box
                  sx={{ 
                    display: "flex", 
                    gap: "16px", 
                    pl: 2, 
                    borderLeft: "2px solid rgba(2, 66, 113, 0.15)",
                    position: "relative",
                  }}
                >
                  <Typography variant="body2" sx={{ color: "#024271", fontWeight: 600, display: "flex", alignItems: "center", gap: 0.5 }}>
                    <span style={{ width: 6, height: 6, borderRadius: '50%', backgroundColor: '#4caf50' }} />
                    Sustainability
                  </Typography>
                  <Typography variant="body2" sx={{ color: "#024271", fontWeight: 600, display: "flex", alignItems: "center", gap: 0.5 }}>
                    <span style={{ width: 6, height: 6, borderRadius: '50%', backgroundColor: '#2196f3' }} />
                    Health & Safety
                  </Typography>
                  <Typography variant="body2" sx={{ color: "#024271", fontWeight: 600, display: "flex", alignItems: "center", gap: 0.5 }}>
                    <span style={{ width: 6, height: 6, borderRadius: '50%', backgroundColor: '#ff9800' }} />
                    Social
                  </Typography>
                </Box>
              </Box>
            )}

            {/* Right: Profile Name + Status */}
            <Box
              sx={{ 
                display: "flex", 
                alignItems: "center", 
                cursor: "pointer",
                padding: "6px 12px",
                borderRadius: "30px",
                backgroundColor: "rgba(2, 66, 113, 0.04)",
                transition: "all 0.2s ease",
                "&:hover": { backgroundColor: "rgba(2, 66, 113, 0.08)" }
              }}
              onClick={() => setOpenViewProfileDrawer(true)}
            >
              <Box sx={{ flexDirection: "column", alignItems: "flex-end", mr: 1.5, display: { xs: 'none', sm: 'flex' } }}>
                <Typography
                  variant="subtitle2"
                  sx={{ fontWeight: 700, color: "#024271", lineHeight: 1.2 }}
                >
                  {user?.first_name} {user?.last_name}
                </Typography>
                <Typography variant="caption" sx={{ color: "#888", fontWeight: 500 }}>
                  {user?.role || "User"}
                </Typography>
              </Box>
              <Box sx={{ position: "relative" }}>
                 <ProfileImage
                    name={user?.first_name}
                    imageUrl={user?.image_url ?? user?.image ?? (user as any)?.imageUrl ?? (user as any)?.profile_image_url ?? (user as any)?.profile_image}
                    files={user?.profileImage}
                    size="36px"
                 />
                 <Box
                   sx={{
                     position: "absolute",
                     bottom: 0,
                     right: 0,
                     width: "10px",
                     height: "10px",
                     borderRadius: "50%",
                     backgroundColor: statusColor,
                     border: "2px solid #fff",
                   }}
                 />
              </Box>
            </Box>

            {/* Profile Drawer */}
            <ViewProfileDataDrawer
              open={openViewProfileDrawer}
              handleClose={() => setOpenViewProfileDrawer(false)}
              fullScreen
              drawerContent={
                <Stack spacing={1} sx={{ p: 1 }}>
                  <DrawerProfileHeader
                    title="User Profile"
                    handleClose={() => setOpenViewProfileDrawer(false)}
                    onEdit={() => setOpenEditUserRoleDialog(true)}
                  />
                  <ViewUserContent selectedUser={user} />
                </Stack>
              }
            />
          </Box>
        </Toolbar>
      </AppBar>


      {isMobile ? (
        <MobileDrawer
          variant="temporary"
          open={open}
          onClose={handleDrawerClose}
          ModalProps={{ keepMounted: true }}
          PaperProps={{
            sx: {
              background: "linear-gradient(180deg, #081028 0%, #00024c 100%)",
              color: "#fff",
              elevation: 2,
            },
          }}
        >
          <DrawerContent handleDrawerClose={handleDrawerClose} openProfileDrawer={openProfileDrawer} user={user} />
        </MobileDrawer>
      ) : (
        <Drawer
          variant="permanent"
          open={open}
          PaperProps={{
            sx: {
              background: "linear-gradient(180deg, #081028 0%, #00024c 100%)",
              color: "#fff",
              elevation: 2,
              borderRight: "none",
              boxShadow: "4px 0 24px rgba(0,0,0,0.08)",
            },
          }}
        >
          <DrawerContent handleDrawerClose={handleDrawerClose} openProfileDrawer={openProfileDrawer} user={user} />
        </Drawer>
      )}
      <Box component="main" sx={{ flexGrow: 1, }}>
        <DrawerHeader />
        {children}
      </Box>
    </Box>
  );
}

const DrawerContent = ({
  handleDrawerClose,
  openProfileDrawer,
  user,
}: {
  handleDrawerClose: () => void;
  openProfileDrawer: () => void;
  user: any;  // Type as your User type if available
}) => {
  const navigate = useNavigate();
  const { enqueueSnackbar } = useSnackbar();
  const [logoutDialogOpen, setLogoutDialogOpen] = useState(false);
  const [activeMainItem, setActiveMainItem] = useState<string | null>(null); // State to track active main item

  const userPermissionObject = useMemo(() => {
    if (user && user?.permissionObject) {
      return user.permissionObject;
    }
  }, [user]);

  const sidebarItems = useMemo(() => getSidebarItems(user?.role), [user?.role]);

  return (
    <>
      <DrawerHeader sx={{ justifyContent: "flex-start" }}>
        <IconButton onClick={handleDrawerClose}>
          {theme.direction === "rtl" ? (
            <ChevronRightIcon sx={{ color: "#fff" }} />
          ) : (
            <ChevronLeftIcon sx={{ color: "#fff" }} />
          )}
        </IconButton>
        <Typography
          variant="subtitle1"
          noWrap
          component="div"
          sx={{ color: "#7db0ff", fontWeight: 700, letterSpacing: '0.05rem' }}
        >
          Grow Ledger
        </Typography>
      </DrawerHeader>
      {/* <Divider sx={{ marginBottom: "1rem", }} /> */}
      <Box
        sx={{
          height: "calc(100vh - 75px)",
          overflowY: "auto",
          paddingLeft: 0,
          overflowX: "hidden",
          "&::-webkit-scrollbar": { width: "6px" },
          "&::-webkit-scrollbar-thumb": { backgroundColor: "rgba(255,255,255,0.2)", borderRadius: "4px" },
        }}
      >
        <Typography
          variant="subtitle2"
          sx={{
            px: 3,
            py: 1.5,
            fontWeight: 700,
            fontSize: "0.75rem",
            letterSpacing: "0.1rem",
            textTransform: "uppercase",
            color: "rgba(255,255,255,0.5)",
          }}
        >
          Menu
        </Typography>

        {sidebarItems.map((item, index) => {
          if (item?.accessKey && !userPermissionObject[`${item?.accessKey}`])
            return null;

          if (item?.headline) {
            return (
              <Typography
                key={item.headline}
                variant="body2"
                sx={{
                  color: "#7db0ff",
                  padding: "1rem 1.5rem",
                  fontWeight: 600,
                  textTransform: "uppercase",
                  marginTop: "1.5rem",
                  letterSpacing: "0.05rem",
                }}
              >
                {item.headline}
              </Typography>
            );
          }

          if (item.nestedItems) {
            return (
              <Box key={`${item.href}-${item.title}`} sx={{ px: "8px" }}>
                <NestedItem
                  item={item}
                  handleDrawerClose={handleDrawerClose}
                  userPermissionObject={userPermissionObject}
                  activeMainItem={activeMainItem}
                  setActiveMainItem={setActiveMainItem}
                  navigate={navigate}
                />
              </Box>
            );
          }

          return (
            <ListItem
              key={item.accessKey || item.href || index}
              disableGutters
              sx={{ paddingY: "2px", px: "8px" }}
            >
              <LinkButton
                to={item.href}
                icon={item.icon}
                title={item.title}
                disabled={item.disabled}
                handleDrawerClose={handleDrawerClose}
              />
            </ListItem>
          );
        })}

        <Divider sx={{ backgroundColor: "var(--pallet-grey)", marginTop: "1rem", width: "80%", mx: "auto" }} />

        <Box
          sx={{
            display: "flex",
            flexDirection: "column",
            p: 2,
          }}
        >

          <Typography
            variant="subtitle2"
            sx={{
              fontWeight: 600,
              mb: 1,
              fontSize: "0.75rem",
              letterSpacing: "0.05rem",
            }}
          >
            Profile
          </Typography>
          <Box
            sx={{
              display: "flex",
              alignItems: "center",
              mb: 2,
            }}
            onClick={openProfileDrawer}
          >
            <ProfileImage
              name={user?.first_name}
              // Support multiple backend field names for the user's avatar
              imageUrl={
                user?.image_url ?? user?.image ?? (user as any)?.imageUrl ?? (user as any)?.profile_image_url ?? (user as any)?.profile_image
              }
              files={user?.profileImage}
              size="3rem"
            />

          </Box>

          <Button
            sx={{
              textTransform: "capitalize",
              backgroundColor: "#d45e6a",
              color: "white",
              borderRadius: "0.5rem",
              px: 2,
              display: "flex",
              justifyContent: "center",
              alignItems: "center",
            }}
            startIcon={<LogoutIcon />}
            onClick={() => setLogoutDialogOpen(true)}
          >
            Log Out
          </Button>

          <Typography
            variant="caption"
            sx={{
              textAlign: "center",
              mt: 4,
              opacity: 0.5,
              fontSize: "0.65rem",
              fontWeight: 500
            }}
          >
            © 2026 Grow Ledger ERP
          </Typography>
        </Box>
      </Box>

      {logoutDialogOpen && (
        <DeleteConfirmationModal
          open={logoutDialogOpen}
          title="Log Out Confirmation"
          customDeleteButtonText="Log Out Now"
          customDeleteButtonIon={<LogoutIcon />}
          content={
            <>
              Are you sure you want to log out of the application?
              <Alert severity="warning" style={{ marginTop: "1rem" }}>
                You will be logged out of the application and will need to log in with credentials again to access your account.
              </Alert>
            </>
          }
          handleClose={() => setLogoutDialogOpen(false)}
          deleteFunc={async () => {
            enqueueSnackbar("Logged Out Successfully!", { variant: "success" });
            localStorage.removeItem("token");
            window.location.href = "/";
          }}
          onSuccess={() => {}}
          handleReject={() => setLogoutDialogOpen(false)}
        />
      )}
    </>
  );
};

const NestedItem = React.memo(
  ({
    item,
    handleDrawerClose,
    userPermissionObject,
    activeMainItem,
    setActiveMainItem,
    navigate,
  }: {
    item: SidebarItem;
    handleDrawerClose: () => void;
    userPermissionObject: PermissionKeysObject;
    activeMainItem: string | null;
    setActiveMainItem: React.Dispatch<React.SetStateAction<string | null>>;
    navigate: ReturnType<typeof useNavigate>;
  }) => {
    const [open, setOpen] = React.useState(item.open);
    const { pathname } = useLocation();
    const { isTablet } = useIsMobile();

    const isMainItemActive = activeMainItem === (item.href || item.title);

    const isAllItemsHidden = useMemo(() => {
      const checkNestedItems = (nestedItems: SidebarItem[]) => {
        return nestedItems.every((nestedItem) => {
          if (nestedItem.nestedItems) {
            return checkNestedItems(nestedItem.nestedItems);
          }
          return nestedItem?.accessKey && !userPermissionObject[nestedItem.accessKey];
        });
      };

      return checkNestedItems(item.nestedItems);
    }, [item.nestedItems, userPermissionObject]);

    if (isAllItemsHidden) return null;

    return (
      <React.Fragment key={item.accessKey || item.href}>
        <Button
          onClick={() => {
            if (item.nestedItems) {
              setOpen((o) => !o);
              setActiveMainItem(item.href || item.title);
            } else if (item.href) {
              navigate(item.href);
              handleDrawerClose();
            }
          }}
          sx={{
            fontSize: "0.85rem",
            padding: "10px 16px",
            marginY: "0.2rem",
            alignItems: "center",
            justifyContent: "flex-start",
            width: "100%",
            backgroundColor: isMainItemActive ? "rgba(255, 255, 255, 0.15)" : "transparent",
            borderRadius: "12px",
            color: "#ffffff",
            boxShadow: isMainItemActive ? "0 4px 12px rgba(0,0,0,0.1)" : "none",
            transition: "all 0.3s ease",
            "&:hover": {
              backgroundColor: "rgba(255, 255, 255, 0.1)",
              transform: "translateY(-1px)",
            },
            "&:disabled": {
              color: "rgba(255,255,255,0.4)",
              backgroundColor: "transparent",
            },
          }}
          disabled={item.disabled}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              marginRight: "12px",
              color: item.disabled ? "rgba(255,255,255,0.4)" : "#fff",
            }}
          >
            {item.icon}
          </div>
          <Typography
            variant="body2"
            sx={{
              textTransform: "capitalize",
              color: item.disabled ? "rgba(255,255,255,0.4)" : "#fff",
              whiteSpace: "pre-line",
              wordBreak: "break-word",
              textAlign: "left",
              fontWeight: 500,
              flexGrow: 1,
            }}
          >
            {item.title}
          </Typography>
          {open ? (
             <ExpandLessIcon sx={{ fontSize: "1.1rem", opacity: 0.8 }} />
          ) : (
             <ExpandMoreIcon sx={{ fontSize: "1.1rem", opacity: 0.8 }} />
          )}
        </Button>
        <Collapse in={open} unmountOnExit>
          <List
            sx={{
              position: "relative",
              marginLeft: "1.5rem",
              paddingLeft: "0.5rem",
              "&::before": {
                content: '""',
                position: "absolute",
                left: 0,
                top: 8,
                bottom: 8,
                width: "2px",
                backgroundColor: "rgba(255, 255, 255, 0.2)",
                borderRadius: "4px",
              },
            }}
          >
            {item.nestedItems.map((nestedItem, index) => {
              if (nestedItem?.accessKey && !userPermissionObject[`${nestedItem?.accessKey}`])
                return null;

              if (nestedItem.nestedItems) {
                return (
                  <Box key={nestedItem.accessKey || nestedItem.href || index} sx={{ mt: "4px" }}>
                    <NestedItem
                      item={nestedItem}
                      handleDrawerClose={handleDrawerClose}
                      userPermissionObject={userPermissionObject}
                      activeMainItem={activeMainItem}
                      setActiveMainItem={setActiveMainItem}
                      navigate={navigate}
                    />
                  </Box>
                );
              }

              return (
                <ListItem
                  key={nestedItem.accessKey || nestedItem.href || index}
                  disableGutters
                  sx={{ paddingY: "2px" }}
                >
                  <LinkButton
                    to={nestedItem.href}
                    icon={nestedItem.icon}
                    title={nestedItem.title}
                    disabled={nestedItem.disabled}
                    handleDrawerClose={handleDrawerClose}
                    isSubItem
                  />
                </ListItem>
              );
            })}
          </List>
        </Collapse>
      </React.Fragment>
    );
  }
);

interface LinkButtonProps {
  to: string;
  icon: any;
  title: string;
  disabled?: boolean;
  handleDrawerClose: () => void;
  isSubItem?: boolean;
}

export const LinkButton = React.memo(
  ({ to, icon, title, disabled, handleDrawerClose, isSubItem }: LinkButtonProps) => {
    const { pathname } = useLocation();
    const { isTablet } = useIsMobile();

    const isMatch = to === "/" ? pathname === to : pathname.startsWith(to);

    return (
      <Link
        to={to}
        style={{ width: "100%", display: "block" }}
        onClick={() => {
          if (isTablet) handleDrawerClose();
        }}
      >
        <Button
          sx={{
            fontSize: isSubItem ? "0.8rem" : "0.85rem",
            padding: isSubItem ? "8px 12px" : "10px 16px",
            alignItems: "center",
            justifyContent: "flex-start",
            width: "100%",
            backgroundColor: isMatch ? (isSubItem ? "rgba(255, 255, 255, 0.1)" : "rgba(255, 255, 255, 0.15)") : "transparent",
            borderRadius: "10px",
            marginY: "0.15rem",
            color: isMatch ? "#ffffff" : "rgba(255,255,255,0.7)",
            boxShadow: isMatch && !isSubItem ? "0 4px 12px rgba(0,0,0,0.1)" : "none",
            transition: "all 0.3s ease",
            "&:hover": {
              backgroundColor: "rgba(255, 255, 255, 0.1)",
              transform: isSubItem ? "translateX(4px)" : "translateY(-1px)",
              color: "#ffffff",
            },
            "&:disabled": {
              color: "rgba(255,255,255,0.3)",
              backgroundColor: "transparent",
            },
          }}
          disabled={disabled}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              marginRight: "12px",
              color: isMatch ? "#ffffff" : "rgba(255,255,255,0.5)",
              transition: "color 0.3s ease",
            }}
          >
            {icon ? icon : isSubItem && (
               <Box sx={{ width: "6px", height: "6px", borderRadius: "50%", backgroundColor: "currentColor" }} />
            )}
          </div>
          <Typography
            variant="body2"
            sx={{
              textTransform: "capitalize",
              color: "inherit",
              fontWeight: isMatch ? 600 : 500,
            }}
          >
            {title}
          </Typography>
        </Button>
      </Link>
    );
  }
);
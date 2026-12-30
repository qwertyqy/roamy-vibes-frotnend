import { Outlet } from "react-router-dom";

// Landing page has its own nav + footer — no shared Header/Footer/ChatWidget
export default function LandingLayout() {
  return <Outlet />;
}

import { Suspense, lazy } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import LandingLayout from "../layouts/LandingLayout";
import MainLayout from "../layouts/MainLayout";
import AuthLayout from "../layouts/AuthLayout";
import AdminLayout from "../layouts/AdminLayout";
import PrivateRoute from "./PrivateRoute";
import PublicRoute from "./PublicRoute";
import useAuth from "../hooks/useAuth";
import Home from "../pages/Home/Home";
import Destinations from "../pages/Destinations/Destinations";
import Packages from "../pages/Packages/Packages";
import PackageDetail from "../pages/Packages/PackageDetail";
import PackageBookPage from "../pages/Packages/PackageBookPage";
import GroupTours from "../pages/GroupTours/GroupTours";
import GroupTourRedirect from "../pages/GroupTours/GroupTourRedirect";
import Wishlist from "../pages/Wishlist/Wishlist";
import { About, Contact } from "../pages/Company/Company";
import Login from "../pages/Login/Login";
import Register from "../pages/Login/Register";
import ForgotPassword from "../pages/Login/ForgotPassword";
import VerifyOtp from "../pages/Login/VerifyOtp";
import ResetPassword from "../pages/Login/ResetPassword";
import ResetPasswordSuccess from "../pages/Login/ResetPasswordSuccess";
import MyBookings from "../pages/Portal/MyBookings";
import Dashboard from "../pages/Dashboard/Dashboard";
import Leads from "../pages/Leads/Leads";
import Users from "../pages/Users/Users";
import ManagePackages from "../pages/ManagePackages/ManagePackages";
import ManageDestinations from "../pages/Admin/ManageDestinations";
import ManageCategories from "../pages/Admin/ManageCategories";
import DisplaySettings from "../pages/Admin/DisplaySettings";
import AIReceptionistIntegrationSettings from "../pages/Admin/AIReceptionistIntegrationSettings";
import GroupDeparturesReport from "../pages/Admin/GroupDeparturesReport";
import ManageTourTags from "../pages/Admin/ManageTourTags";
import ManageDepartureCities from "../pages/Admin/ManageDepartureCities";
import ManageLanguages from "../pages/Admin/ManageLanguages";
import ManageTourLeaders from "../pages/Admin/ManageTourLeaders";
import GroupRequests from "../pages/Admin/GroupRequests";
import DepartureDetail from "../pages/Admin/DepartureDetail";
import DeparturesList from "../pages/Departures/DeparturesList";
import ComingSoonAdminPage from "../pages/Admin/ComingSoonAdminPage";
import Orders from "../pages/Orders/Orders";
import NotFound from "../pages/NotFound/NotFound";
import AIReceptionistWidget from "../components/common/AIReceptionistWidget";

const LandingPageFoundation = lazy(() => import("../pages/Landing/LandingPageFoundation"));

function LandingEntry() {
  const { isAuthenticated } = useAuth();
  if (isAuthenticated) return <Navigate to="/home" replace />;
  return (
    <Suspense fallback={<div style={{ minHeight: "100vh", background: "var(--bg, #f5f3ec)" }} />}>
      <LandingPageFoundation />
    </Suspense>
  );
}

export default function AppRoutes() {
  return (
    <>
      <Routes>
      <Route element={<LandingLayout />}>
        <Route path="/" element={<LandingEntry />} />
      </Route>

      <Route element={<MainLayout />}>
        <Route path="/home" element={<Home />} />
        <Route path="/destinations" element={<Destinations />} />
        <Route path="/destinations/*" element={<Destinations />} />
        <Route path="/packages" element={<Packages />} />
        <Route path="/packages/:slug" element={<PackageDetail />} />
        <Route path="/packages/:slug/book" element={<PackageBookPage />} />
        <Route path="/group-tours" element={<GroupTours />} />
        <Route path="/group-tours/:departureId" element={<GroupTourRedirect />} />
        <Route path="/wishlist" element={<Wishlist />} />
        <Route path="/about" element={<About />} />
        <Route path="/company" element={<About />} />
        <Route path="/contact" element={<Contact />} />
        <Route element={<PrivateRoute />}>
          <Route path="/portal" element={<MyBookings />} />
        </Route>
      </Route>

      <Route element={<PublicRoute />}>
        <Route element={<AuthLayout />}>
          <Route path="/login" element={<Login />} />
          <Route path="/admin/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/forgot-password/verify" element={<VerifyOtp />} />
          <Route path="/forgot-password/reset" element={<ResetPassword />} />
          <Route path="/forgot-password/success" element={<ResetPasswordSuccess />} />
        </Route>
      </Route>

      <Route element={<PrivateRoute staffOnly />}>
        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<Dashboard />} />
          <Route path="destinations" element={<ManageDestinations />} />
          <Route path="regions" element={<Navigate to="/admin/destinations?type=region" replace />} />
          <Route path="categories" element={<ManageCategories />} />
          <Route path="packages" element={<ManagePackages />} />

          {/* Group Tours Module Screens (GA2) */}
          <Route element={<PrivateRoute roles={["SUPER_ADMIN", "ADMIN", "CONTENT_EDITOR"]} />}>
            <Route path="tour-tags" element={<ManageTourTags />} />
          </Route>
          <Route element={<PrivateRoute roles={["SUPER_ADMIN", "ADMIN", "TRAVEL_PLANNER"]} />}>
            <Route path="departure-cities" element={<ManageDepartureCities />} />
            <Route path="tour-leaders" element={<ManageTourLeaders />} />
            <Route path="departures/:id" element={<DepartureDetail />} />
            <Route path="departures" element={<DeparturesList />} />
          </Route>
          <Route element={<PrivateRoute roles={["SUPER_ADMIN"]} />}>
            <Route path="languages" element={<ManageLanguages />} />
            <Route path="ai-receptionist-settings" element={<AIReceptionistIntegrationSettings />} />
          </Route>
          <Route element={<PrivateRoute roles={["SUPER_ADMIN", "ADMIN", "SALES_EXECUTIVE"]} />}>
            <Route path="group-requests" element={<GroupRequests />} />
            <Route path="requests" element={<GroupRequests />} />
          </Route>

          <Route path="display-settings" element={<DisplaySettings />} />
          <Route path="reports" element={<GroupDeparturesReport />} />
          <Route path="leads" element={<Leads />} />
          <Route path="bookings" element={<Orders />} />
          <Route element={<PrivateRoute roles={["SUPER_ADMIN", "ADMIN"]} />}>
            <Route path="users" element={<Users />} />
          </Route>
        </Route>
      </Route>

      <Route path="*" element={<NotFound />} />
    </Routes>
    <AIReceptionistWidget />
    </>
  );
}

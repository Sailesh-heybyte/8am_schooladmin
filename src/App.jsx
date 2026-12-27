import { useState } from "react";
import { BrowserRouter, Routes, Route, Navigate, useParams } from "react-router-dom";
import Login from "./screens/Login/index.jsx";
import ChangePassword from "./screens/ChangePassword/index.jsx";
import SchoolAdmin from "./screens/SchoolAdmin/index.jsx";
import Roles from "./screens/Roles/index.jsx";
import BranchUsers from "./screens/BranchUsers/index.jsx";
import Buses from "./screens/Buses/index.jsx";
import Admissions from "./screens/Admissions/index.jsx";
import Finance from "./screens/Finance/index.jsx";
import Drivers from "./screens/Drivers/index.jsx";
import Students from "./screens/Students/index.jsx";
import Parents from "./screens/Parents/index.jsx";
import Stops from "./screens/Stops/index.jsx";
import RoutesScreen from "./screens/Routes/index.jsx";
import Trips from "./screens/Trips/index.jsx";
import Announcements from "./screens/Announcements/index.jsx";
import Complaints from "./screens/Complaints/index.jsx";
import NotFound from "./components/NotFound.jsx";
import LiveTracking from "./screens/LiveTracking/index.jsx";
import CreateForms, { PublicForm } from "./screens/CreateForms/index.jsx";
import FormResponses from "./screens/FormResponses/index.jsx";

const Placeholder = ({ name }) => <p>{name} screen coming soon.</p>;

function RedirectOldFormResponses() {
  const { formId } = useParams();
  return (
    <Navigate
      to={formId ? `/create-forms/${formId}/responses` : "/create-forms"}
      replace
    />
  );
}

export default function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(
    () => !!localStorage.getItem("school_access_token"),
  );

  const hasSession =
    isAuthenticated && Boolean(localStorage.getItem("school_access_token"));

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/f/:publicId" element={<PublicForm />} />
        <Route
          path="/login"
          element={
            hasSession ? (
              <Navigate to="/dashboard" replace />
            ) : (
              <Login onLoginSuccess={() => setIsAuthenticated(true)} />
            )
          }
        />
        <Route
          path="/change-password"
          element={
            hasSession ? (
              <ChangePassword onSignedOut={() => setIsAuthenticated(false)} />
            ) : (
              <Navigate to="/login" replace />
            )
          }
        />
        <Route
          element={
            hasSession ? (
              <SchoolAdmin onLogout={() => setIsAuthenticated(false)} />
            ) : (
              <Navigate to="/login" replace />
            )
          }
        >
          <Route path="/dashboard" element={<Placeholder name="Dashboard" />} />
          <Route path="/roles" element={<Roles />} />
          <Route path="/branch-users" element={<BranchUsers />} />
          <Route path="/buses" element={<Buses />} />
          <Route path="/admissions" element={<Admissions />} />
          <Route path="/finance" element={<Finance />}>
            <Route index element={<Navigate to="overview" replace />} />
            <Route path="overview" element={null} />
            <Route path="collect-fees" element={null} />
            <Route path="transactions" element={null} />
            <Route path="fee-structure" element={null} />
          </Route>
          <Route path="/drivers" element={<Drivers />} />
          <Route path="/parents" element={<Parents />} />
          <Route path="/students" element={<Students />} />
          <Route path="/stops" element={<Stops />} />
          <Route path="/routes" element={<RoutesScreen />} />
          <Route path="/live-tracking" element={<LiveTracking />} />
          <Route path="/trips" element={<Trips />} />
          <Route path="/announcements" element={<Announcements />} />
          <Route path="/complaints" element={<Complaints />} />
          <Route path="/create-forms" element={<CreateForms />} />
          <Route
            path="/create-forms/:formId/responses"
            element={<FormResponses />}
          />
          <Route path="/form-responses" element={<RedirectOldFormResponses />} />
          <Route
            path="/form-responses/:formId"
            element={<RedirectOldFormResponses />}
          />
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="*" element={<NotFound />} />
        </Route>
        <Route
          path="*"
          element={<Navigate to={hasSession ? "/dashboard" : "/login"} replace />}
        />
      </Routes>
    </BrowserRouter>
  );
}

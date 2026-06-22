import { useEffect, useEffectEvent, useState } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import ProtectedRoute from "./components/ProtectedRoute";
import Layout from "./layouts/Layout";
import { api, clearStoredSession, getStoredSession, setStoredSession } from "./lib/api";
import CreateCustomer from "./pages/CreateCustomer";
import CreateLicense from "./pages/CreateLicense";
import Customers from "./pages/Customers";
import Dashboard from "./pages/Dashboard";
import EditCustomer from "./pages/EditCustomer";
import EditLicense from "./pages/EditLicense";
import ImportData from "./pages/ImportData";
import Licenses from "./pages/Licenses";
import Login from "./pages/Login";
import Permissions from "./pages/Permissions";
import Users from "./pages/UserManagement";

const FULL_ACCESS = {
  dashboard: "Edit",
  customers: "Edit",
  licenses: "Edit",
  imports: "Edit",
  users: "Edit",
  permissions: "Edit",
};

const NO_ACCESS = {
  dashboard: "No Access",
  customers: "No Access",
  licenses: "No Access",
  imports: "No Access",
  users: "No Access",
  permissions: "No Access",
};

const hasModuleAccess = (modules, moduleKey, requiredLevel = "View") => {
  const value = modules?.[moduleKey] || "No Access";

  if (value === "Edit") {
    return true;
  }

  if (value === "View" && requiredLevel === "View") {
    return true;
  }

  return false;
};

function App() {
  const [session, setSession] = useState(() => getStoredSession());
  const [customers, setCustomers] = useState([]);
  const [licenses, setLicenses] = useState([]);
  const [users, setUsers] = useState([]);
  const [permissions, setPermissions] = useState({ Manager: null, Staff: null });
  const [currentPermissions, setCurrentPermissions] = useState(NO_ACCESS);
  const [importLogs, setImportLogs] = useState([]);
  const [isBootstrapping, setIsBootstrapping] = useState(false);
  const [error, setError] = useState("");

  const token = session?.token || "";
  const currentUser = session?.user || null;

  const loadAppData = useEffectEvent(async (authToken, userRole) => {
    setIsBootstrapping(true);
    setError("");

    try {
      const isAdmin = userRole === "Admin";
      const rolePermissions = isAdmin
        ? { modules: FULL_ACCESS }
        : await api.getPermissionsByRole(authToken, userRole).catch(() => ({ modules: NO_ACCESS }));
      const activePermissions = rolePermissions?.modules || NO_ACCESS;
      setCurrentPermissions(activePermissions);

      const requests = [];

      if (isAdmin || hasModuleAccess(activePermissions, "users")) {
        requests.push(api.getUsers(authToken).then((data) => ({ key: "users", data })));
      }

      if (isAdmin || hasModuleAccess(activePermissions, "customers")) {
        requests.push(api.getCustomers(authToken).then((data) => ({ key: "customers", data })));
      }

      if (isAdmin || hasModuleAccess(activePermissions, "licenses")) {
        requests.push(api.getLicenses(authToken).then((data) => ({ key: "licenses", data })));
      }

      if (isAdmin || hasModuleAccess(activePermissions, "imports")) {
        requests.push(api.getImportLogs(authToken).then((data) => ({ key: "imports", data })));
      }

      if (isAdmin) {
        requests.push(api.getPermissionsByRole(authToken, "Manager").then((data) => ({ key: "managerPermissions", data })).catch(() => ({ key: "managerPermissions", data: null })));
        requests.push(api.getPermissionsByRole(authToken, "Staff").then((data) => ({ key: "staffPermissions", data })).catch(() => ({ key: "staffPermissions", data: null })));
      }

      const loaded = await Promise.all(requests);

      setUsers([]);
      setCustomers([]);
      setLicenses([]);
      setImportLogs([]);
      setPermissions({ Manager: null, Staff: null });

      loaded.forEach(({ key, data }) => {
        if (key === "users") {
          setUsers(data);
        }
        if (key === "customers") {
          setCustomers(data);
        }
        if (key === "licenses") {
          setLicenses(data);
        }
        if (key === "imports") {
          setImportLogs(data);
        }
        if (key === "managerPermissions") {
          setPermissions((prev) => ({ ...prev, Manager: data?.modules || null }));
        }
        if (key === "staffPermissions") {
          setPermissions((prev) => ({ ...prev, Staff: data?.modules || null }));
        }
      });
    } catch (loadError) {
      clearStoredSession();
      setSession(null);
      setCurrentPermissions(NO_ACCESS);
      setError(loadError.message);
    } finally {
      setIsBootstrapping(false);
    }
  });

  useEffect(() => {
    if (token && currentUser?.role) {
      loadAppData(token, currentUser.role);
    }
  }, [currentUser?.role, token]);

  const handleLogin = async (credentials) => {
    const nextSession = await api.login(credentials);
    setStoredSession(nextSession);
    setSession(nextSession);
    return nextSession;
  };

  const handleLogout = () => {
    clearStoredSession();
    setSession(null);
    setCustomers([]);
    setLicenses([]);
    setUsers([]);
    setCurrentPermissions(NO_ACCESS);
    setPermissions({ Manager: null, Staff: null });
    setImportLogs([]);
  };

  const addUser = async (newUser) => {
    const response = await api.createUser(token, newUser);
    setUsers((prev) => [response.user, ...prev]);
  };

  const deleteUser = async (id) => {
    await api.deleteUser(token, id);
    setUsers((prev) => prev.filter((user) => user.id !== id && user._id !== id));
  };

  const addCustomer = async (newCustomer) => {
    const createdCustomer = await api.createCustomer(token, newCustomer);
    setCustomers((prev) => [createdCustomer, ...prev]);
  };

  const updateCustomer = async (updatedData) => {
    const updatedCustomer = await api.updateCustomer(token, updatedData.id, updatedData);
    setCustomers((prev) => prev.map((customer) => (customer.id === updatedCustomer.id ? updatedCustomer : customer)));
  };

  const deleteCustomer = async (id) => {
    await api.deleteCustomer(token, id);
    setCustomers((prev) => prev.filter((customer) => customer.id !== id));
  };

  const addLicense = async (newLicense) => {
    const createdLicense = await api.createLicense(token, newLicense);
    setLicenses((prev) => [createdLicense, ...prev]);
  };

  const updateLicense = async (updatedData) => {
    const updatedLicense = await api.updateLicense(token, updatedData.id, updatedData);
    setLicenses((prev) => prev.map((license) => (license.id === updatedLicense.id ? updatedLicense : license)));
  };

  const deleteLicense = async (id) => {
    await api.deleteLicense(token, id);
    setLicenses((prev) => prev.filter((license) => license.id !== id));
  };

  const savePermissions = async (role, modules) => {
    const response = await api.savePermissionsByRole(token, role, modules);
    setPermissions((prev) => ({ ...prev, [role]: response.permissions.modules }));
  };

  const createImportLog = async (payload) => {
    const response = await api.createImportLog(token, payload);
    setImportLogs((prev) => [response.importLog, ...prev]);
    return response.importLog;
  };

  const importCustomers = async ({ fileName, rows }) => {
    const results = await Promise.allSettled(rows.map((row) => api.createCustomer(token, row)));
    const successCustomers = results
      .filter((result) => result.status === "fulfilled")
      .map((result) => result.value);
    const successRows = successCustomers.length;
    const failedRows = results.length - successRows;
    const status = successRows > 0 && failedRows === 0 ? "Completed" : successRows > 0 ? "Completed" : "Failed";

    if (successCustomers.length > 0) {
      setCustomers((prev) => [...successCustomers, ...prev]);
    }

    await createImportLog({
      fileName,
      totalRows: rows.length,
      successRows,
      failedRows,
      status,
    });

    return { totalRows: rows.length, successRows, failedRows, status };
  };

  const importActivityItems = importLogs.map((log) => ({
    id: log._id,
    user: log.createdBy?.fullName || "System",
    action: "imported",
    target: log.fileName,
    time: new Date(log.createdAt).toLocaleString(),
    dateValue: new Date(log.createdAt).getTime(),
    color: log.status === "Failed" ? "orange" : "green",
  }));

  const licenseActivityItems = licenses.flatMap((license) => {
    const createdAt = new Date(license.createdAt);
    const updatedAt = new Date(license.updatedAt);
    const items = [
      {
        id: `${license.id}-created`,
        user: "System",
        action: "created license",
        target: license.product,
        time: createdAt.toLocaleString(),
        dateValue: createdAt.getTime(),
        color: "green",
      },
    ];

    if (license.updatedAt && license.updatedAt !== license.createdAt) {
      items.push({
        id: `${license.id}-updated`,
        user: "System",
        action: "updated license",
        target: license.product,
        time: updatedAt.toLocaleString(),
        dateValue: updatedAt.getTime(),
        color: "blue",
      });
    }

    if (license.status === "Expired") {
      const expiredAt = new Date(license.expiryDate);
      items.push({
        id: `${license.id}-expired`,
        user: "System",
        action: "expired license",
        target: license.product,
        time: expiredAt.toLocaleDateString(),
        dateValue: expiredAt.getTime(),
        color: "orange",
      });
    }

    return items;
  });

  const activityItems = [...importActivityItems, ...licenseActivityItems]
    .filter((activity) => Number.isFinite(activity.dateValue))
    .sort((a, b) => b.dateValue - a.dateValue);

  const canViewDashboard = currentUser?.role === "Admin" || hasModuleAccess(currentPermissions, "dashboard");
  const canViewCustomers = currentUser?.role === "Admin" || hasModuleAccess(currentPermissions, "customers");
  const canEditCustomers = currentUser?.role === "Admin" || hasModuleAccess(currentPermissions, "customers", "Edit");
  const canViewLicenses = currentUser?.role === "Admin" || hasModuleAccess(currentPermissions, "licenses");
  const canEditLicenses = currentUser?.role === "Admin" || hasModuleAccess(currentPermissions, "licenses", "Edit");
  const canViewImports = currentUser?.role === "Admin" || hasModuleAccess(currentPermissions, "imports");
  const canEditImports = currentUser?.role === "Admin" || hasModuleAccess(currentPermissions, "imports", "Edit");
  const canViewUsers = currentUser?.role === "Admin" || hasModuleAccess(currentPermissions, "users");
  const canEditUsers = currentUser?.role === "Admin" || hasModuleAccess(currentPermissions, "users", "Edit");
  const canViewPermissions = currentUser?.role === "Admin" || hasModuleAccess(currentPermissions, "permissions");
  const defaultAppPath = canViewDashboard
    ? "/app/dashboard"
    : canViewCustomers
      ? "/app/customers"
      : canViewLicenses
        ? "/app/licenses"
        : canViewImports
          ? "/app/import"
          : canViewUsers
            ? "/app/users"
            : "/";

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Login onLogin={handleLogin} isAuthenticated={Boolean(token)} />} />
        <Route element={<ProtectedRoute isAuthenticated={Boolean(token)} />}>
          <Route
            path="/app"
            element={
              <Layout
                currentUser={currentUser}
                onLogout={handleLogout}
                isLoading={isBootstrapping}
                error={error}
                currentPermissions={currentPermissions}
              />
            }
          >
            <Route index element={<Navigate to={defaultAppPath.replace("/app/", "") || "/"} replace />} />
            {canViewDashboard ? <Route path="dashboard" element={<Dashboard customers={customers} licenses={licenses} activities={activityItems} />} /> : null}
            {canViewCustomers ? (
              <Route
                path="customers"
                element={<Customers customers={customers} onDelete={deleteCustomer} canEdit={canEditCustomers} canViewImports={canViewImports} />}
              />
            ) : null}
            {canEditCustomers ? <Route path="customers/create" element={<CreateCustomer onSave={addCustomer} users={users} />} /> : null}
            {canEditCustomers ? <Route path="customers/edit/:id" element={<EditCustomer customers={customers} onSave={updateCustomer} users={users} />} /> : null}
            {canViewLicenses ? (
              <Route
                path="licenses"
                element={<Licenses licenses={licenses} onDelete={deleteLicense} canEdit={canEditLicenses} />}
              />
            ) : null}
            {canEditLicenses ? <Route path="licenses/create" element={<CreateLicense onSave={addLicense} customers={customers} />} /> : null}
            {canEditLicenses ? (
              <Route
                path="licenses/edit/:id"
                element={<EditLicense licenses={licenses} customers={customers} onSave={updateLicense} onDelete={deleteLicense} />}
              />
            ) : null}
            {canViewImports ? <Route path="import" element={<ImportData logs={importLogs} onImportCustomers={importCustomers} canEdit={canEditImports} />} /> : null}
            {currentUser?.role === "Admin" && canViewPermissions ? (
              <Route
                path="permissions"
                element={<Permissions key={JSON.stringify(permissions)} permissions={permissions} onSave={savePermissions} />}
              />
            ) : null}
            {canViewUsers ? <Route path="users" element={<Users users={users} onAddUser={addUser} onDeleteUser={deleteUser} canEdit={canEditUsers} />} /> : null}
            <Route path="*" element={<Navigate to={defaultAppPath} replace />} />
          </Route>
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;

import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  FaCheck,
  FaChevronDown,
  FaEllipsisV,
  FaFilter,
  FaPencilAlt,
  FaPlus,
  FaSearch,
  FaTrashAlt,
} from "react-icons/fa";
import "../styles/Customers.css";
import "../styles/Licenses.css";

const statuses = ["All Statuses", "Active", "Expiring Soon", "Expired"];

const formatDisplayDate = (value) => {
  if (!value) {
    return "-";
  }

  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "-" : date.toLocaleDateString("en-GB");
};

const Licenses = ({ licenses, onDelete, canEdit }) => {
  const [statusOpen, setStatusOpen] = useState(false);
  const [status, setStatus] = useState("All Statuses");
  const [searchQuery, setSearchQuery] = useState("");
  const filterRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (filterRef.current && !filterRef.current.contains(event.target)) {
        setStatusOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const filteredLicenses = licenses.filter((license) => {
    const query = searchQuery.toLowerCase();
    const matchesSearch =
      license.product?.toLowerCase().includes(query) ||
      license.licenseNumber?.toLowerCase().includes(query) ||
      license.productKey?.toLowerCase().includes(query) ||
      license.assignedCustomerName?.toLowerCase().includes(query);

    const matchesStatus = status === "All Statuses" || license.status === status;
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="customers-page licenses-page">
      <div className="customers-header">
        <div>
          <h1>Licenses</h1>
          <p>Track products, keys, renewals, and customer assignments.</p>
        </div>

        <div className="customers-actions">
          {canEdit ? (
            <button className="btn primary" onClick={() => navigate("/app/licenses/create")}>
              <FaPlus /> Add License
            </button>
          ) : null}
        </div>
      </div>

      <div className="customers-toolbar">
        <div className="search-box">
          <FaSearch />
          <input
            placeholder="Search by product, license number, key, or customer..."
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
          />
        </div>

        <div className="status-filter" ref={filterRef}>
          <button className="status-btn" onClick={() => setStatusOpen(!statusOpen)}>
            <FaFilter /> <span>{status}</span> <FaChevronDown />
          </button>
          {statusOpen ? (
            <div className="status-dropdown">
              {statuses.map((entry) => (
                <div
                  key={entry}
                  className={`status-item ${status === entry ? "active" : ""}`}
                  onClick={() => {
                    setStatus(entry);
                    setStatusOpen(false);
                  }}
                >
                  <span className="tick">{status === entry ? <FaCheck /> : null}</span>
                  <span>{entry}</span>
                </div>
              ))}
            </div>
          ) : null}
        </div>
      </div>

      <div className="customers-table">
        <div className="table-header">
          <div className="table-row header-row">
            <span>Product</span>
            <span>License Number</span>
            <span>Product Key</span>
            <span>Expiry Date</span>
            <span>Assigned Customer</span>
            <span>Status</span>
            <span>Created Date</span>
            <span>Action</span>
          </div>
        </div>

        <div className="table-body">
          {filteredLicenses.length === 0 ? (
            <div className="table-empty">No licenses found.</div>
          ) : (
            filteredLicenses.map((license) => (
              <LicenseRow key={license.id} license={license} onDelete={onDelete} canEdit={canEdit} />
            ))
          )}
        </div>
      </div>
    </div>
  );
};

const LicenseRow = ({ license, onDelete, canEdit }) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    const closeMenu = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setMenuOpen(false);
      }
    };

    document.addEventListener("mousedown", closeMenu);
    return () => document.removeEventListener("mousedown", closeMenu);
  }, []);

  const handleDelete = async () => {
    if (!window.confirm("Delete this license?")) {
      return;
    }

    await onDelete(license.id);
  };

  return (
    <div className="table-row">
      <div className="col-stack">
        <span className="card-label">Product</span>
        <span className="row-name">{license.product}</span>
        <span className="row-subtext">{license.vendor || "-"}</span>
      </div>
      <div>
        <span className="card-label">License</span>
        <span className="row-bold">{license.licenseNumber}</span>
      </div>
      <div>
        <span className="card-label">Key</span>
        <span className="row-subtext">{license.productKey}</span>
      </div>
      <div>
        <span className="card-label">Expiry</span>
        <span className="row-subtext">{formatDisplayDate(license.expiryDate)}</span>
      </div>
      <div>
        <span className="card-label">Customer</span>
        <span className="row-subtext">{license.assignedCustomerName || "-"}</span>
      </div>
      <div>
        <span className="card-label">Status</span>
        <span className={`status-badge license-status-${license.status.toLowerCase().replace(/\s+/g, "-")}`}>
          {license.status}
        </span>
      </div>
      <div>
        <span className="card-label">Created</span>
        <span className="row-subtext">{formatDisplayDate(license.createdAt)}</span>
      </div>

      {canEdit ? (
        <div className="row-actions" ref={menuRef}>
          <button className="dots-btn" onClick={() => setMenuOpen(!menuOpen)}>
            <FaEllipsisV />
          </button>
          {menuOpen ? (
            <div className="action-menu">
              <div className="action-opt" onClick={() => navigate(`/app/licenses/edit/${license.id}`)}>
                <FaPencilAlt /> Edit
              </div>
              <div className="action-opt delete" onClick={() => handleDelete().catch((error) => alert(error.message))}>
                <FaTrashAlt /> Delete
              </div>
            </div>
          ) : null}
        </div>
      ) : (
        <div />
      )}
    </div>
  );
};

export default Licenses;

import { useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";
import { FaArrowLeft, FaCalendarAlt, FaSave } from "react-icons/fa";
import "../styles/CreateCustomer.css";

const CreateLicense = ({ onSave, customers = [] }) => {
  const navigate = useNavigate();
  const expiryDateRef = useRef(null);
  const purchaseDateRef = useRef(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [expiryDate, setExpiryDate] = useState(null);
  const [purchaseDate, setPurchaseDate] = useState(null);
  const [formData, setFormData] = useState({
    product: "",
    licenseNumber: "",
    productKey: "",
    assignedCustomer: "",
    vendor: "",
    notes: "",
  });

  const handleChange = (event) => {
    const { name, value } = event.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const validate = () => {
    if (!formData.product || !formData.licenseNumber || !formData.productKey || !expiryDate) {
      throw new Error("Product, license number, product key and expiry date are required.");
    }
  };

  const handleSave = async () => {
    setIsSubmitting(true);

    try {
      validate();
      await onSave({
        ...formData,
        expiryDate: expiryDate.toISOString(),
        purchaseDate: purchaseDate ? purchaseDate.toISOString() : null,
      });
      navigate("/app/licenses");
    } catch (error) {
      alert(error.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="create-customer-page">
      <div className="create-header">
        <button className="back-btn" onClick={() => navigate(-1)}>
          <FaArrowLeft />
        </button>
        <div>
          <h1>Create License</h1>
          <p>Add a product license and renewal date.</p>
        </div>
      </div>

      <div className="card">
        <h2>License Information</h2>
        <p className="card-subtitle">Product and key details</p>
        <div className="form-grid">
          <div className="form-group">
            <label>Product</label>
            <input name="product" value={formData.product} onChange={handleChange} type="text" placeholder="Product name" />
          </div>
          <div className="form-group">
            <label>License Number</label>
            <input name="licenseNumber" value={formData.licenseNumber} onChange={handleChange} type="text" placeholder="License number" />
          </div>
          <div className="form-group">
            <label>Product Key</label>
            <input name="productKey" value={formData.productKey} onChange={handleChange} type="text" placeholder="Product key" />
          </div>
          <div className="form-group">
            <label>Vendor</label>
            <input name="vendor" value={formData.vendor} onChange={handleChange} type="text" placeholder="Vendor name" />
          </div>
        </div>
      </div>

      <div className="two-column">
        <div className="card">
          <h2>Dates</h2>
          <div className="form-group">
            <label>Expiry Date</label>
            <div className="input-icon">
              <DatePicker
                ref={expiryDateRef}
                selected={expiryDate}
                onChange={(date) => setExpiryDate(date)}
                dateFormat="dd/MM/yyyy"
                className="date-input"
                showPopperArrow={false}
              />
              <FaCalendarAlt className="calendar-icon" onClick={() => expiryDateRef.current.setFocus()} />
            </div>
          </div>
          <div className="form-group">
            <label>Purchase Date</label>
            <div className="input-icon">
              <DatePicker
                ref={purchaseDateRef}
                selected={purchaseDate}
                onChange={(date) => setPurchaseDate(date)}
                dateFormat="dd/MM/yyyy"
                className="date-input"
                showPopperArrow={false}
                isClearable
              />
              <FaCalendarAlt className="calendar-icon" onClick={() => purchaseDateRef.current.setFocus()} />
            </div>
          </div>
        </div>

        <div className="card">
          <h2>Assignment</h2>
          <div className="form-group modern-select">
            <label>Assigned Customer</label>
            <select name="assignedCustomer" value={formData.assignedCustomer} onChange={handleChange}>
              <option value="">Select Customer</option>
              {customers.map((customer) => (
                <option key={customer.id} value={customer.id}>
                  {[customer.name, customer.company].filter(Boolean).join(" - ")}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <div className="card">
        <h2>Notes</h2>
        <textarea name="notes" value={formData.notes} onChange={handleChange} placeholder="Add license notes here..." />
      </div>

      <div className="form-actions">
        <button className="btn outline" onClick={() => navigate(-1)}>
          Cancel
        </button>
        <button className="btn primary" onClick={handleSave}>
          <FaSave /> {isSubmitting ? "Saving..." : "Save License"}
        </button>
      </div>
    </div>
  );
};

export default CreateLicense;

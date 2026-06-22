import mongoose from "mongoose";

export const calculateLicenseStatus = (expiryDate) => {
  if (!expiryDate) {
    return "Active";
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const expiry = new Date(expiryDate);
  expiry.setHours(0, 0, 0, 0);

  if (expiry < today) {
    return "Expired";
  }

  const diffDays = Math.ceil((expiry - today) / (1000 * 60 * 60 * 24));
  return diffDays <= 30 ? "Expiring Soon" : "Active";
};

const licenseSchema = new mongoose.Schema(
  {
    product: {
      type: String,
      required: true,
      trim: true,
    },
    licenseNumber: {
      type: String,
      required: true,
      trim: true,
    },
    productKey: {
      type: String,
      required: true,
      trim: true,
    },
    expiryDate: {
      type: Date,
      required: true,
    },
    assignedCustomer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Customer",
      default: null,
    },
    vendor: {
      type: String,
      trim: true,
      default: "",
    },
    purchaseDate: {
      type: Date,
      default: null,
    },
    notes: {
      type: String,
      trim: true,
      default: "",
    },
    status: {
      type: String,
      enum: ["Active", "Expiring Soon", "Expired"],
      default: "Active",
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
  },
  { timestamps: true }
);

licenseSchema.pre("validate", function setStatus(next) {
  this.status = calculateLicenseStatus(this.expiryDate);
  next();
});

licenseSchema.pre("findOneAndUpdate", function setUpdatedStatus(next) {
  const update = this.getUpdate() || {};
  const expiryDate = update.expiryDate || update.$set?.expiryDate;

  if (expiryDate) {
    this.setUpdate({
      ...update,
      $set: {
        ...(update.$set || {}),
        status: calculateLicenseStatus(expiryDate),
      },
    });
  }

  next();
});

export const License = mongoose.model("License", licenseSchema);

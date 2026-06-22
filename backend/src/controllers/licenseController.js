import { License, calculateLicenseStatus } from "../models/License.js";

const populateLicense = (query) =>
  query.populate("assignedCustomer", "name company email").populate("createdBy", "fullName username role");

export const getLicenses = async (_req, res) => {
  const licenses = await populateLicense(License.find().sort({ createdAt: -1 }));
  res.json(licenses.map((license) => ({ ...license.toObject(), status: calculateLicenseStatus(license.expiryDate) })));
};

export const getLicenseById = async (req, res) => {
  const license = await populateLicense(License.findById(req.params.id));

  if (!license) {
    return res.status(404).json({ message: "License not found" });
  }

  res.json({ ...license.toObject(), status: calculateLicenseStatus(license.expiryDate) });
};

export const createLicense = async (req, res) => {
  const { product, licenseNumber, productKey, expiryDate, assignedCustomer, vendor, purchaseDate, notes } = req.body;

  if (!product || !licenseNumber || !productKey || !expiryDate) {
    return res.status(400).json({ message: "product, licenseNumber, productKey and expiryDate are required" });
  }

  const license = await License.create({
    product,
    licenseNumber,
    productKey,
    expiryDate,
    assignedCustomer: assignedCustomer || null,
    vendor,
    purchaseDate: purchaseDate || null,
    notes,
    createdBy: req.user?.userId || null,
  });

  const populatedLicense = await populateLicense(License.findById(license._id));
  res.status(201).json({ message: "License created", license: populatedLicense });
};

export const updateLicense = async (req, res) => {
  const { id } = req.params;
  const license = await populateLicense(
    License.findByIdAndUpdate(
      id,
      {
        ...req.body,
        assignedCustomer: req.body.assignedCustomer || null,
        purchaseDate: req.body.purchaseDate || null,
        status: calculateLicenseStatus(req.body.expiryDate),
      },
      { new: true, runValidators: true }
    )
  );

  if (!license) {
    return res.status(404).json({ message: "License not found" });
  }

  res.json({ message: "License updated", license });
};

export const deleteLicense = async (req, res) => {
  const { id } = req.params;
  const license = await License.findByIdAndDelete(id);

  if (!license) {
    return res.status(404).json({ message: "License not found" });
  }

  res.json({ message: "License deleted" });
};

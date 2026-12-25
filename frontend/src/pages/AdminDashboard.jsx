import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

const API_URL = "http://localhost:5000/api";

const emptyMedicineForm = {
  name: "",
  genericName: "",
  brandName: "",
  activeIngredient: "",
  strength: "",
  dosageForm: "",
  manufacturer: "",
  category: "Other",
  description: "",
  prescriptionRequired: true,
  imageUrl: "",
};

function AdminDashboard() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Dashboard statistics
  const [stats, setStats] = useState({
    totalPatients: 0,
    totalPharmacies: 0,
    totalMedicines: 0,
    totalOrders: 0,
  });
  const [statsLoading, setStatsLoading] = useState(true);
  const [statsError, setStatsError] = useState("");

  // Patient management
  const [patients, setPatients] = useState([]);
  const [patientsLoading, setPatientsLoading] = useState(false);
  const [patientsError, setPatientsError] = useState("");
  const [patientSearch, setPatientSearch] = useState("");
  const [selectedPatient, setSelectedPatient] = useState(null);
  const [patientDetailsLoading, setPatientDetailsLoading] = useState(false);
  const [updatingPatientId, setUpdatingPatientId] = useState(null);
  const [patientMessage, setPatientMessage] = useState("");

  // Pharmacy management
  const [pharmacies, setPharmacies] = useState([]);
  const [pharmacySearch, setPharmacySearch] = useState("");
  const [selectedPharmacy, setSelectedPharmacy] = useState(null);
  const [pharmacyMessage, setPharmacyMessage] = useState("");
  const [pharmacyLoading, setPharmacyLoading] = useState(false);

  // Medicine management
  const [medicines, setMedicines] = useState([]);
  // Order Management States
const [orders, setOrders] = useState([]);
// Prescription Management States
const [prescriptions, setPrescriptions] = useState([]);
const [prescriptionSearch, setPrescriptionSearch] = useState("");
const [selectedPrescription, setSelectedPrescription] = useState(null);
const [showPrescriptionDetails, setShowPrescriptionDetails] = useState(false);
const [prescriptionLoading, setPrescriptionLoading] = useState(false);
const [prescriptionError, setPrescriptionError] = useState("");
const [orderSearch, setOrderSearch] = useState("");
const [selectedOrder, setSelectedOrder] = useState(null);
const [showOrderDetails, setShowOrderDetails] = useState(false);
const [orderLoading, setOrderLoading] = useState(false);
const [orderError, setOrderError] = useState("");
  const [medicineSearch, setMedicineSearch] = useState("");
  const [medicineLoading, setMedicineLoading] = useState(false);
  const [medicineError, setMedicineError] = useState("");
  const [medicineMessage, setMedicineMessage] = useState("");
  const [showMedicineForm, setShowMedicineForm] = useState(false);
  const [selectedMedicine, setSelectedMedicine] = useState(null);
  const [medicineForm, setMedicineForm] = useState(emptyMedicineForm);
  const [editingMedicineId, setEditingMedicineId] = useState(null);

  const getToken = () => localStorage.getItem("token");

  // Fetch patients
  const fetchPatients = async () => {
    try {
      setPatientsLoading(true);
      setPatientsError("");
      const response = await fetch(`${API_URL}/admin/patients`, {
        headers: { Authorization: `Bearer ${getToken()}` },
      });
      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to fetch patients.");
      }
      setPatients(data.patients || []);
    } catch (err) {
      setPatientsError(err.message);
    } finally {
      setPatientsLoading(false);
    }
  };

  // Search patients
  const searchPatients = async (event) => {
    event.preventDefault();
    if (!patientSearch.trim()) {
      await fetchPatients();
      return;
    }
    try {
      setPatientsLoading(true);
      setPatientsError("");
      setPatientMessage("");
      const response = await fetch(
        `${API_URL}/admin/patients/search?q=${encodeURIComponent(patientSearch.trim())}`,
        { headers: { Authorization: `Bearer ${getToken()}` } }
      );
      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to search patients.");
      }
      setPatients(data.patients || []);
    } catch (err) {
      setPatientsError(err.message);
    } finally {
      setPatientsLoading(false);
    }
  };

  // Fetch individual patient details
  const viewPatientDetails = async (patientId) => {
    try {
      setPatientDetailsLoading(true);
      setPatientsError("");
      setSelectedPatient(null);
      const response = await fetch(`${API_URL}/admin/patients/${patientId}`, {
        headers: { Authorization: `Bearer ${getToken()}` },
      });
      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to fetch patient details.");
      }
      setSelectedPatient(data.patient);
    } catch (err) {
      setPatientsError(err.message);
    } finally {
      setPatientDetailsLoading(false);
    }
  };

  // Activate or deactivate patient
  const togglePatientStatus = async (patient) => {
    if (
      patient.isActive !== false &&
      !window.confirm(`Are you sure you want to deactivate ${patient.name}'s account?`)
    ) {
      return;
    }
    try {
      setUpdatingPatientId(patient._id);
      setPatientMessage("");
      setPatientsError("");
      const newStatus = !patient.isActive;
      const response = await fetch(`${API_URL}/admin/patients/${patient._id}/status`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${getToken()}`,
        },
        body: JSON.stringify({ isActive: newStatus }),
      });
      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to update patient status.");
      }
      setPatients((previous) =>
        previous.map((item) => (item._id === patient._id ? data.patient : item))
      );
      setSelectedPatient((previous) =>
        previous?._id === patient._id ? data.patient : previous
      );
      setPatientMessage(data.message || "Patient status updated successfully.");
    } catch (err) {
      setPatientMessage(err.message);
    } finally {
      setUpdatingPatientId(null);
    }
  };

  // Fetch pharmacies
  const fetchPharmacies = async () => {
    try {
      setPharmacyLoading(true);
      setPharmacyMessage("");
      const response = await fetch(`${API_URL}/admin/pharmacies`, {
        headers: { Authorization: `Bearer ${getToken()}` },
      });
      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to fetch pharmacies.");
      }
      setPharmacies(data.pharmacies || []);
    } catch (err) {
      setPharmacyMessage(err.message);
    } finally {
      setPharmacyLoading(false);
    }
  };

  // Search pharmacies
  const searchPharmacies = async (event) => {
    event.preventDefault();
    if (!pharmacySearch.trim()) {
      await fetchPharmacies();
      return;
    }
    try {
      setPharmacyLoading(true);
      setPharmacyMessage("");
      const response = await fetch(
        `${API_URL}/admin/pharmacies/search?q=${encodeURIComponent(pharmacySearch.trim())}`,
        { headers: { Authorization: `Bearer ${getToken()}` } }
      );
      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to search pharmacies.");
      }
      setPharmacies(data.pharmacies || []);
    } catch (err) {
      setPharmacyMessage(err.message);
    } finally {
      setPharmacyLoading(false);
    }
  };

  // View pharmacy details
  const viewPharmacyDetails = async (pharmacyId) => {
    try {
      setPharmacyLoading(true);
      setPharmacyMessage("");
      setSelectedPharmacy(null);
      const response = await fetch(`${API_URL}/admin/pharmacies/${pharmacyId}`, {
        headers: { Authorization: `Bearer ${getToken()}` },
      });
      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to fetch pharmacy details.");
      }
      setSelectedPharmacy(data.pharmacy);
    } catch (err) {
      setPharmacyMessage(err.message);
    } finally {
      setPharmacyLoading(false);
    }
  };

  // Verify or unverify pharmacy
  const togglePharmacyVerification = async (pharmacy) => {
    try {
      setPharmacyLoading(true);
      setPharmacyMessage("");
      const response = await fetch(
        `${API_URL}/admin/pharmacies/${pharmacy._id}/verification`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${getToken()}`,
          },
          body: JSON.stringify({ verified: !pharmacy.verified }),
        }
      );
      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to update verification.");
      }
      setPharmacies((previous) =>
        previous.map((item) => (item._id === pharmacy._id ? data.pharmacy : item))
      );
      setSelectedPharmacy((previous) =>
        previous?._id === pharmacy._id ? data.pharmacy : previous
      );
      setPharmacyMessage(data.message || "Verification updated successfully.");
    } catch (err) {
      setPharmacyMessage(err.message);
    } finally {
      setPharmacyLoading(false);
    }
  };

  // Activate or deactivate pharmacy owner account
  const togglePharmacyStatus = async (pharmacy) => {
    const newStatus = !pharmacy.owner?.isActive;
    if (
      !newStatus &&
      !window.confirm(`Are you sure you want to deactivate ${pharmacy.pharmacyName}?`)
    ) {
      return;
    }
    try {
      setPharmacyLoading(true);
      setPharmacyMessage("");
      const response = await fetch(`${API_URL}/admin/pharmacies/${pharmacy._id}/status`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${getToken()}`,
        },
        body: JSON.stringify({ isActive: newStatus }),
      });
      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to update pharmacy status.");
      }
      setPharmacies((previous) =>
        previous.map((item) => (item._id === pharmacy._id ? data.pharmacy : item))
      );
      setSelectedPharmacy((previous) =>
        previous?._id === pharmacy._id ? data.pharmacy : previous
      );
      setPharmacyMessage(data.message || "Pharmacy status updated successfully.");
    } catch (err) {
      setPharmacyMessage(err.message);
    } finally {
      setPharmacyLoading(false);
    }
  };

  // Fetch all medicines
  const fetchMedicines = async () => {
    try {
      setMedicineLoading(true);
      setMedicineError("");
      const response = await fetch(`${API_URL}/admin/medicines`, {
        headers: { Authorization: `Bearer ${getToken()}` },
      });
      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to fetch medicines.");
      }
      setMedicines(data.medicines || []);
    } catch (err) {
      setMedicineError(err.message);
    } finally {
      setMedicineLoading(false);
    }
  };
  // Fetch All Orders
const fetchOrders = async () => {
  try {
    setOrderLoading(true);
    setOrderError("");

    const token = localStorage.getItem("token");

    const response = await fetch(`${API_URL}/admin/orders`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Failed to fetch orders");
    }

    setOrders(data.orders || []);

  } catch (error) {
    setOrderError(error.message);
  } finally {
    setOrderLoading(false);
  }
};
// Fetch All Prescriptions
const fetchPrescriptions = async () => {
  try {
    setPrescriptionLoading(true);
    setPrescriptionError("");

    const token = getToken();

    const response = await fetch(
      `${API_URL}/admin/prescriptions`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Failed to fetch prescriptions");
    }

    setPrescriptions(data.prescriptions || []);

  } catch (error) {
    setPrescriptionError(error.message);
  } finally {
    setPrescriptionLoading(false);
  }
};
// Search Prescriptions
const searchPrescriptions = async () => {
  try {
    setPrescriptionLoading(true);
    setPrescriptionError("");

    const token = getToken();

    const response = await fetch(
      `${API_URL}/admin/prescriptions/search?q=${encodeURIComponent(prescriptionSearch)}`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Failed to search prescriptions");
    }

    setPrescriptions(data.prescriptions || []);

  } catch (error) {
    setPrescriptionError(error.message);
  } finally {
    setPrescriptionLoading(false);
  }
};
// View Prescription Details
const viewPrescriptionDetails = async (prescriptionId) => {
  try {
    setPrescriptionLoading(true);
    setPrescriptionError("");

    const token = getToken();

    const response = await fetch(
      `${API_URL}/admin/prescriptions/${prescriptionId}`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Failed to fetch prescription details");
    }

    setSelectedPrescription(data.prescription);
    setShowPrescriptionDetails(true);

  } catch (error) {
    setPrescriptionError(error.message);
  } finally {
    setPrescriptionLoading(false);
  }
};
// Update Prescription Status
const updatePrescriptionStatus = async (prescriptionId, status) => {
  try {
    setPrescriptionLoading(true);
    setPrescriptionError("");

    const token = getToken();

    const reviewNote =
      window.prompt("Enter review note (optional):") || "";

    const response = await fetch(
      `${API_URL}/admin/prescriptions/${prescriptionId}/status`,
      {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          status,
          reviewNote,
        }),
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Failed to update prescription");
    }

    await fetchPrescriptions();

    if (selectedPrescription?._id === prescriptionId) {
      setSelectedPrescription(data.prescription);
    }

    alert(`Prescription ${status} successfully!`);

  } catch (error) {
    setPrescriptionError(error.message);
  } finally {
    setPrescriptionLoading(false);
  }
};
// Search Orders
const searchOrders = async () => {
  try {
    setOrderLoading(true);
    setOrderError("");

    const token = localStorage.getItem("token");

    const response = await fetch(
      `${API_URL}/admin/orders/search?q=${encodeURIComponent(orderSearch)}`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Failed to search orders");
    }

    setOrders(data.orders || []);

  } catch (error) {
    setOrderError(error.message);
  } finally {
    setOrderLoading(false);
  }
};
// View Order Details
const viewOrderDetails = async (orderId) => {
  try {
    setOrderLoading(true);
    setOrderError("");

    const token = localStorage.getItem("token");

    const response = await fetch(
      `${API_URL}/admin/orders/${orderId}`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Failed to fetch order details");
    }

    setSelectedOrder(data.order);
    setShowOrderDetails(true);

  } catch (error) {
    setOrderError(error.message);
  } finally {
    setOrderLoading(false);
  }
};
// Update Order Status
const updateOrderStatus = async (orderId, status) => {
  try {
    setOrderLoading(true);
    setOrderError("");

    const token = localStorage.getItem("token");

    const response = await fetch(
      `${API_URL}/admin/orders/${orderId}/status`,
      {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status }),
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Failed to update order status");
    }

    await fetchOrders();

    if (selectedOrder?._id === orderId) {
      setSelectedOrder(data.order);
    }

    alert("Order status updated successfully!");

  } catch (error) {
    setOrderError(error.message);
  } finally {
    setOrderLoading(false);
  }
};

  // Search medicines
  const searchMedicines = async (event) => {
    if (event) event.preventDefault();
    const query = medicineSearch.trim();
    if (!query) {
      await fetchMedicines();
      return;
    }
    try {
      setMedicineLoading(true);
      setMedicineError("");
      const response = await fetch(
        `${API_URL}/admin/medicines/search?q=${encodeURIComponent(query)}`,
        { headers: { Authorization: `Bearer ${getToken()}` } }
      );
      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.message || "Medicine search failed.");
      }
      setMedicines(data.medicines || []);
    } catch (err) {
      setMedicineError(err.message);
    } finally {
      setMedicineLoading(false);
    }
  };

  // View individual medicine details
  const viewMedicineDetails = async (medicineId) => {
    try {
      setMedicineLoading(true);
      setMedicineError("");
      setSelectedMedicine(null);
      const response = await fetch(`${API_URL}/admin/medicines/${medicineId}`, {
        headers: { Authorization: `Bearer ${getToken()}` },
      });
      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to fetch medicine details.");
      }
      setSelectedMedicine(data.medicine);
    } catch (err) {
      setMedicineError(err.message);
    } finally {
      setMedicineLoading(false);
    }
  };

  // Open form to add a medicine
  const openAddMedicineForm = () => {
    setEditingMedicineId(null);
    setMedicineForm(emptyMedicineForm);
    setMedicineError("");
    setMedicineMessage("");
    setShowMedicineForm(true);
  };

  // Open form to edit a medicine
  const openEditMedicineForm = (medicine) => {
    setEditingMedicineId(medicine._id);
    setMedicineForm({
      name: medicine.name || "",
      genericName: medicine.genericName || "",
      brandName: medicine.brandName || "",
      activeIngredient: medicine.activeIngredient || "",
      strength: medicine.strength || "",
      dosageForm: medicine.dosageForm || "",
      manufacturer: medicine.manufacturer || "",
      category: medicine.category || "Other",
      description: medicine.description || "",
      prescriptionRequired: medicine.prescriptionRequired !== false,
      imageUrl: medicine.imageUrl || "",
    });
    setMedicineError("");
    setMedicineMessage("");
    setShowMedicineForm(true);
  };

  // Create or update medicine
  const saveMedicine = async (event) => {
    event.preventDefault();
    try {
      setMedicineLoading(true);
      setMedicineError("");
      setMedicineMessage("");
      const isEditing = Boolean(editingMedicineId);
      const response = await fetch(
        isEditing
          ? `${API_URL}/admin/medicines/${editingMedicineId}`
          : `${API_URL}/admin/medicines`,
        {
          method: isEditing ? "PUT" : "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${getToken()}`,
          },
          body: JSON.stringify(medicineForm),
        }
      );
      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to save medicine.");
      }
      setMedicineMessage(data.message || "Medicine saved successfully.");
      setShowMedicineForm(false);
      setEditingMedicineId(null);
      setMedicineForm(emptyMedicineForm);
      await fetchMedicines();
    } catch (err) {
      setMedicineError(err.message);
    } finally {
      setMedicineLoading(false);
    }
  };

  // Activate or deactivate medicine
  const toggleMedicineStatus = async (medicine) => {
    const newStatus = medicine.isActive === false;
    const actionText = newStatus ? "activate" : "deactivate";
    if (
      !newStatus &&
      !window.confirm(`Are you sure you want to deactivate ${medicine.name}?`)
    ) {
      return;
    }
    try {
      setMedicineLoading(true);
      setMedicineError("");
      setMedicineMessage("");
      const response = await fetch(`${API_URL}/admin/medicines/${medicine._id}/status`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${getToken()}`,
        },
        body: JSON.stringify({ isActive: newStatus }),
      });
      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.message || `Unable to ${actionText} medicine.`);
      }
      setMedicines((previous) =>
        previous.map((item) => (item._id === medicine._id ? data.medicine : item))
      );
      setSelectedMedicine((previous) =>
        previous?._id === medicine._id ? data.medicine : previous
      );
      setMedicineMessage(data.message || "Medicine status updated successfully.");
      await fetchMedicines();
    } catch (err) {
      setMedicineError(err.message);
    } finally {
      setMedicineLoading(false);
    }
  };

  // Verify admin and load dashboard data
  useEffect(() => {
    const verifyAdmin = async () => {
      try {
        const token = getToken();
        if (!token) {
          navigate("/login");
          return;
        }
        const response = await fetch(`${API_URL}/admin/dashboard`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const data = await response.json();
        if (!response.ok || !data.success) {
          throw new Error(data.message || "Admin access denied.");
        }
        const savedUser = JSON.parse(localStorage.getItem("user") || "null");
        if (!savedUser || savedUser.role !== "admin") {
          throw new Error("Admin account required.");
        }
        setUser(savedUser);

        try {
          const statsResponse = await fetch(`${API_URL}/admin/dashboard/stats`, {
            headers: { Authorization: `Bearer ${token}` },
          });
          const statsData = await statsResponse.json();
          if (!statsResponse.ok || !statsData.success) {
            throw new Error(statsData.message || "Unable to load statistics.");
          }
          setStats(statsData.stats);
        } catch (statsErr) {
          setStatsError(statsErr.message);
        } finally {
          setStatsLoading(false);
        }

await Promise.all([
  fetchPatients(),
  fetchPharmacies(),
  fetchMedicines(),
  fetchOrders(),
  fetchPrescriptions(),
]);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    verifyAdmin();
    // These functions are defined inside the component and use stable state setters.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [navigate]);

  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/login");
  };

  if (loading) return <p>Verifying admin access...</p>;
  if (error) return <p className="error">{error}</p>;

  return (
    <div className="dashboard">
      <header className="dashboard-header">
        <div>
          <h1>OncoCare Admin Dashboard</h1>
          <p>Welcome, {user?.name || "Admin"}</p>
        </div>
        <button type="button" className="secondary" onClick={logout}>
          Logout
        </button>
      </header>

      <div className="dashboard-card">
        <h2>Admin Control Panel</h2>
        <p>Manage patients, pharmacies, medicines and orders.</p>
      </div>

      {/* Dashboard statistics */}
      <section className="dashboard-card">
        <h2>Dashboard Statistics</h2>
        {statsLoading && <p>Loading statistics...</p>}
        {statsError && <p className="error">{statsError}</p>}
        {!statsLoading && !statsError && (
          <div className="admin-stats-grid">
            <div className="admin-stat-card"><h3>Total Patients</h3><p>{stats.totalPatients}</p></div>
            <div className="admin-stat-card"><h3>Total Pharmacies</h3><p>{stats.totalPharmacies}</p></div>
            <div className="admin-stat-card"><h3>Total Medicines</h3><p>{stats.totalMedicines}</p></div>
            <div className="admin-stat-card"><h3>Total Orders</h3><p>{stats.totalOrders}</p></div>
          </div>
        )}
      </section>

      {/* Patient Management */}
      <section className="dashboard-card">
        <h2>Patient Management</h2>
        <p>Search, view and manage registered patients.</p>
        <form className="admin-patient-search" onSubmit={searchPatients}>
          <input
            type="text"
            placeholder="Search by patient name or email..."
            value={patientSearch}
            onChange={(event) => setPatientSearch(event.target.value)}
          />
          <button type="submit" disabled={patientsLoading}>
            {patientsLoading ? "Searching..." : "Search"}
          </button>
          <button
            type="button"
            className="secondary"
            disabled={patientsLoading}
            onClick={() => {
              setPatientSearch("");
              setPatientMessage("");
              fetchPatients();
            }}
          >Reset</button>
        </form>
        {patientsError && <p className="error">{patientsError}</p>}
        {patientMessage && <p>{patientMessage}</p>}
        {patientsLoading && <p>Loading patients...</p>}
        {!patientsLoading && !patientsError && (
          patients.length === 0 ? <p>No patients found.</p> : (
            <div className="admin-patients-table-wrapper">
              <table className="admin-patients-table">
                <thead><tr><th>Patient Name</th><th>Email</th><th>Phone</th><th>Status</th><th>Actions</th></tr></thead>
                <tbody>
                  {patients.map((patient) => (
                    <tr key={patient._id}>
                      <td>{patient.name}</td>
                      <td>{patient.email}</td>
                      <td>{patient.phone || "N/A"}</td>
                      <td><span className={patient.isActive === false ? "patient-status inactive" : "patient-status active"}>{patient.isActive === false ? "Inactive" : "Active"}</span></td>
                      <td>
                        <div className="admin-table-actions">
                          <button type="button" onClick={() => viewPatientDetails(patient._id)}>View</button>
                          <button type="button" className="secondary" disabled={updatingPatientId === patient._id} onClick={() => togglePatientStatus(patient)}>
                            {updatingPatientId === patient._id ? "Updating..." : patient.isActive === false ? "Activate" : "Deactivate"}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        )}
        {patientDetailsLoading && <p>Loading patient details...</p>}
        {selectedPatient && (
          <div className="dashboard-card">
            <h3>Patient Details</h3>
            <p><strong>Name:</strong> {selectedPatient.name}</p>
            <p><strong>Email:</strong> {selectedPatient.email}</p>
            <p><strong>Phone:</strong> {selectedPatient.phone || "Not provided"}</p>
            <p><strong>Account Status:</strong> {selectedPatient.isActive === false ? "Inactive" : "Active"}</p>
            <p><strong>Registered:</strong> {selectedPatient.createdAt ? new Date(selectedPatient.createdAt).toLocaleDateString() : "Not available"}</p>
            <button type="button" className="secondary" onClick={() => setSelectedPatient(null)}>Close Details</button>
          </div>
        )}
      </section>

      {/* Pharmacy Management */}
      <section className="dashboard-card">
        <h2>Pharmacy Management</h2>
        <p>Search, view and manage registered pharmacies.</p>
        <form className="admin-patient-search" onSubmit={searchPharmacies}>
          <input
            type="text"
            placeholder="Search by pharmacy name, city or email..."
            value={pharmacySearch}
            onChange={(event) => setPharmacySearch(event.target.value)}
          />
          <button type="submit" disabled={pharmacyLoading}>{pharmacyLoading ? "Searching..." : "Search"}</button>
          <button type="button" className="secondary" disabled={pharmacyLoading} onClick={() => { setPharmacySearch(""); setPharmacyMessage(""); fetchPharmacies(); }}>Reset</button>
        </form>
        {pharmacyMessage && <p>{pharmacyMessage}</p>}
        {pharmacyLoading && <p>Loading pharmacies...</p>}
        {!pharmacyLoading && pharmacies.length === 0 && <p>No pharmacies found.</p>}
        {!pharmacyLoading && pharmacies.length > 0 && (
          <div className="admin-patients-table-wrapper">
            <table className="admin-patients-table">
              <thead><tr><th>Pharmacy Name</th><th>Owner</th><th>Email</th><th>City</th><th>Verification</th><th>Account Status</th><th>Actions</th></tr></thead>
              <tbody>
                {pharmacies.map((pharmacy) => (
                  <tr key={pharmacy._id}>
                    <td>{pharmacy.pharmacyName}</td>
                    <td>{pharmacy.owner?.name || "N/A"}</td>
                    <td>{pharmacy.owner?.email || "N/A"}</td>
                    <td>{pharmacy.city || "N/A"}</td>
                    <td>{pharmacy.verified ? "Verified" : "Not Verified"}</td>
                    <td>{pharmacy.owner?.isActive === false ? "Inactive" : "Active"}</td>
                    <td>
                      <div className="admin-table-actions">
                        <button type="button" onClick={() => viewPharmacyDetails(pharmacy._id)}>View</button>
                        <button type="button" className="secondary" disabled={pharmacyLoading} onClick={() => togglePharmacyVerification(pharmacy)}>{pharmacy.verified ? "Unverify" : "Verify"}</button>
                        <button type="button" className="secondary" disabled={pharmacyLoading} onClick={() => togglePharmacyStatus(pharmacy)}>{pharmacy.owner?.isActive === false ? "Activate" : "Deactivate"}</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {selectedPharmacy && (
          <div className="dashboard-card">
            <h3>Pharmacy Details</h3>
            <p><strong>Pharmacy Name:</strong> {selectedPharmacy.pharmacyName}</p>
            <p><strong>Owner:</strong> {selectedPharmacy.owner?.name || "N/A"}</p>
            <p><strong>Email:</strong> {selectedPharmacy.owner?.email || "N/A"}</p>
            <p><strong>Phone:</strong> {selectedPharmacy.phone || "N/A"}</p>
            <p><strong>Address:</strong> {selectedPharmacy.address || "N/A"}</p>
            <p><strong>City:</strong> {selectedPharmacy.city || "N/A"}</p>
            <p><strong>Verification:</strong> {selectedPharmacy.verified ? "Verified" : "Not Verified"}</p>
            <p><strong>Account Status:</strong> {selectedPharmacy.owner?.isActive === false ? "Inactive" : "Active"}</p>
            <button type="button" className="secondary" onClick={() => setSelectedPharmacy(null)}>Close Details</button>
          </div>
        )}
      </section>

      {/* Medicine Management */}
      <section className="dashboard-card">
        <div className="dashboard-header">
          <div>
            <h2>Medicine Management</h2>
            <p>Add, search, view, edit and manage medicines.</p>
          </div>
          <button type="button" onClick={openAddMedicineForm}>Add Medicine</button>
        </div>

        <form className="admin-patient-search" onSubmit={searchMedicines}>
          <input
            type="text"
            placeholder="Search by medicine, generic name, brand or ingredient..."
            value={medicineSearch}
            onChange={(event) => setMedicineSearch(event.target.value)}
          />
          <button type="submit" disabled={medicineLoading}>{medicineLoading ? "Searching..." : "Search"}</button>
          <button type="button" className="secondary" disabled={medicineLoading} onClick={() => { setMedicineSearch(""); fetchMedicines(); }}>Reset</button>
        </form>

        {medicineError && <p className="error">{medicineError}</p>}
        {medicineMessage && <p>{medicineMessage}</p>}
        {medicineLoading && <p>Loading medicines...</p>}

        {!medicineLoading && medicines.length === 0 && <p>No medicines found.</p>}
        {!medicineLoading && medicines.length > 0 && (
          <div className="admin-patients-table-wrapper">
            <table className="admin-patients-table">
              <thead><tr><th>Medicine</th><th>Generic Name</th><th>Brand</th><th>Strength</th><th>Category</th><th>Status</th><th>Actions</th></tr></thead>
              <tbody>
                {medicines.map((medicine) => (
                  <tr key={medicine._id}>
                    <td>{medicine.name}</td>
                    <td>{medicine.genericName || "N/A"}</td>
                    <td>{medicine.brandName || "N/A"}</td>
                    <td>{medicine.strength || "N/A"}</td>
                    <td>{medicine.category || "Other"}</td>
                    <td><span className={medicine.isActive === false ? "patient-status inactive" : "patient-status active"}>{medicine.isActive === false ? "Inactive" : "Active"}</span></td>
                    <td>
                      <div className="admin-table-actions">
                        <button type="button" onClick={() => viewMedicineDetails(medicine._id)}>View</button>
                        <button type="button" className="secondary" onClick={() => openEditMedicineForm(medicine)}>Edit</button>
                        <button type="button" className="secondary" disabled={medicineLoading} onClick={() => toggleMedicineStatus(medicine)}>{medicine.isActive === false ? "Activate" : "Deactivate"}</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {selectedMedicine && (
          <div className="dashboard-card">
            <h3>Medicine Details</h3>
            <p><strong>Name:</strong> {selectedMedicine.name}</p>
            <p><strong>Generic Name:</strong> {selectedMedicine.genericName || "N/A"}</p>
            <p><strong>Brand Name:</strong> {selectedMedicine.brandName || "N/A"}</p>
            <p><strong>Active Ingredient:</strong> {selectedMedicine.activeIngredient || "N/A"}</p>
            <p><strong>Strength:</strong> {selectedMedicine.strength || "N/A"}</p>
            <p><strong>Dosage Form:</strong> {selectedMedicine.dosageForm || "N/A"}</p>
            <p><strong>Manufacturer:</strong> {selectedMedicine.manufacturer || "N/A"}</p>
            <p><strong>Category:</strong> {selectedMedicine.category || "Other"}</p>
            <p><strong>Description:</strong> {selectedMedicine.description || "N/A"}</p>
            <p><strong>Prescription Required:</strong> {selectedMedicine.prescriptionRequired ? "Yes" : "No"}</p>
            <p><strong>Status:</strong> {selectedMedicine.isActive === false ? "Inactive" : "Active"}</p>
            <button type="button" className="secondary" onClick={() => setSelectedMedicine(null)}>Close Details</button>
          </div>
        )}

        {showMedicineForm && (
          <div className="dashboard-card">
            <h3>{editingMedicineId ? "Edit Medicine" : "Add New Medicine"}</h3>
            <form onSubmit={saveMedicine}>
              <div className="admin-medicine-form-grid">
                <label>Medicine Name *<input required maxLength={150} value={medicineForm.name} onChange={(event) => setMedicineForm({ ...medicineForm, name: event.target.value })} /></label>
                <label>Generic Name<input value={medicineForm.genericName} onChange={(event) => setMedicineForm({ ...medicineForm, genericName: event.target.value })} /></label>
                <label>Brand Name<input value={medicineForm.brandName} onChange={(event) => setMedicineForm({ ...medicineForm, brandName: event.target.value })} /></label>
                <label>Active Ingredient<input value={medicineForm.activeIngredient} onChange={(event) => setMedicineForm({ ...medicineForm, activeIngredient: event.target.value })} /></label>
                <label>Strength<input value={medicineForm.strength} onChange={(event) => setMedicineForm({ ...medicineForm, strength: event.target.value })} /></label>
                <label>Dosage Form<input value={medicineForm.dosageForm} onChange={(event) => setMedicineForm({ ...medicineForm, dosageForm: event.target.value })} /></label>
                <label>Manufacturer<input value={medicineForm.manufacturer} onChange={(event) => setMedicineForm({ ...medicineForm, manufacturer: event.target.value })} /></label>
                <label>Category<input value={medicineForm.category} onChange={(event) => setMedicineForm({ ...medicineForm, category: event.target.value })} /></label>
                <label className="admin-medicine-full-width">Image URL<input type="url" value={medicineForm.imageUrl} onChange={(event) => setMedicineForm({ ...medicineForm, imageUrl: event.target.value })} /></label>
                <label className="admin-medicine-full-width">Description<textarea maxLength={2000} rows={3} value={medicineForm.description} onChange={(event) => setMedicineForm({ ...medicineForm, description: event.target.value })} /></label>
                <label className="admin-medicine-checkbox"><input type="checkbox" checked={medicineForm.prescriptionRequired} onChange={(event) => setMedicineForm({ ...medicineForm, prescriptionRequired: event.target.checked })} /> Prescription required</label>
              </div>
              <div className="admin-table-actions">
                <button type="submit" disabled={medicineLoading}>{medicineLoading ? "Saving..." : editingMedicineId ? "Update Medicine" : "Create Medicine"}</button>
                <button type="button" className="secondary" onClick={() => { setShowMedicineForm(false); setEditingMedicineId(null); setMedicineForm(emptyMedicineForm); }}>Cancel</button>
              </div>
            </form>
          </div>
        )}
      </section>
      {/* Admin Order Management */}
<section className="dashboard-card">
  <div className="dashboard-header">
    <div>
      <h2>Order Management</h2>
      <p>View, search and manage all patient orders.</p>
    </div>

    <button type="button" onClick={fetchOrders}>
      Refresh Orders
    </button>
  </div>

  <form
    className="admin-patient-search"
    onSubmit={(event) => {
      event.preventDefault();
      searchOrders();
    }}
  >
    <input
      type="text"
      placeholder="Search by patient, medicine, pharmacy or status..."
      value={orderSearch}
      onChange={(event) => setOrderSearch(event.target.value)}
    />

    <button type="submit" disabled={orderLoading}>
      Search
    </button>

    <button
      type="button"
      className="secondary"
      disabled={orderLoading}
      onClick={() => {
        setOrderSearch("");
        fetchOrders();
      }}
    >
      Reset
    </button>
  </form>

  {orderError && <p className="error">{orderError}</p>}

  {orderLoading && <p>Loading orders...</p>}

  {!orderLoading && orders.length === 0 && (
    <p>No orders found.</p>
  )}

  {!orderLoading && orders.length > 0 && (
    <div className="admin-patients-table-wrapper">
      <table className="admin-patients-table">
        <thead>
          <tr>
            <th>Order ID</th>
            <th>Patient</th>
            <th>Medicines</th>
            <th>Total Amount</th>
            <th>Status</th>
            <th>Date</th>
            <th>Actions</th>
          </tr>
        </thead>

        <tbody>
          {orders.map((order) => (
            <tr key={order._id}>
              <td>{order._id.slice(-8)}</td>

              <td>{order.patient?.name || "N/A"}</td>

              <td>
                {order.items
                  ?.map((item) => item.medicine?.name || "Medicine")
                  .join(", ")}
              </td>

              <td>₹{order.totalAmount}</td>

              <td>
                <span className="patient-status active">
                  {order.status}
                </span>
              </td>

              <td>
                {new Date(order.createdAt).toLocaleDateString()}
              </td>

              <td>
                <div className="admin-table-actions">
                  <button
                    type="button"
                    onClick={() => viewOrderDetails(order._id)}
                  >
                    View
                  </button>

                  <select
                    value={order.status}
                    disabled={orderLoading}
                    onChange={(event) =>
                      updateOrderStatus(order._id, event.target.value)
                    }
                  >
                    <option value="pending">Pending</option>
                    <option value="confirmed">Confirmed</option>
                    <option value="processing">Processing</option>
                    <option value="shipped">Shipped</option>
                    <option value="delivered">Delivered</option>
                    <option value="cancelled">Cancelled</option>
                  </select>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )}

  {showOrderDetails && selectedOrder && (
    <div className="dashboard-card">
      <h3>Order Details</h3>

      <p><strong>Order ID:</strong> {selectedOrder._id}</p>
      <p><strong>Patient:</strong> {selectedOrder.patient?.name || "N/A"}</p>
      <p><strong>Email:</strong> {selectedOrder.patient?.email || "N/A"}</p>
      <p><strong>Phone:</strong> {selectedOrder.patient?.phone || "N/A"}</p>

      <p><strong>Delivery Address:</strong> {selectedOrder.deliveryAddress}</p>

      <p><strong>Total Amount:</strong> ₹{selectedOrder.totalAmount}</p>
      <p><strong>Status:</strong> {selectedOrder.status}</p>

      <h4>Ordered Items</h4>

      {selectedOrder.items?.map((item, index) => (
        <div key={index}>
          <p><strong>Medicine:</strong> {item.medicine?.name || "N/A"}</p>
          <p><strong>Pharmacy:</strong> {item.pharmacy?.pharmacyName || "N/A"}</p>
          <p><strong>Quantity:</strong> {item.quantity}</p>
          <p><strong>Price:</strong> ₹{item.price}</p>
          <p><strong>Subtotal:</strong> ₹{item.subtotal}</p>
          <hr />
        </div>
      ))}

      <button
        type="button"
        className="secondary"
        onClick={() => {
          setShowOrderDetails(false);
          setSelectedOrder(null);
        }}
      >
        Close Details
      </button>
    </div>
  )}
</section>
{/* Admin Prescription Management */}
<section className="dashboard-card">
  <div className="dashboard-header">
    <div>
      <h2>Prescription Management</h2>
      <p>View, search, approve and reject patient prescriptions.</p>
    </div>

    <button type="button" onClick={fetchPrescriptions}>
      Refresh Prescriptions
    </button>
  </div>

  <form
    className="admin-patient-search"
    onSubmit={(event) => {
      event.preventDefault();
      searchPrescriptions();
    }}
  >
    <input
      type="text"
      placeholder="Search by patient, pharmacy, filename or status..."
      value={prescriptionSearch}
      onChange={(event) => setPrescriptionSearch(event.target.value)}
    />

    <button type="submit" disabled={prescriptionLoading}>
      Search
    </button>

    <button
      type="button"
      className="secondary"
      disabled={prescriptionLoading}
      onClick={() => {
        setPrescriptionSearch("");
        fetchPrescriptions();
      }}
    >
      Reset
    </button>
  </form>

  {prescriptionError && (
    <p className="error">{prescriptionError}</p>
  )}

  {prescriptionLoading && <p>Loading prescriptions...</p>}

  {!prescriptionLoading && prescriptions.length === 0 && (
    <p>No prescriptions found.</p>
  )}

  {!prescriptionLoading && prescriptions.length > 0 && (
    <div className="admin-patients-table-wrapper">
      <table className="admin-patients-table">
        <thead>
          <tr>
            <th>Patient</th>
            <th>Pharmacy</th>
            <th>File Name</th>
            <th>File Type</th>
            <th>Status</th>
            <th>Upload Date</th>
            <th>Actions</th>
          </tr>
        </thead>

        <tbody>
          {prescriptions.map((prescription) => (
            <tr key={prescription._id}>
              <td>{prescription.patient?.name || "N/A"}</td>

              <td>
                {prescription.pharmacy?.pharmacyName || "N/A"}
              </td>

              <td>{prescription.fileName}</td>

              <td>{prescription.fileType}</td>

              <td>
                <span
                  className={
                    prescription.status === "approved"
                      ? "patient-status active"
                      : "patient-status inactive"
                  }
                >
                  {prescription.status}
                </span>
              </td>

              <td>
                {new Date(
                  prescription.createdAt
                ).toLocaleDateString()}
              </td>

              <td>
                <div className="admin-table-actions">
                  <button
                    type="button"
                    onClick={() =>
                      viewPrescriptionDetails(prescription._id)
                    }
                  >
                    View
                  </button>

                  <button
                    type="button"
                    disabled={
                      prescriptionLoading ||
                      prescription.status === "approved"
                    }
                    onClick={() =>
                      updatePrescriptionStatus(
                        prescription._id,
                        "approved"
                      )
                    }
                  >
                    Approve
                  </button>

                  <button
                    type="button"
                    className="secondary"
                    disabled={
                      prescriptionLoading ||
                      prescription.status === "rejected"
                    }
                    onClick={() =>
                      updatePrescriptionStatus(
                        prescription._id,
                        "rejected"
                      )
                    }
                  >
                    Reject
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )}

  {showPrescriptionDetails && selectedPrescription && (
    <div className="dashboard-card">
      <h3>Prescription Details</h3>

      <p>
        <strong>Prescription ID:</strong>{" "}
        {selectedPrescription._id}
      </p>

      <p>
        <strong>Patient:</strong>{" "}
        {selectedPrescription.patient?.name || "N/A"}
      </p>

      <p>
        <strong>Email:</strong>{" "}
        {selectedPrescription.patient?.email || "N/A"}
      </p>

      <p>
        <strong>Phone:</strong>{" "}
        {selectedPrescription.patient?.phone || "N/A"}
      </p>

      <p>
        <strong>Pharmacy:</strong>{" "}
        {selectedPrescription.pharmacy?.pharmacyName || "N/A"}
      </p>

      <p>
        <strong>File Name:</strong>{" "}
        {selectedPrescription.fileName}
      </p>

      <p>
        <strong>File Type:</strong>{" "}
        {selectedPrescription.fileType}
      </p>

      <p>
        <strong>Status:</strong>{" "}
        {selectedPrescription.status}
      </p>

      <p>
        <strong>Review Note:</strong>{" "}
        {selectedPrescription.reviewNote || "No review note"}
      </p>

      <p>
        <strong>Reviewed By:</strong>{" "}
        {selectedPrescription.reviewedBy?.name || "Not reviewed"}
      </p>

      <p>
        <strong>Reviewed At:</strong>{" "}
        {selectedPrescription.reviewedAt
          ? new Date(selectedPrescription.reviewedAt).toLocaleString()
          : "Not reviewed"}
      </p>

      <button
        type="button"
        className="secondary"
        onClick={() => {
          setShowPrescriptionDetails(false);
          setSelectedPrescription(null);
        }}
      >
        Close Details
      </button>
    </div>
  )}
</section>
    </div>
  );
}

export default AdminDashboard;

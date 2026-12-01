
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

const API_URL = "http://localhost:5000/api/medicines/search";
const PRESCRIPTION_URL = "http://localhost:5000/api/prescriptions";

function PatientDashboard() {
  const navigate = useNavigate();

  const [user, setUser] = useState(null);
  const [showSearch, setShowSearch] = useState(false);
  const [showPrescription, setShowPrescription] = useState(false);
  const [showOrders, setShowOrders] = useState(false);

  const [results, setResults] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Prescription states
  const [selectedFile, setSelectedFile] = useState(null);
  const [prescriptions, setPrescriptions] = useState([]);
  const [prescriptionLoading, setPrescriptionLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [prescriptionMessage, setPrescriptionMessage] = useState("");
  const [prescriptionError, setPrescriptionError] = useState("");

  // Read logged-in user
  useEffect(() => {
    try {
      const savedUser = localStorage.getItem("user");
      setUser(savedUser ? JSON.parse(savedUser) : null);
    } catch {
      setUser(null);
    }
  }, []);

  const getToken = () => localStorage.getItem("token");

  // Search medicines
  useEffect(() => {
    if (!showSearch) return;

    const controller = new AbortController();

    async function searchMedicines() {
      setLoading(true);
      setError("");

      try {
        const url = `${API_URL}?q=${encodeURIComponent(search.trim())}`;

        const response = await fetch(url, {
          signal: controller.signal,
        });

        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(data.message || "Unable to search medicines.");
        }

        setResults(data.results || []);
      } catch (err) {
        if (err.name !== "AbortError") {
          setError(err.message || "Unable to connect to the server.");
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    searchMedicines();

    return () => controller.abort();
  }, [showSearch, search]);

  // Fetch prescription history
  const fetchPrescriptions = async () => {
    setPrescriptionLoading(true);
    setPrescriptionError("");

    try {
      const token = getToken();

      if (!token) {
        throw new Error("Please log in again.");
      }

      const response = await fetch(`${PRESCRIPTION_URL}/my`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to load prescriptions.");
      }

      setPrescriptions(data.prescriptions || []);
    } catch (err) {
      setPrescriptionError(err.message);
    } finally {
      setPrescriptionLoading(false);
    }
  };

  // Load prescriptions when section opens
  useEffect(() => {
    if (showPrescription) {
      fetchPrescriptions();
    }
  }, [showPrescription]);

  // Select prescription file
  const handleFileChange = (event) => {
    const file = event.target.files?.[0];

    setSelectedFile(null);
    setPrescriptionMessage("");
    setPrescriptionError("");

    if (!file) return;

    const allowedTypes = [
      "application/pdf",
      "image/jpeg",
      "image/png",
    ];

    if (!allowedTypes.includes(file.type)) {
      setPrescriptionError("Only PDF, JPG and PNG files are allowed.");
      event.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setPrescriptionError("File size must not exceed 5 MB.");
      event.target.value = "";
      return;
    }

    setSelectedFile(file);
  };

  // Upload prescription
  const handleUpload = async (event) => {
    event.preventDefault();

    setPrescriptionMessage("");
    setPrescriptionError("");

    if (!selectedFile) {
      setPrescriptionError("Please select a prescription file.");
      return;
    }

    try {
      const token = getToken();

      if (!token) {
        throw new Error("Please log in again.");
      }

      setUploading(true);

      const formData = new FormData();
      formData.append("prescription", selectedFile);

      const response = await fetch(`${PRESCRIPTION_URL}/upload`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: formData,
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Prescription upload failed.");
      }

      setPrescriptionMessage(
        "Prescription uploaded successfully. Awaiting review."
      );

      setSelectedFile(null);

      const fileInput = document.getElementById("prescriptionFile");
      if (fileInput) fileInput.value = "";

      await fetchPrescriptions();
    } catch (err) {
      setPrescriptionError(err.message);
    } finally {
      setUploading(false);
    }
  };

  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/login", { replace: true });
  };

  const formatPrice = (price) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
    }).format(price);
  };

  const formatDate = (date) => {
    return new Date(date).toLocaleString("en-IN");
  };

  const statusColor = (status) => {
    if (status === "approved") return "green";
    if (status === "rejected") return "red";
    return "orange";
  };

  return (
    <div className="dashboard">

      <header className="dashboard-header">
        <div>
          <h1>Patient Dashboard</h1>
          <p>Welcome, {user?.name || "Patient"}</p>
        </div>

        <button
          type="button"
          className="secondary"
          onClick={logout}
        >
          Logout
        </button>
      </header>

      <div className="dashboard-grid">

        <div className="dashboard-card">
          <h2>Find Medicine</h2>
          <p>
            Search medicines and compare pharmacy prices
            and available stock.
          </p>

          <button
            type="button"
            className="primary"
            onClick={() => {
              setShowSearch((previous) => !previous);
              setShowPrescription(false);
              setShowOrders(false);
            }}
          >
            {showSearch ? "Close Search" : "Search Medicine"}
          </button>
        </div>

        <div className="dashboard-card">
          <h2>Prescription</h2>
          <p>Upload and manage your prescriptions.</p>

          <button
            type="button"
            className="secondary"
            onClick={() => {
              setShowPrescription((previous) => !previous);
              setShowSearch(false);
              setShowOrders(false);
            }}
          >
            {showPrescription ? "Close" : "Upload Prescription"}
          </button>
        </div>

        <div className="dashboard-card">
          <h2>My Orders</h2>
          <p>View your medicine order section.</p>

          <button
            type="button"
            className="secondary"
            onClick={() => {
              setShowOrders((previous) => !previous);
              setShowSearch(false);
              setShowPrescription(false);
            }}
          >
            {showOrders ? "Close Orders" : "View My Orders"}
          </button>
        </div>

      </div>

      {/* Medicine Search */}
      {showSearch && (
        <section className="dashboard-card medicine-section">
          <h2>Find Medicines at Pharmacies</h2>

          <input
            type="search"
            className="medicine-search"
            placeholder="Search medicine name or brand..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            aria-label="Search medicines"
          />

          {loading && <p>Searching medicines...</p>}

          {error && (
            <p role="alert" className="error-message">{error}</p>
          )}

          {!loading && !error && results.length === 0 && (
            <p>No pharmacies currently have matching medicines in available stock.</p>
          )}

          {!loading && !error && results.length > 0 && (
            <div className="medicine-grid">
              {results.map((item, index) => (
                <article
                  className="medicine-card"
                  key={`${item.medicine?._id}-${item.pharmacy?._id}-${index}`}
                >
                  <h3>{item.medicine?.name}</h3>

                  {item.medicine?.genericName && (
                    <p><strong>Generic:</strong> {item.medicine.genericName}</p>
                  )}

                  {item.medicine?.brandName && (
                    <p><strong>Brand:</strong> {item.medicine.brandName}</p>
                  )}

                  {item.medicine?.strength && (
                    <p><strong>Strength:</strong> {item.medicine.strength}</p>
                  )}

                  {item.medicine?.dosageForm && (
                    <p><strong>Form:</strong> {item.medicine.dosageForm}</p>
                  )}

                  <hr />

                  <h4>Pharmacy Details</h4>

                  <p><strong>Name:</strong> {item.pharmacy?.pharmacyName}</p>
                  <p><strong>Address:</strong> {item.pharmacy?.address || "Not provided"}</p>
                  <p><strong>City:</strong> {item.pharmacy?.city || "Not provided"}</p>
                  <p>
                    <strong>Verification:</strong>{" "}
                    {item.pharmacy?.verified ? "Verified" : "Not verified"}
                  </p>

                  <hr />

                  <h3>Price: {formatPrice(item.price)}</h3>
                  <p><strong>Stock:</strong> {item.stockQuantity}</p>
                  <p>
                    <strong>Availability:</strong>{" "}
                    {item.isAvailable && item.stockQuantity > 0
                      ? "In Stock"
                      : "Out of Stock"}
                  </p>
                  <p>
                    <strong>Prescription required:</strong>{" "}
                    {item.medicine?.prescriptionRequired ? "Yes" : "No"}
                  </p>
                </article>
              ))}
            </div>
          )}

          <p className="medicine-disclaimer">
            Availability and prices are based on pharmacy inventory records
            and may change. Prescription medicines must be dispensed only
            after appropriate prescription verification.
          </p>
        </section>
      )}

      {/* Prescription Upload and History */}
      {showPrescription && (
        <section className="dashboard-card medicine-section">
          <h2>Upload Prescription</h2>

          <p>
            Upload your doctor's prescription for review.
            Accepted formats: PDF, JPG and PNG. Maximum size: 5 MB.
          </p>

          <form onSubmit={handleUpload}>
            <input
              id="prescriptionFile"
              type="file"
              accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
              onChange={handleFileChange}
            />

            {selectedFile && (
              <p>Selected file: {selectedFile.name}</p>
            )}

            {prescriptionError && (
              <p role="alert" className="error-message">
                {prescriptionError}
              </p>
            )}

            {prescriptionMessage && (
              <p role="status" style={{ color: "green" }}>
                {prescriptionMessage}
              </p>
            )}

            <button
              type="submit"
              className="primary"
              disabled={uploading || !selectedFile}
            >
              {uploading ? "Uploading..." : "Upload Prescription"}
            </button>
          </form>

          <hr />

          <h2>My Prescriptions</h2>

          {prescriptionLoading && <p>Loading prescriptions...</p>}

          {prescriptionError && (
            <p role="alert" className="error-message">
              {prescriptionError}
            </p>
          )}

          {!prescriptionLoading &&
            !prescriptionError &&
            prescriptions.length === 0 && (
              <p>You have not uploaded any prescriptions yet.</p>
            )}

          {!prescriptionLoading && prescriptions.length > 0 && (
            <div className="medicine-grid">
              {prescriptions.map((prescription) => (
                <article
                  className="medicine-card"
                  key={prescription._id}
                >
                  <h3>{prescription.fileName}</h3>

                  <p>
                    <strong>Uploaded:</strong>{" "}
                    {formatDate(prescription.createdAt)}
                  </p>

                  <p>
                    <strong>Status:</strong>{" "}
                    <span
                      style={{
                        color: statusColor(prescription.status),
                        fontWeight: "bold",
                      }}
                    >
                      {prescription.status?.toUpperCase()}
                    </span>
                  </p>

                  {prescription.reviewNote && (
                    <p>
                      <strong>Review note:</strong>{" "}
                      {prescription.reviewNote}
                    </p>
                  )}
                </article>
              ))}
            </div>
          )}

          <button
            type="button"
            className="secondary"
            onClick={fetchPrescriptions}
            disabled={prescriptionLoading}
          >
            Refresh Prescription History
          </button>
        </section>
      )}

      {/* Orders */}
      {showOrders && (
        <section className="dashboard-card medicine-section">
          <h2>My Orders</h2>
          <p>
            Order history will appear here after the order
            management feature is developed.
          </p>
        </section>
      )}

    </div>
  );
}

export default PatientDashboard;

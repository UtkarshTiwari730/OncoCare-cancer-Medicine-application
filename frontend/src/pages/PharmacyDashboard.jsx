
import { useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";

const API_URL = "http://localhost:5000";

function PharmacyDashboard() {
  const navigate = useNavigate();

  const [user, setUser] = useState(null);
  
const [showProfile, setShowProfile] = useState(false);

const [pharmacyProfile, setPharmacyProfile] = useState({
  pharmacyName: "",
  phone: "",
  address: "",
  city: "",
});

const [profileLoading, setProfileLoading] = useState(false);
const [profileSaving, setProfileSaving] = useState(false);
const [profileEditing, setProfileEditing] = useState(false);
const [profileError, setProfileError] = useState("");
const [profileMessage, setProfileMessage] = useState("");

  const [showInventory, setShowInventory] = useState(false);
  const [showOrders, setShowOrders] = useState(false);
  const [showPrescriptions, setShowPrescriptions] = useState(false);

  const [prescriptions, setPrescriptions] = useState([]);
  const [prescriptionsLoading, setPrescriptionsLoading] = useState(false);
  const [prescriptionsError, setPrescriptionsError] = useState("");

  const [orders, setOrders] = useState([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [ordersError, setOrdersError] = useState("");

  const [medicines, setMedicines] = useState([]);
  const [inventory, setInventory] = useState([]);

  const [medicineId, setMedicineId] = useState("");
  const [price, setPrice] = useState("");
  const [stockQuantity, setStockQuantity] = useState("");

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const token = localStorage.getItem("token");
  // ---------------- PHARMACY PROFILE ----------------

const loadPharmacyProfile = async () => {
  try {
    setProfileLoading(true);
    setProfileError("");
    setProfileMessage("");

    const response = await fetch(
      `${API_URL}/api/pharmacy/profile`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );

    const data = await response.json();

    if (!response.ok || !data.success) {
      throw new Error(data.message || "Could not load pharmacy profile.");
    }

    setPharmacyProfile({
      pharmacyName: data.pharmacy.pharmacyName || "",
      phone: data.pharmacy.phone || "",
      address: data.pharmacy.address || "",
      city: data.pharmacy.city || "",
    });
  } catch (err) {
    setProfileError(err.message);
  } finally {
    setProfileLoading(false);
  }
};

const handleSavePharmacyProfile = async (event) => {
  event.preventDefault();

  try {
    setProfileSaving(true);
    setProfileError("");
    setProfileMessage("");

    const response = await fetch(
      `${API_URL}/api/pharmacy/profile`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(pharmacyProfile),
      }
    );

    const data = await response.json();

    if (!response.ok || !data.success) {
      throw new Error(data.message || "Could not save pharmacy profile.");
    }

    setPharmacyProfile({
      pharmacyName: data.pharmacy.pharmacyName || "",
      phone: data.pharmacy.phone || "",
      address: data.pharmacy.address || "",
      city: data.pharmacy.city || "",
    });

    setProfileEditing(false);
    setProfileMessage("Pharmacy profile updated successfully!");
  } catch (err) {
    setProfileError(err.message);
  } finally {
    setProfileSaving(false);
  }
};

  useEffect(() => {
    const savedUser = localStorage.getItem("user");

    if (savedUser) {
      try {
        setUser(JSON.parse(savedUser));
      } catch {
        localStorage.removeItem("user");
      }
    }
  }, []);

  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/login");
  };

  // ---------------- INVENTORY ----------------

  const loadInventoryData = async () => {
    setLoading(true);
    setError("");

    try {
      const medicineResponse = await fetch(
        `${API_URL}/api/medicines`
      );

      const medicineData = await medicineResponse.json();

      if (!medicineResponse.ok) {
        throw new Error(
          medicineData.message || "Could not load medicines."
        );
      }

      setMedicines(medicineData.medicines || []);

      const inventoryResponse = await fetch(
        `${API_URL}/api/inventory`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const inventoryData = await inventoryResponse.json();

      if (!inventoryResponse.ok) {
        throw new Error(
          inventoryData.message || "Could not load inventory."
        );
      }

      setInventory(inventoryData.inventory || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const openInventory = () => {
    setShowInventory(true);
    setShowOrders(false);
    setShowPrescriptions(false);
    setMessage("");
    loadInventoryData();
  };

  // ---------------- ORDERS ----------------

  const loadPharmacyOrders = async () => {
    setOrdersLoading(true);
    setOrdersError("");

    try {
      const response = await fetch(
        `${API_URL}/api/orders/pharmacy`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Unable to load pharmacy orders."
        );
      }

      setOrders(data.orders || []);
    } catch (err) {
      setOrdersError(err.message);
    } finally {
      setOrdersLoading(false);
    }
  };

  const openOrders = () => {
    setShowOrders(true);
    setShowInventory(false);
    setShowPrescriptions(false);
    loadPharmacyOrders();
  };

  const handleUpdateOrderStatus = async (orderId, newStatus) => {
    try {
      const response = await fetch(
        `${API_URL}/api/orders/${orderId}/status`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            status: newStatus,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Could not update order status."
        );
      }

      setOrders((previousOrders) =>
        previousOrders.map((order) =>
          order._id === orderId
            ? { ...order, status: newStatus }
            : order
        )
      );

      alert("Order status updated successfully!");
    } catch (err) {
      alert(err.message);
      await loadPharmacyOrders();
    }
  };

  // ---------------- PRESCRIPTIONS ----------------

  const loadPrescriptions = async () => {
    try {
      setPrescriptionsLoading(true);
      setPrescriptionsError("");

      const response = await fetch(
        `${API_URL}/api/pharmacy/prescriptions`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Failed to load prescription requests."
        );
      }

      setPrescriptions(data.prescriptions || []);
    } catch (err) {
      setPrescriptionsError(err.message);
    } finally {
      setPrescriptionsLoading(false);
    }
  };

  const openPrescriptions = () => {
    setShowPrescriptions(true);
    setShowInventory(false);
    setShowOrders(false);

    setMessage("");
    setError("");
    setPrescriptionsError("");

    loadPrescriptions();
  };

  const handleUpdatePrescriptionStatus = async (
    prescriptionId,
    status
  ) => {
    const reviewNote = window.prompt(
      "Enter review note (optional):"
    );

    if (reviewNote === null) return;

    if (reviewNote.length > 500) {
      alert("Review note cannot exceed 500 characters.");
      return;
    }

    try {
      const response = await fetch(
        `${API_URL}/api/pharmacy/prescriptions/${prescriptionId}/status`,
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

const handleViewPrescription = async (prescriptionId) => {
  const newTab = window.open("about:blank", "_blank");

  if (!newTab) {
    alert("Please allow pop-ups to view the prescription.");
    return;
  }

  try {
    const response = await fetch(
      `${API_URL}/api/prescriptions/${prescriptionId}/file`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );
    // ---------------- ADD MEDICINE ---------------

    if (!response.ok) {
      const data = await response.json();
      throw new Error(
        data.message || "Unable to open prescription."
      );
    }

    const fileBlob = await response.blob();
    const fileUrl = URL.createObjectURL(fileBlob);

    newTab.location.href = fileUrl;

    setTimeout(() => {
      URL.revokeObjectURL(fileUrl);
    }, 60000);
  } catch (err) {
    newTab.close();
    alert(err.message);
  }
};


      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Failed to update prescription."
        );
      }

      setPrescriptions((previous) =>
        previous.map((prescription) =>
          prescription._id === prescriptionId
            ? data.prescription
            : prescription
        )
      );

      alert(data.message || "Prescription updated successfully.");
    } catch (err) {
      alert(err.message);
      await loadPrescriptions();
    }
  };

  // ---------------- ADD MEDICINE ----------------

  const handleAddMedicine = async (event) => {
    event.preventDefault();

    setError("");
    setMessage("");

    if (!medicineId || price === "" || stockQuantity === "") {
      setError("Please fill in all medicine details.");
      return;
    }

    if (
      !Number.isFinite(Number(price)) ||
      Number(price) < 0 ||
      !Number.isInteger(Number(stockQuantity)) ||
      Number(stockQuantity) < 0
    ) {
      setError("Enter a valid price and stock quantity.");
      return;
    }

    try {
      setLoading(true);

      const response = await fetch(
        `${API_URL}/api/inventory`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            medicineId,
            price: Number(price),
            stockQuantity: Number(stockQuantity),
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Could not save medicine."
        );
      }

      setMessage("Medicine inventory saved successfully!");

      setMedicineId("");
      setPrice("");
      setStockQuantity("");

      await loadInventoryData();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // ---------------- NAVIGATION ----------------

  const backToDashboard = () => {
    setShowInventory(false);
    setShowOrders(false);
    setShowPrescriptions(false);

    setError("");
    setOrdersError("");
    setPrescriptionsError("");
    setMessage("");
  };

  // ---------------- UI ----------------

  return (
    <div className="dashboard pharmacy-dashboard">

      <header className="dashboard-header pharmacy-header">
        <div>
          <h1>Pharmacy Dashboard</h1>
          <p>
            Welcome, {user?.name || "Pharmacy"}
          </p>
        </div>

        <button
          type="button"
          className="secondary"
          onClick={logout}
        >
          Logout
        </button>
      </header>

      {/* DASHBOARD MENU */}

      {!showInventory &&
        !showOrders &&
        !showPrescriptions &&
        !showProfile &&  (
          <div className="dashboard-grid pharmacy-dashboard-grid">
            <div className="dashboard-card pharmacy-menu-card">
  <h2>My Pharmacy Profile</h2>
  <p>View and update your pharmacy information.</p>

  <button
    type="button"
    className="primary"
    onClick={() => {
      setShowProfile(true);
      setShowInventory(false);
      setShowOrders(false);
      setShowPrescriptions(false);
      loadPharmacyProfile();
    }}
  >
    View Pharmacy Profile
  </button>
</div>

            <div className="dashboard-card pharmacy-menu-card">
              <h2>Medicine Inventory</h2>
              <p>
                Add medicines, manage prices and update available stock.
              </p>
              <button
                type="button"
                className="primary"
                onClick={openInventory}
              >
                Manage Inventory
              </button>
            </div>

            <div className="dashboard-card pharmacy-menu-card">
              <h2>Prescription Requests</h2>
              <p>
                View patient prescriptions and review pending requests.
              </p>
              <button
                type="button"
                className="primary"
                onClick={openPrescriptions}
              >
                View Prescriptions
              </button>
            </div>

            <div className="dashboard-card pharmacy-menu-card">
              <h2>Patient Orders</h2>
              <p>
                View patient orders and update their fulfilment status.
              </p>
              <button
                type="button"
                className="primary"
                onClick={openOrders}
              >
                View Orders
              </button>
            </div>

          </div>
        )}
        {/* PHARMACY PROFILE SECTION */}

{showProfile && (
  <section className="medicine-section pharmacy-profile">

    <button
      type="button"
      className="secondary"
      onClick={backToDashboard}
    >
      Back to Dashboard
    </button>

    <h2>My Pharmacy Profile</h2>

    {profileLoading ? (
      <p>Loading pharmacy profile...</p>
    ) : (
      <form
        className="dashboard-card"
        onSubmit={handleSavePharmacyProfile}
      >
        <label>Pharmacy Name</label>
        <input
          type="text"
          value={pharmacyProfile.pharmacyName}
          disabled={!profileEditing}
          required
          maxLength={150}
          onChange={(e) =>
            setPharmacyProfile({
              ...pharmacyProfile,
              pharmacyName: e.target.value,
            })
          }
        />

        <label>Phone Number</label>
        <input
          type="tel"
          value={pharmacyProfile.phone}
          disabled={!profileEditing}
          required
          maxLength={20}
          onChange={(e) =>
            setPharmacyProfile({
              ...pharmacyProfile,
              phone: e.target.value,
            })
          }
        />

        <label>Address</label>
        <textarea
          value={pharmacyProfile.address}
          disabled={!profileEditing}
          required
          maxLength={300}
          rows={3}
          onChange={(e) =>
            setPharmacyProfile({
              ...pharmacyProfile,
              address: e.target.value,
            })
          }
        />

        <label>City</label>
        <input
          type="text"
          value={pharmacyProfile.city}
          disabled={!profileEditing}
          required
          maxLength={100}
          onChange={(e) =>
            setPharmacyProfile({
              ...pharmacyProfile,
              city: e.target.value,
            })
          }
        />

        {profileError && (
          <p className="error-message">{profileError}</p>
        )}

        {profileMessage && (
          <p className="success-message">{profileMessage}</p>
        )}

        {!profileEditing ? (
          <button
            type="button"
            className="primary"
            onClick={() => {
              setProfileMessage("");
              setProfileEditing(true);
            }}
          >
            Edit Profile
          </button>
        ) : (
          <>
            <button
              type="submit"
              className="primary"
              disabled={profileSaving}
            >
              {profileSaving ? "Saving..." : "Save Changes"}
            </button>

            <button
              type="button"
              className="secondary"
              disabled={profileSaving}
              onClick={() => {
                setProfileEditing(false);
                loadPharmacyProfile();
              }}
            >
              Cancel
            </button>
          </>
        )}
      </form>
    )}
  </section>
)}

      {/* INVENTORY SECTION */}

      {showInventory && (
        <section className="medicine-section pharmacy-inventory">

          <button
            type="button"
            className="secondary"
            onClick={backToDashboard}
          >
            Back to Dashboard
          </button>

          <div className="pharmacy-section-heading">
            <h2>Manage Medicine Inventory</h2>
            <p>
              Add medicines, set prices and update available stock.
            </p>
          </div>

          {error && (
            <p className="error-message">{error}</p>
          )}

          {message && (
            <p className="success-message">{message}</p>
          )}

          <form
            onSubmit={handleAddMedicine}
            className="dashboard-card inventory-form"
          >
            <h3>Add or Update Medicine</h3>

            <label htmlFor="inventory-medicine">
              Choose Medicine
            </label>

            <select
              id="inventory-medicine"
              value={medicineId}
              onChange={(event) =>
                setMedicineId(event.target.value)
              }
              required
            >
              <option value="">Select a medicine</option>

              {medicines.map((medicine) => (
                <option
                  key={medicine._id}
                  value={medicine._id}
                >
                  {medicine.name}
                  {medicine.strength
                    ? ` - ${medicine.strength}`
                    : ""}
                </option>
              ))}
            </select>

            <label htmlFor="inventory-price">
              Price (₹)
            </label>

            <input
              id="inventory-price"
              type="number"
              min="0"
              step="0.01"
              value={price}
              onChange={(event) => setPrice(event.target.value)}
              placeholder="Enter price"
              required
            />

            <label htmlFor="inventory-stock">
              Stock Quantity
            </label>

            <input
              id="inventory-stock"
              type="number"
              min="0"
              step="1"
              value={stockQuantity}
              onChange={(event) =>
                setStockQuantity(event.target.value)
              }
              placeholder="Enter available quantity"
              required
            />

            <button
              type="submit"
              className="primary"
              disabled={loading}
            >
              {loading ? "Saving..." : "Save Inventory"}
            </button>
          </form>

          <div className="pharmacy-section-heading inventory-list-heading">
            <h2>Your Available Medicines</h2>
            <p>
              Medicines currently listed in your pharmacy inventory.
            </p>
          </div>

          {loading && <p>Loading inventory...</p>}

          {!loading && inventory.length === 0 && (
            <p className="empty-state">
              No medicines have been added yet.
            </p>
          )}

          <div className="medicine-grid pharmacy-inventory-grid">

            {inventory.map((item) => (
              <div
                className="medicine-card pharmacy-medicine-card"
                key={item._id}
              >
                <h3>
                  {item.medicine?.name || "Medicine"}
                </h3>

                <p>
                  Strength: {item.medicine?.strength || "Not specified"}
                </p>

                <p>
                  Price: ₹{item.price}
                </p>

                <p>
                  Stock: {item.stockQuantity}
                </p>

                <p>
                  Status:{" "}
                  <span
                    className={
                      item.isAvailable
                        ? "inventory-status available"
                        : "inventory-status unavailable"
                    }
                  >
                    {item.isAvailable ? "Available" : "Out of Stock"}
                  </span>
                </p>
              </div>
            ))}

          </div>
        </section>
      )}

      {/* PRESCRIPTION SECTION */}

      {showPrescriptions && (
        <section className="medicine-section pharmacy-prescriptions">

          <button
            type="button"
            className="secondary"
            onClick={backToDashboard}
          >
            Back to Dashboard
          </button>

          <div className="pharmacy-section-heading">
            <div>
              <h2>Prescription Requests</h2>
              <p>
                Review prescriptions submitted by patients.
              </p>
            </div>

            <button
              type="button"
              className="secondary"
              onClick={loadPrescriptions}
              disabled={prescriptionsLoading}
            >
              {prescriptionsLoading ? "Refreshing..." : "Refresh"}
            </button>
          </div>

          {prescriptionsError && (
            <p className="error-message">
              {prescriptionsError}
            </p>
          )}

          {prescriptionsLoading && (
            <p>Loading prescription requests...</p>
          )}

          {!prescriptionsLoading &&
            prescriptions.length === 0 &&
            !prescriptionsError && (
              <p className="empty-state">
                No prescription requests received yet.
              </p>
            )}

          <div className="pharmacy-order-list">

            {!prescriptionsLoading &&
              prescriptions.map((prescription) => (
                <div
                  className="dashboard-card pharmacy-order-card"
                  key={prescription._id}
                >

                  <div className="pharmacy-order-top">
                    <h3>
                      Prescription #{prescription._id.slice(-6)}
                    </h3>

                    <span
                      className={`order-status status-${prescription.status}`}
                    >
                      {prescription.status}
                    </span>
                  </div>

                  <div className="pharmacy-order-details">

                    <p>
                      <strong>Patient:</strong>{" "}
                      {prescription.patient?.name || "Patient"}
                    </p>

                    <p>
                      <strong>Email:</strong>{" "}
                      {prescription.patient?.email || "Not available"}
                    </p>

                    <p>
                      <strong>Phone:</strong>{" "}
                      {prescription.patient?.phone || "Not available"}
                    </p>

                    <p>
                      <strong>File name:</strong>{" "}
                      {prescription.fileName || "Prescription document"}
                    </p>
<button
  type="button"
  className="secondary"
  onClick={() => handleViewPrescription(prescription._id)}
>
  View Prescription Document
</button>
                    <p>
                      <strong>Submitted:</strong>{" "}
                      {prescription.createdAt
                        ? new Date(prescription.createdAt).toLocaleString()
                        : "Not available"}
                    </p>

                    {prescription.reviewNote && (
                      <p>
                        <strong>Review note:</strong>{" "}
                        {prescription.reviewNote}
                      </p>
                    )}

                    {prescription.reviewedAt && (
                      <p>
                        <strong>Reviewed:</strong>{" "}
                        {new Date(
                          prescription.reviewedAt
                        ).toLocaleString()}
                      </p>
                    )}

                  </div>

                  {prescription.status === "pending" && (
                    <div className="pharmacy-order-status-control">

                      <button
                        type="button"
                        className="primary"
                        onClick={() =>
                          handleUpdatePrescriptionStatus(
                            prescription._id,
                            "approved"
                          )
                        }
                      >
                        Approve Prescription
                      </button>

                      <button
                        type="button"
                        className="secondary"
                        onClick={() =>
                          handleUpdatePrescriptionStatus(
                            prescription._id,
                            "rejected"
                          )
                        }
                      >
                        Reject Prescription
                      </button>

                    </div>
                  )}

                  {prescription.status !== "pending" && (
                    <p className="feature-note">
                      This prescription has already been reviewed.
                    </p>
                  )}

                </div>
              ))}

          </div>
        </section>
      )}

      {/* ORDERS SECTION */}

      {showOrders && (
        <section className="medicine-section pharmacy-orders">

          <button
            type="button"
            className="secondary"
            onClick={backToDashboard}
          >
            Back to Dashboard
          </button>

          <div className="pharmacy-section-heading pharmacy-orders-heading">
            <div>
              <h2>Patient Orders</h2>
              <p>
                View incoming orders and manage their status.
              </p>
            </div>

            <button
              type="button"
              className="secondary"
              onClick={loadPharmacyOrders}
              disabled={ordersLoading}
            >
              {ordersLoading ? "Refreshing..." : "Refresh Orders"}
            </button>
          </div>

          {ordersError && (
            <p className="error-message">{ordersError}</p>
          )}

          {ordersLoading && (
            <p>Loading orders...</p>
          )}

          {!ordersLoading && orders.length === 0 && !ordersError && (
            <p className="empty-state">
              No orders received yet.
            </p>
          )}

          <div className="pharmacy-order-list">
            {!ordersLoading && orders.map((order) => (
              <div
                className="dashboard-card pharmacy-order-card"
                key={order._id}
              >

                <div className="pharmacy-order-top">
                  <h3>
                    Order #{order._id.slice(-6)}
                  </h3>

                  <span
                    className={`order-status status-${order.status}`}
                  >
                    {order.status}
                  </span>
                </div>

                <div className="pharmacy-order-details">
                  <p>
                    <strong>Patient:</strong>{" "}
                    {order.patient?.name || "Patient"}
                  </p>

                  <p>
                    <strong>Delivery Address:</strong>{" "}
                    {order.deliveryAddress || "Not provided"}
                  </p>

                  <p>
                    <strong>Total Amount:</strong>{" "}
                    ₹{order.totalAmount}
                  </p>
                </div>

                <h4>Ordered Medicines</h4>

                <div className="pharmacy-order-items">
                  {order.items?.map((item, index) => (
                    <div
                      className="pharmacy-order-item"
                      key={item._id || index}
                    >
                      <p>
                        <strong>
                          {item.medicine?.name || "Medicine"}
                        </strong>
                      </p>
                      <p>Quantity: {item.quantity}</p>
                      <p>Price: ₹{item.price}</p>
                      <p>Subtotal: ₹{item.subtotal}</p>
                    </div>
                  ))}
                </div>

                <div className="pharmacy-order-status-control">
                  <label htmlFor={`order-status-${order._id}`}>
                    Update Order Status
                  </label>

                  <select
                    id={`order-status-${order._id}`}
                    value={order.status}
                    onChange={(event) =>
                      handleUpdateOrderStatus(
                        order._id,
                        event.target.value
                      )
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

              </div>
            ))}
          </div>
        </section>
      )}

    </div>
  );
}

export default PharmacyDashboard;

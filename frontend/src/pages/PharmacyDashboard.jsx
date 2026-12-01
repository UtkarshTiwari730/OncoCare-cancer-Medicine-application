
import { useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";

const API_URL = "http://localhost:5000";

function PharmacyDashboard() {
  const navigate = useNavigate();

  const [user, setUser] = useState(null);
  const [showInventory, setShowInventory] = useState(false);

  const [medicines, setMedicines] = useState([]);
  const [inventory, setInventory] = useState([]);

  const [medicineId, setMedicineId] = useState("");
  const [price, setPrice] = useState("");
  const [stockQuantity, setStockQuantity] = useState("");

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const token = localStorage.getItem("token");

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

  const loadInventoryData = async () => {
    setLoading(true);
    setError("");
    setMessage("");

    try {
      const medicineResponse = await fetch(
        `${API_URL}/api/medicines`
      );

      const medicineData = await medicineResponse.json();

      if (!medicineResponse.ok) {
        throw new Error(
          medicineData.message || "Could not load medicines"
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
          inventoryData.message || "Could not load inventory"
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
    loadInventoryData();
  };

  const handleAddMedicine = async (e) => {
    e.preventDefault();

    setError("");
    setMessage("");

    if (!medicineId || price === "" || stockQuantity === "") {
      setError("Please fill in all medicine details.");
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
          data.message || "Could not save medicine"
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

  return (
    <div className="dashboard">

      <header className="dashboard-header">
        <div>
          <h1>Pharmacy Dashboard</h1>
          <p>Welcome, {user?.name || "Pharmacy"}</p>
        </div>

        <button
          className="secondary"
          onClick={logout}
        >
          Logout
        </button>
      </header>

      {!showInventory ? (
        <div className="dashboard-grid">

          <div className="dashboard-card">
            <h2>Medicine Inventory</h2>

            <p>
              Add and manage medicines available
              at your pharmacy.
            </p>

            <button
              className="primary"
              onClick={openInventory}
            >
              Manage Inventory
            </button>
          </div>

          <div className="dashboard-card">
            <h2>Prescription Requests</h2>

            <p>
              Prescription verification requests
              will appear here.
            </p>
          </div>

          <div className="dashboard-card">
            <h2>Orders</h2>

            <p>
              Patient orders and fulfilment
              will appear here.
            </p>
          </div>

        </div>
      ) : (
        <section className="medicine-section">

          <button
            className="secondary"
            onClick={() => setShowInventory(false)}
          >
            Back to Dashboard
          </button>

          <h2>Manage Medicine Inventory</h2>

          <p>
            Add medicines, set prices and update available stock.
          </p>

          {error && (
            <p style={{ color: "red" }}>{error}</p>
          )}

          {message && (
            <p style={{ color: "green" }}>{message}</p>
          )}

          <form
            onSubmit={handleAddMedicine}
            className="dashboard-card"
            style={{
              maxWidth: "600px",
              marginTop: "20px",
            }}
          >
            <h3>Add or Update Medicine</h3>

            <label>Choose Medicine</label>

            <select
              value={medicineId}
              onChange={(e) => setMedicineId(e.target.value)}
              required
              style={{
                display: "block",
                width: "100%",
                padding: "12px",
                margin: "10px 0 18px",
              }}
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

            <label>Price (₹)</label>

            <input
              type="number"
              min="0"
              step="0.01"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              placeholder="Enter price"
              required
              style={{
                display: "block",
                width: "100%",
                padding: "12px",
                margin: "10px 0 18px",
              }}
            />

            <label>Stock Quantity</label>

            <input
              type="number"
              min="0"
              step="1"
              value={stockQuantity}
              onChange={(e) => setStockQuantity(e.target.value)}
              placeholder="Enter available quantity"
              required
              style={{
                display: "block",
                width: "100%",
                padding: "12px",
                margin: "10px 0 18px",
              }}
            />

            <button
              type="submit"
              className="primary"
              disabled={loading}
            >
              {loading ? "Saving..." : "Save Inventory"}
            </button>
          </form>

          <h2 style={{ marginTop: "35px" }}>
            Your Available Medicines
          </h2>

          {loading && <p>Loading inventory...</p>}

          {!loading && inventory.length === 0 && (
            <p>No medicines have been added yet.</p>
          )}

          <div className="medicine-grid">

            {inventory.map((item) => (
              <div className="medicine-card" key={item._id}>
                <h3>{item.medicine?.name}</h3>

                <p>
                  Strength: {item.medicine?.strength || "Not specified"}
                </p>

                <p>Price: ₹{item.price}</p>

                <p>Stock: {item.stockQuantity}</p>

                <p>
                  Status:{" "}
                  {item.isAvailable
                    ? "Available"
                    : "Out of Stock"}
                </p>
              </div>
            ))}

          </div>

        </section>
      )}

    </div>
  );
}

export default PharmacyDashboard;

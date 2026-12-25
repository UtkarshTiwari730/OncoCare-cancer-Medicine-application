
import { useEffect, useState } from "react";
import {
  BrowserRouter,
  Routes,
  Route,
  Link,
} from "react-router-dom";

import Register from "./pages/Register";
import Login from "./pages/login";
import PatientDashboard from "./pages/PatientDashboard";
import PharmacyDashboard from "./pages/PharmacyDashboard";
import AdminDashboard from "./pages/AdminDashboard";
import ProtectedRoute from "./components/ProtectedRoute";

const API_URL = "http://localhost:5000/api/medicines";

function Home() {
  const [medicines, setMedicines] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function fetchMedicines() {
      try {
        const response = await fetch(API_URL);
        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(data.message || "Unable to load medicines");
        }

        setMedicines(data.medicines || []);
      } catch (err) {
        setError("Unable to load medicines. Please try again later.");
        console.error("Medicine API error:", err);
      } finally {
        setLoading(false);
      }
    }

    fetchMedicines();
  }, []);

  const filteredMedicines = medicines.filter((medicine) => {
    const searchText = search.toLowerCase().trim();

    return [
      medicine.name,
      medicine.genericName,
      medicine.brandName,
      medicine.activeIngredient,
    ].some((value) =>
      (value || "").toLowerCase().includes(searchText)
    );
  });

  return (
    <div className="app">
      <header className="navbar">
        <div className="container nav-inner">
          <h2>OncoCare Access</h2>

          <div>
            <Link to="/login" className="secondary">
              Login
            </Link>{" "}
            <Link to="/register" className="primary">
              Register
            </Link>
          </div>
        </div>
      </header>

      <main className="hero">
        <div className="container">
          <p className="eyebrow">
            Cancer medicine access platform
          </p>

          <h1>
            Find cancer medicines
            <br />
            with less uncertainty.
          </h1>

          <p className="hero-copy">
            Search medicines, connect with participating
            pharmacies and manage your medicine-access
            journey from one platform.
          </p>

          <div className="hero-actions">
            <Link to="/register" className="primary">
              Create Account
            </Link>

            <Link to="/login" className="secondary">
              Login
            </Link>
          </div>
        </div>
      </main>

      <section className="container medicine-section">
        <h2>Search Medicines</h2>

        <p>
          Search the medicine catalogue by name, generic
          name, brand or active ingredient.
        </p>

        <input
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Enter a medicine name..."
          aria-label="Search medicines"
          className="medicine-search"
        />

        {loading && <p>Loading medicines...</p>}

        {error && <p role="alert">{error}</p>}

        {!loading && !error && filteredMedicines.length === 0 && (
          <p>
            {medicines.length === 0
              ? "No medicines have been added to the catalogue yet."
              : "No matching medicines found."}
          </p>
        )}

        {!loading && !error && filteredMedicines.length > 0 && (
          <div className="medicine-grid">
            {filteredMedicines.map((medicine) => (
              <article
                className="medicine-card"
                key={medicine._id}
              >
                <h3>{medicine.name}</h3>

                {medicine.genericName && (
                  <p>
                    <strong>Generic:</strong> {medicine.genericName}
                  </p>
                )}

                {medicine.brandName && (
                  <p>
                    <strong>Brand:</strong> {medicine.brandName}
                  </p>
                )}

                {medicine.strength && (
                  <p>
                    <strong>Strength:</strong> {medicine.strength}
                  </p>
                )}

                {medicine.dosageForm && (
                  <p>
                    <strong>Form:</strong> {medicine.dosageForm}
                  </p>
                )}

                <p>
                  <strong>Prescription required:</strong>{" "}
                  {medicine.prescriptionRequired ? "Yes" : "No"}
                </p>
              </article>
            ))}
          </div>
        )}

        <p className="medicine-disclaimer">
          Catalogue information does not confirm pharmacy stock
          or availability. Follow your qualified healthcare
          professional's advice regarding medicines.
        </p>
      </section>
    </div>
  );
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />

        <Route path="/login" element={<Login />} />

        <Route path="/register" element={<Register />} />

        <Route
          path="/patient-dashboard"
          element={
            <ProtectedRoute role="patient">
              <PatientDashboard />
            </ProtectedRoute>
          }
        />

        <Route
          path="/pharmacy-dashboard"
          element={
            <ProtectedRoute role="pharmacy">
              <PharmacyDashboard />
            </ProtectedRoute>
          }
        />
        <Route
  path="/admin-dashboard"
  element={
    <ProtectedRoute role="admin">
      <AdminDashboard />
    </ProtectedRoute>
  }
/>
      </Routes>
    </BrowserRouter>
  );
}

export default App;

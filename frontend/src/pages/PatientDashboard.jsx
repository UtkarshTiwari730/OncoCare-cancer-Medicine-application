
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

const API_URL = "http://localhost:5000/api/medicines/search";
const PRESCRIPTION_URL = "http://localhost:5000/api/prescriptions";
const BASE_URL = "http://localhost:5000/api";

const loadRazorpayScript = () =>
  new Promise((resolve) => {
    if (window.Razorpay) {
      resolve(true);
      return;
    }

    const scriptUrl = "https://checkout.razorpay.com/v1/checkout.js";
    const existingScript = document.querySelector(
      `script[src="${scriptUrl}"]`
    );

    if (existingScript) {
      existingScript.addEventListener("load", () => resolve(true), {
        once: true,
      });
      existingScript.addEventListener("error", () => resolve(false), {
        once: true,
      });

      if (window.Razorpay) resolve(true);
      return;
    }

    const script = document.createElement("script");
    script.src = scriptUrl;
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);

    document.body.appendChild(script);
  });

function PatientDashboard() {
  const navigate = useNavigate();

  const [user, setUser] = useState(null);

  // Patient Profile
  const [showProfile, setShowProfile] = useState(false);
  const [profile, setProfile] = useState({
    name: "",
    email: "",
    phone: "",
    address: "",
  });
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileEditing, setProfileEditing] = useState(false);
  const [profileError, setProfileError] = useState("");
  const [profileMessage, setProfileMessage] = useState("");

  // Dashboard Sections
  const [showSearch, setShowSearch] = useState(false);
  const [showPrescription, setShowPrescription] = useState(false);
  const [showOrders, setShowOrders] = useState(false);

  // Orders
  const [orders, setOrders] = useState([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [ordersError, setOrdersError] = useState("");

  // Notifications
  const [notifications, setNotifications] = useState([]);
  const [showNotifications, setShowNotifications] = useState(false);
  const [notificationsLoading, setNotificationsLoading] = useState(false);

  // Medicine Search
  const [results, setResults] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Prescription
  const [selectedFile, setSelectedFile] = useState(null);
  const [requestFile, setRequestFile] = useState(null);
  const [requestMedicineName, setRequestMedicineName] = useState("");
  const [requestMessage, setRequestMessage] = useState("");
  const [requestError, setRequestError] = useState("");
  const [requestLoading, setRequestLoading] = useState(false);
  const [selectedPharmacy, setSelectedPharmacy] = useState(null);
  const [prescriptions, setPrescriptions] = useState([]);
  const [prescriptionLoading, setPrescriptionLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [prescriptionMessage, setPrescriptionMessage] = useState("");
  const [prescriptionError, setPrescriptionError] = useState("");
  const [resubmittingPrescription, setResubmittingPrescription] =
    useState(null);
  const [viewingPrescriptionId, setViewingPrescriptionId] = useState(null);

  // Cart and Checkout
  const [cart, setCart] = useState([]);
  const [showCheckout, setShowCheckout] = useState(false);
  const [pendingPaymentOrderId, setPendingPaymentOrderId] = useState(null);
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [checkoutAddressLoading, setCheckoutAddressLoading] = useState(false);
  const [orderLoading, setOrderLoading] = useState(false);
  const [orderMessage, setOrderMessage] = useState("");
  const [orderError, setOrderError] = useState("");

  const getToken = () => localStorage.getItem("token");

  // Read logged-in user
  useEffect(() => {
    try {
      const savedUser = localStorage.getItem("user");
      setUser(savedUser ? JSON.parse(savedUser) : null);
    } catch {
      setUser(null);
    }
  }, []);

  // Fetch patient profile
  const fetchProfile = async () => {
    try {
      setProfileLoading(true);
      setProfileError("");
      setProfileMessage("");

      const response = await fetch(`${BASE_URL}/auth/profile`, {
        headers: {
          Authorization: `Bearer ${getToken()}`,
        },
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to load profile.");
      }

      setProfile({
        name: data.user.name || "",
        email: data.user.email || "",
        phone: data.user.phone || "",
        address: data.user.address || "",
      });
    } catch (error) {
      setProfileError(error.message);
    } finally {
      setProfileLoading(false);
    }
  };

  // Update patient profile
  const handleUpdateProfile = async (event) => {
    event.preventDefault();

    setProfileError("");
    setProfileMessage("");

    try {
      setProfileSaving(true);

      const response = await fetch(`${BASE_URL}/auth/profile`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${getToken()}`,
        },
        body: JSON.stringify({
          name: profile.name,
          phone: profile.phone,
          address: profile.address,
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to update profile.");
      }

      setProfile({
        name: data.user.name || "",
        email: data.user.email || "",
        phone: data.user.phone || "",
        address: data.user.address || "",
      });

      setUser((previous) => ({
        ...previous,
        name: data.user.name,
      }));

      const savedUser = JSON.parse(localStorage.getItem("user") || "{}");

      localStorage.setItem(
        "user",
        JSON.stringify({
          ...savedUser,
          name: data.user.name,
        })
      );

      setProfileEditing(false);
      setProfileMessage("Profile updated successfully!");
    } catch (error) {
      setProfileError(error.message);
    } finally {
      setProfileSaving(false);
    }
  };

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

  // View uploaded prescription securely
  const handleViewPrescription = async (prescriptionId) => {
    setPrescriptionError("");

    const token = getToken();

    if (!token) {
      setPrescriptionError("Please log in again.");
      return;
    }

    const newTab = window.open("", "_blank");

    if (!newTab) {
      setPrescriptionError(
        "Your browser blocked the new tab. Please allow pop-ups and try again."
      );
      return;
    }

    try {
      setViewingPrescriptionId(prescriptionId);

      const response = await fetch(
        `${PRESCRIPTION_URL}/${prescriptionId}/file`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (!response.ok) {
        let message = "Unable to open prescription document.";

        try {
          const data = await response.json();
          message = data.message || message;
        } catch {
          // Keep default message
        }

        throw new Error(message);
      }

      const blob = await response.blob();

      if (
        !["application/pdf", "image/jpeg", "image/png"].includes(blob.type)
      ) {
        throw new Error("The server returned an unsupported file type.");
      }

      const fileUrl = URL.createObjectURL(blob);
      newTab.location.href = fileUrl;

      setTimeout(() => URL.revokeObjectURL(fileUrl), 60000);
    } catch (err) {
      newTab.close();
      setPrescriptionError(err.message);
    } finally {
      setViewingPrescriptionId(null);
    }
  };

  // Fetch patient orders
  const fetchOrders = async () => {
    setOrdersLoading(true);
    setOrdersError("");

    try {
      const token = getToken();

      if (!token) {
        throw new Error("Please log in again.");
      }

      const response = await fetch(`${BASE_URL}/orders/my`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to load orders.");
      }

      setOrders(data.orders || []);
    } catch (error) {
      setOrdersError(error.message);
    } finally {
      setOrdersLoading(false);
    }
  };

  // Fetch notifications
  const fetchNotifications = async () => {
    try {
      setNotificationsLoading(true);

      const token = getToken();

      if (!token) {
        throw new Error("Please log in again.");
      }

      const response = await fetch(
        `${BASE_URL}/orders/notifications/my`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Failed to fetch notifications.");
      }

      setNotifications(data.notifications || []);
    } catch (error) {
      console.error("Notification error:", error);
    } finally {
      setNotificationsLoading(false);
    }
  };

  // Mark notification as read
  const markNotificationAsRead = async (notificationId) => {
    try {
      const response = await fetch(
        `${BASE_URL}/orders/notifications/${notificationId}/read`,
        {
          method: "PATCH",
          headers: {
            Authorization: `Bearer ${getToken()}`,
          },
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Failed to mark notification as read.");
      }

      setNotifications((previous) =>
        previous.map((notification) =>
          notification._id === notificationId
            ? { ...notification, isRead: true }
            : notification
        )
      );
    } catch (error) {
      console.error("Mark notification error:", error);
    }
  };

  // Automatically refresh orders every 15 seconds
  useEffect(() => {
    if (!showOrders) return;

    const intervalId = setInterval(fetchOrders, 15000);

    return () => clearInterval(intervalId);
  }, [showOrders]);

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

  // Start prescription correction
  const handleStartResubmission = (prescription) => {
    setResubmittingPrescription(prescription);
    setSelectedFile(null);
    setPrescriptionMessage("");
    setPrescriptionError("");

    const pharmacy = prescription.pharmacy;

    if (!pharmacy?._id) {
      setPrescriptionError(
        "Pharmacy information is unavailable. Please refresh your prescription history."
      );
      setResubmittingPrescription(null);
      return;
    }

    setSelectedPharmacy({
      id: pharmacy._id,
      name: pharmacy.pharmacyName,
      address: pharmacy.address || "",
      city: pharmacy.city || "",
      price: 0,
    });

    const fileInput = document.getElementById("prescriptionFile");

    if (fileInput) fileInput.value = "";

    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // Cancel prescription correction
  const handleCancelResubmission = () => {
    setResubmittingPrescription(null);
    setSelectedFile(null);
    setPrescriptionMessage("");
    setPrescriptionError("");

    const fileInput = document.getElementById("prescriptionFile");

    if (fileInput) fileInput.value = "";
  };

  // Add medicine to cart
  const handleAddToCart = (item) => {
    if (!item.isAvailable || item.stockQuantity <= 0) {
      alert("This medicine is currently out of stock.");
      return;
    }

    setCart((previousCart) => {
      const existingItem = previousCart.find(
        (cartItem) =>
          cartItem.medicineId === item.medicine._id &&
          cartItem.pharmacyId === item.pharmacy._id
      );

      if (existingItem) {
        alert("This medicine is already in your cart.");
        return previousCart;
      }

      return [
        ...previousCart,
        {
          medicineId: item.medicine._id,
          medicineName: item.medicine.name,
          pharmacyId: item.pharmacy._id,
          pharmacyName: item.pharmacy.pharmacyName,
          price: item.price,
          quantity: 1,
          stockQuantity: item.stockQuantity,
          prescriptionRequired: item.medicine.prescriptionRequired,
        },
      ];
    });

    alert("Medicine added to cart!");
  };

  // Upload prescription or corrected prescription
  const handleUpload = async (event) => {
    event.preventDefault();

    setPrescriptionMessage("");
    setPrescriptionError("");

    if (!selectedFile) {
      setPrescriptionError("Please select a prescription file.");
      return;
    }

    if (!selectedPharmacy) {
      setPrescriptionError("Please select a pharmacy first.");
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
      formData.append("pharmacyId", selectedPharmacy.id);

      if (resubmittingPrescription) {
        formData.append("resubmittedFrom", resubmittingPrescription._id);
      }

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
        resubmittingPrescription
          ? "Corrected prescription uploaded successfully. Awaiting pharmacy review."
          : "Prescription uploaded successfully. Awaiting review."
      );

      setSelectedFile(null);
      setSelectedPharmacy(null);
      setResubmittingPrescription(null);

      const fileInput = document.getElementById("prescriptionFile");

      if (fileInput) fileInput.value = "";

      await fetchPrescriptions();
    } catch (err) {
      setPrescriptionError(err.message);
    } finally {
      setUploading(false);
    }
  };

  // Request unavailable medicine
  const handleMedicineRequest = async (event) => {
    event.preventDefault();

    setRequestError("");
    setRequestMessage("");

    if (!requestMedicineName.trim()) {
      setRequestError("Please enter the medicine name.");
      return;
    }

    if (!requestFile) {
      setRequestError("Please upload your prescription.");
      return;
    }

    try {
      const token = getToken();

      if (!token) {
        throw new Error("Please log in again.");
      }

      setRequestLoading(true);

      const formData = new FormData();
      formData.append("medicineName", requestMedicineName.trim());
      formData.append("prescription", requestFile);

      const response = await fetch(`${BASE_URL}/medicine-requests`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: formData,
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Request failed.");
      }

      setRequestMessage(
        "Request submitted! Our team aims to update you within 48 hours."
      );

      setRequestMedicineName("");
      setRequestFile(null);
    } catch (err) {
      setRequestError(err.message);
    } finally {
      setRequestLoading(false);
    }
  };

  // Logout
  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/login", { replace: true });
  };

  // Load saved address for checkout
  const loadCheckoutAddress = async () => {
    try {
      setCheckoutAddressLoading(true);
      setOrderError("");

      const response = await fetch(`${BASE_URL}/auth/profile`, {
        headers: {
          Authorization: `Bearer ${getToken()}`,
        },
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Could not load saved address.");
      }

      setDeliveryAddress(data.user.address || "");
    } catch (error) {
      setOrderError(error.message);
    } finally {
      setCheckoutAddressLoading(false);
    }
  };

  // Start Razorpay payment for an existing OncoCare order
  const startRazorpayPayment = async (orderId, token) => {
    const scriptLoaded = await loadRazorpayScript();

    if (!scriptLoaded || !window.Razorpay) {
      throw new Error("Unable to load Razorpay Checkout. Please try again.");
    }

    const response = await fetch(`${BASE_URL}/payments/create-order`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ orderId }),
    });

    const data = await response.json();

    if (!response.ok || !data.success) {
      throw new Error(data.message || "Unable to initialize payment.");
    }

    const options = {
      key: data.key,
      amount: data.order.amount,
      currency: data.order.currency,
      name: "OncoCare",
      description: "Cancer Medicine Order",
      order_id: data.order.id,

      handler: async (paymentResponse) => {
        try {
          const verifyResponse = await fetch(`${BASE_URL}/payments/verify`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({
              orderId,
              razorpay_order_id: paymentResponse.razorpay_order_id,
              razorpay_payment_id: paymentResponse.razorpay_payment_id,
              razorpay_signature: paymentResponse.razorpay_signature,
            }),
          });

          const verifyData = await verifyResponse.json();

          if (!verifyResponse.ok || !verifyData.success) {
            throw new Error(
              verifyData.message || "Payment verification failed."
            );
          }

          setOrderMessage(
            "Payment successful! Your order has been placed and is awaiting pharmacy confirmation."
          );

          setOrderError("");
          setCart([]);
          setDeliveryAddress("");
          setPendingPaymentOrderId(null);
          setShowCheckout(false);

          await fetchOrders();
        } catch (error) {
          setOrderError(error.message);
        }
      },

      modal: {
        ondismiss: () => {
          setOrderError(
            "Payment window closed. Your order is still pending payment. You can retry."
          );
        },
      },

      theme: {
        color: "#2563eb",
      },
    };

    const paymentWindow = new window.Razorpay(options);

    paymentWindow.on("payment.failed", (paymentFailure) => {
      setOrderError(
        paymentFailure.error?.description ||
          "Payment failed. Please try again."
      );
    });

    paymentWindow.open();
  };

  // Place OncoCare order and initiate Razorpay payment
  const handlePlaceOrder = async (event) => {
    event.preventDefault();

    setOrderError("");
    setOrderMessage("");

    if (!pendingPaymentOrderId && cart.length === 0) {
      setOrderError("Your cart is empty.");
      return;
    }

    if (!deliveryAddress.trim()) {
      setOrderError("Please enter your delivery address.");
      return;
    }

    try {
      const token = getToken();

      if (!token) {
        throw new Error("Please log in again.");
      }

      setOrderLoading(true);

      let orderId = pendingPaymentOrderId;

      // Create an OncoCare order only once
      if (!orderId) {
        const response = await fetch(`${BASE_URL}/orders`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            items: cart.map((item) => ({
              medicineId: item.medicineId,
              pharmacyId: item.pharmacyId,
              quantity: item.quantity,
            })),
            deliveryAddress: deliveryAddress.trim(),
          }),
        });

        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(data.message || "Unable to place order.");
        }

        orderId = data.orderId;
        setPendingPaymentOrderId(orderId);
      }

      await startRazorpayPayment(orderId, token);
    } catch (error) {
      setOrderError(error.message);
    } finally {
      setOrderLoading(false);
    }
  };

  const formatPrice = (price) =>
    new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
    }).format(price || 0);

  const formatDate = (date) => new Date(date).toLocaleString("en-IN");

  return (
    <div className="dashboard">
      <header className="dashboard-header">
        <div>
          <h1>Patient Dashboard</h1>
          <p>Welcome, {user?.name || "Patient"}</p>
        </div>

        <div>
          <button
            type="button"
            className="secondary"
            onClick={() => {
              setShowNotifications((previous) => !previous);
              fetchNotifications();
            }}
          >
            Notifications (
            {
              notifications.filter((notification) => !notification.isRead)
                .length
            }
            )
          </button>

          <button type="button" className="secondary" onClick={logout}>
            Logout
          </button>
        </div>
      </header>

      {/* Notifications */}
      {showNotifications && (
        <div className="dashboard-card">
          <h2>My Notifications</h2>

          {notificationsLoading ? (
            <p>Loading notifications...</p>
          ) : notifications.length === 0 ? (
            <p>No notifications yet.</p>
          ) : (
            notifications.map((notification) => (
              <div
                key={notification._id}
                className="notification-item"
                style={{
                  padding: "12px",
                  marginBottom: "10px",
                  borderBottom: "1px solid #ddd",
                  backgroundColor: notification.isRead ? "#ffffff" : "#f0f7ff",
                }}
              >
                <p>{notification.message}</p>
                <small>{formatDate(notification.createdAt)}</small>

                {!notification.isRead && (
                  <button
                    type="button"
                    className="secondary"
                    onClick={() => markNotificationAsRead(notification._id)}
                  >
                    Mark as Read
                  </button>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {/* Dashboard Cards */}
      <div className="dashboard-grid">
        <div className="dashboard-card">
          <h2>My Profile</h2>
          <p>View and manage your personal information.</p>

          <button
            type="button"
            className="secondary"
            onClick={() => {
              const opening = !showProfile;
              setShowProfile(opening);

              if (opening) fetchProfile();

              setShowSearch(false);
              setShowPrescription(false);
              setShowOrders(false);
            }}
          >
            {showProfile ? "Close Profile" : "View My Profile"}
          </button>
        </div>

        <div className="dashboard-card">
          <h2>Find Medicine</h2>
          <p>
            Search medicines and compare pharmacy prices and available stock.
          </p>

          <button
            type="button"
            className="primary"
            onClick={() => {
              setShowSearch((previous) => !previous);
              setShowPrescription(false);
              setShowOrders(false);
              setShowProfile(false);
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
              setShowProfile(false);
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
              if (!showOrders) fetchOrders();

              setShowOrders((previous) => !previous);
              setShowSearch(false);
              setShowPrescription(false);
              setShowProfile(false);
            }}
          >
            {showOrders ? "Close Orders" : "View My Orders"}
          </button>
        </div>
      </div>

      {/* Patient Profile */}
      {showProfile && (
        <section className="dashboard-card medicine-section">
          <h2>My Profile</h2>

          {profileLoading ? (
            <p>Loading profile...</p>
          ) : (
            <form onSubmit={handleUpdateProfile}>
              <label>Full Name</label>
              <input
                type="text"
                value={profile.name}
                disabled={!profileEditing}
                onChange={(event) =>
                  setProfile({ ...profile, name: event.target.value })
                }
                required
                maxLength={100}
              />

              <label>Email Address</label>
              <input type="email" value={profile.email} disabled />

              <label>Phone Number</label>
              <input
                type="tel"
                value={profile.phone}
                disabled={!profileEditing}
                onChange={(event) =>
                  setProfile({ ...profile, phone: event.target.value })
                }
                maxLength={20}
              />

              <label>Delivery Address</label>
              <textarea
                value={profile.address}
                disabled={!profileEditing}
                onChange={(event) =>
                  setProfile({ ...profile, address: event.target.value })
                }
                rows={4}
                maxLength={300}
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
                      setProfileMessage("");
                      fetchProfile();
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
            <p role="alert" className="error-message">
              {error}
            </p>
          )}

          {!search.trim() && (
            <p>Enter a medicine name to find available pharmacies.</p>
          )}

          {search.trim() && !loading && !error && results.length === 0 && (
            <p>
              No pharmacies currently have matching medicines in available
              stock.
            </p>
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
                    <p>
                      <strong>Generic:</strong> {item.medicine.genericName}
                    </p>
                  )}

                  {item.medicine?.brandName && (
                    <p>
                      <strong>Brand:</strong> {item.medicine.brandName}
                    </p>
                  )}

                  {item.medicine?.strength && (
                    <p>
                      <strong>Strength:</strong> {item.medicine.strength}
                    </p>
                  )}

                  {item.medicine?.dosageForm && (
                    <p>
                      <strong>Form:</strong> {item.medicine.dosageForm}
                    </p>
                  )}

                  <hr />

                  <h4>Pharmacy Details</h4>

                  <p>
                    <strong>Name:</strong> {item.pharmacy?.pharmacyName}
                  </p>
                  <p>
                    <strong>Address:</strong>{" "}
                    {item.pharmacy?.address || "Not provided"}
                  </p>
                  <p>
                    <strong>City:</strong>{" "}
                    {item.pharmacy?.city || "Not provided"}
                  </p>
                  <p>
                    <strong>Verification:</strong>{" "}
                    {item.pharmacy?.verified ? "Verified" : "Not verified"}
                  </p>

                  <hr />

                  <h3>Price: {formatPrice(item.price)}</h3>
                  <p>
                    <strong>Stock:</strong> {item.stockQuantity}
                  </p>

                  <button
                    type="button"
                    className={
                      selectedPharmacy?.id === item.pharmacy?._id
                        ? "primary"
                        : "secondary"
                    }
                    onClick={() =>
                      setSelectedPharmacy({
                        id: item.pharmacy._id,
                        name: item.pharmacy.pharmacyName,
                        address: item.pharmacy.address,
                        city: item.pharmacy.city,
                        price: item.price,
                      })
                    }
                  >
                    {selectedPharmacy?.id === item.pharmacy?._id
                      ? "Selected Pharmacy"
                      : "Choose This Pharmacy"}
                  </button>

                  <button
                    type="button"
                    className="primary"
                    onClick={() => handleAddToCart(item)}
                    disabled={!item.isAvailable || item.stockQuantity <= 0}
                  >
                    Add to Cart
                  </button>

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

          {!loading && !error && search.trim() && results.length === 0 && (
            <div className="dashboard-card">
              <h3>Medicine Not Available</h3>
              <p>
                This medicine is currently not available in our listed
                pharmacies. Submit your prescription and our team aims to
                update you within 48 hours.
              </p>

              <form
                className="medicine-request-form"
                onSubmit={handleMedicineRequest}
              >
                <label>Medicine Name</label>
                <input
                  type="text"
                  value={requestMedicineName}
                  onChange={(event) =>
                    setRequestMedicineName(event.target.value)
                  }
                  placeholder="Enter medicine name"
                  required
                />

                <label>Upload Prescription (PDF, JPG or PNG)</label>
                <input
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png"
                  onChange={(event) =>
                    setRequestFile(event.target.files[0] || null)
                  }
                  required
                />

                {requestError && (
                  <p className="error-message">{requestError}</p>
                )}

                {requestMessage && (
                  <p className="success-message">{requestMessage}</p>
                )}

                <button type="submit" disabled={requestLoading}>
                  {requestLoading
                    ? "Submitting..."
                    : "Submit Medicine Request"}
                </button>
              </form>
            </div>
          )}

          <p className="medicine-disclaimer">
            Availability and prices are based on pharmacy inventory records
            and may change. Prescription medicines must be dispensed only
            after appropriate prescription verification.
          </p>
        </section>
      )}

      {/* Shopping Cart */}
      <section className="dashboard-card medicine-section">
        <h2>My Shopping Cart ({cart.length})</h2>

        {cart.length === 0 ? (
          <p>Your cart is empty. Search and add medicines to get started.</p>
        ) : (
          <>
            {cart.map((item) => (
              <article
                className="medicine-card"
                key={`${item.medicineId}-${item.pharmacyId}`}
              >
                <h3>{item.medicineName}</h3>

                <p>
                  <strong>Pharmacy:</strong> {item.pharmacyName}
                </p>
                <p>
                  <strong>Price:</strong> {formatPrice(item.price)}
                </p>

                <div className="quantity-controls">
                  <strong>Quantity:</strong>

                  <button
                    type="button"
                    disabled={item.quantity <= 1}
                    onClick={() =>
                      setCart((previous) =>
                        previous.map((cartItem) =>
                          cartItem.medicineId === item.medicineId &&
                          cartItem.pharmacyId === item.pharmacyId
                            ? {
                                ...cartItem,
                                quantity: cartItem.quantity - 1,
                              }
                            : cartItem
                        )
                      )
                    }
                  >
                    -
                  </button>

                  <span>{item.quantity}</span>

                  <button
                    type="button"
                    disabled={item.quantity >= item.stockQuantity}
                    onClick={() =>
                      setCart((previous) =>
                        previous.map((cartItem) =>
                          cartItem.medicineId === item.medicineId &&
                          cartItem.pharmacyId === item.pharmacyId
                            ? {
                                ...cartItem,
                                quantity: cartItem.quantity + 1,
                              }
                            : cartItem
                        )
                      )
                    }
                  >
                    +
                  </button>
                </div>

                <p>
                  <strong>Subtotal:</strong>{" "}
                  {formatPrice(item.price * item.quantity)}
                </p>

                <button
                  type="button"
                  onClick={() =>
                    setCart((previous) =>
                      previous.filter(
                        (cartItem) =>
                          !(
                            cartItem.medicineId === item.medicineId &&
                            cartItem.pharmacyId === item.pharmacyId
                          )
                      )
                    )
                  }
                >
                  Remove
                </button>
              </article>
            ))}

            <h3>
              Total:{" "}
              {formatPrice(
                cart.reduce(
                  (total, item) => total + item.price * item.quantity,
                  0
                )
              )}
            </h3>

            <button
              type="button"
              className="primary"
              onClick={() => {
                setShowCheckout(true);
                loadCheckoutAddress();
              }}
            >
              Proceed to Checkout
            </button>

            {showCheckout && (
              <div className="dashboard-card checkout-panel">
                <h2>Checkout</h2>

                {checkoutAddressLoading && (
                  <p>Loading your saved delivery address...</p>
                )}

                {pendingPaymentOrderId && (
                  <p>
                    You have an unpaid order. Retry the payment to complete it.
                  </p>
                )}

                <form className="checkout-form" onSubmit={handlePlaceOrder}>
                  <label>Delivery Address</label>

                  <textarea
                    value={deliveryAddress}
                    onChange={(event) =>
                      setDeliveryAddress(event.target.value)
                    }
                    placeholder="Enter your complete delivery address"
                    required
                    rows={4}
                  />

                  {orderError && (
                    <p className="error-message">{orderError}</p>
                  )}

                  {orderMessage && (
                    <p className="success-message">{orderMessage}</p>
                  )}

                  <div className="checkout-actions">
                    <button
                      type="submit"
                      className="primary"
                      disabled={
                        orderLoading ||
                        (!pendingPaymentOrderId && cart.length === 0) ||
                        !deliveryAddress.trim()
                      }
                    >
                      {orderLoading
                        ? "Opening Payment..."
                        : pendingPaymentOrderId
                          ? "Retry Payment"
                          : "Pay Now"}
                    </button>

                    <button
                      type="button"
                      className="secondary"
                      onClick={() => setShowCheckout(false)}
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              </div>
            )}
          </>
        )}
      </section>

      {/* Prescription Upload and History */}
      {showPrescription && (
        <section className="dashboard-card medicine-section">
          <h2>
            {resubmittingPrescription
              ? "Upload Corrected Prescription"
              : "Upload Prescription"}
          </h2>

          {resubmittingPrescription && (
            <div className="dashboard-card">
              <h3>Correcting Rejected Prescription</h3>

              <p>
                <strong>Previous File:</strong>{" "}
                {resubmittingPrescription.fileName}
              </p>

              <p>
                <strong>Pharmacy:</strong>{" "}
                {resubmittingPrescription.pharmacy?.pharmacyName ||
                  "Assigned pharmacy"}
              </p>

              <p>
                Your corrected file will be submitted to the same pharmacy.
                Your previous rejected prescription will remain in your history.
              </p>

              <button
                type="button"
                className="secondary"
                onClick={handleCancelResubmission}
                disabled={uploading}
              >
                Cancel Re-upload
              </button>
            </div>
          )}

          {selectedPharmacy ? (
            <div className="dashboard-card">
              <h3>Selected Pharmacy</h3>

              <p>
                <strong>Name:</strong> {selectedPharmacy.name}
              </p>
              <p>
                <strong>Address:</strong> {selectedPharmacy.address}
              </p>
              <p>
                <strong>City:</strong> {selectedPharmacy.city}
              </p>

              {!resubmittingPrescription && (
                <p>
                  <strong>Price:</strong>{" "}
                  {formatPrice(selectedPharmacy.price)}
                </p>
              )}
            </div>
          ) : (
            <p className="error-message">
              Please search for a medicine and select a pharmacy first.
            </p>
          )}

          <p>
            Upload your doctor's prescription for review. Accepted formats:
            PDF, JPG and PNG. Maximum size: 5 MB.
          </p>

          <form className="prescription-upload-form" onSubmit={handleUpload}>
            <input
              id="prescriptionFile"
              type="file"
              accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
              onChange={handleFileChange}
            />

            {selectedFile && <p>Selected file: {selectedFile.name}</p>}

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
              disabled={uploading || !selectedFile || !selectedPharmacy}
            >
              {uploading
                ? "Uploading..."
                : resubmittingPrescription
                  ? "Submit Corrected Prescription"
                  : "Upload Prescription"}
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
              {prescriptions.map((prescription) => {
                const alreadyResubmitted = prescriptions.some(
                  (item) =>
                    item.resubmittedFrom === prescription._id ||
                    item.resubmittedFrom?._id === prescription._id
                );

                return (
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
                      <strong>Pharmacy:</strong>{" "}
                      {prescription.pharmacy?.pharmacyName ||
                        "Assigned pharmacy"}
                    </p>

                    <p>
                      <strong>Status:</strong>{" "}
                      <span
                        className={`prescription-status status-${prescription.status}`}
                      >
                        {prescription.status?.toUpperCase()}
                      </span>
                    </p>

                    {prescription.status === "pending" && (
                      <p>Your prescription is waiting for pharmacy review.</p>
                    )}

                    {prescription.status === "approved" && (
                      <p>
                        Your prescription has been approved by the pharmacy.
                      </p>
                    )}

                    {prescription.status === "rejected" && (
                      <p>
                        Your prescription was rejected. Please check the review
                        note.
                      </p>
                    )}

                    {prescription.reviewNote && (
                      <p>
                        <strong>Pharmacy Review Note:</strong>{" "}
                        {prescription.reviewNote}
                      </p>
                    )}

                    {prescription.reviewedAt && (
                      <p>
                        <strong>Reviewed On:</strong>{" "}
                        {formatDate(prescription.reviewedAt)}
                      </p>
                    )}

                    {prescription.resubmittedFrom && (
                      <p>
                        <strong>Correction:</strong> This prescription was
                        submitted as a correction.
                      </p>
                    )}

                    <button
                      type="button"
                      className="secondary"
                      onClick={() =>
                        handleViewPrescription(prescription._id)
                      }
                      disabled={
                        viewingPrescriptionId === prescription._id
                      }
                    >
                      {viewingPrescriptionId === prescription._id
                        ? "Opening Document..."
                        : "View Prescription Document"}
                    </button>

                    {prescription.status === "rejected" &&
                      !alreadyResubmitted && (
                        <button
                          type="button"
                          className="primary"
                          onClick={() =>
                            handleStartResubmission(prescription)
                          }
                          disabled={uploading}
                        >
                          Re-upload Corrected Prescription
                        </button>
                      )}

                    {prescription.status === "rejected" &&
                      alreadyResubmitted && (
                        <p>
                          A corrected prescription has already been submitted
                          for this record.
                        </p>
                      )}
                  </article>
                );
              })}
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

      {/* Orders and Live Tracking */}
      {showOrders && (
        <section className="dashboard-card medicine-section">
          <h2>My Order History</h2>

          {ordersLoading && <p>Loading your orders...</p>}

          {ordersError && (
            <p className="error-message">{ordersError}</p>
          )}

          {!ordersLoading && !ordersError && orders.length === 0 && (
            <p>You have not placed any orders yet.</p>
          )}

          {!ordersLoading && !ordersError && orders.length > 0 && (
            <div className="medicine-grid">
              {orders.map((order) => {
                const trackingSteps = [
                  "pending",
                  "confirmed",
                  "processing",
                  "shipped",
                  "delivered",
                ];

                const currentIndex = trackingSteps.indexOf(order.status);

                const history = [...(order.trackingHistory || [])].sort(
                  (a, b) =>
                    new Date(b.updatedAt) - new Date(a.updatedAt)
                );

                const statusMessages = {
                  pending: "Your order has been placed successfully.",
                  confirmed: "Your order has been confirmed by the pharmacy.",
                  processing: "Your order is now being prepared.",
                  shipped: "Your order has been shipped.",
                  delivered: "Your order has been delivered.",
                  cancelled: "Your order has been cancelled.",
                };

                const getHistoryEntry = (step) =>
                  history.find((entry) => entry.status === step);

                return (
                  <article className="medicine-card" key={order._id}>
                    <h3>Order #{order._id.slice(-6).toUpperCase()}</h3>

                    <p>
                      <strong>Order Date:</strong>{" "}
                      {formatDate(order.createdAt)}
                    </p>

                   
<div className="payment-details">
  <h4>Payment Details</h4>
{order.paymentStatus === "pending" &&
  order.status !== "cancelled" && (
    <button
      onClick={() =>
        startRazorpayPayment(
          order._id,
          localStorage.getItem("token")
        )
      }
    >
      Pay Now
    </button>
  )}
  <p>
    <strong>Payment Method:</strong>{" "}
    {(order.paymentMethod || "razorpay").toUpperCase()}
  </p>

  <p>
    <strong>Payment Status:</strong>{" "}
    <span
      className={`payment-status status-${order.paymentStatus || "pending"}`}
      style={{
        fontWeight: "bold",
        color:
          order.paymentStatus === "paid"
            ? "green"
            : order.paymentStatus === "failed"
              ? "red"
              : order.paymentStatus === "refunded"
                ? "orange"
                : "#b7791f",
      }}
    >
      {order.paymentStatus === "paid"
        ? "PAYMENT SUCCESSFUL"
        : order.paymentStatus === "failed"
          ? "PAYMENT FAILED"
          : order.paymentStatus === "refunded"
            ? "PAYMENT REFUNDED"
            : "PAYMENT PENDING"}
    </span>
  </p>

  {order.razorpayPaymentId && (
    <p>
      <strong>Payment ID:</strong>{" "}
      {order.razorpayPaymentId}
    </p>
  )}

  {order.paymentStatus === "pending" && (
    <p style={{ color: "#b7791f" }}>
      Payment has not been completed. Your order is awaiting payment.
    </p>
  )}

  {order.paymentStatus === "failed" && (
    <p style={{ color: "red" }}>
      Payment was unsuccessful. Please try again.
    </p>
  )}
</div>

<hr />

                    <p>
                      <strong>Current Status:</strong>{" "}
                      <span
                        className={`order-status status-${order.status}`}
                      >
                        {order.status?.toUpperCase()}
                      </span>
                    </p>

                    <hr />

                    <h4>Order Tracking Timeline</h4>

                    {order.status === "cancelled" ? (
                      <div
                        style={{
                          padding: "12px",
                          backgroundColor: "#fef2f2",
                          borderLeft: "4px solid #dc2626",
                          color: "#b91c1c",
                        }}
                      >
                        <strong>ORDER CANCELLED</strong>
                        <p>
                          {getHistoryEntry("cancelled")?.message ||
                            statusMessages.cancelled}
                        </p>
                        <small>
                          {getHistoryEntry("cancelled")
                            ? formatDate(
                                getHistoryEntry("cancelled").updatedAt
                              )
                            : formatDate(order.updatedAt)}
                        </small>
                      </div>
                    ) : (
                      <div className="order-tracking">
                        {trackingSteps.map((step, index) => {
                          const historyEntry = getHistoryEntry(step);
                          const completed =
                            currentIndex !== -1 && index <= currentIndex;
                          const isCurrent = index === currentIndex;

                          return (
                            <div
                              key={step}
                              className={`tracking-step ${
                                completed ? "completed" : ""
                              } ${isCurrent ? "current" : ""}`}
                              style={{
                                display: "flex",
                                alignItems: "flex-start",
                                gap: "12px",
                                marginBottom: "18px",
                              }}
                            >
                              <span
                                className="tracking-dot"
                                style={{
                                  width: "13px",
                                  height: "13px",
                                  minWidth: "13px",
                                  borderRadius: "50%",
                                  backgroundColor: completed
                                    ? "#16a34a"
                                    : "#d1d5db",
                                  marginTop: "4px",
                                }}
                              />

                              <div>
                                <strong
                                  style={{
                                    color: completed ? "#15803d" : "#888",
                                  }}
                                >
                                  {step.charAt(0).toUpperCase() +
                                    step.slice(1)}
                                  {isCurrent ? " (Current)" : ""}
                                </strong>

                                {historyEntry ? (
                                  <>
                                    <p style={{ margin: "4px 0" }}>
                                      {historyEntry.message}
                                    </p>
                                    <small>
                                      {formatDate(historyEntry.updatedAt)}
                                    </small>
                                  </>
                                ) : isCurrent ? (
                                  <>
                                    <p style={{ margin: "4px 0" }}>
                                      {statusMessages[step]}
                                    </p>
                                    <small>
                                      {formatDate(order.updatedAt)}
                                    </small>
                                  </>
                                ) : (
                                  <p
                                    style={{
                                      margin: "4px 0",
                                      color: "#888",
                                    }}
                                  >
                                    Awaiting update
                                  </p>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}

                    <hr />

                    <h4>Tracking Activity</h4>

                    {history.length === 0 ? (
                      <p>No tracking activity available.</p>
                    ) : (
                      history.map((entry, index) => (
                        <div
                          key={`${entry.status}-${index}`}
                          style={{
                            padding: "10px",
                            marginBottom: "8px",
                            borderLeft: "3px solid #16a34a",
                            backgroundColor: "#f8fafc",
                          }}
                        >
                          <strong>{entry.status?.toUpperCase()}</strong>
                          <p style={{ margin: "5px 0" }}>
                            {entry.message}
                          </p>
                          <small>{formatDate(entry.updatedAt)}</small>
                        </div>
                      ))
                    )}

                    <hr />

                    <h4>Ordered Medicines</h4>

                    {order.items.map((item, index) => (
                      <div key={index}>
                        <p>
                          <strong>Medicine:</strong>{" "}
                          {item.medicine?.name || "Medicine"}
                        </p>
                        <p>
                          <strong>Pharmacy:</strong>{" "}
                          {item.pharmacy?.pharmacyName || "Pharmacy"}
                        </p>
                        <p>
                          <strong>Quantity:</strong> {item.quantity}
                        </p>
                        <p>
                          <strong>Subtotal:</strong>{" "}
                          {formatPrice(item.subtotal)}
                        </p>
                      </div>
                    ))}

                    <hr />

                    <h3>Total: {formatPrice(order.totalAmount)}</h3>

                    <p>
                      <strong>Delivery Address:</strong>{" "}
                      {order.deliveryAddress}
                    </p>
                  </article>
                );
              })}
            </div>
          )}

          <button
            type="button"
            className="secondary"
            onClick={fetchOrders}
            disabled={ordersLoading}
          >
            Refresh Order History
          </button>
        </section>
      )}
    </div>
  );
}

export default PatientDashboard;

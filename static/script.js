document.addEventListener("DOMContentLoaded", () => {


    // Close any open card menu when clicking elsewhere on the page
    document.addEventListener("click", () => {
      document.querySelectorAll(".card-menu-dropdown.open").forEach(d => d.classList.remove("open"));
    });


    function showToast(message, type = "success") {
      const container = document.getElementById("toastContainer");
      const toast = document.createElement("div");
      toast.className = `toast ${type}`;
      toast.textContent = message;
      container.appendChild(toast);
      setTimeout(() => toast.remove(), 3500);
    }


    function validateBookingForm() {
      const firstName = document.getElementById("firstName").value.trim();
      const lastName = document.getElementById("lastName").value.trim();
      const phone = document.getElementById("ph_no").value.trim();
      const roomRaw = document.getElementById("room_no").value;
      const roomNo = parseInt(roomRaw);
      const ckin = document.getElementById("ckin_date").value;
      const ckout = document.getElementById("ckout_date").value;

      if (!firstName || !lastName) {
        showToast("Please enter both first and last name.", "error");
        return false;
      }
      if (!/^\d{10}$/.test(phone)) {
        showToast("Phone number must be exactly 10 digits.", "error");
        return false;
      }
      if (!currentRooms.map(r => r.room_no).includes(roomNo)) {
        showToast(`Room ${roomRaw || "—"} doesn't exist. Valid rooms: ${currentRooms.map(r => r.room_no).join(", ")}.`, "error");
        return false;
      }
      if (!ckin || !ckout) {
        showToast("Please select both check-in and check-out dates.", "error");
        return false;
      }
      if (ckout <= ckin) {
        showToast("Check-out date must be after the check-in date.", "error");
        return false;
      }
      return true;
    }


    // --- TAB NAVIGATION LOGIC ---
    const tabBtns = document.querySelectorAll('.side-tab');
    const tabContents = document.querySelectorAll('.tab-content');

    function switchTab(target) {
      tabBtns.forEach(b => b.classList.remove('active'));
      tabContents.forEach(c => c.classList.remove('active'));

      document.querySelector(`.side-tab[data-tab="${target}"]`).classList.add('active');
      document.getElementById(target).classList.add('active');

      if (target === 'bookings-section') loadBookings();
    }

    tabBtns.forEach(btn => {
      btn.addEventListener('click', () => switchTab(btn.getAttribute('data-tab')));
    });


  // --- 3. MODAL LOGIC & CHECK-IN BUTTONS ---
  const modal = document.getElementById("bookingModal");
  const closeModalBtn = document.getElementById("closeModal");
  const roomInput = document.getElementById("room_no");


  if (closeModalBtn) {
    closeModalBtn.addEventListener("click", () => {
      modal.style.display = "none";
    });
  }

  window.addEventListener("click", (e) => {
    if (e.target === modal) {
      modal.style.display = "none";
    }
  });
  // --- ROOM MANAGEMENT (view, add, delete) ---
   let currentRooms = [];

   async function fetchRooms() {
      try {
        const res = await fetch("/app/rooms-details");
        const data = await res.json();
        currentRooms = data.rooms || [];
        populateRoomSelect();
        renderRoomCards(currentRooms);
      } catch (err) {
        console.error("Fetch rooms error:", err);
        showToast("Could not load rooms from the server.", "error");
      }
    }

   function getSlideImages(roomType) {
      const type = (roomType || "").toLowerCase();
      if (type.includes("double")) return ["double1.jpg", "double2.jpg", "double3.jpg"];
      return ["single1.jpg", "single2.jpg", "single3.jpg"];
   }

    function renderRoomCards(rooms) {
      const container = document.getElementById("roomCardsContainer");
      container.innerHTML = "";

      if (rooms.length === 0) {
        container.innerHTML = `<p class="empty-state">No rooms added yet. Use the form above to add one.</p>`;
        return;
    }

  rooms.forEach(room => {
    const images = getSlideImages(room.room_type);
    const card = document.createElement("div");
    card.className = "box";
    card.innerHTML = `
      <div class="card-menu">
        <button type="button" class="card-menu-btn" aria-label="Room options">
          <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor">
            <circle cx="12" cy="5" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="12" cy="19" r="2"/>
          </svg>
        </button>
        <div class="card-menu-dropdown">
          <button type="button" class="delete-room-btn" data-room="${room.room_no}">Remove Room</button>
        </div>
      </div>
      <div class="slideshow">
        <img src="/static/room_pics/${images[0]}" class="slide active">
        <img src="/static/room_pics/${images[1]}" class="slide">
        <img src="/static/room_pics/${images[2]}" class="slide">
        <div class="slide-dots">
          <span class="dot active"></span>
          <span class="dot"></span>
          <span class="dot"></span>
        </div>
      </div>
      <p class="center">Room ${room.room_no} (${room.room_type})</p>
      <ul>
        <li><strong>Room No:</strong> ${room.room_no}</li>
        <li><strong>Type:</strong> ${room.room_type}</li>
        <li><strong>Floor:</strong> ${room.floor}</li>
        <li><strong>Price:</strong> ₹${Number(room.room_price).toLocaleString('en-IN')} / night</li>
      </ul>
      <div class="card-actions">
        <button type="button" class="ckin-btn" data-room="${room.room_no}">CHECK-IN</button>
      </div>
    `;
    container.appendChild(card);
  });

  initSlideshows();
  attachRoomCardListeners();
  }

   function initSlideshows() {
      document.querySelectorAll('.slideshow').forEach(slideshow => {
        const slides = slideshow.querySelectorAll('.slide');
        const dots = slideshow.querySelectorAll('.dot');
        let currentIndex = 0;
        let intervalId;

        function goToSlide(index) {
          slides[currentIndex].classList.remove('active');
          dots[currentIndex]?.classList.remove('active');
          currentIndex = index;
          slides[currentIndex].classList.add('active');
          dots[currentIndex]?.classList.add('active');
        }

        function startAutoRotate() {
          intervalId = setInterval(() => goToSlide((currentIndex + 1) % slides.length), 3500);
        }

        if (slides.length > 0) startAutoRotate();

        dots.forEach((dot, i) => {
          dot.addEventListener('click', () => {
            clearInterval(intervalId);
            goToSlide(i);
            startAutoRotate();
          });
        });
      });
   }

    function attachRoomCardListeners() {
      document.querySelectorAll(".ckin-btn").forEach(btn => {
        btn.addEventListener("click", () => {
          const roomNo = btn.dataset.room;
          modal.style.display = "block";
          if (roomInput) {
            roomInput.value = roomNo;
            updateRoomDetailReadout();
          }
        });
      });

      document.querySelectorAll(".card-menu-btn").forEach(btn => {
        btn.addEventListener("click", (e) => {
          e.stopPropagation();
          const dropdown = btn.nextElementSibling;
          document.querySelectorAll(".card-menu-dropdown.open").forEach(d => {
            if (d !== dropdown) d.classList.remove("open");
          });
          dropdown.classList.toggle("open");
        });
      });

      document.querySelectorAll(".delete-room-btn").forEach(btn => {
        btn.addEventListener("click", () => {
          const roomNo = btn.dataset.room;
          if (confirm(`Remove Room ${roomNo}? This cannot be undone.`)) {
            deleteRoom(roomNo);
          }
        });
      });
    }


    async function deleteRoom(roomNo) {
      try {
        const res = await fetch(`/app/delete-room/${roomNo}`, { method: "DELETE" });
        const data = await res.json();
        if (res.ok) {
          showToast(data.message || `Room ${roomNo} removed.`, "success");
          fetchRooms();
        } else {
          showToast(data.detail || "Could not remove room.", "error");
        }
      } catch (err) {
        console.error("Delete room error:", err);
        showToast("Failed to remove room.", "error");
      }
    }

    function populateRoomSelect() {
      const select = document.getElementById("room_no");
      const selected = select.value;
      select.innerHTML = `<option value="" disabled ${!selected ? "selected" : ""}>Select a room</option>`;
      currentRooms.forEach(r => {
        const opt = document.createElement("option");
        opt.value = r.room_no;
        opt.textContent = `Room ${r.room_no} (${r.room_type})`;
        select.appendChild(opt);
      });
      if (selected) select.value = selected;
    }

    function updateRoomDetailReadout() {
      const select = document.getElementById("room_no");
      const room = currentRooms.find(r => r.room_no === parseInt(select.value));
      const floorField = document.getElementById("selected_room_floor");
      const priceField = document.getElementById("selected_room_price");

      if (room) {
        floorField.value = room.floor;
        priceField.value = `₹${Number(room.room_price).toLocaleString('en-IN')}`;
      } else {
        floorField.value = "";
        priceField.value = "";
      }
    }

document.getElementById("room_no").addEventListener("change", updateRoomDetailReadout);

    const AddRoomForm = document.getElementById("AddRoomForm");
    AddRoomForm.addEventListener("submit", async (event) => {
      event.preventDefault();

  const roomNo = parseInt(document.getElementById("new_room_no").value);
  const roomType = document.getElementById("new_room_type").value;
  const floor = parseInt(document.getElementById("new_floor").value);
  const roomPrice = parseInt(document.getElementById("new_room_price").value);

  if (!roomNo || roomNo <= 0) return showToast("Please enter a valid room number.", "error");
  if (!roomType) return showToast("Please select a room type.", "error");
  if (isNaN(floor) || floor < 0) return showToast("Please enter a valid floor number.", "error");
  if (!roomPrice || roomPrice <= 0) return showToast("Please enter a valid price.", "error");
  if (currentRooms.some(r => r.room_no === roomNo)) return showToast(`Room ${roomNo} already exists.`, "error");

  try {
    const res = await fetch("/app/add-rooms", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ room_no: roomNo, room_type: roomType, floor: floor, room_price: roomPrice })
    });
    const data = await res.json();

    if (res.ok) {
      showToast(`Room ${roomNo} added successfully.`, "success");
      AddRoomForm.reset();
      fetchRooms();
    } else {
      showToast(data.detail || "Could not add room.", "error");
    }
  } catch (err) {
    console.error("Add room error:", err);
    showToast("Failed to add room.", "error");
  }
  });

  fetchRooms(); // initial load



  // --- 4. FASTAPI API INTEGRATIONS ---
  const BookingForm = document.getElementById("BookingForm");

  // Create Booking Endpoint: POST /app/add-bookings
  BookingForm.addEventListener("submit", async (event) => {
      event.preventDefault();
      if (!validateBookingForm()) return;

      const BookingData = {
        first_name: document.getElementById("firstName").value,
        last_name: document.getElementById("lastName").value,
        phone_no: document.getElementById("ph_no").value,
        room_no: parseInt(document.getElementById("room_no").value),
        check_in: document.getElementById("ckin_date").value,
        check_out: document.getElementById("ckout_date").value
      };

      try {
        const response = await fetch("/app/add-bookings", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(BookingData)
        });
        const result = await response.json();

        if (response.ok) {
          showToast("Booking confirmed for " + BookingData.first_name + "!", "success");
          BookingForm.reset();
          modal.style.display = "none";
        } else {
          showToast(result.detail || "Failed to add booking.", "error");
        }
      } catch (err) {
        console.error("Booking error:", err);
        showToast("Could not reach the server. Please try again.", "error");
      }
  });

  // Fetch All Bookings: GET /app/bookings-details
  async function loadBookings() {
    try {
      const res = await fetch("/app/bookings-details");
      const data = await res.json();
      renderBookingsTable(data.bookings || []);
    } catch (err) {
      console.error("Fetch bookings error:", err);
    }
  }

  // Render Rows in Table
  function renderBookingsTable(bookings) {
    const tbody = document.getElementById("bookingsTableBody");
    tbody.innerHTML = "";

    if (bookings.length === 0) {
      tbody.innerHTML = `<tr><td colspan="7" style="text-align:center;">No active bookings found.</td></tr>`;
      return;
    }

    bookings.forEach(item => {
      const row = document.createElement("tr");
      row.innerHTML = `
        <td>#${item.booking_id}</td>
        <td>${item.first_name} ${item.last_name}</td>
        <td>${item.phone_no}</td>
        <td>Room ${item.room_no}</td>
        <td>${item.check_in || '-'}</td>
        <td>${item.check_out || '-'}</td>
        <td><button class="cancel-action-btn" data-id="${item.booking_id}">Cancel</button></td>
      `;
      tbody.appendChild(row);
    });

    // Attach Cancel Listeners
    document.querySelectorAll(".cancel-action-btn").forEach(btn => {
      btn.addEventListener("click", async (e) => {
        const id = e.target.getAttribute("data-id");
        if (confirm(`Are you sure you want to cancel booking #${id}?`)) {
          await cancelBooking(id);
        }
      });
    });
  }

  // Cancel Booking Endpoint: PATCH /app/delete-booking/{booking_id}
  async function cancelBooking(id) {
    try {
      const res = await fetch(`/app/delete-booking/${id}`, { method: "PATCH" });
      const data = await res.json();
      if (res.ok) {
          showToast(data.message, "success");
          loadBookings();
        } else {
          showToast(data.detail, "error");
        }
    } catch (err) {
        showToast("Failed to cancel booking.", "error");
      }
  }

  // Search Endpoint: GET /app/booking/search-by-name/
  document.getElementById("searchBtn").addEventListener("click", async () => {
    const name = document.getElementById("searchNameInput").value.trim();
    if (!name) return loadBookings();

    try {
      const res = await fetch(`/app/booking/search-by-name/?query_name=${encodeURIComponent(name)}`);
      const data = await res.json();
      renderBookingsTable(data.results || []);
    } catch (err) {
      console.error("Search error:", err);
    }
  });

  document.getElementById("resetSearchBtn").addEventListener("click", () => {
    document.getElementById("searchNameInput").value = "";
    loadBookings();
  });

});
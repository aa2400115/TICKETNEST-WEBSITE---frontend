async function loadStats() {
    const stats = document.getElementById('stats');

    const res = await fetch(`${API}/admin/stats`, {
        method: 'GET',
        credentials: 'include'
    });

    const data = await res.json();

    if (!res.ok) {
        document.getElementById('adminForms').style.display = 'none';
        stats.innerHTML = `${esc(data.message)}. <a href="login.html">Log in as admin</a>`;
        return false;
    }

    const s = data.data;
    stats.innerText = `Users: ${s.users} | Events: ${s.events} | Reservations: ${s.reservations} | Tickets sold: ${s.ticketsSold} | Revenue: EGP ${s.revenue}`;
    return true;
}

async function loadEvents() {
    const list = document.getElementById('eventsList');
    const select = document.getElementById('ticketEvent');

    const res = await fetch(`${API}/events`, {
        method: 'GET',
        credentials: 'include'
    });

    const data = await res.json();

    list.innerHTML = '';
    select.innerHTML = '';

    if (data.data.length === 0) {
        list.innerHTML = '<p class="placeholder">No events yet.</p>';
    }

    data.data.forEach(event => {
        const option = document.createElement('option');
        option.value = event.id;
        option.innerText = event.title;
        select.appendChild(option);

        const card = document.createElement('div');
        card.className = 'trip-card';
        card.innerHTML = `
            <h3>${esc(event.title)}</h3>
            <p>${esc(event.city)} - ${esc(String(new Date(event.eventDate)).slice(0, 21))}</p>
            <p>Seats left: ${esc(event.seatsLeft)}</p>
        `;

        const deleteBtn = document.createElement('button');
        deleteBtn.innerText = 'Delete';
        deleteBtn.addEventListener('click', () => deleteEvent(event.id));
        card.appendChild(deleteBtn);

        list.appendChild(card);
    });
}

async function loadReservations() {
    const list = document.getElementById('reservationsList');

    const res = await fetch(`${API}/reservations`, {
        method: 'GET',
        credentials: 'include'
    });

    const data = await res.json();

    list.innerHTML = '';

    if (data.data.length === 0) {
        list.innerHTML = '<p class="placeholder">No reservations yet.</p>';
    }

    data.data.forEach(r => {
        const card = document.createElement('div');
        card.className = 'trip-card';
        card.innerHTML = `
            <h3>#${esc(r.id)} ${esc(r.title)}</h3>
            <p>${esc(r.username)}: ${esc(r.quantity)} x ${esc(r.ticketType)}</p>
            <p>EGP ${esc(r.totalPrice)} - ${esc(r.status)}</p>
        `;
        list.appendChild(card);
    });
}

async function deleteEvent(id) {
    await fetch(`${API}/events/${id}`, {
        method: 'DELETE',
        credentials: 'include'
    });

    loadPage();
}

document.getElementById('eventForm').addEventListener('submit', async (e) => {
    e.preventDefault();

    const msg = document.getElementById('eventMsg');
    const body = {
        title: document.getElementById('title').value.trim(),
        description: document.getElementById('description').value.trim(),
        category: document.getElementById('category').value,
        venue: document.getElementById('venue').value.trim(),
        city: document.getElementById('city').value.trim(),
        eventDate: document.getElementById('eventDate').value,
        imageUrl: document.getElementById('imageUrl').value.trim(),
        seatMapUrl: document.getElementById('seatMapUrl').value.trim()
    };

    const res = await fetch(`${API}/events`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(body)
    });

    const data = await res.json().catch(() => ({}));
    msg.innerText = data.message || 'Could not create event';

    if (res.ok) {
        document.getElementById('eventForm').reset();
        loadPage();
    }
});

document.getElementById('ticketForm').addEventListener('submit', async (e) => {
    e.preventDefault();

    const msg = document.getElementById('ticketMsg');
    const eventId = document.getElementById('ticketEvent').value;
    const body = {
        name: document.getElementById('ticketName').value.trim(),
        price: document.getElementById('ticketPrice').value,
        capacity: document.getElementById('ticketCapacity').value
    };

    const res = await fetch(`${API}/events/${eventId}/tickets`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(body)
    });

    const data = await res.json().catch(() => ({}));
    msg.innerText = data.message || 'Could not add ticket type';

    if (res.ok) {
        document.getElementById('ticketForm').reset();
        loadPage();
    }
});

async function loadPage() {
    try {
        const isAdmin = await loadStats();
        if (!isAdmin) return;
        loadEvents();
        loadReservations();
    } catch (error) {
        document.getElementById('stats').innerText = 'Cannot connect to server. Is the backend running?';
    }
}

loadPage();

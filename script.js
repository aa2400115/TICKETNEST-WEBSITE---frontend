async function getEvents() {
    const result = document.getElementById('result');
    const category = document.getElementById('categoryFilter').value;
    result.innerHTML = '<p class="placeholder">Loading events...</p>';

    try {
        const response = await fetch(`${API}/events?category=${category}`, {
            method: 'GET',
            credentials: 'include'
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || 'Failed to fetch events');
        }

        if (!data.data || data.data.length === 0) {
            result.innerHTML = '<p class="placeholder">No events available.</p>';
            return;
        }

        result.innerHTML = '';

        data.data.forEach(event => {
            const card = document.createElement('div');
            card.className = 'trip-card';

            if (event.imageUrl) {
                const img = document.createElement('img');
                img.src = event.imageUrl;
                img.alt = event.venue;
                img.className = 'event-img';
                card.appendChild(img);
            }

            const info = document.createElement('div');
            info.innerHTML = `
                <h3>${esc(event.title)}</h3>
                <p><strong>Category:</strong> ${esc(event.category)}</p>
                <p><strong>Where:</strong> ${esc(event.venue)}, ${esc(event.city)}</p>
                <p><strong>When:</strong> ${esc(String(new Date(event.eventDate)).slice(0, 21))}</p>
                <p><strong>Seats left:</strong> ${esc(event.seatsLeft)}</p>
                <p class="price">${event.minPrice === null ? 'No tickets yet' : 'From EGP ' + esc(event.minPrice)}</p>
                <button onclick="showEvent(${Number(event.id)})">View Tickets</button>
            `;
            card.appendChild(info);
            result.appendChild(card);
        });

    } catch (error) {
        const msg = error instanceof TypeError
            ? 'Cannot connect to server. Is the backend running?'
            : error.message;
        result.innerHTML = `<p class="error">${esc(msg)}</p>`;
    }
}

async function showEvent(id) {
    const details = document.getElementById('eventDetails');

    try {
        const response = await fetch(`${API}/events/${id}`, {
            method: 'GET',
            credentials: 'include'
        });

        const data = await response.json();

        if (!response.ok) {
            details.innerHTML = `<p class="error">${esc(data.message)}</p>`;
            return;
        }

        const event = data.data;
        let options = '';

        event.tickets.forEach(ticket => {
            const left = ticket.capacity - ticket.sold;
            options += `<option value="${Number(ticket.id)}">${esc(ticket.name)} - EGP ${esc(ticket.price)} (${left} left)</option>`;
        });

        details.innerHTML = `
            <div class="form-card details-card">
                <h2>${esc(event.title)}</h2>
                <p>${esc(event.description)}</p>
                <p><strong>Where:</strong> ${esc(event.venue)}, ${esc(event.city)}</p>
                <p><strong>When:</strong> ${esc(String(new Date(event.eventDate)).slice(0, 21))}</p>

                <h3>Venue</h3>
                <div id="venuePicture"></div>

                <h3>Seating map</h3>
                <div id="seatMap"></div>

                <div class="input-group">
                    <label for="ticketType">Ticket type</label>
                    <select id="ticketType">${options}</select>
                </div>

                <div class="input-group">
                    <label for="quantity">Quantity (1 - 10)</label>
                    <input type="number" id="quantity" min="1" max="10" value="1" />
                </div>

                <button onclick="reserveTickets()">Reserve Tickets</button>
                <p id="reserveMsg"></p>

                <h3>Reviews</h3>
                <div id="reviews"></div>

                <div class="input-group">
                    <label for="rating">Your rating</label>
                    <select id="rating">
                        <option value="5">5 - Excellent</option>
                        <option value="4">4 - Good</option>
                        <option value="3">3 - OK</option>
                        <option value="2">2 - Bad</option>
                        <option value="1">1 - Very bad</option>
                    </select>
                </div>
                <button onclick="addReview(${Number(event.id)})">Send Rating</button>
                <p id="reviewMsg"></p>
            </div>
        `;

        const venuePicture = document.getElementById('venuePicture');
        const seatMap = document.getElementById('seatMap');

        if (event.imageUrl) {
            const img = document.createElement('img');
            img.src = event.imageUrl;
            img.alt = event.venue;
            img.className = 'event-img';
            venuePicture.appendChild(img);
        } else {
            venuePicture.innerHTML = '<p class="placeholder">No venue picture yet.</p>';
        }

        if (event.seatMapUrl) {
            const img = document.createElement('img');
            img.src = event.seatMapUrl;
            img.alt = 'Seating map of ' + event.venue;
            img.className = 'event-img';
            seatMap.appendChild(img);
        } else {
            seatMap.innerHTML = '<p class="placeholder">No seating map yet.</p>';
        }

        getReviews(event.id);
        loadLastViewed();
        window.location.href = '#eventDetails';

    } catch (error) {
        details.innerHTML = '<p class="error">Cannot connect to server. Is the backend running?</p>';
    }
}

async function reserveTickets() {
    const ticketTypeId = document.getElementById('ticketType').value;
    const quantity = document.getElementById('quantity').value;
    const msg = document.getElementById('reserveMsg');

    try {
        const res = await fetch(`${API}/reservations`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify({ ticketTypeId, quantity })
        });

        const data = await res.json().catch(() => ({}));

        if (res.status === 401) {
            msg.innerHTML = 'Please <a href="login.html">log in</a> to reserve tickets.';
            return;
        }

        if (res.ok) {
            msg.innerText = `Reservation confirmed! Total: EGP ${data.data.totalPrice}. See it in My Account.`;
            getEvents();
        } else {
            msg.innerText = data.message || 'Reservation failed';
        }
    } catch (error) {
        msg.innerText = 'Could not connect to server. Is the backend running?';
    }
}

async function getReviews(id) {
    const reviews = document.getElementById('reviews');

    try {
        const res = await fetch(`${API}/events/${id}/reviews`, {
            method: 'GET',
            credentials: 'include'
        });

        const data = await res.json();

        if (!data.data || data.data.length === 0) {
            reviews.innerHTML = '<p class="placeholder">No reviews yet.</p>';
            return;
        }

        reviews.innerHTML = '';

        data.data.forEach(review => {
            const p = document.createElement('p');
            p.innerText = `${review.username}: ${review.rating} / 5`;
            reviews.appendChild(p);
        });
    } catch (error) {
        reviews.innerHTML = '<p class="error">Could not load reviews</p>';
    }
}

async function addReview(id) {
    const rating = document.getElementById('rating').value;
    const msg = document.getElementById('reviewMsg');

    try {
        const res = await fetch(`${API}/events/${id}/reviews`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify({ rating })
        });

        const data = await res.json().catch(() => ({}));

        if (res.status === 401) {
            msg.innerHTML = 'Please <a href="login.html">log in</a> to rate this event.';
            return;
        }

        msg.innerText = data.message || 'Could not save rating';

        if (res.ok) {
            getReviews(id);
        }
    } catch (error) {
        msg.innerText = 'Could not connect to server. Is the backend running?';
    }
}

async function savePreference() {
    const category = document.getElementById('categoryFilter').value;

    await fetch(`${API}/preferences`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ category })
    });

    getEvents();
}

async function loadPreference() {
    try {
        const res = await fetch(`${API}/preferences`, {
            method: 'GET',
            credentials: 'include'
        });

        const data = await res.json();
        document.getElementById('categoryFilter').value = data.data.category;
    } catch (error) {
        console.error(error);
    }
}

async function loadLastViewed() {
    const lastViewed = document.getElementById('lastViewed');

    try {
        const res = await fetch(`${API}/events/last-viewed`, {
            method: 'GET',
            credentials: 'include'
        });

        if (!res.ok) return;

        const data = await res.json();
        lastViewed.innerHTML = `Last viewed: <a href="#eventDetails" onclick="showEvent(${Number(data.data.id)})">${esc(data.data.title)}</a>`;
    } catch (error) {
        console.error(error);
    }
}

let secondsLeft = 0;

async function getCountdown() {
    const message = document.getElementById('countdownMessage');

    try {
        const response = await fetch(`${API}/countdown`, {
            method: 'GET',
            credentials: 'include'
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || 'Failed to fetch countdown');
        }

        secondsLeft = data.data.secondsLeft;
        document.getElementById('releaseDate').innerText = `In cinemas in ${data.data.country} on ${data.data.releaseDate}`;
        message.innerText = '';
        showCountdown();
    } catch (error) {
        message.className = 'error';
        message.innerText = 'Could not connect to server. Is the backend running?';
    }
}

function showCountdown() {
    const days = Math.floor(secondsLeft / 86400);
    const hours = Math.floor((secondsLeft % 86400) / 3600);
    const minutes = Math.floor((secondsLeft % 3600) / 60);
    const seconds = secondsLeft % 60;

    document.getElementById('days').innerText = days;
    document.getElementById('hours').innerText = hours;
    document.getElementById('minutes').innerText = minutes;
    document.getElementById('seconds').innerText = seconds;

    if (secondsLeft === 0) {
        const message = document.getElementById('countdownMessage');
        message.className = 'price';
        message.innerText = 'Now showing in cinemas!';
    }
}

function tickCountdown() {
    if (secondsLeft > 0) {
        secondsLeft = secondsLeft - 1;
        showCountdown();
    }
}

async function startPage() {
    await loadPreference();
    getEvents();
    loadLastViewed();
    getCountdown();
    setInterval(tickCountdown, 1000);
    setInterval(getCountdown, 30000);
}

startPage();
